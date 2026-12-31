import {describe,it,expect} from 'vitest';
import {SOCIAL_GAMES,socialOptions} from '../shared/social-games';
import {LEVELS,exercisesForLevel,getExerciseTimeSec} from '../shared/play-games';
import {FAMILY_HEROES,familyHeroFor} from '../shared/family-heroes';
describe('integrated social competition',()=>{
 it('produces a unique correct answer at every step in all five levels',()=>{
  for(const game of SOCIAL_GAMES)for(const level of LEVELS)for(const step of game.steps){
   for(const sample of [()=>0,()=>.9,Math.random]){
    const o=socialOptions(game,step.id,level,sample);
    expect(o.filter(v=>v.correct).map(v=>v.step.id)).toEqual([step.id]);
    expect(new Set(o.map(v=>v.key)).size).toBe(o.length);
    expect(new Set(o.map(v=>v.step.ar)).size).toBe(o.length);
    expect(new Set(o.map(v=>v.step.en)).size).toBe(o.length);
    expect(o.length).toBe(level+2);
   }
  }
 });
 it('shares the progressive exercise counts and timers',()=>{
  expect(LEVELS.map(exercisesForLevel)).toEqual([10,10,10,10,10]);
  expect(LEVELS.map(getExerciseTimeSec)).toEqual([14,13,12,11,9]);
 });
 it('rotates all five unmodified family heroes across each story or honors a chosen hero',()=>{
  for(const game of SOCIAL_GAMES){
   const heroes=new Set(Array.from({length:10},(_,i)=>familyHeroFor('social:'+game.id,i,'team')));
   expect(heroes).toEqual(new Set(FAMILY_HEROES.map(h=>h.id)));
   expect(familyHeroFor('social:'+game.id,9,'mother')).toBe('mother');
  }
 });
});
