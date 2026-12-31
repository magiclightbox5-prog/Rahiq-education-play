/** These sections share the existing family challenge records and level progression. */
export const RAHIQ_GAME_SECTIONS = {
  family: {ar:'ألعاب رحيق والعائلة',en:'Rahiq & Family Games',ids:['jobs'],social:true},
  assembly: {ar:'ألعاب رحيق التركيبية',en:'Rahiq Assembly Games',ids:['animals','dino'],social:false},
  light: {ar:'رحيق الضوء والتلوين',en:'Rahiq Light & Coloring',ids:['colorbynum'],social:false},
} as const;
export type RahiqGameSection = keyof typeof RAHIQ_GAME_SECTIONS;
export function sectionGameOrder(section:RahiqGameSection,socialIds:readonly string[]=[]):string[]{
 const config=RAHIQ_GAME_SECTIONS[section];
 return [...config.ids,...(config.social?socialIds.map(id=>'social:'+id):[])];
}
