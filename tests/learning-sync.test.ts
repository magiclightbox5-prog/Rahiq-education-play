import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SavedActivityPack } from "../shared/learning";

const memory = vi.hoisted(() => {
  const values = new Map<string, string>();
  return {
    values,
    getItem: vi.fn(async (key: string) => values.get(key) ?? null),
    setItem: vi.fn(async (key: string, value: string) => { values.set(key, value); }),
    removeItem: vi.fn(async (key: string) => { values.delete(key); }),
  };
});

vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: memory.getItem,
    setItem: memory.setItem,
    removeItem: memory.removeItem,
  },
}));

import { getSavedPacks, getSyncConflicts, getSyncMetadata, getSyncQueue, saveActivityPack } from "../lib/learning-storage";
import { syncLearningPacks } from "../lib/learning-sync";

const makePack = (patch: Partial<SavedActivityPack> = {}): SavedActivityPack => ({
  id: "pack-net-1",
  createdAt: "2026-12-24T00:00:00.000Z",
  lesson: "درس العلوم",
  subject: "العلوم",
  gradeId: "g1",
  gradeLabel: "الأول",
  durationMinutes: 15,
  methodIds: ["point"],
  title: "باقة محلية",
  learningGoal: "التعرّف إلى أجزاء النبات.",
  activities: [{
    methodId: "point",
    title: "نشاط النقاط",
    goal: "اربط النقاط لتكوين شكل النبات.",
    steps: ["صل النقاط."],
    materials: ["بطاقات"],
    checkQuestion: "ما الجزء الذي يمتص الماء؟",
    ageAdaptation: "استخدم صورة كبيرة.",
  }],
  ...patch,
});

const jsonResponse = (body: unknown, status = 200, headers?: HeadersInit) => new Response(
  JSON.stringify(body),
  { status, headers: { "Content-Type": "application/json", ...Object.fromEntries(new Headers(headers).entries()) } },
);

const sync = (fetcher: typeof fetch, patch: Partial<Parameters<typeof syncLearningPacks>[0]> = {}) => syncLearningPacks({
  consentGranted: true,
  getSession: async () => ({ accountId: "teacher-1", accessToken: "test-token" }),
  baseUrl: "https://sync.example.test",
  fetcher,
  ...patch,
});

beforeEach(() => {
  memory.values.clear();
  vi.clearAllMocks();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("learning sync network behavior", () => {
  it("requires explicit consent before reading the session or making requests", async () => {
    const getSession = vi.fn(async () => ({ accountId: "teacher-1" }));
    const fetcher = vi.fn(async () => jsonResponse({}));
    const result = await syncLearningPacks({ consentGranted: false, getSession, fetcher });
    expect(result.status).toBe("consent_required");
    expect(getSession).not.toHaveBeenCalled();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("retries a lost response with the exact same opId after the server already applied it", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-24T12:00:00.000Z"));
    await saveActivityPack(makePack());
    const transmittedIds: string[] = [];
    let serverApplied = false;
    const fetcher = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/sync/v1/push")) {
        const request = JSON.parse(String(init?.body)) as { operations: Array<{ opId: string }> };
        const opId = request.operations[0].opId;
        transmittedIds.push(opId);
        if (!serverApplied) {
          serverApplied = true;
          // The server committed, but the connection dropped before the client received its response.
          throw new TypeError("connection reset after server commit");
        }
        return jsonResponse({ results: [{ opId, status: "already_applied", serverRevision: 3 }] });
      }
      return jsonResponse({ changes: [], nextCursor: "cursor-after-replay", hasMore: false });
    });

    const first = await sync(fetcher);
    expect(first.status).toBe("offline");
    expect((await getSyncQueue())[0].status).toBe("pending");
    await vi.advanceTimersByTimeAsync(1001);

    const second = await sync(fetcher);
    expect(second.status).toBe("ok");
    expect(transmittedIds).toHaveLength(2);
    expect(transmittedIds[0]).toBe(transmittedIds[1]);
    expect(await getSyncQueue()).toEqual([]);
    expect((await getSyncMetadata()).serverRevisions["pack-net-1"]).toBe(3);
  });

  it.each([
    { status: 503, expected: "offline", retryAfter: undefined },
    { status: 429, expected: "retry_scheduled", retryAfter: "4" },
  ] as const)("retains the operation for HTTP $status and schedules a retry", async ({ status, expected, retryAfter }) => {
    await saveActivityPack(makePack());
    const responseHeaders = retryAfter ? { "Retry-After": retryAfter } : undefined;
    const fetcher = vi.fn(async () => jsonResponse({ error: { code: status === 429 ? "RATE_LIMITED" : "TEMPORARY_FAILURE" } }, status, responseHeaders));
    const result = await sync(fetcher);
    expect(result.status).toBe(expected);
    const queue = await getSyncQueue();
    expect(queue).toHaveLength(1);
    expect(queue[0].status).toBe("pending");
    expect(queue[0].attempts).toBe(1);
    const delay = Date.parse(queue[0].nextAttemptAt!) - Date.now();
    expect(delay).toBeGreaterThan(0);
    if (retryAfter) expect(delay).toBeGreaterThanOrEqual(3500);
  });

  it("leaves a pending operation intact when fetch is interrupted before a response", async () => {
    await saveActivityPack(makePack());
    const fetcher = vi.fn(async () => { throw new TypeError("offline"); });
    const result = await sync(fetcher);
    expect(result.status).toBe("offline");
    const queue = await getSyncQueue();
    expect(queue).toHaveLength(1);
    expect(queue[0].status).toBe("pending");
    expect(queue[0].nextAttemptAt).toBeTruthy();
  });

  it("does not advance the pull cursor when the pull request fails", async () => {
    const { applyRemoteSyncChanges } = await import("../lib/learning-storage");
    await applyRemoteSyncChanges([], "cursor-before-failure");
    const fetcher = vi.fn(async () => jsonResponse({ error: { code: "TEMPORARY_FAILURE" } }, 503));
    const result = await sync(fetcher);
    expect(result.status).toBe("pull_failed");
    expect((await getSyncMetadata()).cursor).toBe("cursor-before-failure");
  });

  it("stores a push conflict without replacing the local pack and continues to pull", async () => {
    await saveActivityPack(makePack());
    const serverPack = makePack({ title: "باقة الخادم", createdAt: "2026-12-24T01:00:00.000Z" });
    const fetcher = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input).endsWith("/api/sync/v1/push")) {
        const request = JSON.parse(String(init?.body)) as { operations: Array<{ opId: string }> };
        return jsonResponse({ results: [{
          opId: request.operations[0].opId,
          status: "conflict",
          serverRevision: 11,
          serverUpdatedAt: "2026-12-24T01:00:00.000Z",
          remotePack: serverPack,
        }] }, 409);
      }
      return jsonResponse({ changes: [], nextCursor: "cursor-after-conflict", hasMore: false });
    });

    const result = await sync(fetcher);
    expect(result.status).toBe("ok");
    expect((await getSavedPacks())[0].title).toBe("باقة محلية");
    expect((await getSyncConflicts())[0].remotePack?.title).toBe("باقة الخادم");
    expect((await getSyncQueue())[0].status).toBe("conflict");
  });

  it("keeps an operation queued when the proposed endpoint is not deployed yet", async () => {
    await saveActivityPack(makePack());
    const fetcher = vi.fn(async () => jsonResponse({ error: "not_found" }, 404));
    const result = await sync(fetcher);
    expect(result.status).toBe("endpoint_unavailable");
    expect((await getSyncQueue())[0].status).toBe("pending");
  });
});
