import { beforeEach, describe, expect, it, vi } from "vitest";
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

import {
  acknowledgeSyncOperation,
  applyRemoteSyncChanges,
  bindSyncAccount,
  blockSyncOperation,
  claimNextSyncOperation,
  clearSyncAccountBinding,
  getSavedPacks,
  getSyncConflicts,
  getSyncMetadata,
  getSyncQueue,
  markSyncConflict,
  removeActivityPack,
  resolveSyncConflict,
  retrySyncOperation,
  saveActivityPack,
} from "../lib/learning-storage";

const makePack = (patch: Partial<SavedActivityPack> = {}): SavedActivityPack => ({
  id: "pack-1",
  createdAt: "2026-12-24T00:00:00.000Z",
  lesson: "درس العلوم",
  subject: "العلوم",
  gradeId: "g1",
  gradeLabel: "الأول",
  durationMinutes: 15,
  methodIds: ["point"],
  title: "باقة أولى",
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

const remotePack = (title: string) => makePack({ title, createdAt: "2026-12-24T01:00:00.000Z" });

beforeEach(() => {
  memory.values.clear();
  vi.clearAllMocks();
});

describe("local pack sync queue", () => {
  it("merges repeated pending upserts into one operation with the latest pack revision", async () => {
    await saveActivityPack(makePack());
    const firstOperation = (await getSyncQueue())[0];

    await saveActivityPack(makePack({ title: "باقة محدّثة" }));

    const queue = await getSyncQueue();
    expect(queue).toHaveLength(1);
    expect(queue[0].action).toBe("upsert");
    expect(queue[0].localRevision).toBe(2);
    expect(queue[0].opId).not.toBe(firstOperation.opId);
    expect((await getSavedPacks())[0].title).toBe("باقة محدّثة");
  });

  it("coalesces a pending upsert followed by a delete into the latest desired state", async () => {
    await saveActivityPack(makePack());
    await removeActivityPack("pack-1");

    const queue = await getSyncQueue();
    expect(queue).toHaveLength(1);
    expect(queue[0].action).toBe("delete");
    expect(queue[0].localRevision).toBe(2);
    expect(await getSavedPacks()).toEqual([]);
  });

  it("preserves an in-flight operation and queues a newer edit behind it", async () => {
    await saveActivityPack(makePack());
    const claimed = await claimNextSyncOperation();
    expect(claimed?.operation.status).toBe("inflight");
    expect(claimed?.pack?.title).toBe("باقة أولى");

    await saveActivityPack(makePack({ title: "تعديل أثناء الإرسال" }));

    const queue = await getSyncQueue();
    expect(queue.map((operation) => operation.status)).toEqual(["inflight", "pending"]);
    expect(queue.map((operation) => operation.localRevision)).toEqual([1, 2]);
    expect(queue[1].action).toBe("upsert");
  });

  it("migrates legacy packs locally without silently enqueueing them for upload", async () => {
    const legacy = makePack();
    memory.values.set("noorbox.saved-packs.v1", JSON.stringify([legacy]));

    expect(await getSavedPacks()).toEqual([legacy]);
    expect(await getSyncQueue()).toEqual([]);
    expect(memory.values.has("noorbox.local-learning-state.v3")).toBe(true);
    expect(memory.values.has("noorbox.saved-packs.v1")).toBe(false);
  });

  it("recovers an inflight v3 operation after restart while retaining its idempotency key", async () => {
    const pack = makePack();
    memory.values.set("noorbox.local-learning-state.v3", JSON.stringify({
      schemaVersion: 3,
      packs: [pack],
      outbox: [{
        opId: "stable-op-id",
        packId: pack.id,
        action: "upsert",
        localRevision: 1,
        baseServerRevision: null,
        status: "inflight",
        attempts: 1,
        queuedAt: "2026-12-24T00:00:00.000Z",
        nextAttemptAt: null,
      }],
      packRevisions: { [pack.id]: 1 },
      serverRevisions: {},
      syncCursor: null,
      conflicts: [],
    }));

    const claimed = await claimNextSyncOperation();
    expect(claimed?.operation.opId).toBe("stable-op-id");
    expect(claimed?.operation.status).toBe("inflight");
    expect(claimed?.operation.attempts).toBe(2);
  });

  it("acknowledges only the matching operation and retries failed claims with a delay", async () => {
    await saveActivityPack(makePack());
    const claimed = await claimNextSyncOperation();
    expect(claimed).not.toBeNull();

    const retried = await retrySyncOperation(claimed!.operation.opId, 5000);
    expect(retried?.status).toBe("pending");
    expect(Date.parse(retried!.nextAttemptAt!)).toBeGreaterThan(Date.now());
    expect(await acknowledgeSyncOperation("not-present")).toBe(false);
    expect(await acknowledgeSyncOperation(claimed!.operation.opId)).toBe(true);
    expect(await getSyncQueue()).toEqual([]);
  });

  it("binds the local queue to one account and prevents silent account switching", async () => {
    await bindSyncAccount("teacher-1");
    await expect(bindSyncAccount("teacher-2")).rejects.toThrow("SYNC_ACCOUNT_MISMATCH");
    expect((await getSyncMetadata()).accountId).toBe("teacher-1");
    await saveActivityPack(makePack());
    await expect(clearSyncAccountBinding()).rejects.toThrow("Resolve or clear the sync queue");
  });
});

describe("local conflict handling", () => {
  async function createPendingConflict() {
    await saveActivityPack(makePack({ title: "النسخة المحلية" }));
    const claimed = await claimNextSyncOperation();
    const conflict = await markSyncConflict(claimed!.operation.opId, {
      serverRevision: 8,
      serverUpdatedAt: "2026-12-24T01:00:00.000Z",
      remotePack: remotePack("النسخة الخادمية"),
    });
    return conflict!;
  }

  it("does not overwrite a pending local pack when a pull brings a remote edit", async () => {
    await saveActivityPack(makePack({ title: "محلي" }));
    const result = await applyRemoteSyncChanges([{
      sequence: 1,
      packId: "pack-1",
      action: "upsert",
      serverRevision: 4,
      serverUpdatedAt: "2026-12-24T01:00:00.000Z",
      payload: remotePack("خادمي"),
    }], "cursor-1");

    expect(result.conflicts).toBe(1);
    expect((await getSavedPacks())[0].title).toBe("محلي");
    expect((await getSyncConflicts())[0].remotePack?.title).toBe("خادمي");
    expect((await getSyncQueue())[0].status).toBe("conflict");
    expect((await getSyncMetadata()).cursor).toBe("cursor-1");
  });

  it("keeps the remote version when the user chooses keep-server", async () => {
    const conflict = await createPendingConflict();
    expect(await resolveSyncConflict(conflict.conflictId, "keep-server")).toEqual({ resolved: true });
    expect((await getSavedPacks())[0].title).toBe("النسخة الخادمية");
    expect(await getSyncQueue()).toEqual([]);
    expect(await getSyncConflicts()).toEqual([]);
  });

  it("re-queues local content with a new opId and the latest server revision for keep-local", async () => {
    const conflict = await createPendingConflict();
    expect(await resolveSyncConflict(conflict.conflictId, "keep-local")).toEqual({ resolved: true });
    const queue = await getSyncQueue();
    expect(queue).toHaveLength(1);
    expect(queue[0].status).toBe("pending");
    expect(queue[0].opId).not.toBe(conflict.opId);
    expect(queue[0].baseServerRevision).toBe(8);
    expect((await getSavedPacks())[0].title).toBe("النسخة المحلية");
  });

  it("keeps both versions under distinct ids and queues the local copy", async () => {
    const conflict = await createPendingConflict();
    const resolution = await resolveSyncConflict(conflict.conflictId, "keep-both");
    expect(resolution.resolved).toBe(true);
    expect(resolution.newPackId).toBeTruthy();
    const packs = await getSavedPacks();
    expect(packs.find((pack) => pack.id === "pack-1")?.title).toBe("النسخة الخادمية");
    expect(packs.find((pack) => pack.id === resolution.newPackId)?.title).toBe("النسخة المحلية");
    expect((await getSyncQueue()).some((operation) => operation.packId === resolution.newPackId)).toBe(true);
  });

  it("represents remote deletion and lets keep-server remove the local pack explicitly", async () => {
    await saveActivityPack(makePack());
    const claimed = await claimNextSyncOperation();
    const conflict = await markSyncConflict(claimed!.operation.opId, {
      serverRevision: 9,
      serverUpdatedAt: "2026-12-24T01:00:00.000Z",
      remotePack: null,
      remoteDeleted: true,
    });
    expect(conflict?.remoteDeleted).toBe(true);
    await resolveSyncConflict(conflict!.conflictId, "keep-server");
    expect(await getSavedPacks()).toEqual([]);
  });

  it("does not silently apply a remote edit over a locally blocked operation", async () => {
    await saveActivityPack(makePack({ title: "محلي محظور" }));
    const claimed = await claimNextSyncOperation();
    await blockSyncOperation(claimed!.operation.opId, "VALIDATION_FAILED");
    await applyRemoteSyncChanges([{
      sequence: 2,
      packId: "pack-1",
      action: "upsert",
      serverRevision: 5,
      serverUpdatedAt: "2026-12-24T02:00:00.000Z",
      payload: remotePack("خادمي"),
    }], "cursor-2");
    expect((await getSavedPacks())[0].title).toBe("محلي محظور");
    expect((await getSyncQueue()).some((operation) => operation.status === "conflict")).toBe(true);
    expect((await getSyncConflicts()).length).toBe(1);
  });
});
