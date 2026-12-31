import data from './social-games.json';

export type SocialLanguage = 'ar' | 'en';
export type SocialStep = {
  id: number; ar: string; en: string; crop: number[]; fx: string;
};
export type SocialGame = {
  id: string; title: Record<SocialLanguage, string>; group: string;
  color: string; source: string; width: number; height: number;
  credit: string; prompt: Record<SocialLanguage, string>; steps: SocialStep[];
};
export const SOCIAL_GAMES: SocialGame[] = data;
export function shuffledSteps(count: number, random = Math.random): number[] {
  const items = Array.from({length: count}, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  if (count > 1 && items.every((item, i) => item === i)) {
    items.push(items.shift()!);
  }
  return items;
}
export function firstWrong(order: number[], count: number): number {
  for (let i = 0; i < count; i++) if (order[i] !== i) return i;
  return order.length === count ? -1 : count;
}
export function placeStep(order: number[], step: number, count: number): number[] {
  return order.length >= count || step < 0 || step >= count || !Number.isInteger(step) || order.includes(step) ? order : [...order, step];
}
export const SOCIAL_PROGRESS_KEY = 'rahiq-social-progress-v1';
export function validCompleted(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return SOCIAL_GAMES.filter(g => value.includes(g.id)).map(g => g.id);
}

import type {Level} from './play-games';
export type SocialOption={game:SocialGame;step:SocialStep;key:string;correct:boolean};
export const socialKey=(id:string)=>'social:'+id;
export function socialOptions(game:SocialGame,stepIndex:number,level:Level,random=Math.random):SocialOption[]{
 const make=(g:SocialGame,i:number):SocialOption=>({game:g,step:g.steps[i],key:g.id+':'+i,correct:g.id===game.id&&i===stepIndex});
 const correct=make(game,stepIndex);
 const shuffle=<T,>(items:T[])=>{for(let i=items.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[items[i],items[j]]=[items[j],items[i]];}return items;};
 const count=level+2;
 // Familiar images at first; higher levels add unrelated scenes and earlier steps.
 const pool=shuffle(game.steps.filter(s=>s.id!==stepIndex).map(s=>make(game,s.id)));
 const foreign=shuffle(SOCIAL_GAMES.filter(g=>g.id!==game.id).flatMap(g=>g.steps.map(s=>make(g,s.id))));
 const candidates=[...pool,...foreign];
 const filtered=[correct];
 for(const candidate of candidates){
  if(filtered.length>=count)break;
  if(!filtered.some(x=>x.step.ar===candidate.step.ar||x.step.en===candidate.step.en))filtered.push(candidate);
 }
 return shuffle(filtered);
}

export function socialExercisePlan(game:SocialGame,level:Level){
 const steps=game.steps;const result:{stepIndex:number;ar:string;en:string;sequence:boolean}[]=[];
 for(let i=0;i<steps.length;i++)result.push({stepIndex:i,ar:'اختر الخطوة رقم '+(i+1)+' في القصة',en:'Choose step '+(i+1)+' in the story',sequence:true});
 for(let i=0;i<steps.length-1;i++)result.push({stepIndex:i+1,ar:'ماذا يحدث بعد: '+steps[i].ar+'؟',en:'What happens after: '+steps[i].en+'?',sequence:false});
 for(let i=steps.length-1;i>0;i--)result.push({stepIndex:i-1,ar:'ماذا يحدث قبل: '+steps[i].ar+'؟',en:'What happens before: '+steps[i].en+'?',sequence:false});
 for(let i=0;result.length<10;i++){const k=i%steps.length;result.push({stepIndex:k,ar:'ابحث عن المشهد الذي يوضح: '+steps[k].ar,en:'Find the scene showing: '+steps[k].en,sequence:false});}
 return result.slice(0,10);
}
