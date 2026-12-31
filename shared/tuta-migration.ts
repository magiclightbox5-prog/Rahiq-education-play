import {ALL_GAME_IDS,LEVELS,MAX_STARS_PER_GAME,MEDAL_RANK,mergePlayProgress,levelStars,starsFor,starKey,type MedalTier,type PlayProgress} from './play-games';
import {modesFor} from './unified-tuta';
type LegacyRecord={medals?:unknown;best?:number;seconds?:number};
const valid=(x:unknown):x is MedalTier=>x==='gold'||x==='silver'||x==='bronze';
/** Import old parallel challenges once. Merge by best medal at each slot, never add duplicate stars. */
export function migrateTutaProgress(progress:PlayProgress,records:Record<string,LegacyRecord>):PlayProgress{
 if(progress.tutaUnified)return progress;
 const legacyExamUnlocked={...progress.legacyExamUnlocked};
 for(const l of LEVELS)if((levelStars(progress,l)+starsFor(progress,"dino-puzzle",l))>=60||progress.examPassed?.[String(l)])legacyExamUnlocked[String(l)]=true;
 const stars={...progress.stars},starQualities={...progress.starQualities};
 for(const level of LEVELS)for(const gameId of ALL_GAME_IDS){
  const k=starKey(gameId,level),prior=stars[k]??0,qualities=[...(starQualities[k]??[])].slice(0,MAX_STARS_PER_GAME);
  while(qualities.length<prior)qualities.push('bronze');
  const existing=qualities.sort((a,b)=>MEDAL_RANK[b]-MEDAL_RANK[a]);
  const variants=modesFor(gameId).map(mode=>{const old=records[mode+':'+level]?.medals;return Array.isArray(old)?old.filter(valid).slice(0,MAX_STARS_PER_GAME).sort((a,b)=>MEDAL_RANK[b]-MEDAL_RANK[a]):[];});
  const max=Math.min(MAX_STARS_PER_GAME,Math.max(prior,...variants.map(x=>x.length)));
  if(!max)continue;
  stars[k]=max;starQualities[k]=Array.from({length:max},(_,i)=>[existing[i]??'bronze',...variants.map(v=>v[i]??'bronze')].sort((a,b)=>MEDAL_RANK[b]-MEDAL_RANK[a])[0]);
 }
 const merged=mergePlayProgress(progress,{...progress,stars,starQualities,tutaUnified:true,legacyExamUnlocked});
 return {...merged,tutaUnified:true,legacyExamUnlocked};
}
