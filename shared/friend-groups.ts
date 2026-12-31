import type { GameId, Level, QuizQuestion } from './play-games';
import { variedQuestion } from './varied-exercises';
export const GROUP_NAMES=['فراشة','نحلة','نجمة','قمر','وردة','شمس'];
export const GROUP_ICONS=['🦋','🐝','⭐','🌙','🌷','☀️'];
export const GROUP_INVITE='هيا نتعلم ونلعب مع توتة في نوربوكس! يمكننا تنظيم تحدٍ تعليمي معاً بإشراف الأهل.';
export const GROUP_TURNS=5;
export type GroupChallenge={size:number;level:Level;questions:QuizQuestion[];turn:number;scores:number[];picked:number|null;finished:boolean};
export function newGroup(size:number,level:Level,sourceGames:readonly GameId[]=['colors','shapes','animals','counting','math']):GroupChallenge{
 size=Math.max(2,Math.min(6,Math.floor(size)||2));
 const ids:readonly GameId[]=sourceGames.length?sourceGames:['colors','shapes','animals','counting','math'];
 const questions=Array.from({length:size*GROUP_TURNS},(_,i)=>{const id=ids[Math.floor(i/size)%ids.length];return {...variedQuestion(id,level,i),sourceGameId:id};});
 return {size,level,questions,turn:0,scores:Array(size).fill(0),picked:null,finished:false};
}
export function answerGroup(g:GroupChallenge,index:number):GroupChallenge{
 if(g.finished||g.picked!==null||!g.questions[g.turn]?.options[index])return g;
 const scores=[...g.scores]; if(g.questions[g.turn].options[index].correct)scores[g.turn%g.size]++;
 return {...g,picked:index,scores};
}
export function nextGroup(g:GroupChallenge):GroupChallenge{
 if(g.finished||g.picked===null)return g;
 return g.turn+1>=g.questions.length?{...g,finished:true}:{...g,turn:g.turn+1,picked:null};
}
export {GROUP_SHIELDS,groupGrant} from './friend-rewards';
