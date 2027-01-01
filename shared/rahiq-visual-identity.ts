/** Rahiq Magical Bee World — honey accents with a distinct learning environment per game. */
export type RahiqWorldScene = 'letters' | 'professions' | 'animals' | 'dino' | 'color' | 'hologram' | 'garden' | 'learning';
export type RahiqVisualTheme = {
  background: string; surface: string; stage: string; accent: string; accentSoft: string;
  border: string; text: string; honey: string; motif: string; scene: RahiqWorldScene;
};
export const RAHIQ_BRAND = {
  honey: "#D99B24", honeyLight: "#FFF0C2", ink: "#263A31", paper: "#FFF9ED",
  leaf: "#31835F", family: "#E58A91", sky: "#63B7D5", violet: "#8B75C9",
};
export const SECTION_VISUAL_THEMES = {
  family: { background:"#FFF4E9",surface:"#FFFCF7",stage:"#FCE8DD",accent:"#C87559",accentSoft:"#F8E0D3",border:"#EBC7AF",text:"#593D32",honey:RAHIQ_BRAND.honey,motif:"🐝",scene:"garden" },
  assembly: { background:"#F0F7E9",surface:"#FBFFF7",stage:"#E3F0D8",accent:"#4D8751",accentSoft:"#DDEDD4",border:"#C9DDBD",text:"#294B35",honey:RAHIQ_BRAND.honey,motif:"🧩",scene:"animals" },
  light: { background:"#FFF2F7",surface:"#FFFBFE",stage:"#FCE2EE",accent:"#D36B9A",accentSoft:"#F8D9E8",border:"#EBC3D8",text:"#633D55",honey:RAHIQ_BRAND.honey,motif:"🌈",scene:"color" },
} satisfies Record<string,RahiqVisualTheme>;

const GAME_THEMES: Record<string,RahiqVisualTheme> = {
  colors:{...SECTION_VISUAL_THEMES.light,accent:"#D36B9A",stage:"#FFF0D9",motif:"🎨",scene:"color"},
  colorbynum:{...SECTION_VISUAL_THEMES.light,accent:"#D36B9A",stage:"#FFF0D9",motif:"🖍️",scene:"color"},
  letters:{...SECTION_VISUAL_THEMES.light,accent:"#8269C5",stage:"#EEE8FF",motif:"🔤",scene:"letters"},
  "letter-word":{...SECTION_VISUAL_THEMES.light,accent:"#8269C5",stage:"#EEE8FF",motif:"📚",scene:"letters"},
  jobs:{...SECTION_VISUAL_THEMES.family,accent:"#478FC5",stage:"#E4F3FF",motif:"🩺",scene:"professions"},
  professions:{...SECTION_VISUAL_THEMES.family,accent:"#478FC5",stage:"#E4F3FF",motif:"🩺",scene:"professions"},
  animals:{...SECTION_VISUAL_THEMES.assembly,accent:"#4D8751",stage:"#E2F2D9",motif:"🐾",scene:"animals"},
  "animal-sound":{...SECTION_VISUAL_THEMES.assembly,accent:"#4D8751",stage:"#E2F2D9",motif:"🐦",scene:"animals"},
  dino:{...SECTION_VISUAL_THEMES.assembly,accent:"#A36A3C",stage:"#F4E7D6",motif:"🦕",scene:"dino"},
  "dino-puzzle":{...SECTION_VISUAL_THEMES.assembly,accent:"#A36A3C",stage:"#F4E7D6",motif:"🦕",scene:"dino"},
  hologram:{...SECTION_VISUAL_THEMES.light,accent:"#36A9D5",stage:"#E1F5FF",motif:"💠",scene:"hologram"},
  "hologram-letters":{...SECTION_VISUAL_THEMES.light,accent:"#36A9D5",stage:"#E1F5FF",motif:"💠",scene:"hologram"},
  shapes:{...SECTION_VISUAL_THEMES.assembly,accent:"#478FC5",stage:"#E4F3FF",motif:"🔷",scene:"learning"},
  dots:{...SECTION_VISUAL_THEMES.assembly,accent:"#318A70",stage:"#E4F5E9",motif:"✨",scene:"learning"},
  numbers:{...SECTION_VISUAL_THEMES.assembly,accent:"#478FC5",stage:"#E4F3FF",motif:"🔢",scene:"learning"},
  counting:{...SECTION_VISUAL_THEMES.assembly,accent:"#478FC5",stage:"#E4F3FF",motif:"🔢",scene:"learning"},
  memory:{...SECTION_VISUAL_THEMES.light,accent:"#8269C5",stage:"#EEE8FF",motif:"🧠",scene:"learning"},
  "memory-sequence":{...SECTION_VISUAL_THEMES.light,accent:"#8269C5",stage:"#EEE8FF",motif:"🧠",scene:"learning"},
  "whats-missing":{...SECTION_VISUAL_THEMES.light,accent:"#8269C5",stage:"#EEE8FF",motif:"🔎",scene:"learning"},
  "odd-one":{...SECTION_VISUAL_THEMES.assembly,accent:"#318A70",stage:"#E4F5E9",motif:"🕵️",scene:"animals"},
  "speed-match":{...SECTION_VISUAL_THEMES.family,accent:"#D58B27",stage:"#FFF0D1",motif:"⚡",scene:"garden"},
  "fast-count":{...SECTION_VISUAL_THEMES.family,accent:"#D58B27",stage:"#FFF0D1",motif:"⚡",scene:"learning"},
  math:{...SECTION_VISUAL_THEMES.assembly,accent:"#478FC5",stage:"#E4F3FF",motif:"➕",scene:"learning"},
  sequence:{...SECTION_VISUAL_THEMES.light,accent:"#8269C5",stage:"#EEE8FF",motif:"🔁",scene:"learning"},
  "pattern-complete":{...SECTION_VISUAL_THEMES.light,accent:"#8269C5",stage:"#EEE8FF",motif:"🧩",scene:"learning"},
  "shadow-match":{...SECTION_VISUAL_THEMES.assembly,accent:"#478FC5",stage:"#E4F3FF",motif:"🌙",scene:"learning"},
  "size-compare":{...SECTION_VISUAL_THEMES.assembly,accent:"#4D8751",stage:"#E2F2D9",motif:"📏",scene:"animals"},
  opposites:{...SECTION_VISUAL_THEMES.family,accent:"#C87559",stage:"#FCE8DD",motif:"↔️",scene:"learning"},
  "picture-puzzle":{...SECTION_VISUAL_THEMES.assembly,accent:"#4D8751",stage:"#E2F2D9",motif:"🧩",scene:"learning"},
  "spot-differences":{...SECTION_VISUAL_THEMES.light,accent:"#8269C5",stage:"#EEE8FF",motif:"🔍",scene:"learning"},
  "daily-order":{...SECTION_VISUAL_THEMES.family,accent:"#C87559",stage:"#FCE8DD",motif:"🗓️",scene:"garden"},
  social:{...SECTION_VISUAL_THEMES.family,accent:"#C87559",stage:"#FCE8DD",motif:"🤝",scene:"garden"},
};
export const DEFAULT_GAME_VISUAL_THEME:RahiqVisualTheme={...SECTION_VISUAL_THEMES.family,motif:"🐝",scene:"garden"};
export function getSectionVisualTheme(section:"family"|"assembly"|"light"){return SECTION_VISUAL_THEMES[section];}
export function getGameVisualTheme(gameId:string):RahiqVisualTheme{return GAME_THEMES[gameId]??DEFAULT_GAME_VISUAL_THEME;}
