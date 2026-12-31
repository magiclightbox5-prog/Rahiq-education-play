import { describe, expect, it } from 'vitest';
import {
  EMPTY_PROGRESS, mergePlayProgress, recordPlayResult, type PlayProgress,
} from '../shared/play-games';

describe('mergePlayProgress (cloud sync merge)', () => {
  it('keeps the highest stars per game-level and recomputes totalStars', () => {
    let a = recordPlayResult({ ...EMPTY_PROGRESS }, 'letters', 1, 5, 5, 30); // 3 stars
    a = recordPlayResult(a, 'math', 2, 4, 8, 40); // 1 star (ratio 0.5)
    let b = recordPlayResult({ ...EMPTY_PROGRESS }, 'letters', 1, 3, 5, 30); // 2 stars
    b = recordPlayResult(b, 'math', 2, 8, 8, 40); // 3 stars

    const merged = mergePlayProgress(a, b);
    expect(merged.stars['letters-1']).toBe(3);
    expect(merged.stars['math-2']).toBe(3);
    expect(merged.totalStars).toBe(6);
  });

  it('is idempotent: merging a progress with itself changes nothing', () => {
    const p = recordPlayResult({ ...EMPTY_PROGRESS }, 'memory', 3, 9, 10, 60);
    expect(mergePlayProgress(p, p)).toEqual(p);
  });

  it('unions completed games and de-duplicates sessions', () => {
    const a: PlayProgress = {
      ...EMPTY_PROGRESS,
      completed: ['colors'],
      sessions: [{
        date: '2026-12-25', gameId: 'colors', level: 1, score: 4, total: 4, stars: 3, durationSec: 20, timestamp: 1000,
      }],
    };
    const b: PlayProgress = {
      ...EMPTY_PROGRESS,
      completed: ['shapes'],
      sessions: [
        a.sessions[0],
        {
          date: '2026-12-25', gameId: 'shapes', level: 1, score: 3, total: 4, stars: 2, durationSec: 25, timestamp: 2000,
        },
      ],
    };
    const merged = mergePlayProgress(a, b);
    expect(merged.completed.sort()).toEqual(['colors', 'shapes']);
    expect(merged.sessions).toHaveLength(2);
    expect(merged.sessions[0].timestamp).toBe(1000);
    expect(merged.sessions[1].timestamp).toBe(2000);
  });

  it('never drifts: totalStars always equals the sum of stars', () => {
    const wrong: PlayProgress = { ...EMPTY_PROGRESS, stars: { 'numbers-1': 2 }, completed: [], examPassed: {}, totalStars: 999, sessions: [] };
    const merged = mergePlayProgress(wrong, { ...EMPTY_PROGRESS });
    expect(merged.totalStars).toBe(2);
  });

  it('preserves up to 5 stars per game-level and clamps values above 5', () => {
    const a: PlayProgress = { ...EMPTY_PROGRESS, stars: { 'colors-1': 5, 'shapes-2': 7 }, completed: [], examPassed: {}, totalStars: 12, sessions: [] };
    const b: PlayProgress = { ...EMPTY_PROGRESS, stars: { 'colors-1': 3 }, completed: [], examPassed: {}, totalStars: 3, sessions: [] };
    const merged = mergePlayProgress(a, b);
    expect(merged.stars['colors-1']).toBe(5);
    expect(merged.stars['shapes-2']).toBe(5);
    expect(merged.totalStars).toBe(10);
  });
});
