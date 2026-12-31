import type { SavedActivityPack } from "../shared/learning";
import {
  acknowledgeSyncOperation,
  applyRemoteSyncChanges,
  bindSyncAccount,
  blockSyncOperation,
  claimNextSyncOperation,
  getSyncConflicts,
  getSyncMetadata,
  markSyncConflict,
  resetSyncCursor,
  retrySyncOperation,
  type RemoteSyncChange,
} from "./learning-storage";

/**
 * Client for the proposed REST contract in sync-api-design.md.
 * The current Express server does not implement these endpoints yet.
 * Call only from an explicit, authenticated user action after sync consent;
 * this module deliberately does not register online/app-resume listeners.
 */
export type SyncSession = {
  accountId: string;
  accessToken?: string;
};

export type LearningSyncStatus =
  | "ok"
  | "consent_required"
  | "auth_required"
  | "account_mismatch"
  | "offline"
  | "endpoint_unavailable"
  | "retry_scheduled"
  | "blocked"
  | "pull_failed"
  | "protocol_error";

export type LearningSyncResult = {
  status: LearningSyncStatus;
  pushed: number;
  pulled: number;
  conflicts: number;
  blocked: number;
  message?: string;
};

export type LearningSyncOptions = {
  /** Must be true only after the user has explicitly opted in to upload saved lessons/packs. */
  consentGranted: boolean;
  getSession: () => Promise<SyncSession | null>;
  /** Required for native clients; web defaults to the current origin. */
  baseUrl?: string;
  /** Injection point for tests. */
  fetcher?: typeof fetch;
  /** Maximum queued operations attempted in a run. */
  maxPushOperations?: number;
  /** Maximum pull pages processed in a run. */
  maxPullPages?: number;
};

type JsonRecord = Record<string, unknown>;
type PushResult = JsonRecord & { opId?: unknown; status?: unknown };

const PUSH_PATH = "/api/sync/v1/push";
const PULL_PATH = "/api/sync/v1/pull";
const DEFAULT_PUSH_LIMIT = 20;
const DEFAULT_PULL_PAGES = 5;
const PULL_PAGE_SIZE = 100;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function makeUrl(path: string, baseUrl?: string): string {
  const origin = baseUrl ?? (typeof window !== "undefined" ? window.location.origin : "");
  return origin ? new URL(path, origin).toString() : path;
}

function accessHeaders(session: SyncSession): HeadersInit {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  if (session.accessToken) headers.Authorization = `Bearer ${session.accessToken}`;
  return headers;
}

function withoutLocalFields(pack: SavedActivityPack): Omit<SavedActivityPack, "id" | "createdAt"> {
  const { id: _id, createdAt: _createdAt, ...payload } = pack;
  return payload;
}

