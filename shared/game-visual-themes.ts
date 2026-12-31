export type GameVisualTheme = { accent:string; surface:string; panel:string; border:string; button:string; soft:string; text:string; };
const THEMES: Record<string,GameVisualTheme> = {
 animals:{accent:'#398B52',surface:'#EAF7E8',panel:'#F8FFF4',border:'#B8DDB2',button:'#398B52',soft:'#DDF1D8',text:'#234B32'},
 'animal-sound':{accent:'#247A69',surface:'#E5F8F2',panel:'#F5FFFB',border:'#A9DED0',button:'#247A69',soft:'#D4F1E7',text:'#174A43'},
 colors:{accent:'#C34E9B',surface:'#FFF0F7',panel:'#FFF9FC',border:'#F2B8D9',button:'#C34E9B',soft:'#FBE0EF',text:'#71345D'},
 colorbynum:{accent:'#E08B2F',surface:'#FFF5E6',panel:'#FFFCF5',border:'#F1D19B',button:'#D77B22',soft:'#FCE8C7',text:'#754817'},
 numbers:{accent:'#2778C7',surface:'#EAF5FF',panel:'#F8FCFF',border:'#B6D9F5',button:'#2778C7',soft:'#DCEEFF',text:'#214C76'},
 counting:{accent:'#2778C7',surface:'#EAF5FF',panel:'#F8FCFF',border:'#B6D9F5',button:'#2778C7',soft:'#DCEEFF',text:'#214C76'},
 math:{accent:'#287DBA',surface:'#EAF6FF',panel:'#F7FCFF',border:'#B7DDF3',button:'#287DBA',soft:'#DDF0FB',text:'#204C69'},
 letters:{accent:'#8254B8',surface:'#F3EDFF',panel:'#FCFAFF',border:'#D3C0F1',button:'#8254B8',soft:'#E9DFFF',text:'#4C3472'},
 'letter-word':{accent:'#8254B8',surface:'#F3EDFF',panel:'#FCFAFF',border:'#D3C0F1',button:'#8254B8',soft:'#E9DFFF',text:'#4C3472'},
 shapes:{accent:'#208F9A',surface:'#E8FAFB',panel:'#F7FEFE',border:'#AFE2E5',button:'#208F9A',soft:'#D6F3F4',text:'#1B555B'},
 memory:{accent:'#8063B8',surface:'#F2EEFF',panel:'#FCFAFF',border:'#D3C7EF',button:'#8063B8',soft:'#E8E0FA',text:'#493B70'},
 patterns:{accent:'#B66A37',surface:'#FFF2E8',panel:'#FFFAF5',border:'#EBC6A8',button:'#B66A37',soft:'#F8E2D2',text:'#704629'},
 'dino-puzzle':{accent:'#9A7138',surface:'#F7F0E2',panel:'#FFFCF4',border:'#DDC99E',button:'#8C642F',soft:'#EFE1C4',text:'#604B2B'},
 jobs:{accent:'#B96A39',surface:'#FFF1E8',panel:'#FFFAF6',border:'#EBC4AA',button:'#B96A39',soft:'#F9E0D1',text:'#70442D'},
 'emotion:feelings':{accent:'#C65D83',surface:'#FFF0F5',panel:'#FFF9FB',border:'#F0BED0',button:'#C65D83',soft:'#FBE0E9',text:'#71364D'},
 hologram:{accent:'#20AFC1',surface:'#E7FAFF',panel:'#F6FDFF',border:'#A9E7EF',button:'#168DA6',soft:'#D6F5FA',text:'#15516A'},
};
const DEFAULT:GameVisualTheme={accent:'#36866C',surface:'#EAF6EF',panel:'#FBFFFC',border:'#BFDCCB',button:'#26745B',soft:'#DDF0E4',text:'#244C3D'};
export function getGameVisualTheme(id:string):GameVisualTheme {
 if(THEMES[id]) return THEMES[id];
 if(id.startsWith('social:')) return {accent:'#C06A8B',surface:'#FFF0F5',panel:'#FFFAFC',border:'#F0C2D2',button:'#B9577D',soft:'#F9E0E9',text:'#71364D'};
 return DEFAULT;
}
export function getSectionVisualTheme(section:'family'|'assembly'|'light'):GameVisualTheme {
 return section==='family'
  ? {accent:'#B96A39',surface:'#FFF2E8',panel:'#FFFAF6',border:'#EBC4AA',button:'#B96A39',soft:'#F9E0D1',text:'#70442D'}
  : section==='assembly'
  ? {accent:'#398B52',surface:'#EDF7E8',panel:'#FAFFF6',border:'#C5DDB0',button:'#398B52',soft:'#DDEFCF',text:'#31522D'}
  : {accent:'#C34E9B',surface:'#FFF0F7',panel:'#FFFAFC',border:'#F2B8D9',button:'#C34E9B',soft:'#FBE0EF',text:'#71345D'};
}
