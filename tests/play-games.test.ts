import { describe, expect, it } from 'vitest';
import {
  advanceDot, COLOR_ROUNDS, SHAPE_ROUNDS, DOT_ROUNDS, PALETTE, SHAPES,
  ALL_GAME_IDS, EMPTY_PROGRESS, EXAM_QUESTIONS_COUNT, EXERCISES_PER_GAME, EXERCISES_PER_STAR,
  EXERCISE_TIME_SEC, GAMES_PER_LEVEL, LEVEL_MAX_STARS, LEVEL_NAMES, LEVEL_PASS_STARS,
  LEVEL_TIME_SEC, LEVELS, MAX_HEARTS, MAX_STARS_PER_GAME,
  TOTAL_GAMES_COUNT, TOTAL_STARS_POSSIBLE,
  canTakeLevelExam, exerciseStarsForSpeed, gameStarsForSpeed, generateLevelExam,
  getExerciseTimeSec, getTutaOutfitForGame, isDifficultyUnlocked, isDinoWrong, levelCompletion,
  loseHeart, nextStarCountAfterRound, recordExamPassed, recordPlayResult, roundsFor,
} from '../shared/play-games';

describe('local child games', () => {
  it('provides exactly one valid answer per matching round', () => {
    for (const [rounds, length] of [[COLOR_ROUNDS, PALETTE.length], [SHAPE_ROUNDS, SHAPES.length]] as const) {
      for (const { target, options } of rounds) {
        expect(new Set(options).size).toBe(options.length);
        expect(options.filter(option => option === target)).toHaveLength(1);
        expect(options.every(option => option >= 0 && option < length)).toBe(true);
      }
    }
  });
  it('only advances dots in order and stops when completed', () => {
    for (const round of DOT_ROUNDS) {
      let progress = 0;
      expect(advanceDot(progress, 1, round.points.length)).toBe(0);
      for (let i = 0; i < round.points.length; i++) {
        progress = advanceDot(progress, i, round.points.length);
        expect(progress).toBe(i + 1);
        expect(advanceDot(progress, i, round.points.length)).toBe(progress);
      }
      expect(advanceDot(progress, progress, round.points.length)).toBe(progress);
    }
  });
});

