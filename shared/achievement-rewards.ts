export type SpecialHeart = 'blue' | 'diamond' | 'purple';
export type HeartProtection = {kind:SpecialHeart; until:number};
export type AchievementState = {day:string; dailyGold:number; honorDays:string[]; protection?:HeartProtection};
export const EMPTY_ACHIEVEMENTS:AchievementState={day:'',dailyGold:0,honorDays:[]};
export const HEART_REWARDS={blue:{name:'القلب الأزرق',hours:12,color:'#0284C7'},diamond:{name:'القلب الماسي',hours:24,color:'#60A5FA'},purple:{name:'القلب الأرجواني',hours:48,color:'#9333EA'}} as const;
export const SHIELD_NAMES=['البدايات المضيئة','مستكشف النجوم','بطل التعلّم','حارس المعرفة','أسطورة التحدّي','رحّالة المجرة','فارس الحكمة','حامي الكنز','قائد الكواكب','ملك النجوم'];
export const SHIELD_SYMBOLS=['star-four-points','compass','book-open-variant','shield-sun','diamond-stone','rocket-launch','sword-cross','treasure-chest','planet','crown'];
export function shieldFor(n:number){const i=Math.max(0,n-1);return {name:i<10?'درع '+SHIELD_NAMES[i]:'درع المجرة — رتبة '+n,title:i<10?SHIELD_NAMES[i]:'قائد المجرة — رتبة '+n,icon:SHIELD_SYMBOLS[i%10],color:['#2563EB','#0D9488','#D97706','#E11D48','#9333EA'][i%5],threshold:n*10};}
export function dayKey(now=Date.now()){const d=new Date(now);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
export function currentDaily(a:AchievementState|undefined,now=Date.now()){return a?.day===dayKey(now)?a.dailyGold:0;}
export function activeProtection(a:AchievementState|undefined,now=Date.now()){return a?.protection && a.protection.until>now?a.protection:undefined;}
export function awardAchievements(previous:AchievementState|undefined,oldGold:number,newGold:number,now=Date.now()):AchievementState{
 const a=previous??EMPTY_ACHIEVEMENTS, day=dayKey(now), delta=Math.max(0,newGold-oldGold), dailyGold=currentDaily(a,now)+delta;
 const honorDays=[...(a.honorDays??[])];let protection=a.protection;const grant=(kind:SpecialHeart)=>{const until=now+HEART_REWARDS[kind].hours*3600000;const ranks={blue:1,diamond:2,purple:3};if(!protection||protection.until<=now||ranks[kind]>=ranks[protection.kind]) protection={kind,until:Math.max(until,protection?.until??0)};};
 if(oldGold<10&&newGold>=10)grant('blue');
 if(delta>0&&dailyGold>=20&&!honorDays.includes(day)){honorDays.push(day);grant('diamond');}
 if(newGold>=50&&Math.floor(newGold/10)>Math.floor(oldGold/10))grant('purple');
 return {day,dailyGold,honorDays,protection};
}
