/** Rahiq Magical Bee World — shared visual language for every app section and game. */
export type RahiqVisualTheme = {
  background: string;
  surface: string;
  stage: string;
  accent: string;
  accentSoft: string;
  border: string;
  text: string;
  honey: string;
  motif: string;
};

export const RAHIQ_BRAND = {
  honey: "#D99B24",
  honeyLight: "#FFF0C2",
  ink: "#263A31",
  paper: "#FFF9ED",
  leaf: "#31835F",
  family: "#E58A91",
  sky: "#63B7D5",
  violet: "#8B75C9",
};

export const SECTION_VISUAL_THEMES = {
  family: {
    background: "#FFF4E9", surface: "#FFFCF7", stage: "#FCE8DD",
    accent: "#C87559", accentSoft: "#F8E0D3", border: "#EBC7AF",
    text: "#593D32", honey: RAHIQ_BRAND.honey, motif: "🐝",
  },
  assembly: {
    background: "#F0F7E9", surface: "#FBFFF7", stage: "#E3F0D8",
    accent: "#4D8751", accentSoft: "#DDEDD4", border: "#C9DDBD",
    text: "#294B35", honey: RAHIQ_BRAND.honey, motif: "🧩",
  },
  light: {
    background: "#FFF2F7", surface: "#FFFBFE", stage: "#FCE2EE",
    accent: "#D36B9A", accentSoft: "#F8D9E8", border: "#EBC3D8",
    text: "#633D55", honey: RAHIQ_BRAND.honey, motif: "🌈",
  },
} satisfies Record<string, RahiqVisualTheme>;

const GAME_THEMES: Record<string, RahiqVisualTheme> = {
  colors: { ...SECTION_VISUAL_THEMES.light, accent: "#D36B9A", stage: "#FFF0D9", motif: "🎨" },
  shapes: { ...SECTION_VISUAL_THEMES.assembly, accent: "#478FC5", stage: "#E4F3FF", motif: "🔷" },
  dots: { ...SECTION_VISUAL_THEMES.assembly, accent: "#318A70", stage: "#E4F5E9", motif: "✨" },
  letters: { ...SECTION_VISUAL_THEMES.light, accent: "#8269C5", stage: "#EEE8FF", motif: "🔤" },
  "letter-word": { ...SECTION_VISUAL_THEMES.light, accent: "#8269C5", stage: "#EEE8FF", motif: "📚" },
  numbers: { ...SECTION_VISUAL_THEMES.assembly, accent: "#478FC5", stage: "#E4F3FF", motif: "🔢" },
  counting: { ...SECTION_VISUAL_THEMES.assembly, accent: "#478FC5", stage: "#E4F3FF", motif: "🔢" },
  animals: { ...SECTION_VISUAL_THEMES.assembly, accent: "#4D8751", stage: "#E2F2D9", motif: "🐾" },
  "animal-sound": { ...SECTION_VISUAL_THEMES.assembly, accent: "#4D8751", stage: "#E2F2D9", motif: "🐦" },
  "dino-puzzle": { ...SECTION_VISUAL_THEMES.assembly, accent: "#A36A3C", stage: "#F4E7D6", motif: "🦕" },
  memory: { ...SECTION_VISUAL_THEMES.light, accent: "#8269C5", stage: "#EEE8FF", motif: "🧠" },
  "memory-sequence": { ...SECTION_VISUAL_THEMES.light, accent: "#8269C5", stage: "#EEE8FF", motif: "🧠" },
  "whats-missing": { ...SECTION_VISUAL_THEMES.light, accent: "#8269C5", stage: "#EEE8FF", motif: "🔎" },
  "odd-one": { ...SECTION_VISUAL_THEMES.assembly, accent: "#318A70", stage: "#E4F5E9", motif: "🕵️" },
  "speed-match": { ...SECTION_VISUAL_THEMES.family, accent: "#D58B27", stage: "#FFF0D1", motif: "⚡" },
  "fast-count": { ...SECTION_VISUAL_THEMES.family, accent: "#D58B27", stage: "#FFF0D1", motif: "⚡" },
  math: { ...SECTION_VISUAL_THEMES.assembly, accent: "#478FC5", stage: "#E4F3FF", motif: "➕" },
  sequence: { ...SECTION_VISUAL_THEMES.light, accent: "#8269C5", stage: "#EEE8FF", motif: "🔁" },
  "pattern-complete": { ...SECTION_VISUAL_THEMES.light, accent: "#8269C5", stage: "#EEE8FF", motif: "🧩" },
  "shadow-match": { ...SECTION_VISUAL_THEMES.assembly, accent: "#478FC5", stage: "#E4F3FF", motif: "🌙" },
  "size-compare": { ...SECTION_VISUAL_THEMES.assembly, accent: "#4D8751", stage: "#E2F2D9", motif: "📏" },
  opposites: { ...SECTION_VISUAL_THEMES.family, accent: "#C87559", stage: "#FCE8DD", motif: "↔️" },
  "picture-puzzle": { ...SECTION_VISUAL_THEMES.assembly, accent: "#4D8751", stage: "#E2F2D9", motif: "🧩" },
  "spot-differences": { ...SECTION_VISUAL_THEMES.light, accent: "#8269C5", stage: "#EEE8FF", motif: "🔍" },
  "daily-order": { ...SECTION_VISUAL_THEMES.family, accent: "#C87559", stage: "#FCE8DD", motif: "🗓️" },
};

export const DEFAULT_GAME_VISUAL_THEME: RahiqVisualTheme = {
  ...SECTION_VISUAL_THEMES.family,
  motif: "🐝",
};

export function getSectionVisualTheme(section: "family" | "assembly" | "light") {
  return SECTION_VISUAL_THEMES[section];
}

export function getGameVisualTheme(gameId: string): RahiqVisualTheme {
  return GAME_THEMES[gameId] ?? DEFAULT_GAME_VISUAL_THEME;
}
