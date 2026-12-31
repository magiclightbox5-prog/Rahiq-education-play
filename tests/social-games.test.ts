import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { SOCIAL_GAMES, firstWrong, placeStep, shuffledSteps, validCompleted } from '../shared/social-games';

describe('Social Rahiq story games', () => {
 it('provides all ten bilingual stories with correctly bounded illustration panels', () => {
  expect(SOCIAL_GAMES).toHaveLength(10);
  expect(new Set(SOCIAL_GAMES.map(g=>g.id)).size).toBe(10);
  for(const game of SOCIAL_GAMES){
   expect(existsSync(`assets/social/${game.source}.webp`)).toBe(true);
   expect(game.title.ar && game.title.en && game.prompt.ar && game.prompt.en).toBeTruthy();
   expect(game.steps.length).toBeGreaterThanOrEqual(3);
   expect(game.steps.length).toBeLessThanOrEqual(5);
   game.steps.forEach((step,index)=>{
    expect(step.id).toBe(index);
    expect(step.ar && step.en).toBeTruthy();
    const [x,y,w,h]=step.crop;
    expect(x).toBeGreaterThanOrEqual(0);expect(y).toBeGreaterThanOrEqual(0);
    expect(w).toBeGreaterThan(0);expect(h).toBeGreaterThan(0);
    expect(x+w).toBeLessThanOrEqual(game.width);
    expect(y+h).toBeLessThanOrEqual(game.height);
   });
  }
 });
 it('always shuffles without leaving a solved deck',()=>{
  for(const game of SOCIAL_GAMES)for(const r of [()=>0,()=>0.5,()=>0.999,Math.random]){
   const a=shuffledSteps(game.steps.length,r);
   expect([...a].sort((a,b)=>a-b)).toEqual(game.steps.map(s=>s.id));
   expect(firstWrong(a,game.steps.length)).not.toBe(-1);
  }
 });
 it('accepts correct sequences and detects the earliest incorrect or absent step',()=>{
  expect(firstWrong([0,1,2],3)).toBe(-1);
  expect(firstWrong([0,2,1],3)).toBe(1);
  expect(firstWrong([0],3)).toBe(1);
  expect(firstWrong([],5)).toBe(0);
 });
 it('prevents duplicate and invalid selections',()=>{
  expect(placeStep([0],2,3)).toEqual([0,2]);
  expect(placeStep([0],0,3)).toEqual([0]);
  expect(placeStep([0],3,3)).toEqual([0]);
  expect(placeStep([0],1.5,3)).toEqual([0]);
  expect(placeStep([0,1,2],2,3)).toEqual([0,1,2]);
 });
 it('normalizes stored progress without duplicates or unknown stories',()=>{
  expect(validCompleted(['hands','invalid','hands','slide'])).toEqual(['hands','slide']);
  expect(validCompleted('hands')).toEqual([]);
 });
});
