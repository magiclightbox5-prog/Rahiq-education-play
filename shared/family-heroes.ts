// Portraits are viewports of the supplied 1536 x 2048 artwork, not redrawn characters.
export const FAMILY_HEROES=[
 {id:'father',ar:'الأب',en:'Dad',cx:650,cy:445,box:350,tint:'#FFEDC1'},
 {id:'mother',ar:'الأم',en:'Mum',cx:961,cy:555,box:370,tint:'#FCE6DA'},
 {id:'brother',ar:'الأخ',en:'Brother',cx:380,cy:1025,box:344,tint:'#DDEFE1'},
 {id:'sister',ar:'الأخت',en:'Sister',cx:1206,cy:1176,box:350,tint:'#F3E9FC'},
 {id:'little',ar:'الصغير',en:'Little one',cx:752,cy:1360,box:340,tint:'#FFF2BC'},
] as const;
export type FamilyHeroId=typeof FAMILY_HEROES[number]['id'];
export type FamilySelection='team'|FamilyHeroId;
export type FamilyGameId='jobs'|'dino'|'animals'|'colorbynum';
const lead:Record<FamilyGameId,FamilyHeroId>={jobs:'father',dino:'brother',animals:'sister',colorbynum:'mother'};
export function familyHeroFor(game:string,exercise:number,selection:FamilySelection):FamilyHeroId{
 if(selection!=='team')return selection;
 const story=game.startsWith('social:')?game.slice(7):'';
 const storyLead=story?Array.from(story).reduce((sum,c)=>sum+c.charCodeAt(0),0)%FAMILY_HEROES.length:-1;
 const first=storyLead>=0?storyLead:FAMILY_HEROES.findIndex(h=>h.id===lead[game as FamilyGameId]);
 const step=Math.floor(Math.max(0,Number.isFinite(exercise)?exercise:0)/2);
 return FAMILY_HEROES[((first<0?0:first)+step)%FAMILY_HEROES.length].id;
}
