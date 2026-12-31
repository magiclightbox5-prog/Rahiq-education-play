import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { ALL_GAME_IDS, LEVELS, LEVEL_GAMES, EMPTY_PROGRESS, activeTutaStars, canTakeLevelExam, recordPlayResult, starsFor, levelCompletion } from '../shared/play-games';
describe('Tuta and home navigation separation', () => {
  it('excludes dinosaur puzzle from all Tuta levels while retaining the family game', () => {
    expect(ALL_GAME_IDS).not.toContain('dino-puzzle');
    for (const level of LEVELS) expect(LEVEL_GAMES[level]).not.toContain('dino-puzzle');
    expect(readFileSync(new URL('../components/kids-challenges.tsx', import.meta.url), 'utf8')).toContain("['dino','ركّب الديناصورات'");
  });
  it('renders the hologram list only on the home screen', () => {
    expect(readFileSync(new URL('../app/(tabs)/index.tsx', import.meta.url), 'utf8')).toContain('<HologramGames />');
    expect(readFileSync(new URL('../app/(tabs)/play.tsx', import.meta.url), 'utf8')).not.toContain('HologramGames');
  });
  it('preserves earned dinosaur stars and historical exam eligibility without inflating the active path', () => {
    let p = recordPlayResult(EMPTY_PROGRESS, 'dino-puzzle', 1, 10, 10, 10, 5, 'gold');
    for (const id of ALL_GAME_IDS.slice(0,14)) p = recordPlayResult(p, id, 1, 10, 10, 10, 5);
    expect(starsFor(p,'dino-puzzle',1)).toBe(5);
    expect(p.totalStars).toBe(75);
    expect(activeTutaStars(p)).toBe(70);
    expect(levelCompletion(p,1).maxStars).toBe(120);
    expect(canTakeLevelExam(p,1)).toBe(true);
  });
});
