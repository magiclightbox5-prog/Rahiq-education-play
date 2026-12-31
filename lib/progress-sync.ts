import type { GameSessionInput } from './supabase-progress';
import type { PlayProgress } from '../shared/play-games';

export type ResultUpload = Omit<GameSessionInput, 'childId'>;
export type SyncResult = 'synced' | 'local-only' | 'local-failed';
export type ProgressSyncDependencies = {
  saveLocal: (progress: PlayProgress) => Promise<void>;
  getChildId: () => Promise<string | null>;
  upload: (input: GameSessionInput) => Promise<'saved' | 'skipped'>;
};

/** Always attempts local persistence first; a remote outage never rejects or blocks the game flow. */
export async function saveProgressThenUpload(progress: PlayProgress, result: ResultUpload, dependencies: ProgressSyncDependencies): Promise<SyncResult> {
  try { await dependencies.saveLocal(progress); } catch { return 'local-failed'; }
  try {
    const childId = await dependencies.getChildId();
    if (!childId) return 'local-only';
    return (await dependencies.upload({ ...result, childId })) === 'saved' ? 'synced' : 'local-only';
  } catch {
    return 'local-only';
  }
}
