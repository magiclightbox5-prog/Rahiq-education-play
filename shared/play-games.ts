import {groupGrant} from './friend-rewards';
import {awardAchievements, shieldFor, type AchievementState} from './achievement-rewards';
// Local, curated examples: no generated content or child data is sent to a server.
// "العب مع توتة" — Duolingo-style 5 levels × 25 games × 5 stars (10 exercises/star) × 5 hearts × level timers (10/10/10/8/6s) + level exam.

export const COLOR_ROUNDS = [
  { target: 0, options: [2, 0, 1] },
  { target: 1, options: [1, 3, 0] },
  { target: 2, options: [0, 3, 2] },
  { target: 3, options: [3, 2, 1] },
] as const;
export const PALETTE = [
  { name: 'أحمر', color: '#D94C50' },
  { name: 'أزرق', color: '#2868C7' },
  { name: 'أصفر', color: '#F2BC30' },
  { name: 'أخضر', color: '#21866B' },
] as const;
export const SHAPES = [
  { name: 'دائرة', icon: 'circle' },
  { name: 'مربع', icon: 'square' },
  { name: 'مثلث', icon: 'triangle' },
  { name: 'نجمة', icon: 'star' },
] as const;
export const SHAPE_ROUNDS = [
  { target: 0, options: [1, 2, 0] },
  { target: 1, options: [0, 1, 3] },
  { target: 2, options: [2, 0, 3] },
  { target: 3, options: [1, 3, 2] },
] as const;
export const DOT_ROUNDS = [
  { name: 'مثلث', points: [[50, 18], [82, 78], [18, 78]] }, {name:'مستطيل',points:[[16,30],[84,30],[84,70],[16,70]]}, {name:'معين',points:[[50,12],[85,50],[50,88],[15,50]]}, {name:'شبه منحرف',points:[[32,24],[68,24],[88,76],[12,76]]}, {name:'خماسي',points:[[50,12],[88,40],[74,86],[26,86],[12,40]]}, {name:'سداسي',points:[[27,18],[73,18],[91,50],[73,82],[27,82],[9,50]]}, {name:'سهم',points:[[50,12],[87,48],[67,48],[67,83],[33,83],[33,48],[13,48]]}, {name:'نجمة',points:[[50,10],[62,37],[91,39],[69,59],[76,88],[50,72],[24,88],[31,59],[9,39],[38,37]]}, {name:'مثلث قائم',points:[[20,20],[80,80],[20,80]]},
  { name: 'مربع', points: [[24, 24], [76, 24], [76, 76], [24, 76]] },
  { name: 'بيت', points: [[50, 14], [82, 43], [82, 82], [18, 82], [18, 43]] },
] as const;

export type GameId =
  | 'colors' | 'shapes' | 'dots'
  | 'letters' | 'letter-word' | 'numbers' | 'counting'
  | 'animals' | 'animal-sound' | 'dino-puzzle'
  | 'memory' | 'memory-sequence' | 'whats-missing' | 'odd-one'
  | 'speed-match' | 'fast-count'
  | 'math' | 'sequence'
  | 'shadow-match' | 'pattern-complete'
  | 'size-compare' | 'opposites' | 'picture-puzzle' | 'spot-differences' | 'daily-order';

export type GameCategory =
  | 'الألوان والأشكال'
  | 'الحروف والأرقام'
  | 'الحيوانات والطبيعة'
  | 'الذاكرة والتركيز'
  | 'سرعة البديهة'
  | 'الرياضيات والمنطق'
  | 'اختبار المستوى';

export type TutaOutfit = GameId
  | 'default'
  | 'artist'
  | 'scholar'
  | 'explorer'
  | 'detective'
  | 'athlete'
  | 'scientist'
  | 'champion';

export type Level = 1 | 2 | 3 | 4 | 5;
export const LEVELS: Level[] = [1, 2, 3, 4, 5];

// Exact requested order: المبتدئ -> الماهر -> المتوسط -> البارع -> الأكثر صعوبة
export const LEVEL_NAMES: Record<Level, string> = {
  1: 'المبتدئ',
  2: 'الماهر',
  3: 'المتوسط',
  4: 'البارع',
  5: 'الأكثر صعوبة',
};
export const LEVEL_ICONS: Record<Level, string> = {
  1: 'sprout',
  2: 'star-circle',
  3: 'flower',
  4: 'medal',
  5: 'trophy',
};
export const LEVEL_COLORS: Record<Level, string> = {
  1: '#21866B',
  2: '#2563EB',
  3: '#D99A23',
  4: '#EA580C',
  5: '#7C3AED',
};

/** Per-exercise time limit (seconds) per difficulty level: L1-L3 = 10s, L4 = 8s, L5 = 6s. */
export const LEVEL_TIME_SEC: Record<Level, number> = {
  1: 14,
  2: 13,
  3: 12,
  4: 11,
  5: 9,
};
export function getExerciseTimeSec(level: Level): number {
  return LEVEL_TIME_SEC[level] ?? 14;
}

/** All 24 Tuta games available in EVERY difficulty level (scaling progressively from level 1 to 5). */
export const ALL_GAME_IDS: GameId[] = [
  'colors', 'shapes', 'dots',
  'letters', 'letter-word', 'numbers', 'counting',
  'animals', 'animal-sound',
  'memory', 'memory-sequence', 'whats-missing', 'odd-one', 'shadow-match',
  'speed-match', 'fast-count',
  'math', 'sequence', 'pattern-complete',
  'size-compare','opposites','picture-puzzle','spot-differences','daily-order',
];

export const LEVEL_GAMES: Record<Level, GameId[]> = {
  1: [...ALL_GAME_IDS],
  2: [...ALL_GAME_IDS],
  3: [...ALL_GAME_IDS],
  4: [...ALL_GAME_IDS],
  5: [...ALL_GAME_IDS],
};

export interface GameMeta {
  id: GameId;
  title: string;
  hint: string;
  icon: string;
  bg: string;
  accent: string;
  category: Exclude<GameCategory, 'اختبار المستوى'>;
  outfit: TutaOutfit;
}

