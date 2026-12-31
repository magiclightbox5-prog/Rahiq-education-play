import AsyncStorage from "@react-native-async-storage/async-storage";

import type { SavedActivityPack, ImageKind } from "@/shared/learning";

const STATE_KEY = "noorbox.local-learning-state.v3";
const V2_STATE_KEY = "noorbox.local-learning-state.v2";
const LEGACY_PACKS_KEY = "noorbox.saved-packs.v1";
const STATE_VERSION = 3;
const MAX_SAVED_PACKS = 40;
const MAX_RETRY_DELAY_MS = 15 * 60 * 1000;
const activeInflightIds = new Set<string>();

type SyncAction = "upsert" | "delete";
export type SyncOperationStatus = "pending" | "inflight" | "conflict" | "blocked";

export type SyncQueueOperation = {
  opId: string;
  packId: string;
  action: SyncAction;
  localRevision: number;
  baseServerRevision: number | null;
  status: SyncOperationStatus;
  attempts: number;
  queuedAt: string;
  nextAttemptAt: string | null;
  errorCode?: string;
};

export type SyncConflict = {
  conflictId: string;
  opId: string;
  packId: string;
  action: SyncAction;
  localRevision: number;
  serverRevision: number;
  serverUpdatedAt: string;
  remotePack: SavedActivityPack | null;
  remoteDeleted: boolean;
  detectedAt: string;
};

export type ConflictResolution = "keep-server" | "keep-local" | "keep-both";

export type ClaimedSyncOperation = {
  operation: SyncQueueOperation;
  pack: SavedActivityPack | null;
};

export type RemoteSyncChange = {
  sequence: number;
  packId: string;
  action: SyncAction;
  serverRevision: number;
  serverUpdatedAt: string;
  payload?: SavedActivityPack;
};

export type LocalSyncMetadata = {
  cursor: string | null;
  serverRevisions: Record<string, number>;
  accountId: string | null;
};

type LocalLearningState = {
  schemaVersion: typeof STATE_VERSION;
  packs: SavedActivityPack[];
  outbox: SyncQueueOperation[];
  packRevisions: Record<string, number>;
  serverRevisions: Record<string, number>;
  syncCursor: string | null;
  syncAccountId: string | null;
  conflicts: SyncConflict[];
};

const emptyState = (): LocalLearningState => ({
  schemaVersion: STATE_VERSION,
  packs: [],
  outbox: [],
  packRevisions: {},
  serverRevisions: {},
    syncCursor: null,
    syncAccountId: null,
    conflicts: [],
});

let storageQueue: Promise<unknown> = Promise.resolve();

