import {it,expect} from 'vitest';
import {GENERATORS,LEVELS,generateLevelExam,EXAM_PASS_SCORE, type GameId} from '../shared/play-games';
import {variedBatch,questionSignature} from '../shared/varied-exercises';
import {englishQuestion} from '../shared/english-games';
import {SOCIAL_GAMES,socialExercisePlan} from '../shared/social-games';
it('ten unique questions with 3–7 choices for all quiz banks',()=>{
 for(const level of LEVELS) for(const id of Object.keys(GENERATORS)) {
  const qs=variedBatch(id as GameId,level);
  expect(new Set(qs.map(questionSignature)).size,id+':'+level).toBe(10);
  for(const q of qs){expect(q.options.length,id+':'+level).toBe(level+2);expect(q.options.filter(o=>o.correct)).toHaveLength(1);expect(new Set(q.options.map(o=>o.label)).size).toBe(level+2);const en=englishQuestion(q,level);expect(new Set(en.options.map(o=>o.label)).size,id+':'+level+':'+JSON.stringify(en)).toBe(level+2);}
 }
});
it('ten unique social prompts and correct exam threshold',()=>{expect(EXAM_PASS_SCORE).toBe(7);for(const g of SOCIAL_GAMES)for(const l of LEVELS){const q=socialExercisePlan(g,l);expect(q).toHaveLength(10);expect(new Set(q.map(x=>x.ar)).size,g.id).toBe(10);expect(new Set(q.map(x=>x.en)).size,g.id).toBe(10);}for(const l of LEVELS)for(const q of generateLevelExam(l)){expect(q.options).toHaveLength(l+2);expect(q.options.filter(o=>o.correct)).toHaveLength(1);}});
