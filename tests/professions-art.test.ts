import {describe,it,expect} from 'vitest';
import roles from '../assets/kids-games/profession-art/roles.json';
import {professionArtJSON} from '../assets/kids-games/profession-art-data';
import {kidsGameHTML} from '../assets/kids-games/game';
import {FAMILY_HEROES} from '../shared/family-heroes';
import {LEVELS,answerOptionsForLevel} from '../shared/play-games';
describe('Rahiq profession artwork',()=>{
 it('uses six original pairs, twelve distinct occupations and all five family members',()=>{
  expect(roles.length).toBe(12);
  expect(new Set(roles.map(r=>r.id)).size).toBe(12);
  expect(new Set(roles.map(r=>r.hero))).toEqual(new Set(FAMILY_HEROES.map(h=>h.id)));
  for(let i=0;i<roles.length;i+=2){expect(roles[i].items[0].image).toBe(roles[i+1].items[0].image);}
 });
 it('has 5–6 individually identified image cards in every role with valid crop bounds',()=>{
  for(const role of roles){
   expect(role.items.length).toBeGreaterThanOrEqual(5);
   expect(role.items.length).toBeLessThanOrEqual(6);
   expect(new Set(role.items.map(i=>i.id)).size).toBe(role.items.length);
   for(const item of role.items){const [x,y,w,h]=item.rect;expect(x).toBeGreaterThanOrEqual(0);expect(y).toBeGreaterThanOrEqual(0);expect(x+w).toBeLessThanOrEqual(1362);expect(y+h).toBeLessThanOrEqual(2048);expect(item.ar).toBeTruthy();expect(item.en).toMatch(/[a-z]/i);}
  }
 });
 it('embeds all eight artwork sources and preserves bridge timing and scoring integration',()=>{
  const art=JSON.parse(professionArtJSON);expect(art.roles).toEqual(roles);
  expect(Object.keys(art.images)).toHaveLength(8);
  for(const r of roles){expect(art.images['atlas-'+r.atlas]).toMatch(/^data:image\/webp;base64,/);for(const i of r.items)expect(art.images[i.image]).toMatch(/^data:image\/webp;base64,/);}
  expect(kidsGameHTML).toContain('__RAHIQ_JOB_ART__');expect(kidsGameHTML).toContain('opts.length>=cfg.level+2');expect(kidsGameHTML).toContain('emit("character")');expect(kidsGameHTML).toContain('if(count>=target)finish()');
  expect(LEVELS.map(answerOptionsForLevel)).toEqual([3,4,5,6,7]);
 });
});