export const GAMES_META_LIST: GameMeta[] = [
  { id: 'colors', title: 'عالم الألوان', hint: 'طابق اللون بسرعة!', icon: 'palette', bg: '#FFF0CF', accent: '#9B5414', category: 'الألوان والأشكال', outfit: 'artist' },
  { id: 'shapes', title: 'كنز الأشكال', hint: 'ابحث عن الشكل!', icon: 'shape', bg: '#E0F0FF', accent: '#245C9D', category: 'الألوان والأشكال', outfit: 'artist' },
  { id: 'dots', title: 'النقاط المضيئة', hint: 'صِل النقاط بالترتيب!', icon: 'dots-grid', bg: '#DFF4E5', accent: '#176B56', category: 'الألوان والأشكال', outfit: 'artist' },
  { id: 'letters', title: 'حروف توتة', hint: 'اختر الحرف الصحيح', icon: 'alphabetical', bg: '#FCE7F3', accent: '#9D174D', category: 'الحروف والأرقام', outfit: 'scholar' },
  { id: 'letter-word', title: 'كلمة وحرف', hint: 'أي كلمة تبدأ بالحرف؟', icon: 'book-open-variant', bg: '#FFE4E6', accent: '#9F1239', category: 'الحروف والأرقام', outfit: 'scholar' },
  { id: 'numbers', title: 'الأرقام', hint: 'تعرّف على الأرقام', icon: 'numeric', bg: '#DBEAFE', accent: '#1D4ED8', category: 'الحروف والأرقام', outfit: 'scholar' },
  { id: 'counting', title: 'عِدّ مع توتة', hint: 'عِدّ الأشياء واختر العدد', icon: 'counter', bg: '#FEE2E2', accent: '#B91C1C', category: 'الحروف والأرقام', outfit: 'scholar' },
  { id: 'animals', title: 'الحيوانات', hint: 'الاسم والمسكن والغذاء', icon: 'paw', bg: '#DCFCE7', accent: '#15803D', category: 'الحيوانات والطبيعة', outfit: 'explorer' },
  { id: 'animal-sound', title: 'أصوات الحيوانات', hint: 'خمن الحيوان من صوته', icon: 'volume-high', bg: '#FFEDD5', accent: '#C2410C', category: 'الحيوانات والطبيعة', outfit: 'explorer' },
  { id: 'dino-puzzle', title: 'ركّب الديناصورات', hint: 'طابق أجزاء الديناصور', icon: 'puzzle', bg: '#D9F99D', accent: '#3F6212', category: 'الحيوانات والطبيعة', outfit: 'explorer' },
  { id: 'memory', title: 'الذاكرة السريعة', hint: 'طابِق البطاقات المتشابهة', icon: 'brain', bg: '#E0E7FF', accent: '#4338CA', category: 'الذاكرة والتركيز', outfit: 'detective' },
  { id: 'memory-sequence', title: 'تذكّر الترتيب', hint: 'احفظ التسلسل وأعده', icon: 'format-list-numbered', bg: '#FAE8FF', accent: '#A21CAF', category: 'الذاكرة والتركيز', outfit: 'detective' },
  { id: 'whats-missing', title: 'ما الذي اختفى؟', hint: 'راقب واكتشف المفقود', icon: 'eye', bg: '#E0F2FE', accent: '#0369A1', category: 'الذاكرة والتركيز', outfit: 'detective' },
  { id: 'odd-one', title: 'المختلف', hint: 'ابحث عن الشيء المختلف', icon: 'magnify', bg: '#CFFAFE', accent: '#155E75', category: 'الذاكرة والتركيز', outfit: 'detective' },
  { id: 'shadow-match', title: 'ظل الشكل', hint: 'طابق الشكل بظلّه الصحيح', icon: 'contrast-box', bg: '#E2E8F0', accent: '#334155', category: 'الذاكرة والتركيز', outfit: 'detective' },
  { id: 'speed-match', title: 'طابِق بسرعة', hint: 'اضغط الشكل المطلوب فورًا', icon: 'lightning-bolt', bg: '#FEF9C3', accent: '#A16207', category: 'سرعة البديهة', outfit: 'athlete' },
  { id: 'fast-count', title: 'عِدّ بسرعة', hint: 'كم شيئًا ظهر في لمحة؟', icon: 'timer-outline', bg: '#ECFCCB', accent: '#3F6212', category: 'سرعة البديهة', outfit: 'athlete' },
  { id: 'math', title: 'حساب صغير', hint: 'الجمع والطرح السريع', icon: 'calculator-variant', bg: '#CCFBF1', accent: '#115E59', category: 'الرياضيات والمنطق', outfit: 'scientist' },
  { id: 'sequence', title: 'الترتيب العددي', hint: 'أكمل سلسلة الأرقام', icon: 'sort-numeric-variant', bg: '#EDE9FE', accent: '#5B21B6', category: 'الرياضيات والمنطق', outfit: 'scientist' },
  { id: 'pattern-complete', title: 'أكمل النمط', hint: 'اكتشف القاعدة وأكمل النمط', icon: 'shape-plus', bg: '#F5D0FE', accent: '#86198F', category: 'الرياضيات والمنطق', outfit: 'scientist' },
  { id: 'size-compare', title: 'أكبر وأصغر', hint: 'قارن الأحجام', icon: 'sort-numeric-variant', bg: '#FFE7CC', accent: '#A45312', category: 'الرياضيات والمنطق', outfit: 'scientist' },
  { id: 'opposites', title: 'الأضداد', hint: 'اكتشف المعنى المقابل', icon: 'alphabetical', bg: '#E1EFFF', accent: '#245C9D', category: 'الحروف والأرقام', outfit: 'scholar' },
  { id: 'picture-puzzle', title: 'تركيب الصور', hint: 'ركّب الصورة الكاملة', icon: 'puzzle', bg: '#E6F8D6', accent: '#41731C', category: 'الذاكرة والتركيز', outfit: 'detective' },
  { id: 'spot-differences', title: 'اكتشف الفروق', hint: 'لاحظ الاختلافات', icon: 'magnify', bg: '#FCE7F3', accent: '#9D174D', category: 'الذاكرة والتركيز', outfit: 'detective' },
  { id: 'daily-order', title: 'ترتيب خطوات الحياة', hint: 'رتّب الخطوات اليومية', icon: 'format-list-numbered', bg: '#DFF4E5', accent: '#176B56', category: 'الرياضيات والمنطق', outfit: 'scientist' },
];

export const GAMES_META: Record<GameId, GameMeta> = Object.fromEntries(
  GAMES_META_LIST.map(m => [m.id, m]),
) as Record<GameId, GameMeta>;

export function getTutaOutfitForGame(gameId: GameId | 'exam' | null | undefined): TutaOutfit {
  if (gameId === 'exam') return 'champion';
  if (!gameId) return 'default';
  return GAMES_META[gameId] ? gameId : 'default';
}

export const OUTFIT_STYLES: Record<TutaOutfit, { label: string; ring: string; tint: string; badgeIcon: string; accessory: string }> = {
  default: { label: 'توتة المرشدة', ring: '#F2BC30', tint: '#FFF8E8', badgeIcon: 'flower-tulip', accessory: '🌸' },
  artist: { label: 'توتة الرسّامة', ring: '#EC4899', tint: '#FDF2F8', badgeIcon: 'palette', accessory: '🎨' },
  scholar: { label: 'توتة المتعلّمة', ring: '#2563EB', tint: '#EFF6FF', badgeIcon: 'school', accessory: '🎓' },
  explorer: { label: 'توتة المستكشفة', ring: '#16A34A', tint: '#F0FDF4', badgeIcon: 'compass', accessory: '🧭' },
  detective: { label: 'توتة المحقّقة', ring: '#0284C7', tint: '#F0F9FF', badgeIcon: 'magnify', accessory: '🔍' },
  athlete: { label: 'توتة السريعة', ring: '#EAB308', tint: '#FEFCE8', badgeIcon: 'lightning-bolt', accessory: '⚡' },
  scientist: { label: 'توتة العبقرية', ring: '#7C3AED', tint: '#F5F3FF', badgeIcon: 'glasses', accessory: '👓' },
  champion: { label: 'توتة البطلة', ring: '#D97706', tint: '#FFFBEB', badgeIcon: 'crown', accessory: '👑' },
  'colors': { label: 'Tuta the Painter', ring: '#D946EF', tint: '#D946EF18', badgeIcon: 'palette', accessory: '🎨' },
  'shapes': { label: 'Tuta the Shape Designer', ring: '#0EA5E9', tint: '#0EA5E918', badgeIcon: 'shape', accessory: '📐' },
  'dots': { label: 'Tuta the Dot Artist', ring: '#14B8A6', tint: '#14B8A618', badgeIcon: 'dots-grid', accessory: '✏️' },
  'letters': { label: 'Tuta the Letter Reader', ring: '#E11D48', tint: '#E11D4818', badgeIcon: 'alphabetical', accessory: '🔤' },
  'letter-word': { label: 'Tuta the Story Writer', ring: '#9333EA', tint: '#9333EA18', badgeIcon: 'book-open-variant', accessory: '📚' },
  'numbers': { label: 'Tuta the Number Explorer', ring: '#2563EB', tint: '#2563EB18', badgeIcon: 'numeric', accessory: '🔢' },
  'counting': { label: 'Tuta the Counting Helper', ring: '#F97316', tint: '#F9731618', badgeIcon: 'counter', accessory: '🧮' },
  'animals': { label: 'Tuta the Wildlife Ranger', ring: '#15803D', tint: '#15803D18', badgeIcon: 'paw', accessory: '🔭' },
  'animal-sound': { label: 'Tuta the Sound Explorer', ring: '#C2410C', tint: '#C2410C18', badgeIcon: 'headphones', accessory: '🎧' },
  'dino-puzzle': { label: 'Tuta the Paleontologist', ring: '#78716C', tint: '#78716C18', badgeIcon: 'puzzle', accessory: '🦴' },
  'memory': { label: 'Tuta the Memory Detective', ring: '#4338CA', tint: '#4338CA18', badgeIcon: 'brain', accessory: '🃏' },
  'memory-sequence': { label: 'Tuta the Sequence Detective', ring: '#A21CAF', tint: '#A21CAF18', badgeIcon: 'format-list-numbered', accessory: '📋' },
  'whats-missing': { label: 'Tuta the Clue Finder', ring: '#0284C7', tint: '#0284C718', badgeIcon: 'eye', accessory: '🔍' },
  'odd-one': { label: 'Tuta the Sorting Detective', ring: '#0891B2', tint: '#0891B218', badgeIcon: 'magnify', accessory: '🔎' },
  'shadow-match': { label: 'Tuta the Shadow Explorer', ring: '#475569', tint: '#47556918', badgeIcon: 'contrast-box', accessory: '🔦' },
  'speed-match': { label: 'Tuta the Speed Racer', ring: '#CA8A04', tint: '#CA8A0418', badgeIcon: 'lightning-bolt', accessory: '🏁' },
  'fast-count': { label: 'Tuta the Counting Racer', ring: '#65A30D', tint: '#65A30D18', badgeIcon: 'timer-outline', accessory: '⏱️' },
  'math': { label: 'Tuta the Mathematician', ring: '#0F766E', tint: '#0F766E18', badgeIcon: 'calculator-variant', accessory: '🧮' },
  'sequence': { label: 'Tuta the Sequence Scientist', ring: '#7C3AED', tint: '#7C3AED18', badgeIcon: 'sort-numeric-variant', accessory: '📏' },
  'pattern-complete': { label: 'Tuta the Pattern Designer', ring: '#DB2777', tint: '#DB277718', badgeIcon: 'shape-plus', accessory: '🧵' },

  'size-compare': {label:'Tuta the Size Explorer',ring:'#A45312',tint:'#FFE7CC',badgeIcon:'sort-numeric-variant',accessory:'📏'},
  'opposites': {label:'Tuta the Word Explorer',ring:'#245C9D',tint:'#E1EFFF',badgeIcon:'alphabetical',accessory:'↔️'},
  'picture-puzzle': {label:'Tuta the Puzzle Builder',ring:'#41731C',tint:'#E6F8D6',badgeIcon:'puzzle',accessory:'🧩'},
  'spot-differences': {label:'Tuta the Detail Detective',ring:'#9D174D',tint:'#FCE7F3',badgeIcon:'magnify',accessory:'🔍'},
  'daily-order': {label:'Tuta the Daily Planner',ring:'#176B56',tint:'#DFF4E5',badgeIcon:'format-list-numbered',accessory:'🧼'},
};

