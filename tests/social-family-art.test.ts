import {describe,it,expect} from 'vitest';
import {existsSync} from 'node:fs';
import atlases from '../shared/social-family-atlases.json';
import {SOCIAL_GAMES} from '../shared/social-games';
import {SOCIAL_STORY_HEROES,socialStoryHero} from '../shared/social-family-heroes';
import {FAMILY_HEROES} from '../shared/family-heroes';
describe('Rahiq family illustrated stories',()=>{
 it('has a dedicated family illustration for every original story and all of its steps',()=>{
  expect(Object.keys(atlases).sort()).toEqual(SOCIAL_GAMES.map(g=>g.id).sort());
  for(const g of SOCIAL_GAMES){
   const a=atlases[g.id as keyof typeof atlases];
   expect(existsSync('assets/social-family/'+g.id+'.webp')).toBe(true);
   expect(a.crops.length).toBe(g.steps.length);
   for(const [x,y,w,h] of a.crops){
    expect(x).toBeGreaterThanOrEqual(0);expect(y).toBeGreaterThanOrEqual(0);
    expect(w).toBeGreaterThan(0);expect(h).toBeGreaterThan(0);
    expect(x+w).toBeLessThanOrEqual(a.width);expect(y+h).toBeLessThanOrEqual(a.height);
   }
  }
 });
 it('uses all five heroes and keeps the same lead through each story',()=>{
  expect(new Set(Object.values(SOCIAL_STORY_HEROES))).toEqual(new Set(FAMILY_HEROES.map(h=>h.id)));
  for(const g of SOCIAL_GAMES){
   expect(SOCIAL_STORY_HEROES[g.id]).toBeDefined();
   expect(socialStoryHero(g.id)).toBe(SOCIAL_STORY_HEROES[g.id]);
  }
 });
});
