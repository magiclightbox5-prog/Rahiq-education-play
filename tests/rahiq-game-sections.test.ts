import {describe,it,expect} from 'vitest';
import {RAHIQ_GAME_SECTIONS,sectionGameOrder} from '../shared/rahiq-game-sections';
import {SOCIAL_GAMES} from '../shared/social-games';
import {readFileSync} from 'node:fs';
describe('Independent Rahiq game sections',()=>{
 it('moves all three games exactly once and preserves the professions and social section',()=>{
  expect(sectionGameOrder('assembly')).toEqual(['animals','dino']);
  expect(sectionGameOrder('light')).toEqual(['colorbynum']);
  expect(sectionGameOrder('family',SOCIAL_GAMES.map(g=>g.id))).toEqual(['jobs',...SOCIAL_GAMES.map(g=>'social:'+g.id)]);
  expect(Object.values(RAHIQ_GAME_SECTIONS).flatMap(s=>[...s.ids]).sort()).toEqual(['animals','colorbynum','dino','jobs']);
 });
 it('provides direct standalone home routes and same record storage',()=>{
  const home=readFileSync(new URL('../app/(tabs)/index.tsx',import.meta.url),'utf8');
  for(const route of ['family-games','assembly-games','light-coloring']) expect(home).toContain('"/'+route+'"');
  const challenges=readFileSync(new URL('../components/kids-challenges.tsx',import.meta.url),'utf8');
  expect(challenges).toContain('rahiq.kids.challenges.v1');
  expect(challenges).toContain('sectionGameOrder(section,');
 });
 it('shows professions as grouped cards in the same catalog style as social stories',()=>{
  const catalog=readFileSync(new URL('../components/profession-catalog.tsx',import.meta.url),'utf8');
  const challenges=readFileSync(new URL('../components/kids-challenges.tsx',import.meta.url),'utf8');
  for(const group of ["id:'education'","id:'rescue'","id:'build-farm'","id:'health'","id:'arts'"]) expect(catalog).toContain(group);
  for(const role of ['teacher','student','police','firefighter','builder','farmer','doctor','nurse','chef','dancer','singer','tailor']) expect(catalog).toContain(`id:'${role}'`);
  expect(catalog).toContain("onPick('profession:'+role.id)");
  expect(catalog).toContain('Animated.spring');
  expect(catalog).toContain('Animated.sequence');
  expect(challenges).toContain('<ProfessionCatalog');
  expect(challenges).toContain("active.slice('profession:'.length)");
  expect(challenges).toContain('professionId:professionId??null');
  expect(challenges).toContain('`jobs:${professionId}`');
  const embedded=readFileSync(new URL('../assets/kids-games/app.js',import.meta.url),'utf8');
  expect(embedded).toContain('cfg.professionId&&PROFESSIONS.find');
  expect(embedded).toContain('startProfessionPair([selected])');
  expect(embedded).toContain('pair.length===1?target');
 });
});

describe('Rahiq home additions',()=>{
 it('groups the game routes under the lightbox heading and keeps family faces in family games only',()=>{
  const home=readFileSync(new URL('../app/(tabs)/index.tsx',import.meta.url),'utf8');
  expect(home).toContain('ألعاب رحيق والصندوق الضوئي');
  const games=readFileSync(new URL('../components/kids-challenges.tsx',import.meta.url),'utf8');
  expect(games).toContain("section==='family'&&<ChooseFamilyHero");
  expect(games).toContain("familySelection={section==='family'?familySelection:undefined}");
  expect(games).toContain("<Text style={s.emoji}>{g[3]}</Text>");
 });
 it('provides a runtime QR for the current web address and cycles the welcome logo treatments',()=>{
  const entry=readFileSync(new URL('../components/rahiq-entry-gate.tsx',import.meta.url),'utf8');
  expect(entry).toContain('QRCode.toDataURL(url');
  expect(entry).toContain('window.location.href');
  expect(entry).toContain('وهج الضوء');
  expect(entry).toContain('توهّج الهولوغرام');
  expect(entry).toContain('خيال الظل');
 });
});