// Core rules requested by the user:
export const EXERCISES_PER_GAME = 10; // 10 exercises per star round
export const EXERCISES_PER_STAR = 10; // Beginner baseline
export function exercisesForLevel(level:Level):number {return EXERCISES_PER_GAME;}
export const MAX_STARS_PER_GAME = 5; // 5 stars per game (10 exercises to earn each star)
export const GAMES_PER_LEVEL = ALL_GAME_IDS.length; // 24
export const MAX_HEARTS = 5;
export const EXERCISE_TIME_SEC = 14; // default (Levels 1-3 = 10s, Level 4 = 8s, Level 5 = 6s)
export const LEVEL_MAX_STARS = GAMES_PER_LEVEL * MAX_STARS_PER_GAME; // 120 stars per level
export const LEVEL_PASS_RATIO = 0.6; // 60%
export const LEVEL_PASS_STARS = Math.ceil(LEVEL_MAX_STARS * LEVEL_PASS_RATIO); // 72 stars
export const EXAM_QUESTIONS_COUNT = 10;
export const EXAM_PASS_SCORE = 7; // 70% of 10
export const TOTAL_GAMES_COUNT = LEVELS.length * GAMES_PER_LEVEL; // 120
export const TOTAL_STARS_POSSIBLE = LEVELS.length * LEVEL_MAX_STARS; // 600

export type MedalTier = 'gold' | 'silver' | 'bronze';
export const MEDAL_COLORS: Record<MedalTier, string> = {
  gold: '#F2BC30',
  silver: '#94A3B8',
  bronze: '#B45309',
};
export const MEDAL_LABELS: Record<MedalTier, string> = {
  gold: 'ذهبية',
  silver: 'فضية',
  bronze: 'برونزية',
};
export const MEDAL_RANK: Record<MedalTier, number> = { bronze: 1, silver: 2, gold: 3 };

export interface RewardInventory {
  hints: number;
  extraTime: number;
}
export interface TitleMilestone {
  goldStars: number;
  title: string;
  reward: RewardInventory;
}
export const TITLE_MILESTONES: TitleMilestone[] = [
  { goldStars: 10, title: 'مستكشف النجوم', reward: { hints: 1, extraTime: 1 } },
  { goldStars: 20, title: 'بطل التعلّم', reward: { hints: 1, extraTime: 1 } },
  { goldStars: 30, title: 'قائد المغامرات', reward: { hints: 2, extraTime: 1 } },
  { goldStars: 40, title: 'سفير توتة', reward: { hints: 2, extraTime: 2 } },
  { goldStars: 50, title: 'أسطورة الرحيق', reward: { hints: 3, extraTime: 2 } },
];

export function medalTierForRound(avgElapsedSec: number, wrongAnswers: number, budgetSec: number = EXERCISE_TIME_SEC): MedalTier {
  if (wrongAnswers <= 0 && avgElapsedSec <= budgetSec * 0.58) return 'gold';
  if (wrongAnswers <= 2 && avgElapsedSec <= budgetSec * 0.92) return 'silver';
  return 'bronze';
}
export function countGoldStars(starQualities: Record<string, MedalTier[] | undefined>): number {
  return Object.values(starQualities).reduce((sum, arr) => sum + (arr?.filter(q => q === 'gold').length ?? 0), 0);
}
export function unlockedTitlesForGold(goldStars: number): string[] {
  return TITLE_MILESTONES.filter(step => goldStars >= step.goldStars).map(step => step.title);
}
export function latestTitleForGold(goldStars: number): string {
  const titles = unlockedTitlesForGold(goldStars);
  return goldStars>=10?shieldFor(Math.floor(goldStars/10)).title:'متدرّب صغير';
}
export function grantedRewardsForTitles(titles: string[]): RewardInventory {
  const empty = { hints: 0, extraTime: 0 };
  return TITLE_MILESTONES.filter(step => titles.includes(step.title)).reduce((acc, step) => ({
    hints: acc.hints + step.reward.hints,
    extraTime: acc.extraTime + step.reward.extraTime,
  }), empty);
}

export function loseHeart(current: number): number {
  return Math.max(0, Math.min(MAX_HEARTS, Math.floor(current) - 1));
}

/** Speed-based feedback rating per single exercise relative to the level timer budget. */
export function exerciseStarsForSpeed(elapsedSec: number, budgetSec: number = EXERCISE_TIME_SEC): 1 | 2 | 3 {
  if (elapsedSec <= budgetSec * 0.45) return 3;
  if (elapsedSec <= budgetSec * 0.75) return 2;
  return 1;
}

/** Speed + remaining-hearts bonus tier for a finished 10-exercise round. */
export function gameStarsForSpeed(avgElapsedSec: number, heartsLeft: number, budgetSec: number = EXERCISE_TIME_SEC): 0 | 1 | 2 | 3 {
  if (heartsLeft <= 0) return 0;
  if (avgElapsedSec <= budgetSec * 0.48 && heartsLeft >= 3) return 3;
  if (avgElapsedSec <= budgetSec * 0.74 && heartsLeft >= 2) return 2;
  return 1;
}

/** Next cumulative star count (0..5) after completing one 10-exercise round with hearts left. */
export function nextStarCountAfterRound(currentStars: number, heartsLeft: number): number {
  const clamped = Math.max(0, Math.min(MAX_STARS_PER_GAME, Math.floor(currentStars)));
  if (heartsLeft <= 0) return clamped;
  return Math.min(MAX_STARS_PER_GAME, clamped + 1);
}

export function starsForHearts(heartsLeft: number): number {
  if (heartsLeft >= MAX_HEARTS) return 3;
  if (heartsLeft >= 3) return 2;
  if (heartsLeft >= 1) return 1;
  return 0;
}

export const PRAISES = ['أحسنت يا بطل!', 'رائع جدًا!', 'عمل عظيم!', 'أنت نجم!', 'برافو عليك!', 'ممتاز يا ذكي!'];
export const SPEED_PRAISES = ['سرعة خارقة! ⚡', 'برق ما شاء الله! 🚀', 'إجابة سريعة وذكية! 🌟', 'رائع وسريع يا بطل! 🏆'];
export const ENCOURAGES = ['حاول مرة أخرى، أنت تستطيع!', 'قريب جدًا! جرّب مجددًا', 'لا بأس، ركّز أكثر!'];
export function randomPraise(): string { return PRAISES[Math.floor(Math.random() * PRAISES.length)]; }
export function randomSpeedPraise(): string { return SPEED_PRAISES[Math.floor(Math.random() * SPEED_PRAISES.length)]; }
export function randomEncourage(): string { return ENCOURAGES[Math.floor(Math.random() * ENCOURAGES.length)]; }
export function advanceDot(current: number, tapped: number, total: number): number {
  return current < total && tapped === current ? current + 1 : current;
}