function containsInlineImageData(pack: SavedActivityPack): boolean {
  return pack.activities.some((activity) => Object.values(activity.images ?? {}).some(
    (value) => typeof value === "string" && /^data:image\//i.test(value),
  ));
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function apiErrorCode(body: unknown): string | undefined {
  if (!isRecord(body)) return undefined;
  if (typeof body.code === "string") return body.code;
  if (isRecord(body.error) && typeof body.error.code === "string") return body.error.code;
  return typeof body.error === "string" ? body.error : undefined;
}

function retryAfterMs(response: Response): number | undefined {
  const value = response.headers.get("retry-after");
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000;
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(0, date - Date.now()) : undefined;
}

function asPushResults(body: unknown): PushResult[] {
  if (!isRecord(body)) return [];
  if (Array.isArray(body.results)) return body.results.filter(isRecord) as PushResult[];
  if (isRecord(body.result)) return [body.result as PushResult];
  if (typeof body.opId === "string" && typeof body.status === "string") return [body as PushResult];
  return [];
}

function normalizeConflictResult(result: PushResult): {
  serverRevision: number;
  serverUpdatedAt: string;
  remotePack: SavedActivityPack | null;
  remoteDeleted: boolean;
} | null {
  const serverRevision = result.serverRevision;
  const serverUpdatedAt = result.serverUpdatedAt;
  if (typeof serverRevision !== "number" || !Number.isFinite(serverRevision)
    || typeof serverUpdatedAt !== "string") return null;
  const remoteValue = result.remotePack ?? result.serverPack ?? result.currentPack;
  const remotePack = isRecord(remoteValue) && Array.isArray(remoteValue.activities)
    ? remoteValue as unknown as SavedActivityPack
    : null;
  const remoteDeleted = result.remoteDeleted === true || result.serverDeleted === true
    || result.currentAction === "delete";
  return { serverRevision, serverUpdatedAt, remotePack, remoteDeleted };
}

function parseRemoteChanges(value: unknown): RemoteSyncChange[] | null {
  if (!Array.isArray(value)) return null;
  const changes: RemoteSyncChange[] = [];
  for (const item of value) {
    if (!isRecord(item)
      || typeof item.sequence !== "number"
      || typeof item.packId !== "string"
      || (item.action !== "upsert" && item.action !== "delete")
      || typeof item.serverRevision !== "number"
      || typeof item.serverUpdatedAt !== "string") return null;
    if (item.action === "upsert" && (!isRecord(item.payload) || !Array.isArray(item.payload.activities))) return null;
    changes.push(item as unknown as RemoteSyncChange);
  }
  return changes;
}

function result(
  status: LearningSyncStatus,
  patch: Partial<Omit<LearningSyncResult, "status">> = {},
): LearningSyncResult {
  return { status, pushed: 0, pulled: 0, conflicts: 0, blocked: 0, ...patch };
}

async function pushQueuedOperations(
  options: LearningSyncOptions,
  session: SyncSession,
  fetcher: typeof fetch,
): Promise<LearningSyncResult> {
  let pushed = 0;
  let conflicts = 0;
  let blocked = 0;
  const maxOperations = Math.max(1, options.maxPushOperations ?? DEFAULT_PUSH_LIMIT);

  for (let index = 0; index < maxOperations; index += 1) {
    const claim = await claimNextSyncOperation();
    if (!claim) break;
    const { operation, pack } = claim;

    if (operation.action === "upsert" && !pack) {
      await blockSyncOperation(operation.opId, "LOCAL_PACK_MISSING");
      blocked += 1;
      continue;
    }
    if (pack && containsInlineImageData(pack)) {
      await blockSyncOperation(operation.opId, "INLINE_IMAGE_UPLOAD_REQUIRED");
      blocked += 1;
      continue;
    }

    const wireOperation = {
      opId: operation.opId,
      packId: operation.packId,
      action: operation.action,
      localRevision: operation.localRevision,
      baseServerRevision: operation.baseServerRevision,
      clientCreatedAt: operation.queuedAt,
      ...(operation.action === "upsert" && pack ? { payload: withoutLocalFields(pack) } : {}),
    };

    let response: Response;
    try {
      response = await fetcher(makeUrl(PUSH_PATH, options.baseUrl), {
        method: "POST",
        headers: accessHeaders(session),
        credentials: "include",
        body: JSON.stringify({ operations: [wireOperation] }),
      });
    } catch (error) {
      await retrySyncOperation(operation.opId);
      return result("offline", { pushed, conflicts, blocked, message: error instanceof Error ? error.message : "Network request failed" });
    }

    const body = await readJson(response);
    const matchingResult = asPushResults(body).find((item) => item.opId === operation.opId);
    if (matchingResult?.status === "conflict") {
      const conflict = normalizeConflictResult(matchingResult);
      if (!conflict) {
        await blockSyncOperation(operation.opId, "INVALID_CONFLICT_RESPONSE");
        blocked += 1;
      } else {
        await markSyncConflict(operation.opId, conflict);
        conflicts += 1;
      }
      continue;
    }

    if (!response.ok) {
      const code = apiErrorCode(body) ?? `HTTP_${response.status}`;
      if (response.status === 401) {
        await retrySyncOperation(operation.opId);
        return result("auth_required", { pushed, conflicts, blocked, message: code });
      }
      if (response.status === 429) {
        await retrySyncOperation(operation.opId, retryAfterMs(response));
        return result("retry_scheduled", { pushed, conflicts, blocked, message: code });
      }
      if (response.status >= 500 || response.status === 408 || response.status === 425) {
        await retrySyncOperation(operation.opId);
        return result("offline", { pushed, conflicts, blocked, message: code });
      }
      if (response.status === 404) {
        await retrySyncOperation(operation.opId, 60_000);
        return result("endpoint_unavailable", { pushed, conflicts, blocked, message: code });
      }
      await blockSyncOperation(operation.opId, code);
      blocked += 1;
      continue;
    }

    if (matchingResult?.status === "applied" || matchingResult?.status === "already_applied") {
      if (typeof matchingResult.serverRevision !== "number" || !Number.isFinite(matchingResult.serverRevision)) {
        await retrySyncOperation(operation.opId);
        return result("protocol_error", { pushed, conflicts, blocked, message: "Successful push omitted serverRevision" });
      }
      // Ack only after a definitive server result. A lost response replays this opId safely.
      await acknowledgeSyncOperation(operation.opId, matchingResult.serverRevision);
      pushed += 1;
      continue;
    }

    if (matchingResult?.status === "rejected") {
      const code = isRecord(matchingResult.error) && typeof matchingResult.error.code === "string"
        ? matchingResult.error.code
        : "VALIDATION_FAILED";
      await blockSyncOperation(operation.opId, code);
      blocked += 1;
      continue;
    }

    if (!matchingResult) {
      await retrySyncOperation(operation.opId);
      return result("protocol_error", { pushed, conflicts, blocked, message: "Push response did not contain this opId" });
    }
    await retrySyncOperation(operation.opId);
    return result("protocol_error", { pushed, conflicts, blocked, message: `Unknown push status: ${String(matchingResult.status)}` });
  }

  return result("ok", { pushed, conflicts, blocked });
}

async function pullRemoteChanges(
  options: LearningSyncOptions,
  session: SyncSession,
  fetcher: typeof fetch,
): Promise<LearningSyncResult> {
  let pulled = 0;
  let conflictCount = 0;
  let expiredCursorRetried = false;
  const maxPages = Math.max(1, options.maxPullPages ?? DEFAULT_PULL_PAGES);

  for (let page = 0; page < maxPages; page += 1) {
    const metadata = await getSyncMetadata();
    const params = new URLSearchParams({ limit: String(PULL_PAGE_SIZE) });
    if (metadata.cursor) params.set("cursor", metadata.cursor);
    let response: Response;
    try {
      response = await fetcher(makeUrl(`${PULL_PATH}?${params.toString()}`, options.baseUrl), {
        method: "GET",
        headers: accessHeaders(session),
        credentials: "include",
      });
    } catch (error) {
      return result("pull_failed", { pulled, message: error instanceof Error ? error.message : "Network request failed" });
    }

    if (response.status === 410 && !expiredCursorRetried) {
      expiredCursorRetried = true;
      await resetSyncCursor();
      page -= 1;
      continue;
    }
    if (!response.ok) {
      const body = await readJson(response);
      return result(response.status === 404 ? "endpoint_unavailable" : "pull_failed", {
        pulled,
        message: apiErrorCode(body) ?? `HTTP_${response.status}`,
      });
    }

    const body = await readJson(response);
    if (!isRecord(body) || typeof body.nextCursor !== "string" || typeof body.hasMore !== "boolean") {
      return result("protocol_error", { pulled, message: "Invalid pull response envelope" });
    }
    const changes = parseRemoteChanges(body.changes);
    if (!changes) return result("protocol_error", { pulled, message: "Invalid pull changes" });
    if (body.hasMore && body.nextCursor === metadata.cursor) {
      return result("protocol_error", { pulled, message: "Pull cursor did not advance" });
    }

    try {
      const applied = await applyRemoteSyncChanges(changes, body.nextCursor);
      pulled += applied.applied;
      conflictCount = applied.conflicts;
    } catch (error) {
      // Storage applies the page and cursor atomically; validation failure leaves the cursor unchanged.
      return result("protocol_error", { pulled, message: error instanceof Error ? error.message : "Could not apply pull page" });
    }
    if (!body.hasMore) break;
  }

  return result("ok", { pulled, conflicts: conflictCount });
}

/** Run a single explicit sync pass; there is intentionally no background/automatic invocation. */
export async function syncLearningPacks(options: LearningSyncOptions): Promise<LearningSyncResult> {
  if (!options.consentGranted) return result("consent_required");

  let session: SyncSession | null;
  try {
    session = await options.getSession();
  } catch (error) {
    return result("auth_required", { message: error instanceof Error ? error.message : "Could not read session" });
  }
  if (!session?.accountId?.trim()) return result("auth_required");

  try {
    await bindSyncAccount(session.accountId);
  } catch {
    return result("account_mismatch", { message: "The local sync queue is bound to another account" });
  }

  const fetcher = options.fetcher ?? fetch;
  const push = await pushQueuedOperations(options, session, fetcher);
  if (["offline", "endpoint_unavailable", "auth_required", "retry_scheduled", "protocol_error"].includes(push.status)) {
    return { ...push, conflicts: (await getSyncConflicts()).length };
  }

  const pull = await pullRemoteChanges(options, session, fetcher);
  return {
    status: pull.status === "ok" && push.status === "ok" ? "ok" : pull.status,
    pushed: push.pushed,
    pulled: pull.pulled,
    conflicts: (await getSyncConflicts()).length,
    blocked: push.blocked,
    message: pull.message ?? push.message,
  };
}
