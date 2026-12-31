import { describe, expect, it, vi } from 'vitest';
import { EMPTY_PROGRESS } from '../shared/play-games';
import { saveProgressThenUpload, type ProgressSyncDependencies } from '../lib/progress-sync';

const result = { gameId: 'colors' as const, level: 1 as const, score: 8, stars: 2 };
function dependencies(calls: string[], overrides: Partial<ProgressSyncDependencies> = {}) {
  const deps: ProgressSyncDependencies = {
    saveLocal: vi.fn(async () => { calls.push('local'); }),
    getChildId: vi.fn(async () => { calls.push('child'); return 'child-123'; }),
    upload: vi.fn(async () => { calls.push('cloud'); return 'saved' as const; }),
    ...overrides,
  };
  return deps;
}

describe('local-first game result synchronization', () => {
  it('writes local progress before uploading to the selected child profile', async () => {
    const calls: string[] = [];
    const deps = dependencies(calls);
    const outcome = await saveProgressThenUpload(EMPTY_PROGRESS, result, deps);
    expect(outcome).toBe('synced');
    expect(calls).toEqual(['local', 'child', 'cloud']);
    expect(deps.upload).toHaveBeenCalledWith({ ...result, childId: 'child-123' });
  });

  it('keeps the local result when there is no selected child or parental consent', async () => {
    const calls: string[] = [];
    const deps = dependencies(calls, { getChildId: vi.fn(async () => { calls.push('child'); return null; }) });
    expect(await saveProgressThenUpload(EMPTY_PROGRESS, result, deps)).toBe('local-only');
    expect(calls).toEqual(['local', 'child']);
    expect(deps.upload).not.toHaveBeenCalled();
  });

  it('does not lose local progress or reject when a cloud upload fails', async () => {
    const calls: string[] = [];
    const deps = dependencies(calls, { upload: vi.fn(async () => { calls.push('cloud'); throw new Error('offline'); }) });
    await expect(saveProgressThenUpload(EMPTY_PROGRESS, result, deps)).resolves.toBe('local-only');
    expect(calls).toEqual(['local', 'child', 'cloud']);
  });

  it('never uploads if local persistence itself fails', async () => {
    const calls: string[] = [];
    const deps = dependencies(calls, { saveLocal: vi.fn(async () => { calls.push('local'); throw new Error('storage full'); }) });
    expect(await saveProgressThenUpload(EMPTY_PROGRESS, result, deps)).toBe('local-failed');
    expect(calls).toEqual(['local']);
    expect(deps.upload).not.toHaveBeenCalled();
  });
});