describe('Duolingo-style 5 levels x 24 games x 5 stars (progressive exercises/star) x level timers', () => {
  it('orders the 5 levels exactly as requested with 14/13/12/11/9s timers and 5 stars per game', () => {
    expect(LEVELS).toEqual([1, 2, 3, 4, 5]);
    expect(LEVEL_NAMES).toEqual({
      1: 'المبتدئ',
      2: 'الماهر',
      3: 'المتوسط',
      4: 'البارع',
      5: 'الأكثر صعوبة',
    });
    expect(LEVEL_TIME_SEC).toEqual({ 1: 14, 2: 13, 3: 12, 4: 11, 5: 9 });
    expect(getExerciseTimeSec(1)).toBe(14);
    expect(getExerciseTimeSec(2)).toBe(13);
    expect(getExerciseTimeSec(3)).toBe(12);
    expect(getExerciseTimeSec(4)).toBe(11);
    expect(getExerciseTimeSec(5)).toBe(9);
    expect(ALL_GAME_IDS).toHaveLength(24);
    expect(new Set(ALL_GAME_IDS).size).toBe(24);
    expect(GAMES_PER_LEVEL).toBe(24);
    expect(TOTAL_GAMES_COUNT).toBe(120);
    expect(MAX_STARS_PER_GAME).toBe(5);
    expect(EXERCISES_PER_STAR).toBe(10);
    expect(EXERCISES_PER_GAME).toBe(10);
    expect(LEVEL_MAX_STARS).toBe(120); // 24 x 5
    expect(LEVEL_PASS_STARS).toBe(72); // 60% of 120
    expect(TOTAL_STARS_POSSIBLE).toBe(600); // 5 x 120
    expect(EXERCISE_TIME_SEC).toBe(14);
    expect(MAX_HEARTS).toBe(5);
    for (const l of LEVELS) {
      for (const gid of ALL_GAME_IDS) {
        expect(roundsFor(gid, l)).toBe(10);
      }
    }
  });

  it('awards +1 star per completed 10-exercise round up to 5 stars', () => {
    expect(nextStarCountAfterRound(0, 5)).toBe(1);
    expect(nextStarCountAfterRound(1, 3)).toBe(2);
    expect(nextStarCountAfterRound(4, 1)).toBe(5);
    expect(nextStarCountAfterRound(5, 5)).toBe(5);
    expect(nextStarCountAfterRound(2, 0)).toBe(2); // 0 hearts -> no star gained
  });

  it('scales speed-based praise ratings proportionally to the level timer budget', () => {
    expect(exerciseStarsForSpeed(3.0, 10)).toBe(3);
    expect(exerciseStarsForSpeed(6.0, 10)).toBe(2);
    expect(exerciseStarsForSpeed(9.0, 10)).toBe(1);
    expect(exerciseStarsForSpeed(2.5, 6)).toBe(3);
    expect(exerciseStarsForSpeed(4.0, 6)).toBe(2);
    expect(exerciseStarsForSpeed(5.5, 6)).toBe(1);
    expect(gameStarsForSpeed(4.0, 5, 10)).toBe(3);
    expect(gameStarsForSpeed(6.5, 4, 10)).toBe(2);
    expect(gameStarsForSpeed(8.5, 2, 10)).toBe(1);
    expect(gameStarsForSpeed(1.0, 0, 6)).toBe(0);
  });

  it('opens the exam immediately and unlocks next level only after passing', () => {
    let p = { ...EMPTY_PROGRESS };
    expect(isDifficultyUnlocked(p, 1)).toBe(true);
    expect(isDifficultyUnlocked(p, 2)).toBe(false);
    expect(canTakeLevelExam(p, 1)).toBe(true);

    // Earn 70 stars (14 games x 5 stars) -> still below 60% (72)
    for (const gid of ALL_GAME_IDS.slice(0, 14)) {
      p = recordPlayResult(p, gid, 1, 10, 10, 30, 5);
    }
    expect(levelCompletion(p, 1).stars).toBe(70);
    expect(canTakeLevelExam(p, 1)).toBe(true);
    expect(isDifficultyUnlocked(p, 2)).toBe(false);

    // Earn 2 more stars -> 72/120 (60%) unlocks exam, NOT level 2 yet
    p = recordPlayResult(p, ALL_GAME_IDS[14], 1, 10, 10, 30, 2);
    expect(levelCompletion(p, 1).stars).toBe(72);
    expect(canTakeLevelExam(p, 1)).toBe(true);
    expect(isDifficultyUnlocked(p, 2)).toBe(false);

    // Pass exam -> level 2 unlocks!
    p = recordExamPassed(p, 1);
    expect(isDifficultyUnlocked(p, 2)).toBe(true);
    expect(isDifficultyUnlocked(p, 3)).toBe(false);
  });

  it('generates a 10-question mixed exam and assigns themed outfits per category', () => {
    const exam = generateLevelExam(3);
    expect(exam).toHaveLength(EXAM_QUESTIONS_COUNT);
    for (const q of exam) {
      expect(q.options.filter(o => o.correct)).toHaveLength(1);
    }
    expect(getTutaOutfitForGame('colors')).toBe('colors');
    expect(getTutaOutfitForGame('letters')).toBe('letters');
    expect(getTutaOutfitForGame('dino-puzzle')).toBe('dino-puzzle');
    expect(getTutaOutfitForGame('shadow-match')).toBe('shadow-match');
    expect(getTutaOutfitForGame('speed-match')).toBe('speed-match');
    expect(getTutaOutfitForGame('pattern-complete')).toBe('pattern-complete');
    expect(getTutaOutfitForGame('exam')).toBe('champion');
  });

  it('clamps hearts and detects dino mistakes', () => {
    expect(loseHeart(5)).toBe(4);
    expect(loseHeart(0)).toBe(0);
    expect(isDinoWrong('ليس هذا لونه.. حاول مجدداً')).toBe(true);
    expect(isDinoWrong('أحسنت! 🎉')).toBe(false);
  });
});
