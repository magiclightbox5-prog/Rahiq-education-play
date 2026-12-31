import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  StageMusicRouter, STAGE_TRACKS, resolveStageTrack,
  type MusicPlayerLike, type StageTrackId,
} from '../lib/stage-music';

interface FakePlayer extends MusicPlayerLike {
  id: StageTrackId;
  playCount: number;
  pauseCount: number;
  playing: boolean;
  volumes: number[];
}

function makeFactory() {
  const created: FakePlayer[] = [];
  const create = vi.fn((id: StageTrackId): FakePlayer => {
    const state = { v: 0 };
    const player = {
      id, loop: false, playing: false, playCount: 0, pauseCount: 0, volumes: [] as number[],
      play(this: FakePlayer) { this.playing = true; this.playCount += 1; },
      pause(this: FakePlayer) { this.playing = false; this.pauseCount += 1; },
      set volume(v: number) { (this as unknown as FakePlayer).volumes.push(v); state.v = v; },
      get volume() { return state.v; },
    } as unknown as FakePlayer;
    created.push(player);
    return player;
  });
  return { create, created };
}

const GAMES = [
  'colors', 'shapes', 'dots', 'letters', 'letter-word', 'numbers', 'counting',
  'animals', 'animal-sound', 'dino-puzzle', 'memory', 'memory-sequence',
  'whats-missing', 'odd-one', 'speed-match', 'fast-count', 'math', 'sequence',
];
const LEVELS = [1, 2, 3] as const;

describe('resolveStageTrack — stage mapping', () => {
  it('is deterministic for every game × level combination', () => {
    for (const gameId of GAMES) {
      for (const level of LEVELS) {
        const a = resolveStageTrack(gameId, level);
        const b = resolveStageTrack(gameId, level);
        expect(a.id).toBe(b.id);
        expect(STAGE_TRACKS[a.id]).toBeDefined();
        expect(a.volume).toBeGreaterThan(0);
      }
    }
  });

  it('gives speed games the fast track regardless of level', () => {
    for (const level of LEVELS) {
      expect(resolveStageTrack('speed-match', level).id).toBe('stage3');
      expect(resolveStageTrack('fast-count', level).id).toBe('stage3');
    }
  });

  it('raises intensity with the level for regular games', () => {
    expect(resolveStageTrack('letters', 1).id).toBe('stage1');
    expect(resolveStageTrack('letters', 2).id).toBe('stage2');
    expect(resolveStageTrack('letters', 3).id).toBe('stage3');
  });

  it('uses the memory track set for memory games', () => {
    expect(resolveStageTrack('memory', 1).id).toBe('stage2');
    expect(resolveStageTrack('memory-sequence', 3).id).toBe('stage3');
  });

  it('falls back to calm when there is no stage', () => {
    expect(resolveStageTrack(null, null).id).toBe('calm');
    expect(resolveStageTrack(undefined, 1).id).toBe('calm');
  });
});

describe('StageMusicRouter — switching performance', () => {
  let factory: ReturnType<typeof makeFactory>;
  let router: StageMusicRouter;

  beforeEach(() => {
    factory = makeFactory();
    router = new StageMusicRouter(factory.create, { duckVolume: 0.05, maxCached: 4 });
  });

  it('creates one player per track and reuses it across many stage switches', () => {
    const stages: Array<[string, 1 | 2 | 3]> = [
      ['letters', 1], ['letters', 2], ['letters', 3], ['letters', 1], ['letters', 3], ['letters', 2],
    ];
    for (const [gameId, level] of stages) router.switchToStage(gameId, level);

    expect(factory.create).toHaveBeenCalledTimes(3); // stage1 + stage2 + stage3 only
    expect(factory.created).toHaveLength(3);
    expect(router.getStats().reused).toBe(3); // second visit to each track reused a player
    expect(router.cachedCount()).toBeLessThanOrEqual(3);
  });

  it('does not restart the same track when re-selected', () => {
    router.switchToStage('math', 2);
    const player = factory.created[0];
    expect(player.playCount).toBe(1);

    router.switchToStage('math', 2);
    router.switchToStage('numbers', 2); // same track id, different game

    expect(player.playCount).toBe(1);
    expect(factory.create).toHaveBeenCalledTimes(1);
  });

  it('keeps memory bounded when cycling through every stage repeatedly', () => {
    const ids: StageTrackId[] = ['calm', 'stage1', 'stage2', 'stage3'];
    for (let i = 0; i < 200; i++) router.switchTo(STAGE_TRACKS[ids[i % ids.length]]);
    expect(router.cachedCount()).toBeLessThanOrEqual(4);
    expect(factory.create).toHaveBeenCalledTimes(4);
  });

  it('switches 500 stages quickly without creating extra players', () => {
    const started = Date.now();
    for (let i = 0; i < 500; i++) {
      const gameId = GAMES[i % GAMES.length];
      const level = LEVELS[i % LEVELS.length];
      router.switchToStage(gameId, level);
    }
    const elapsed = Date.now() - started;

    expect(factory.create.mock.calls.length).toBeLessThanOrEqual(4);
    expect(router.getStats().created).toBeLessThanOrEqual(4);
    expect(elapsed).toBeLessThan(150); // pure sync work; no I/O or player re-creation
  });

  it('pauses the previous player on every real switch (no overlapping music)', () => {
    router.switchTo(STAGE_TRACKS.stage1);
    router.switchTo(STAGE_TRACKS.stage2);
    const [first, second] = factory.created;

    expect(first.playing).toBe(false);
    expect(first.pauseCount).toBe(1);
    expect(second.playing).toBe(true);
  });

  it('ducks and restores volume on the current player only', () => {
    router.switchTo(STAGE_TRACKS.stage2);
    const player = factory.created[0];

    router.duck(true);
    expect(player.volume).toBe(0.05);
    router.duck(false);
    expect(player.volume).toBe(STAGE_TRACKS.stage2.volume);
  });

  it('applies ducking to a track started while ducked', () => {
    router.duck(true);
    router.switchTo(STAGE_TRACKS.stage3);
    expect(factory.created[0].volume).toBe(0.05);
    router.duck(false);
    expect(factory.created[0].volume).toBe(STAGE_TRACKS.stage3.volume);
  });

  it('stops playback and forgets the current track on stop()', () => {
    router.switchTo(STAGE_TRACKS.stage1);
    router.stop();
    expect(factory.created[0].playing).toBe(false);
    expect(router.getCurrent()).toBeNull();

    // switching to null is equivalent to stop and creates nothing
    router.switchTo(STAGE_TRACKS.stage1);
    router.switchTo(null);
    expect(factory.created[0].playing).toBe(false);
    expect(factory.create).toHaveBeenCalledTimes(1);
  });

  it('disposes every cached player without leaking', () => {
    router.switchToStage('letters', 1);
    router.switchToStage('letters', 2);
    router.dispose();
    expect(router.cachedCount()).toBe(0);
    expect(router.getCurrent()).toBeNull();
    expect(factory.created.every((p) => p.playing === false)).toBe(true);
  });

  it('evicts the oldest player when the cache limit is reached', () => {
    const limited = new StageMusicRouter(factory.create, { maxCached: 2 });
    limited.switchTo(STAGE_TRACKS.stage1);
    limited.switchTo(STAGE_TRACKS.stage2);
    limited.switchTo(STAGE_TRACKS.stage3);

    expect(limited.cachedCount()).toBeLessThanOrEqual(2);
    expect(factory.created[0].playing).toBe(false); // evicted + paused
    expect(limited.getCurrent()?.id).toBe('stage3');
  });
});
