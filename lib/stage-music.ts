// Pure, framework-free stage music router.
// No expo/RN imports here so it can be unit-tested with a fake player factory.
// lib/game-sounds.ts wires the real expo-audio players into this router.

export type StageTrackId = 'calm' | 'stage1' | 'stage2' | 'stage3';

export interface StageTrack {
  id: StageTrackId;
  volume: number;
}

export const STAGE_TRACKS: Record<StageTrackId, StageTrack> = {
  calm: { id: 'calm', volume: 0.22 },
  stage1: { id: 'stage1', volume: 0.2 },
  stage2: { id: 'stage2', volume: 0.22 },
  stage3: { id: 'stage3', volume: 0.26 },
};

const SPEED_GAMES = new Set(['speed-match', 'fast-count']);
const MEMORY_GAMES = new Set(['memory', 'memory-sequence', 'whats-missing']);

export type StageLevel = 1 | 2 | 3 | 4 | 5;

/** Deterministic stage -> track mapping (same game+level always yields the same track). */
export function resolveStageTrack(gameId: string | null | undefined, level: StageLevel | null | undefined): StageTrack {
  if (!gameId) return STAGE_TRACKS.calm;
  if (SPEED_GAMES.has(gameId)) return STAGE_TRACKS.stage3;
  if (MEMORY_GAMES.has(gameId)) return level === 1 ? STAGE_TRACKS.stage2 : STAGE_TRACKS.stage3;
  if (level && level >= 3) return STAGE_TRACKS.stage3;
  if (level === 2) return STAGE_TRACKS.stage2;
  if (level === 1) return STAGE_TRACKS.stage1;
  return STAGE_TRACKS.calm;
}

export interface MusicPlayerLike {
  loop: boolean;
  volume: number;
  play(): void;
  pause(): void;
}

export interface RouterStats {
  created: number;
  plays: number;
  switches: number;
  reused: number;
}

export interface StageMusicRouterOptions {
  duckVolume?: number;
  maxCached?: number;
}

/**
 * Keeps one player per track id and reuses it across stage changes.
 * Switching to the track already playing is a no-op (no restart, no new player).
 */
export class StageMusicRouter {
  private readonly create: (id: StageTrackId) => MusicPlayerLike;
  private readonly duckVolume: number;
  private readonly maxCached: number;
  private readonly players = new Map<StageTrackId, MusicPlayerLike>();
  private current: StageTrack | null = null;
  private ducked = false;
  private stats: RouterStats = { created: 0, plays: 0, switches: 0, reused: 0 };

  constructor(create: (id: StageTrackId) => MusicPlayerLike, options: StageMusicRouterOptions = {}) {
    this.create = create;
    this.duckVolume = options.duckVolume ?? 0.07;
    this.maxCached = Math.max(1, options.maxCached ?? 4);
  }

  private playerFor(id: StageTrackId): MusicPlayerLike {
    const existing = this.players.get(id);
    if (existing) {
      this.stats.reused += 1;
      return existing;
    }
    const player = this.create(id);
    player.loop = true;
    this.players.set(id, player);
    this.stats.created += 1;
    this.evictIfNeeded(id);
    return player;
  }

  /** Bound memory: drop players that are neither current nor the incoming track. */
  private evictIfNeeded(incoming: StageTrackId): void {
    while (this.players.size > this.maxCached) {
      const victim = [...this.players.keys()].find(
        (id) => id !== incoming && id !== this.current?.id,
      );
      if (!victim) break;
      const player = this.players.get(victim);
      this.players.delete(victim);
      try { player?.pause(); } catch {}
    }
  }

  /** Switch to a track (or null to stop). Returns the track actually playing. */
  switchTo(track: StageTrack | null): StageTrack | null {
    if (track === null) {
      this.stop();
      return null;
    }
    if (this.current?.id === track.id) {
      this.current = track;
      this.applyVolume();
      return this.current;
    }
    const previous = this.current;
    const player = this.playerFor(track.id);
    if (previous) {
      try { this.players.get(previous.id)?.pause(); } catch {}
    }
    player.volume = this.ducked ? this.duckVolume : track.volume;
    try { player.play(); } catch {}
    this.stats.plays += 1;
    this.stats.switches += 1;
    this.current = track;
    return this.current;
  }

  /** Convenience: switch by game + level. */
  switchToStage(gameId: string | null | undefined, level: StageLevel | null | undefined): StageTrack {
    const track = resolveStageTrack(gameId, level);
    this.switchTo(track);
    return track;
  }

  stop(): void {
    if (this.current) {
      try { this.players.get(this.current.id)?.pause(); } catch {}
    }
    this.current = null;
  }

  duck(on: boolean): void {
    this.ducked = on;
    this.applyVolume();
  }

  private applyVolume(): void {
    if (!this.current) return;
    const player = this.players.get(this.current.id);
    if (!player) return;
    player.volume = this.ducked ? this.duckVolume : this.current.volume;
  }

  getCurrent(): StageTrack | null {
    return this.current;
  }

  getStats(): RouterStats {
    return { ...this.stats };
  }

  cachedCount(): number {
    return this.players.size;
  }

  dispose(): void {
    this.players.forEach((player) => { try { player.pause(); } catch {} });
    this.players.clear();
    this.current = null;
  }
}
