import { describe, expect, it } from 'vitest';
import {
  DINO_TOTAL, DINO_WIN_PATTERN, dinoScoreRatio, dinoStarsFor, EMPTY_PROGRESS, isDinoWin, recordPlayResult,
} from '../shared/play-games';

describe('dino puzzle embed (kept as-is)', () => {
  it('maps placed dinosaurs (0..8) to Tuta stars', () => {
    expect(DINO_TOTAL).toBe(8);
    expect(dinoStarsFor(0)).toBe(0);
    expect(dinoStarsFor(1)).toBe(1);
    expect(dinoStarsFor(5)).toBe(1);
    expect(dinoStarsFor(6)).toBe(2);
    expect(dinoStarsFor(7)).toBe(2);
    expect(dinoStarsFor(8)).toBe(3);
  });

  it('reports a ratio that recordPlayResult turns into the same stars', () => {
    for (const score of [0, 1, 4, 6, 8]) {
      const p = recordPlayResult({ ...EMPTY_PROGRESS }, 'dino-puzzle', 1, dinoScoreRatio(score) * 8, 8, 30);
      expect(p.stars['dino-puzzle-1'] ?? 0).toBe(dinoStarsFor(score));
    }
  });

  it('clamps out-of-range scores', () => {
    expect(dinoScoreRatio(-3)).toBe(0);
    expect(dinoScoreRatio(99)).toBe(1);
    expect(dinoStarsFor(99)).toBe(3);
  });

  it('detects real Arabic and Spanish win messages at 8/8 without false positives', () => {
    expect(DINO_WIN_PATTERN).toBeInstanceOf(RegExp);
    expect(isDinoWin('🏆 فزت! ركّبت كل الديناصورات!', 8)).toBe(true);
    expect(isDinoWin('🏆 ¡Ganaste! ¡Todos los dinosaurios completos!', 8)).toBe(true);
    expect(isDinoWin('أحسنت! 🎉', 8)).toBe(true);
    expect(isDinoWin('🏆 فزت! ركّبت كل الديناصورات!', 7)).toBe(false);
    expect(isDinoWin('⏰ انتهى الوقت! حاول من جديد 💪', 8)).toBe(false);
    expect(isDinoWin('🏆 فزت! ركّبت كل الديناصورات!', Number.NaN)).toBe(false);
    expect(isDinoWin('أحسنت! 🎉', 3)).toBe(false);
  });
});