// ---------- Stars & progress (AsyncStorage, per device) ----------
export interface PlayProgress {
  stars: Record<string, number>; // `${gameId}-${level}` -> 0..5
  starQualities: Record<string, MedalTier[]>; // quality stored inside the 5 original stars
  completed: string[]; // legacy list kept for compatibility
  examPassed: Record<string, boolean>; // `${level}` -> true once level exam is passed
  totalStars: number;
  goldStars: number;
  titles: string[];
  rewards: RewardInventory;
  friendInvites: number;
  bestGroupFriends?: number;
  achievements?: AchievementState;
  sessions: PlaySession[];
  tutaUnified?: boolean;
  legacyExamUnlocked?: Record<string,boolean>;
}
export interface PlaySession {
  date: string; // yyyy-mm-dd local
  gameId: GameId;
  level: Level;
  score: number;
  total: number;
  stars: number;
  durationSec: number;
  timestamp: number;
}
export const EMPTY_PROGRESS: PlayProgress = { stars: {}, starQualities: {}, completed: [], examPassed: {}, totalStars: 0, goldStars: 0, titles: [], rewards: { hints: 0, extraTime: 0 }, friendInvites: 0, sessions: [] };
export function starKey(gameId: GameId, level: Level): string { return `${gameId}-${level}`; }
export function starsFor(p: PlayProgress, gameId: GameId, level: Level): number {
  return p.stars[starKey(gameId, level)] ?? 0;
}
export function starQualitiesFor(p: PlayProgress, gameId: GameId, level: Level): MedalTier[] {
  return p.starQualities?.[starKey(gameId, level)] ?? [];
}
export function isGameSolvedInLevel(p: PlayProgress, gameId: GameId, level: Level): boolean {
  return starsFor(p, gameId, level) > 0;
}
export function levelStars(p: PlayProgress, level: Level): number {
  return ALL_GAME_IDS.reduce((sum, g) => sum + starsFor(p, g, level), 0);
}
/** Active-path stars exclude retired Tuta games; lifetime history and rewards are retained. */
export function activeTutaStars(p: PlayProgress): number {
  return LEVELS.reduce((sum, level) => sum + levelStars(p, level), 0);
}
export function isExamPassed(p: PlayProgress, level: Level): boolean {
  return !!p.examPassed?.[String(level)];
}
export function canTakeLevelExam(p: PlayProgress, level: Level): boolean {
  return isDifficultyUnlocked(p, level); // Placement test available immediately; no star gate.
}
/** A level opens ONLY when the previous level's checkpoint exam has been passed (after reaching 60% stars). */
export function isDifficultyUnlocked(p: PlayProgress, level: Level): boolean {
  if (level === 1) return true;
  const prev = (level - 1) as Level;
  return isExamPassed(p, prev);
}
export function isLevelComplete(p: PlayProgress, level: Level): boolean {
  return canTakeLevelExam(p, level) && isExamPassed(p, level);
}
export function levelCompletion(p: PlayProgress, level: Level) {
  const solved = ALL_GAME_IDS.filter(g => isGameSolvedInLevel(p, g, level)).length;
  const stars = levelStars(p, level);
  const percent = Math.min(100, Math.round((stars / LEVEL_MAX_STARS) * 100));
  const examUnlocked = canTakeLevelExam(p,level);
  const examPassed = isExamPassed(p, level);
  return {
    solved,
    total: GAMES_PER_LEVEL,
    stars,
    maxStars: LEVEL_MAX_STARS,
    passStars: LEVEL_PASS_STARS,
    percent,
    examUnlocked,
    examPassed,
    unlocked: isDifficultyUnlocked(p, level),
    completed: examPassed,
  };
}
export function isLevelUnlocked(p: PlayProgress, _gameId: GameId, level: Level): boolean {
  return isDifficultyUnlocked(p, level);
}
export function recordExamPassed(p: PlayProgress, level: Level): PlayProgress {
  if (!isDifficultyUnlocked(p,level)) return p;
  return {
    ...p,
    examPassed: { ...(p.examPassed ?? {}), [String(level)]: true },
  };
}
/** Record a game completion with explicit earned stars (0..5) when completing 10-exercise star rounds. */
export function recordPlayResult(
  p: PlayProgress,
  gameId: GameId,
  level: Level,
  score: number,
  total: number,
  durationSec: number,
  explicitStars?: number,
  medalTier?: MedalTier,
): PlayProgress {
  const ratio = total ? score / total : 0;
  let earned = 0;
  if (typeof explicitStars === 'number') {
    earned = Math.max(0, Math.min(MAX_STARS_PER_GAME, Math.round(explicitStars)));
  } else if (ratio >= 0.9) earned = 3;
  else if (ratio >= 0.6) earned = 2;
  else if (ratio > 0) earned = 1;
  const k = starKey(gameId, level);
  const prev = p.stars[k] ?? 0;
  const best = Math.max(prev, earned);
  const completed = (gameId === 'colors' || gameId === 'shapes' || gameId === 'dots') && earned > 0 && !p.completed.includes(gameId)
    ? [...p.completed, gameId]
    : p.completed;
  const prevQualities = [...(p.starQualities?.[k] ?? [])].slice(0, best);
  while (prevQualities.length < best) prevQualities.push('bronze');
  if (best > 0) {
    const slot = best > prev ? best-1 : prevQualities.reduce((lowest,q,i)=>MEDAL_RANK[q]<MEDAL_RANK[prevQualities[lowest]]?i:lowest,0);
    const tier = medalTier ?? 'bronze';
    const prevTier = prevQualities[slot];
    if (!prevTier || MEDAL_RANK[tier] >= MEDAL_RANK[prevTier]) prevQualities[slot] = tier;
  }
  const starQualities = { ...(p.starQualities ?? {}), [k]: prevQualities };
  const goldStars = countGoldStars(starQualities);
  const titles = unlockedTitlesForGold(goldStars);
  const rewardsFromTitles = combinedGrants(titles,p.bestGroupFriends);
  const usedRewards = p.rewards ?? { hints: 0, extraTime: 0 };
  const rewards: RewardInventory = {
    hints: Math.max(0, rewardsFromTitles.hints - Math.max(0, combinedGrants(p.titles??[],p.bestGroupFriends).hints - usedRewards.hints)),
    extraTime: Math.max(0, rewardsFromTitles.extraTime - Math.max(0, combinedGrants(p.titles??[],p.bestGroupFriends).extraTime - usedRewards.extraTime)),
  };
  const now = new Date();
  const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return {
    ...p,
    stars: { ...p.stars, [k]: best },
    starQualities,
    completed,
    examPassed: { ...(p.examPassed ?? {}) },
    totalStars: p.totalStars + (best - prev),
    goldStars,
    achievements: awardAchievements(p.achievements,p.goldStars??countGoldStars(p.starQualities??{}),goldStars),
    titles,
    rewards,
    friendInvites: p.friendInvites ?? 0,
    bestGroupFriends: p.bestGroupFriends ?? 0,
    sessions: [...(p.sessions ?? []), { date, gameId, level, score, total, stars: earned, durationSec, timestamp: Date.now() }],
  };
}
export function sessionKey(s: PlaySession): string {
  return `${s.timestamp}|${s.gameId}|${s.level}|${s.score}|${s.total}|${s.stars}`;
}
export function mergePlayProgress(a: PlayProgress, b: PlayProgress): PlayProgress {
  const stars: Record<string, number> = {};
  const starQualities: Record<string, MedalTier[]> = {};
  const keys = new Set([...Object.keys(a.stars ?? {}), ...Object.keys(b.stars ?? {})]);
  keys.forEach(k => {
    const va = a.stars?.[k] ?? 0;
    const vb = b.stars?.[k] ?? 0;
    const best = Math.max(0, Math.min(MAX_STARS_PER_GAME, Math.max(va, vb)));
    if (best > 0) stars[k] = best;
    const qa = a.starQualities?.[k] ?? [];
    const qb = b.starQualities?.[k] ?? [];
    if (best > 0) {
      const merged: MedalTier[] = [];
      for (let i = 0; i < best; i++) {
        const ta = qa[i] ?? 'bronze';
        const tb = qb[i] ?? 'bronze';
        merged.push(MEDAL_RANK[ta] >= MEDAL_RANK[tb] ? ta : tb);
      }
      starQualities[k] = merged;
    }
  });
  const examPassed: Record<string, boolean> = {};
  const eKeys = new Set([...Object.keys(a.examPassed ?? {}), ...Object.keys(b.examPassed ?? {})]);
  eKeys.forEach(k => {
    if (a.examPassed?.[k] || b.examPassed?.[k]) examPassed[k] = true;
  });
  const completed = Array.from(new Set([...(a.completed ?? []), ...(b.completed ?? [])]));
  const byKey = new Map<string, PlaySession>();
  [...(a.sessions ?? []), ...(b.sessions ?? [])].forEach(s => {
    if (s && typeof s.timestamp === 'number') byKey.set(sessionKey(s), s);
  });
  const sessions = Array.from(byKey.values()).sort((x, y) => x.timestamp - y.timestamp);
  const totalStars = Object.values(stars).reduce((sum, v) => sum + v, 0);
  const goldStars = countGoldStars(starQualities);
  const titles = unlockedTitlesForGold(goldStars);
  const bestGroupFriends=Math.max(a.bestGroupFriends??0,b.bestGroupFriends??0);
  const rewardsFromTitles = combinedGrants(titles,bestGroupFriends);
  const rewardsA = a.rewards ?? { hints: 0, extraTime: 0 };
  const rewardsB = b.rewards ?? { hints: 0, extraTime: 0 };
  const grantedA = combinedGrants(a.titles ?? [],a.bestGroupFriends);
  const grantedB = combinedGrants(b.titles ?? [],b.bestGroupFriends);
  const usedHints = Math.max(grantedA.hints - rewardsA.hints, grantedB.hints - rewardsB.hints, 0);
  const usedExtraTime = Math.max(grantedA.extraTime - rewardsA.extraTime, grantedB.extraTime - rewardsB.extraTime, 0);
  const rewards = {
    hints: Math.max(0, rewardsFromTitles.hints - usedHints),
    extraTime: Math.max(0, rewardsFromTitles.extraTime - usedExtraTime),
  };
  return { stars, starQualities, completed, examPassed, totalStars, goldStars, titles, rewards, bestGroupFriends, ...(a.tutaUnified||b.tutaUnified?{tutaUnified:true}:{}),...(a.legacyExamUnlocked||b.legacyExamUnlocked?{legacyExamUnlocked:{...a.legacyExamUnlocked,...b.legacyExamUnlocked}}:{}), friendInvites: Math.max(a.friendInvites ?? 0, b.friendInvites ?? 0), achievements: (a.achievements?.protection?.until??0)>=(b.achievements?.protection?.until??0)?a.achievements??b.achievements:b.achievements, sessions };
}
export function todayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function lastNDays(n: number, end = new Date()): string[] {
  const days: string[] = [];
  for (let i = n - 1; i >= 0; i--) { const d = new Date(end); d.setDate(d.getDate() - i); days.push(todayKey(d)); }
  return days;
}
export function dayLabelAr(key: string): string {
  const names = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  return names[new Date(key + 'T12:00:00').getDay()];
}