function withStorageLock<T>(operation: () => Promise<T>): Promise<T> {
  const result = storageQueue.catch(() => undefined).then(operation);
  storageQueue = result.then(() => undefined, () => undefined);
  return result;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSavedPack(value: unknown): value is SavedActivityPack {
  return isRecord(value) && typeof value.id === "string" && Array.isArray(value.activities);
}

function validRevisionMap(value: unknown): Record<string, number> {
  const result: Record<string, number> = {};
  if (!isRecord(value)) return result;
  for (const [id, revision] of Object.entries(value)) {
    if (typeof revision === "number" && Number.isFinite(revision) && revision >= 0) result[id] = revision;
  }
  return result;
}

function isSyncOperation(value: unknown): value is SyncQueueOperation {
  if (!isRecord(value)) return false;
  return typeof value.opId === "string"
    && typeof value.packId === "string"
    && (value.action === "upsert" || value.action === "delete")
    && typeof value.localRevision === "number"
    && (value.baseServerRevision === null || typeof value.baseServerRevision === "number")
    && (value.status === "pending" || value.status === "inflight" || value.status === "conflict" || value.status === "blocked")
    && typeof value.attempts === "number"
    && typeof value.queuedAt === "string"
    && (value.nextAttemptAt === null || typeof value.nextAttemptAt === "string");
}

function isSyncConflict(value: unknown): value is SyncConflict {
  if (!isRecord(value)) return false;
  return typeof value.conflictId === "string"
    && typeof value.opId === "string"
    && typeof value.packId === "string"
    && (value.action === "upsert" || value.action === "delete")
    && typeof value.localRevision === "number"
    && typeof value.serverRevision === "number"
    && typeof value.serverUpdatedAt === "string"
    && (value.remotePack === null || isSavedPack(value.remotePack))
    && typeof value.remoteDeleted === "boolean"
    && typeof value.detectedAt === "string";
}

function normalizeState(value: unknown): LocalLearningState | null {
  if (!isRecord(value) || value.schemaVersion !== STATE_VERSION) return null;
  return {
    schemaVersion: STATE_VERSION,
    packs: Array.isArray(value.packs) ? value.packs.filter(isSavedPack).slice(0, MAX_SAVED_PACKS) : [],
    // A process may have stopped after the server applied a request but before local ack.
    // Requeue with the same opId so server idempotency makes the replay safe.
    outbox: Array.isArray(value.outbox)
      ? value.outbox.filter(isSyncOperation).map((operation) => operation.status === "inflight" && !activeInflightIds.has(operation.opId)
        ? { ...operation, status: "pending" as const, nextAttemptAt: null }
        : operation)
      : [],
    packRevisions: validRevisionMap(value.packRevisions),
    serverRevisions: validRevisionMap(value.serverRevisions),
    syncCursor: typeof value.syncCursor === "string" ? value.syncCursor : null,
    syncAccountId: typeof value.syncAccountId === "string" ? value.syncAccountId : null,
    conflicts: Array.isArray(value.conflicts)
      ? value.conflicts.filter(isRecord).map((conflict) => ({
        ...conflict,
        remoteDeleted: typeof conflict.remoteDeleted === "boolean" ? conflict.remoteDeleted : false,
      })).filter(isSyncConflict)
      : [],
  };
}

function migrateV2State(value: unknown): LocalLearningState | null {
  if (!isRecord(value) || value.schemaVersion !== 2) return null;
  const oldOutbox = Array.isArray(value.outbox) ? value.outbox : [];
  const outbox: SyncQueueOperation[] = oldOutbox.filter(isRecord).flatMap((operation) => {
    if (typeof operation.opId !== "string" || typeof operation.packId !== "string"
      || (operation.action !== "upsert" && operation.action !== "delete")) return [];
    return [{
      opId: operation.opId,
      packId: operation.packId,
      action: operation.action,
      localRevision: typeof operation.localRevision === "number" ? operation.localRevision : 1,
      baseServerRevision: null,
      // A request cannot remain in flight after a reload. Replay it with the same idempotency key.
      status: "pending",
      attempts: typeof operation.attempts === "number" ? operation.attempts : 0,
      queuedAt: typeof operation.queuedAt === "string" ? operation.queuedAt : new Date().toISOString(),
      nextAttemptAt: typeof operation.nextAttemptAt === "string" ? operation.nextAttemptAt : null,
    }];
  });
  const packRevisions = validRevisionMap(value.packRevisions);
  return {
    ...emptyState(),
    packs: Array.isArray(value.packs) ? value.packs.filter(isSavedPack).slice(0, MAX_SAVED_PACKS) : [],
    outbox,
    packRevisions,
  };
}

async function writeState(state: LocalLearningState): Promise<void> {
  await AsyncStorage.setItem(STATE_KEY, JSON.stringify(state));
}

async function readState(): Promise<LocalLearningState> {
  const rawState = await AsyncStorage.getItem(STATE_KEY);
  if (rawState) {
    try {
      const normalized = normalizeState(JSON.parse(rawState));
      if (normalized) return normalized;
    } catch {
      // Recover from the previous local state format when possible.
    }
  }

  const rawV2 = await AsyncStorage.getItem(V2_STATE_KEY);
  if (rawV2) {
    try {
      const migrated = migrateV2State(JSON.parse(rawV2));
      if (migrated) {
        await writeState(migrated);
        await AsyncStorage.removeItem(V2_STATE_KEY).catch(() => undefined);
        return migrated;
      }
    } catch {
      // Continue to the original saved-packs format.
    }
  }

  const legacyRaw = await AsyncStorage.getItem(LEGACY_PACKS_KEY);
  if (legacyRaw) {
    try {
      const decoded: unknown = JSON.parse(legacyRaw);
      if (Array.isArray(decoded)) {
        const migrated: LocalLearningState = {
          ...emptyState(),
          packs: decoded.filter(isSavedPack).slice(0, MAX_SAVED_PACKS),
        };
        await writeState(migrated);
        await AsyncStorage.removeItem(LEGACY_PACKS_KEY).catch(() => undefined);
        return migrated;
      }
    } catch {
      // A malformed legacy value is treated as empty local storage.
    }
  }

  return emptyState();
}

function createId(): string {
  const uuid = globalThis.crypto?.randomUUID?.();
  return uuid ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}`;
}

function newOperation(
  state: LocalLearningState,
  packId: string,
  action: SyncAction,
  localRevision: number,
): SyncQueueOperation {
  return {
    opId: createId(),
    packId,
    action,
    localRevision,
    baseServerRevision: state.serverRevisions[packId] ?? null,
    status: "pending",
    attempts: 0,
    queuedAt: new Date().toISOString(),
    nextAttemptAt: null,
  };
}

function enqueueDesiredState(
  state: LocalLearningState,
  packId: string,
  action: SyncAction,
  baseServerRevision?: number | null,
): LocalLearningState {
  const localRevision = (state.packRevisions[packId] ?? 0) + 1;
  const outbox = state.outbox.filter((operation) => (
    operation.packId !== packId
    || operation.status === "inflight"
    || operation.status === "conflict"
  ));
  const operation = newOperation(state, packId, action, localRevision);
  if (baseServerRevision !== undefined) operation.baseServerRevision = baseServerRevision;
  outbox.push(operation);
  return {
    ...state,
    outbox,
    packRevisions: { ...state.packRevisions, [packId]: localRevision },
  };
}

function replaceConflict(state: LocalLearningState, conflict: SyncConflict): SyncConflict[] {
  return [...state.conflicts.filter((item) => item.packId !== conflict.packId), conflict];
}

function recordConflictInState(
  state: LocalLearningState,
  operation: SyncQueueOperation,
  serverRevision: number,
  serverUpdatedAt: string,
  remotePack: SavedActivityPack | null,
  remoteDeleted = false,
): LocalLearningState {
  const conflict: SyncConflict = {
    conflictId: operation.opId,
    opId: operation.opId,
    packId: operation.packId,
    action: operation.action,
    localRevision: operation.localRevision,
    serverRevision,
    serverUpdatedAt,
    remotePack: remotePack ? { ...remotePack, id: operation.packId } : null,
    remoteDeleted,
    detectedAt: new Date().toISOString(),
  };
  const outbox = state.outbox.map((item) => item.opId === operation.opId ? { ...item, status: "conflict" as const } : item);
  return { ...state, outbox, conflicts: replaceConflict(state, conflict) };
}

export async function getSavedPacks(): Promise<SavedActivityPack[]> {
  try {
    return await withStorageLock(async () => [...(await readState()).packs]);
  } catch {
    return [];
  }
}

export async function saveActivityPack(pack: SavedActivityPack): Promise<void> {
  return withStorageLock(async () => {
    const state = await readState();
    const packs = [pack, ...state.packs.filter((item) => item.id !== pack.id)].slice(0, MAX_SAVED_PACKS);
    const retainedIds = new Set(packs.map((item) => item.id));
    const outbox = state.outbox.filter((operation) => (
      operation.status === "inflight"
      || operation.status === "conflict"
      || operation.action !== "upsert"
      || retainedIds.has(operation.packId)
    ));
    await writeState(enqueueDesiredState({ ...state, packs, outbox }, pack.id, "upsert"));
  });
}

export async function removeActivityPack(id: string): Promise<void> {
  return withStorageLock(async () => {
    const state = await readState();
    const existsLocally = state.packs.some((item) => item.id === id);
    const hasQueuedOperation = state.outbox.some((operation) => operation.packId === id);
    if (!existsLocally && !hasQueuedOperation) return;
    const nextState = { ...state, packs: state.packs.filter((item) => item.id !== id) };
    await writeState(enqueueDesiredState(nextState, id, "delete"));
  });
}

export async function updateSavedImage(
  packId: string,
  methodId: string,
  kind: ImageKind,
  url: string,
): Promise<SavedActivityPack[]> {
  return withStorageLock(async () => {
    const state = await readState();
    let changed = false;
    const packs = state.packs.map((pack) => {
      if (pack.id !== packId) return pack;
      let packChanged = false;
      const activities = pack.activities.map((activity) => {
        if (activity.methodId !== methodId) return activity;
        packChanged = true;
        return { ...activity, images: { ...activity.images, [kind]: url } };
      });
      if (!packChanged) return pack;
      changed = true;
      return { ...pack, activities };
    });

    if (!changed) return packs;
    await writeState(enqueueDesiredState({ ...state, packs }, packId, "upsert"));
    return packs;
  });
}

export async function getSyncQueue(): Promise<SyncQueueOperation[]> {
  return withStorageLock(async () => (await readState()).outbox.map((operation) => ({ ...operation })));
}

export async function getSyncConflicts(): Promise<SyncConflict[]> {
  return withStorageLock(async () => (await readState()).conflicts.map((conflict) => ({ ...conflict })));
}

export async function getSyncMetadata(): Promise<LocalSyncMetadata> {
  return withStorageLock(async () => {
    const state = await readState();
    return { cursor: state.syncCursor, serverRevisions: { ...state.serverRevisions }, accountId: state.syncAccountId };
  });
}

export async function bindSyncAccount(accountId: string): Promise<void> {
  const normalizedAccountId = accountId.trim();
  if (!normalizedAccountId) throw new Error("A signed-in account is required");
  return withStorageLock(async () => {
    const state = await readState();
    if (state.syncAccountId && state.syncAccountId !== normalizedAccountId) {
      throw new Error("SYNC_ACCOUNT_MISMATCH");
    }
    if (!state.syncAccountId) await writeState({ ...state, syncAccountId: normalizedAccountId });
  });
}

export async function clearSyncAccountBinding(): Promise<void> {
  return withStorageLock(async () => {
    const state = await readState();
    if (state.outbox.length || state.conflicts.length) {
      throw new Error("Resolve or clear the sync queue before changing accounts");
    }
    await writeState({ ...state, syncAccountId: null, syncCursor: null, serverRevisions: {} });
  });
}

export async function resetSyncCursor(): Promise<void> {
  return withStorageLock(async () => {
    const state = await readState();
    await writeState({ ...state, syncCursor: null });
  });
}

/** Claims the next due operation and returns its immutable local pack snapshot, if any. */
export async function claimNextSyncOperation(now = Date.now()): Promise<ClaimedSyncOperation | null> {
  return withStorageLock(async () => {
    let state = await readState();
    let outbox = [...state.outbox];
    let removedStaleOperation = false;

    while (true) {
      const index = outbox.findIndex((operation) => (
        operation.status === "pending"
        && !state.conflicts.some((conflict) => conflict.packId === operation.packId)
        && (!operation.nextAttemptAt || Date.parse(operation.nextAttemptAt) <= now)
      ));
      if (index < 0) {
        if (removedStaleOperation) await writeState({ ...state, outbox });
        return null;
      }

      const operation = outbox[index];
      const pack = operation.action === "upsert"
        ? state.packs.find((item) => item.id === operation.packId) ?? null
        : null;
      const currentRevision = state.packRevisions[operation.packId];
      if (operation.action === "upsert" && (!pack || currentRevision !== operation.localRevision)) {
        outbox.splice(index, 1);
        removedStaleOperation = true;
        continue;
      }

      const claimed: SyncQueueOperation = {
        ...operation,
        status: "inflight",
        attempts: operation.attempts + 1,
        nextAttemptAt: null,
      };
      outbox[index] = claimed;
      state = { ...state, outbox };
      await writeState(state);
      activeInflightIds.add(claimed.opId);
      return { operation: { ...claimed }, pack };
    }
  });
}

export async function acknowledgeSyncOperation(opId: string, serverRevision?: number): Promise<boolean> {
  return withStorageLock(async () => {
    const state = await readState();
    const operation = state.outbox.find((item) => item.opId === opId);
    activeInflightIds.delete(opId);
    if (!operation) return false;
    const serverRevisions = { ...state.serverRevisions };
    if (typeof serverRevision === "number" && Number.isFinite(serverRevision)) {
      serverRevisions[operation.packId] = serverRevision;
    }
    await writeState({
      ...state,
      serverRevisions,
      outbox: state.outbox.filter((item) => item.opId !== opId),
    });
    return true;
  });
}

export async function retrySyncOperation(opId: string, retryAfterMs?: number): Promise<SyncQueueOperation | null> {
  return withStorageLock(async () => {
    const state = await readState();
    const index = state.outbox.findIndex((operation) => operation.opId === opId);
    if (index < 0 || state.outbox[index].status !== "inflight") return null;

    const current = state.outbox[index];
    const exponentialDelay = Math.min(
      MAX_RETRY_DELAY_MS,
      1000 * 2 ** Math.min(Math.max(current.attempts - 1, 0), 10),
    );
    const delay = typeof retryAfterMs === "number" && Number.isFinite(retryAfterMs) && retryAfterMs >= 0
      ? Math.min(retryAfterMs, MAX_RETRY_DELAY_MS)
      : exponentialDelay;
    const updated: SyncQueueOperation = {
      ...current,
      status: "pending",
      nextAttemptAt: new Date(Date.now() + delay).toISOString(),
    };
    const outbox = [...state.outbox];
    outbox[index] = updated;
    await writeState({ ...state, outbox });
    activeInflightIds.delete(opId);
    return { ...updated };
  });
}

export async function blockSyncOperation(opId: string, errorCode: string): Promise<boolean> {
  return withStorageLock(async () => {
    const state = await readState();
    const outbox = state.outbox.map((operation) => operation.opId === opId
      ? { ...operation, status: "blocked" as const, errorCode, nextAttemptAt: null }
      : operation);
    activeInflightIds.delete(opId);
    if (!outbox.some((operation) => operation.opId === opId)) return false;
    await writeState({ ...state, outbox });
    return true;
  });
}

export async function markSyncConflict(
  opId: string,
  conflict: { serverRevision: number; serverUpdatedAt: string; remotePack: SavedActivityPack | null; remoteDeleted?: boolean },
): Promise<SyncConflict | null> {
  return withStorageLock(async () => {
    const state = await readState();
    const operation = state.outbox.find((item) => item.opId === opId);
    activeInflightIds.delete(opId);
    if (!operation) return null;
    const next = recordConflictInState(
      state,
      operation,
      conflict.serverRevision,
      conflict.serverUpdatedAt,
      conflict.remotePack,
      conflict.remoteDeleted ?? false,
    );
    await writeState(next);
    return next.conflicts.find((item) => item.packId === operation.packId) ?? null;
  });
}

export async function applyRemoteSyncChanges(
  changes: RemoteSyncChange[],
  nextCursor: string | null,
): Promise<{ applied: number; conflicts: number }> {
  return withStorageLock(async () => {
    let state = await readState();
    let packs = [...state.packs];
    let outbox = [...state.outbox];
    let conflicts = [...state.conflicts];
    const serverRevisions = { ...state.serverRevisions };
    let applied = 0;

    for (const change of changes) {
      if (!change.packId || !Number.isFinite(change.serverRevision)
        || (change.action !== "upsert" && change.action !== "delete")) {
        throw new Error("Invalid remote sync change");
      }
      const localOperations = outbox.filter((operation) => operation.packId === change.packId);
      const localPack = packs.find((pack) => pack.id === change.packId) ?? null;
      const localRevision = state.packRevisions[change.packId] ?? 0;
      const hasUnresolvedLocalOperation = localOperations.length > 0;
      const hasUnversionedLocalPack = Boolean(localPack) && serverRevisions[change.packId] === undefined;

      if (hasUnresolvedLocalOperation || hasUnversionedLocalPack) {
        let operation = localOperations.find((item) => item.status !== "conflict" && item.status !== "blocked");
        if (!operation && localPack) {
          const temporaryState = enqueueDesiredState({ ...state, packs, outbox, serverRevisions }, change.packId, "upsert", null);
          state = temporaryState;
          outbox = [...temporaryState.outbox];
          operation = outbox.find((item) => item.packId === change.packId && item.status === "pending");
        }
        if (operation) {
          const candidateState = recordConflictInState(
            { ...state, packs, outbox, conflicts, serverRevisions },
            operation,
            change.serverRevision,
            change.serverUpdatedAt,
            change.action === "upsert" ? change.payload ?? null : null,
            change.action === "delete",
          );
          outbox = candidateState.outbox;
          conflicts = candidateState.conflicts;
        } else {
          // A blocked operation remains local and is not silently replaced by remote data.
          serverRevisions[change.packId] = change.serverRevision;
        }
        continue;
      }

      if (change.action === "upsert") {
        if (!change.payload) throw new Error("An upsert change must include a payload");
        const remotePack = { ...change.payload, id: change.packId };
        packs = [remotePack, ...packs.filter((pack) => pack.id !== change.packId)].slice(0, MAX_SAVED_PACKS);
      } else {
        packs = packs.filter((pack) => pack.id !== change.packId);
      }
      serverRevisions[change.packId] = change.serverRevision;
      applied += 1;
    }

    state = {
      ...state,
      packs,
      outbox,
      conflicts,
      serverRevisions,
      syncCursor: nextCursor,
    };
    await writeState(state);
    return { applied, conflicts: conflicts.length };
  });
}

export async function resolveSyncConflict(
  conflictId: string,
  resolution: ConflictResolution,
): Promise<{ resolved: boolean; newPackId?: string }> {
  return withStorageLock(async () => {
    const state = await readState();
    const conflict = state.conflicts.find((item) => item.conflictId === conflictId || item.opId === conflictId);
    if (!conflict) return { resolved: false };

    const localPack = state.packs.find((pack) => pack.id === conflict.packId) ?? null;
    let packs = state.packs.filter((pack) => pack.id !== conflict.packId);
    let outbox = state.outbox.filter((operation) => operation.packId !== conflict.packId);
    let serverRevisions = { ...state.serverRevisions, [conflict.packId]: conflict.serverRevision };
    let nextState: LocalLearningState = {
      ...state,
      packs,
      outbox,
      serverRevisions,
      conflicts: state.conflicts.filter((item) => item.conflictId !== conflict.conflictId),
    };

    if (resolution === "keep-server") {
      if (!conflict.remoteDeleted && !conflict.remotePack) {
        throw new Error("The server conflict version is not available");
      }
      if (conflict.remotePack) packs = [conflict.remotePack, ...packs].slice(0, MAX_SAVED_PACKS);
      nextState = { ...nextState, packs };
    } else if (resolution === "keep-local") {
      if (localPack) packs = [localPack, ...packs].slice(0, MAX_SAVED_PACKS);
      nextState = { ...nextState, packs };
      nextState = enqueueDesiredState(
        nextState,
        conflict.packId,
        localPack ? "upsert" : "delete",
        conflict.serverRevision,
      );
    } else {
      if (!localPack) throw new Error("Cannot keep both versions when the local pack was deleted");
      if (!conflict.remotePack) throw new Error("Cannot keep both versions without a server pack");
      packs = [conflict.remotePack, ...packs].slice(0, MAX_SAVED_PACKS);
      const newPackId = `pack-${createId()}`;
      const localCopy = { ...localPack, id: newPackId, createdAt: new Date().toISOString() };
      packs = [localCopy, ...packs].slice(0, MAX_SAVED_PACKS);
      nextState = { ...nextState, packs };
      nextState = enqueueDesiredState(nextState, newPackId, "upsert", null);
      serverRevisions = { ...nextState.serverRevisions, [conflict.packId]: conflict.serverRevision };
      nextState = { ...nextState, serverRevisions };
      await writeState(nextState);
      return { resolved: true, newPackId };
    }

    await writeState(nextState);
    return { resolved: true };
  });
}
