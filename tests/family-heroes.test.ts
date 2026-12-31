import {describe,it,expect} from 'vitest';
import {FAMILY_HEROES,familyHeroFor} from '../shared/family-heroes';
describe('Rahiq family heroes',()=>{
 it('rotates through all five original heroes in ten exercises for each family game',()=>{
  for(const game of ['jobs','dino','animals','colorbynum']){
   const turnIds=Array.from({length:10},(_,n)=>familyHeroFor(game,n,'team'));
   expect(new Set(turnIds)).toEqual(new Set(FAMILY_HEROES.map(h=>h.id)));
   for(let n=0;n<10;n+=2)expect(turnIds[n]).toBe(turnIds[n+1]);
  }
 });
 it('respects the family hero chosen by the child',()=>{
  for(const hero of FAMILY_HEROES)for(let n=0;n<10;n++)expect(familyHeroFor('jobs',n,hero.id)).toBe(hero.id);
 });
 it('keeps the portrait viewports within the unchanged image bounds',()=>{
  FAMILY_HEROES.forEach(({cx,cy,box})=>{expect(cx-box/2).toBeGreaterThanOrEqual(0);expect(cy-box/2).toBeGreaterThanOrEqual(0);expect(cx+box/2).toBeLessThanOrEqual(1536);expect(cy+box/2).toBeLessThanOrEqual(2048);});
 });
});