// ---------- Embedded dino puzzle (assets/dino-game/dino-game.html, kept as-is) ----------
export const DINO_TOTAL = 8;
export function dinoStarsFor(score: number): number {
  if (score >= 8) return 3;
  if (score >= 6) return 2;
  if (score > 0) return 1;
  return 0;
}
export function dinoScoreRatio(score: number): number {
  return Math.max(0, Math.min(DINO_TOTAL, score)) / DINO_TOTAL;
}
export const DINO_WIN_PATTERN = /فزت|ركّبت كل|ganaste|todos los dinosaurios|أحسنت|رائع|مذهل|win|you won|all the dinosaurs/i;
export function isDinoWin(msgText: string, doneCount: number): boolean {
  return Number.isFinite(doneCount) && doneCount >= DINO_TOTAL && DINO_WIN_PATTERN.test(msgText);
}
export const DINO_WRONG_PATTERN = /ليس هذا لونه|انتبه للأرجل|مركّب بالفعل|no es su color|fíjate en las piernas|ya está puesta|not its color|watch the legs|already assembled/i;
export function isDinoWrong(msgText: string): boolean {
  return DINO_WRONG_PATTERN.test(msgText);
}

// ---------- Educational data (Arabic) ----------
export interface LetterItem { letter: string; word: string; emoji: string }
export const LETTERS: LetterItem[] = [
  { letter: 'أ', word: 'أسد', emoji: '🦁' }, { letter: 'ب', word: 'بطة', emoji: '🦆' },
  { letter: 'ت', word: 'تفاح', emoji: '🍎' }, { letter: 'ث', word: 'ثعلب', emoji: '🦊' },
  { letter: 'ج', word: 'جمل', emoji: '🐪' }, { letter: 'ح', word: 'حصان', emoji: '🐴' },
  { letter: 'خ', word: 'خروف', emoji: '🐑' }, { letter: 'د', word: 'دجاجة', emoji: '🐔' },
  { letter: 'ر', word: 'رجل', emoji: '🧑' }, { letter: 'س', word: 'سمكة', emoji: '🐟' },
  { letter: 'ش', word: 'شمس', emoji: '☀️' }, { letter: 'ص', word: 'صقر', emoji: '🦅' },
  { letter: 'ض', word: 'ضفدع', emoji: '🐸' }, { letter: 'ط', word: 'طائرة', emoji: '✈️' },
  { letter: 'ع', word: 'عنب', emoji: '🍇' }, { letter: 'ف', word: 'فيل', emoji: '🐘' },
  { letter: 'ق', word: 'قمر', emoji: '🌙' }, { letter: 'ك', word: 'كتاب', emoji: '📚' },
  { letter: 'ل', word: 'ليمون', emoji: '🍋' }, { letter: 'م', word: 'موز', emoji: '🍌' },
  { letter: 'ن', word: 'نجمة', emoji: '⭐' }, { letter: 'هـ', word: 'هدهد', emoji: '🐦' },
  { letter: 'و', word: 'وردة', emoji: '🌹' }, { letter: 'ي', word: 'يد', emoji: '✋' },
];
export const NUMBERS_AR = Array.from({length:41},(_,n)=>String(n).replace(/[0-9]/g,d=>'٠١٢٣٤٥٦٧٨٩'[Number(d)]));
export const NUMBER_WORDS = ['صفر', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة','أحد عشر','اثنا عشر','ثلاثة عشر','أربعة عشر','خمسة عشر','ستة عشر','سبعة عشر','ثمانية عشر','تسعة عشر','عشرون'];
export interface ColorItem { name: string; hex: string; emoji: string }
export const ALL_COLORS: ColorItem[] = [
  { name: 'أحمر', hex: '#D94C50', emoji: '🍎' }, { name: 'أزرق', hex: '#2868C7', emoji: '🔵' },
  { name: 'أخضر', hex: '#21866B', emoji: '🍏' }, { name: 'أصفر', hex: '#F2BC30', emoji: '🍌' },
  { name: 'برتقالي', hex: '#F97316', emoji: '🍊' }, { name: 'بنفسجي', hex: '#8B5CF6', emoji: '🍇' },
  { name: 'وردي', hex: '#EC4899', emoji: '🌸' }, { name: 'بني', hex: '#92400E', emoji: '🍫' }, {name:'أسود',hex:'#222222',emoji:'⚫'}, {name:'أبيض',hex:'#FFFFFF',emoji:'⚪'},
];
export interface ShapeItem { name: string; icon: string; emoji: string }
export const ALL_SHAPES: ShapeItem[] = [
  { name: 'دائرة', icon: 'circle', emoji: '🔴' }, { name: 'مربع', icon: 'square', emoji: '🟥' },
  { name: 'مثلث', icon: 'triangle', emoji: '🔺' }, { name: 'مستطيل', icon: 'rectangle', emoji: '▭' },
  { name: 'نجمة', icon: 'star', emoji: '⭐' }, { name: 'قلب', icon: 'heart', emoji: '❤️' },
  { name: 'معين', icon: 'diamond', emoji: '◆' }, { name: 'بيضاوي', icon: 'ellipse', emoji: '🥚' }, {name:'خماسي',icon:'pentagon',emoji:'⬟'}, {name:'سداسي',icon:'hexagon',emoji:'⬢'},
];
export interface AnimalItem { name: string; emoji: string; sound: string; soundKey: string; home: string; food: string }
export const ANIMALS: AnimalItem[] = [
  { name: 'أسد', emoji: '🦁', sound: 'زئير', soundKey: 'animal-lion', home: 'السافانا', food: 'اللحم' },
  { name: 'أرنب', emoji: '🐰', sound: 'نقر', soundKey: 'animal-rabbit', home: 'الجحر', food: 'الجزر' },
  { name: 'قطة', emoji: '🐱', sound: 'مواء', soundKey: 'animal-cat', home: 'البيت', food: 'اللحوم' },
  { name: 'كلب', emoji: '🐶', sound: 'هوهو', soundKey: 'animal-dog', home: 'البيت', food: 'اللحوم والطعام' },
  { name: 'حصان', emoji: '🐴', sound: 'صهيل', soundKey: 'animal-horse', home: 'الإسطبل', food: 'الشعير والعشب' },
  { name: 'بقرة', emoji: '🐮', sound: 'خوار', soundKey: 'animal-cow', home: 'المزرعة', food: 'العشب' },
  { name: 'دجاجة', emoji: '🐔', sound: 'نقنقة', soundKey: 'animal-chicken', home: 'المزرعة', food: 'الحبوب' },
  { name: 'سمكة', emoji: '🐟', sound: 'أصوات تحت الماء', soundKey: 'animal-fish', home: 'الماء', food: 'العوالق' },
  { name: 'فيل', emoji: '🐘', sound: 'بوق', soundKey: 'animal-elephant', home: 'الغابة', food: 'الأوراق والفواكه' },
  { name: 'قرد', emoji: '🐵', sound: 'صراخ', soundKey: 'animal-monkey', home: 'الشجرة', food: 'الموز' },
  { name: 'ضفدع', emoji: '🐸', sound: 'نقيق', soundKey: 'animal-frog', home: 'البحيرة', food: 'الحشرات' },
  { name: 'عصفور', emoji: '🐦', sound: 'زقزقة', soundKey: 'animal-bird', home: 'العش على الشجرة', food: 'البذور' },
  { name: 'نحلة', emoji: '🐝', sound: 'طنين', soundKey: 'animal-bee', home: 'الخلية', food: 'رحيق الزهور' },
  { name: 'فراشة', emoji: '🦋', sound: 'رفرفة الأجنحة', soundKey: 'animal-butterfly', home: 'الحديقة', food: 'رحيق الزهور' },
  { name: 'نمر', emoji: '🐯', sound: 'زمجرة', soundKey: 'animal-tiger', home: 'الغابة', food: 'اللحم' },
  { name: 'ذئب', emoji: '🐺', sound: 'عواء', soundKey: 'animal-wolf', home: 'الغابة', food: 'اللحم' },
  { name: 'بطة', emoji: '🦆', sound: 'بطبطة', soundKey: 'animal-duck', home: 'البحيرة', food: 'الحبوب والنباتات' },
  { name: 'ماعز', emoji: '🐐', sound: 'ثغاء', soundKey: 'animal-goat', home: 'المزرعة', food: 'العشب' },
  { name: 'حمار', emoji: '🫏', sound: 'نهيق', soundKey: 'animal-donkey', home: 'المزرعة', food: 'القش والعشب' },
  {name:'بومة',emoji:'🦉',sound:'نعق',soundKey:'animal-owl',home:'جوف الشجرة',food:'القوارض'},
  {name:'خروف',emoji:'🐑',sound:'ثغاء',soundKey:'animal-sheep',home:'الحظيرة',food:'العشب'},
  {name:'إوزة',emoji:'🪿',sound:'صياح',soundKey:'animal-goose',home:'ضفة النهر',food:'النباتات المائية'},
  {name:'ديك رومي',emoji:'🦃',sound:'قرقرة',soundKey:'animal-turkey',home:'الفناء',food:'الحبوب والحشرات'},
  { name: 'ببغاء', emoji: '🦜', sound: 'صياح', soundKey: 'animal-parrot', home: 'القفص', food: 'البذور والفواكه' },
];
export function animalsForLevel(level: Level): AnimalItem[] {
  const count = level === 1 ? 12 : level === 2 ? 14 : level === 3 ? 16 : level === 4 ? 20 : ANIMALS.length;
  return ANIMALS.slice(0, count);
}
export const COUNT_OBJECTS = [
  { emoji: '🍎', name: 'تفاحة' }, { emoji: '⭐', name: 'نجمة' }, { emoji: '🌸', name: 'زهرة' },
  { emoji: '🐣', name: 'فرخ' }, { emoji: '🍌', name: 'موزة' }, { emoji: '🚗', name: 'سيارة' },
  { emoji: '🎈', name: 'بالونة' }, { emoji: '🐞', name: 'خنفساء' }, { emoji: '🍐', name: 'كمثرى' }, { emoji: '🐟', name: 'سمكة' }, { emoji: '🥕', name: 'جزرة' }, { emoji: '🪁', name: 'طائرة ورقية' }, { emoji: '🐢', name: 'سلحفاة' }, { emoji: '🪐', name: 'كوكب' }, { emoji: '🍒', name: 'حبة كرز' },
];
export const SHADOW_OBJECTS = [
  { id: 'cat', emoji: '🐱', name: 'قطة' }, { id: 'lion', emoji: '🦁', name: 'أسد' },
  { id: 'rabbit', emoji: '🐰', name: 'أرنب' }, { id: 'elephant', emoji: '🐘', name: 'فيل' },
  { id: 'car', emoji: '🚗', name: 'سيارة' }, { id: 'plane', emoji: '✈️', name: 'طائرة' },
  { id: 'tree', emoji: '🌳', name: 'شجرة' }, { id: 'flower', emoji: '🌸', name: 'زهرة' },
  { id: 'apple', emoji: '🍎', name: 'تفاحة' }, { id: 'star', emoji: '⭐', name: 'نجمة' },
  { id: 'dino', emoji: '🦕', name: 'ديناصور' }, { id: 'butterfly', emoji: '🦋', name: 'فراشة' },
];
export const SEQ_EMOJIS = ['🍎', '🐶', '⭐', '🌸', '🚗', '🎈', '🍌', '🦋', '🐢', '🌈', '🍓', '🐝', '🍋', '🐬', '🪁', '🍄', '🐙', '🍉', '🦉', '🚲', '🥕', '🪐', '🐠', '🍒'];
export const MISSING_POOL = ['🍎', '🐶', '⭐', '🌸', '🚗', '🎈', '🍌', '🦋', '🐢', '🌈', '🍓', '🐝', '🍇', '⚽', '🎁', '🌙', '🦉', '🐬', '🪁', '🍄', '🍉', '🦒', '🚲', '🥕', '🪐', '🐠', '🍒'];

// ---------- Question generators (pure, testable, scaling across levels 1..5) ----------
export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export function pick<T>(arr: readonly T[], n: number): T[] { return shuffle(arr).slice(0, n); }
export function randomInt(min: number, max: number): number { return Math.floor(Math.random() * (max - min + 1)) + min; }

export function answerOptionsForLevel(level:Level){return level+2;}
export function levelConfig(level: Level) {
 const i=level-1;
 return {letterPool:[10,14,18,22,24][i],numMax:[10,12,14,17,20][i],countMax:[10,11,12,14,16][i],mathMax:[6,9,12,16,20][i],opts:answerOptionsForLevel(level),rounds:10,stepMax:[1,2,3,4,5][i],seqLen:[2,3,3,4,5][i],missCount:[3,4,5,6,7][i],gridN:[3,4,5,6,7][i],showMs:[2600,2200,1800,1400,1100][i]};
}

export interface QuizOption {
  id: string;
  label: string;
  emoji?: string;
  correct: boolean;
  colorHex?: string;
  icon?: string;
  shadow?: boolean;
}
export interface QuizQuestion {
  prompt: string;
  speakText: string;
  displayEmoji?: string;
  displayText?: string;
  displayShadow?: boolean;
  answerMode?: 'text' | 'visual';
  options: QuizOption[];
  sourceGameId?: GameId;
  animalSoundKey?: string;
}
function withCorrect(target: QuizOption, wrongs: QuizOption[]): QuizOption[] { return shuffle([target, ...wrongs]); }

export function genLettersQ(level: Level): QuizQuestion {
  const cfg = levelConfig(level); const pool = LETTERS.slice(0, cfg.letterPool);
  const t = pool[randomInt(0, pool.length - 1)];
  const wrongs = pick(pool.filter(l => l.letter !== t.letter), cfg.opts - 1);
  return { prompt: `ما الحرف الذي يبدأ به "${t.word}"؟`, speakText: `ما الحرف الذي يبدأ به ${t.word}؟`, displayEmoji: t.emoji, displayText: t.word, answerMode: 'text',
    options: withCorrect({ id: t.letter, label: t.letter, correct: true }, wrongs.map(w => ({ id: w.letter, label: w.letter, correct: false }))) };
}
export function genLetterWordQ(level: Level): QuizQuestion {
  const cfg = levelConfig(level); const pool = LETTERS.slice(0, cfg.letterPool);
  const t = pool[randomInt(0, pool.length - 1)];
  const wrongs = pick(LETTERS.filter(l => l.word !== t.word && l.letter !== t.letter), cfg.opts - 1);
  return { prompt: `أي كلمة تبدأ بحرف "${t.letter}"؟`, speakText: `أي كلمة تبدأ بحرف ${t.letter}؟`, displayText: t.letter, answerMode: 'text',
    options: withCorrect({ id: t.word, label: t.word, correct: true }, wrongs.map(w => ({ id: w.word, label: w.word, correct: false }))) };
}
export function genNumbersQ(level: Level): QuizQuestion {
  const cfg = levelConfig(level); const t = randomInt(1, cfg.numMax);
  const wrongs = new Set<number>();
  while (wrongs.size < cfg.opts - 1) { const w = randomInt(1, cfg.numMax); if (w !== t) wrongs.add(w); }
  return { prompt: `أين الرقم ${NUMBER_WORDS[t]}؟`, speakText: `أين الرقم ${NUMBER_WORDS[t]}؟`, displayEmoji: '🔢', displayText: NUMBER_WORDS[t],
    options: withCorrect({ id: String(t), label: NUMBERS_AR[t], correct: true }, [...wrongs].map(w => ({ id: String(w), label: NUMBERS_AR[w], correct: false }))) };
}
export function genCountingQ(level: Level): QuizQuestion {
  const cfg = levelConfig(level); const obj = COUNT_OBJECTS[randomInt(0, COUNT_OBJECTS.length - 1)];
  const count = randomInt(1, cfg.countMax); const wrongs = new Set<number>();
  pick(Array.from({length: cfg.countMax + 1}, (_, i) => i + 1).filter(w => w !== count), cfg.opts - 1).forEach(w => wrongs.add(w));
  return { prompt: `كم ${obj.name} ترى؟`, speakText: `كم ${obj.name} ترى؟`, displayEmoji: obj.emoji.repeat(count),
    options: withCorrect({ id: String(count), label: NUMBERS_AR[count] ?? String(count), correct: true }, [...wrongs].map(w => ({ id: String(w), label: NUMBERS_AR[w] ?? String(w), correct: false }))) };
}
export function genColorsQ(level: Level): QuizQuestion {
  const cfg = levelConfig(level); const pool = ALL_COLORS;
  const t = pool[randomInt(0, pool.length - 1)];
  const wrongs = pick(pool.filter(c => c.name !== t.name), cfg.opts - 1);
  const colorVisuals: Record<string,string> = {'أحمر':'🔴','أزرق':'🔵','أخضر':'🟢','أصفر':'🟡','برتقالي':'🟠','بنفسجي':'🟣','وردي':'🩷','بني':'🟤','أسود':'⚫','أبيض':'⚪'};
  return { prompt: 'ما اسم هذا اللون؟', speakText: 'ما اسم هذا اللون؟', displayEmoji: colorVisuals[t.name], answerMode: 'text',
    options: withCorrect({ id:t.name,label:t.name,correct:true }, wrongs.map(w=>({id:w.name,label:w.name,correct:false}))) };
}
export function genShapesQ(level: Level): QuizQuestion {
  const cfg = levelConfig(level); const pool = ALL_SHAPES;
  const t = pool[randomInt(0, pool.length - 1)];
  const wrongs = pick(pool.filter(s => s.name !== t.name), cfg.opts - 1);
  return { prompt: 'ما اسم هذا الشكل؟', speakText: 'ما اسم هذا الشكل؟', displayEmoji:t.emoji, answerMode:'text',
    options: withCorrect({id:t.name,label:t.name,correct:true},wrongs.map(w=>({id:w.name,label:w.name,correct:false}))) };
}
export function genAnimalsQ(level: Level): QuizQuestion {
  const cfg = levelConfig(level); const pool = animalsForLevel(level); const t = pool[randomInt(0, pool.length - 1)];
  if (level <= 2 || Math.random() < 0.65) {
    const wrongs = pick(pool.filter(a => a.name !== t.name), cfg.opts - 1);
    return { prompt: 'ما اسم هذا الحيوان؟', speakText: 'ما اسم هذا الحيوان؟', displayEmoji: t.emoji, answerMode: 'text',
      options: withCorrect({ id: t.name, label: t.name, correct: true }, wrongs.map(w => ({ id: w.name, label: w.name, correct: false }))) };
  }
  if (level === 3) {
    const homes = [...new Set(ANIMALS.map(a => a.home))].filter(h => h !== t.home);
    const wrongs = pick(homes, cfg.opts - 1);
    return { prompt: `أين يعيش الـ${t.name}؟`, speakText: `أين يعيش ${t.name}؟`, displayEmoji: t.emoji, answerMode: 'text',
      options: withCorrect({ id: t.home, label: t.home, correct: true }, wrongs.map(h => ({ id: h, label: h, correct: false }))) };
  }
  const canonicalFood = (f:string) => f === 'اللحوم' ? 'اللحم' : f;
  const foods = [...new Set(ANIMALS.map(a => canonicalFood(a.food)))].filter(f => f !== canonicalFood(t.food));
  const wrongs = pick(foods, cfg.opts - 1);
  return { prompt: `ماذا يأكل الـ${t.name}؟`, speakText: `ماذا يأكل ${t.name}؟`, displayEmoji: t.emoji,
    options: withCorrect({ id: t.food, label: t.food, correct: true }, wrongs.map(f => ({ id: f, label: f, correct: false }))) };
}
export function genAnimalSoundQ(level: Level): QuizQuestion {
  const cfg = levelConfig(level); const pool = ANIMALS.slice(0,Math.min(ANIMALS.length,14+(level-1)*3)).filter(a=>!['animal-rabbit','animal-fish','animal-butterfly'].includes(a.soundKey)); const t = pool[randomInt(0, pool.length - 1)];
  const optionCount = cfg.opts;
  const wrongs = pick(pool.filter(a => a.name !== t.name), optionCount - 1);
  return { prompt:'أي حيوان يصدر هذا الصوت؟', speakText:'أي حيوان يصدر هذا الصوت؟', displayEmoji: '🔊', answerMode: 'text', animalSoundKey: t.soundKey,
    options: withCorrect({ id: t.name, label: t.name, correct: true }, wrongs.map(w => ({ id: w.name, label: w.name, correct: false }))) };
}
export function genMathQ(level: Level): QuizQuestion {
  const cfg = levelConfig(level); const isAdd = level === 1 ? true : Math.random() > 0.4;
  let a = randomInt(1, cfg.mathMax); let b = randomInt(1, cfg.mathMax);
  if (!isAdd && b > a) { const tmp = a; a = b; b = tmp; }
  const ans = isAdd ? a + b : a - b; const wrongs = new Set<number>();
  pick(Array.from({length: 12}, (_, i) => Math.max(0, ans - 5) + i).filter(w => w !== ans), cfg.opts - 1).forEach(w => wrongs.add(w));
  const sym = isAdd ? '+' : '−';
  return { prompt: `ما ناتج ${a} ${sym} ${b}؟`, speakText: `ما ناتج ${a} ${isAdd ? 'زائد' : 'ناقص'} ${b}؟`, displayText: `${a} ${sym} ${b} = ؟`,
    options: withCorrect({ id: String(ans), label: NUMBERS_AR[ans] ?? String(ans), correct: true }, [...wrongs].map(w => ({ id: String(w), label: NUMBERS_AR[w] ?? String(w), correct: false }))) };
}
export function genOddOneQ(level: Level): QuizQuestion {
  const sets: { emoji: string; name: string }[][] = [
    [{ emoji: '🍎', name: 'تفاح' }, { emoji: '🍌', name: 'موز' }, { emoji: '🍇', name: 'عنب' }, { emoji: '🍓', name: 'فراولة' }, { emoji: '🚗', name: 'سيارة' }],
    [{ emoji: '🐶', name: 'كلب' }, { emoji: '🐱', name: 'قطة' }, { emoji: '🐰', name: 'أرنب' }, { emoji: '🐴', name: 'حصان' }, { emoji: '🦅', name: 'صقر' }],
    [{ emoji: '⭐', name: 'نجمة' }, { emoji: '🌙', name: 'قمر' }, { emoji: '☀️', name: 'شمس' }, { emoji: '☁️', name: 'سحابة' }, { emoji: '🍎', name: 'تفاحة' }],
    [{ emoji: '🔴', name: 'أحمر' }, { emoji: '🔵', name: 'أزرق' }, { emoji: '🟢', name: 'أخضر' }, { emoji: '🟡', name: 'أصفر' }, { emoji: '🐶', name: 'كلب' }],
    [{emoji:'🥕',name:'جزرة'},{emoji:'🥦',name:'بروكلي'},{emoji:'🥒',name:'خيار'},{emoji:'🍆',name:'باذنجان'},{emoji:'📚',name:'كتب'}],
    [{emoji:'🚗',name:'سيارة'},{emoji:'🚲',name:'دراجة'},{emoji:'🚌',name:'حافلة'},{emoji:'🚆',name:'قطار'},{emoji:'🐢',name:'سلحفاة'}],
    [{emoji:'🎸',name:'غيتار'},{emoji:'🎺',name:'بوق'},{emoji:'🥁',name:'طبل'},{emoji:'🎻',name:'كمان'},{emoji:'🍋',name:'ليمون'}],
    [{emoji:'🐟',name:'سمكة'},{emoji:'🐙',name:'أخطبوط'},{emoji:'🦀',name:'سلطعون'},{emoji:'🐬',name:'دلفين'},{emoji:'🐪',name:'جمل'}],
    [{emoji:'👟',name:'حذاء'},{emoji:'🧥',name:'معطف'},{emoji:'🧤',name:'قفاز'},{emoji:'🧢',name:'قبعة'},{emoji:'🌳',name:'شجرة'}],
    [{emoji:'🔨',name:'مطرقة'},{emoji:'🪚',name:'منشار'},{emoji:'🔧',name:'مفتاح ربط'},{emoji:'🪛',name:'مفك'},{emoji:'🍓',name:'فراولة'}],
    [{ emoji: '✏️', name: 'قلم' }, { emoji: '📚', name: 'كتاب' }, { emoji: '📐', name: 'مثلث' }, { emoji: '🎒', name: 'حقيبة' }, { emoji: '🍕', name: 'بيتزا' }],
  ];
  const set = sets[randomInt(0, sets.length - 1)];
  const odd = { ...set[set.length - 1], isOdd: true };
  const cat=sets.indexOf(set);
  const extra=[['🍐','🍊'],['🐐','🐑'],['🪐','☄️'],['🟠','🟣'],['🌽','🧅'],['🚕','🚙'],['🪈','🪇'],['🐠','🦈'],['🧦','👕'],['🧰','🪓'],['🖍️','📏']][cat];
  const pool=[...set.slice(0,-1),...extra.map(emoji=>({emoji,name:emoji}))];
  const regulars=pick(pool,levelConfig(level).opts-1).map(s=>({...s,isOdd:false}));
  return { prompt: 'ما الشيء المختلف؟', speakText: 'ما الشيء المختلف؟', displayEmoji: '🔍',
    options: shuffle([odd, ...regulars]).map(s => ({ id: s.name + s.emoji, label: s.name, emoji: s.emoji, correct: s.isOdd })) };
}
export function genSequenceQ(level: Level): QuizQuestion {
  const cfg = levelConfig(level);
  const start = randomInt(1, 10 + level * 2);
  const step = randomInt(1, cfg.stepMax);
  const seq = [start, start + step, start + step * 2];
  const missing = start + step * 3;
  const wrongs = new Set<number>();
  pick(Array.from({length:15},(_,i)=>Math.max(1,missing-7)+i).filter(w=>w!==missing),cfg.opts-1).forEach(w=>wrongs.add(w));
  return { prompt: 'ما الرقم التالي في الترتيب؟', speakText: 'ما الرقم التالي في الترتيب؟',
    displayText: [...seq.map(n => NUMBERS_AR[n] ?? String(n)), '؟'].join(' ← '),
    options: withCorrect({ id: String(missing), label: NUMBERS_AR[missing] ?? String(missing), correct: true }, [...wrongs].map(w => ({ id: String(w), label: NUMBERS_AR[w] ?? String(w), correct: false }))) };
}

/** New focus/observation game #19: Shadow Match */
export function genShadowMatchQ(level: Level): QuizQuestion {
  const cfg = levelConfig(level);
  const pool = SHADOW_OBJECTS;
  const target = pool[randomInt(0, pool.length - 1)];
  const wrongs = pick(pool.filter(o => o.id !== target.id), cfg.opts - 1);
  return {
    prompt: `أي ظل ينتمي إلى "${target.name}"؟`,
    speakText: `أي ظل ينتمي إلى ${target.name}؟`,
    displayEmoji: target.emoji,
    displayText: target.name,
    options: withCorrect(
      { id: target.id, label: target.name, emoji: target.emoji, shadow: true, correct: true },
      wrongs.map(w => ({ id: w.id, label: w.name, emoji: w.emoji, shadow: true, correct: false })),
    ),
  };
}

/** New logic/intelligence game #20: Complete the visual pattern */
export function genPatternCompleteQ(level: Level): QuizQuestion {
  const cfg = levelConfig(level);
  const symbols = pick(SEQ_EMOJIS, level <= 2 ? 2 : 3);
  const [a, b, c] = symbols;
  const templates = level <= 2
    ? [
        { seq: [a, b, a, b], ans: a },
        { seq: [a, a, b, a, a], ans: b },
      ]
    : level <= 4
      ? [
          { seq: [a, b, c, a, b], ans: c },
          { seq: [a, b, b, a, b], ans: b },
        ]
      : [
          { seq: [a, b, c, c, b], ans: a },
          { seq: [a, a, b, c, a, a, b], ans: c },
        ];
  const chosen = templates[randomInt(0, templates.length - 1)];
  const wrongs = pick(SEQ_EMOJIS.filter(e => e !== chosen.ans), cfg.opts - 1);
  return {
    prompt: 'ما الشكل التالي لإكمال النمط؟',
    speakText: 'ما الشكل التالي لإكمال النمط؟',
    displayText: `${chosen.seq.join('  ')}  ←  ؟`,
    options: withCorrect(
      { id: chosen.ans, label: chosen.ans, emoji: chosen.ans, correct: true },
      wrongs.map(w => ({ id: w, label: w, emoji: w, correct: false })),
    ),
  };
}

export const GENERATORS: Record<string, (level: Level) => QuizQuestion> = {
  letters: genLettersQ,
  'letter-word': genLetterWordQ,
  numbers: genNumbersQ,
  counting: genCountingQ,
  colors: genColorsQ,
  shapes: genShapesQ,
  animals: genAnimalsQ,
  'animal-sound': genAnimalSoundQ,
  math: genMathQ,
  'odd-one': genOddOneQ,
  sequence: genSequenceQ,
  'shadow-match': genShadowMatchQ,
  'pattern-complete': genPatternCompleteQ,
};

const EXAM_GAME_POOL: GameId[] = [
  'colors', 'shapes', 'letters', 'letter-word', 'numbers', 'counting',
  'animals', 'animal-sound', 'odd-one', 'shadow-match', 'math', 'sequence', 'pattern-complete',
];

/** Build the 10-question checkpoint exam sampling across the level's games. */
export function generateLevelExam(level: Level): QuizQuestion[] {
  const chosenGames = pick(EXAM_GAME_POOL, EXAM_QUESTIONS_COUNT);
  return chosenGames.map(gid => ({
    ...GENERATORS[gid](level),
    sourceGameId: gid,
  }));
}

export function roundsFor(_gameId: GameId, _level: Level): number {
  return exercisesForLevel(_level);
}

function combinedGrants(titles:string[],friends=0):RewardInventory { const a=grantedRewardsForTitles(titles), b=groupGrant(friends); return {hints:a.hints+b.hints,extraTime:a.extraTime+b.extraTime}; }
export function recordGroupCompletion(p:PlayProgress,friends:number):PlayProgress {
 const previous=p.bestGroupFriends??0, best=Math.max(previous,Math.min(5,Math.max(0,Math.floor(friends)||0)));
 const a=groupGrant(previous), b=groupGrant(best);
 return {...p,bestGroupFriends:best,rewards:{hints:p.rewards.hints+b.hints-a.hints,extraTime:p.rewards.extraTime+b.extraTime-a.extraTime}};
}
