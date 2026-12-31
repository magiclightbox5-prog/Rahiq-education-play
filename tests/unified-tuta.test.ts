import { describe,it,expect } from 'vitest';
import { ALL_GAME_IDS,EMPTY_PROGRESS,exercisesForLevel,LEVELS,recordPlayResult,starsFor,canTakeLevelExam,levelCompletion,recordExamPassed,isDifficultyUnlocked } from '../shared/play-games';
import { EMBEDDED_MODES,EMBEDDED_ONLY,modesFor } from '../shared/unified-tuta';
import { migrateTutaProgress } from '../shared/tuta-migration';
describe('one Tuta progression',()=>{
 it('contains 24 unique game cards and all 15 imported variants exactly once',()=>{
  expect(new Set(ALL_GAME_IDS).size).toBe(24);
  const modes=Object.values(EMBEDDED_MODES).flat();
  expect(modes.length).toBe(15);
  expect(new Set(modes).size).toBe(15);
  expect(EMBEDDED_ONLY.every(id=>ALL_GAME_IDS.includes(id)&&modesFor(id).length===1)).toBe(true);
  expect(LEVELS.map(exercisesForLevel)).toEqual([10,10,10,10,10]);
 });
 it('merges prior star records without double counting and retains exams',()=>{
  let p=recordPlayResult(EMPTY_PROGRESS,'colors',1,10,10,20,3,'silver');
  p=recordExamPassed(p,1);
  const legacy={ 'colors:1':{medals:['gold','bronze','gold','silver']},'puzzle:2':{medals:['gold']},'jobs:1':{medals:['gold','gold']} };
  const merged=migrateTutaProgress(p,legacy);
  expect(starsFor(merged,'colors',1)).toBe(4);
  expect(starsFor(merged,'picture-puzzle',2)).toBe(1);
  expect(merged.totalStars).toBe(5);
  expect(isDifficultyUnlocked(merged,2)).toBe(true);
  expect(migrateTutaProgress(merged,legacy)).toEqual(merged);
 });
 it('keeps old progress and permits early exam access',()=>{
   let p=EMPTY_PROGRESS;for(const g of ALL_GAME_IDS.slice(0,12))p=recordPlayResult(p,g,1,10,10,10,5);
   expect(canTakeLevelExam(p,1)).toBe(true);
   const migrated=migrateTutaProgress(p,{});
   expect(canTakeLevelExam(migrated,1)).toBe(true);
   expect(levelCompletion(migrated,1).stars).toBe(60);
 });
});
