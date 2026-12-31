import type {RewardInventory} from './play-games';
export const GROUP_SHIELDS=[
 {friends:1,name:'درع رفيق المغامرة',title:'رفيق توتة',icon:'🤝',color:'#0D9488',reward:{hints:1,extraTime:0}},
 {friends:3,name:'درع فريق النجوم',title:'قائد الفريق',icon:'⭐',color:'#2563EB',reward:{hints:1,extraTime:1}},
 {friends:5,name:'درع خلية الأبطال',title:'سفير التعاون',icon:'👑',color:'#9333EA',reward:{hints:2,extraTime:2}},
] as const;
export function groupGrant(best:number=0):RewardInventory{return GROUP_SHIELDS.filter(s=>s.friends<=best).reduce((a,s)=>({hints:a.hints+s.reward.hints,extraTime:a.extraTime+s.reward.extraTime}),{hints:0,extraTime:0});}
