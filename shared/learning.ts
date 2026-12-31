import { z } from "zod";
import { TECHNIQUE_SPECS } from "./technique-specs";
export { TECHNIQUE_SPECS } from "./technique-specs";

export const GRADES = [
  { id: "kg", label: "الروضة", short: "روضة", level: "تمهيدي" },
  { id: "g1", label: "الصف الأول", short: "الأول", level: "1" },
  { id: "g2", label: "الصف الثاني", short: "الثاني", level: "2" },
  { id: "g3", label: "الصف الثالث", short: "الثالث", level: "3" },
  { id: "g4", label: "الصف الرابع", short: "الرابع", level: "4" },
  { id: "g5", label: "الصف الخامس", short: "الخامس", level: "5" },
  { id: "g6", label: "الصف السادس", short: "السادس", level: "6" },
  { id: "g7", label: "الصف السابع", short: "السابع", level: "7" },
  { id: "g8", label: "الصف الثامن", short: "الثامن", level: "8" },
] as const;

export const SUBJECTS = [
  "العلوم",
  "الرياضيات",
  "اللغة العربية",
  "الدراسات الاجتماعية",
  "اللغة الإنجليزية",
  "أخرى",
] as const;

export const TECHNIQUES = [
  {
    id: "point",
    name: "التعلم النقطي",
    code: "P-PIC 6",
    color: "#D84440",
    icon: "dots-grid",
    principle: "مشاهدة نقاط متفرقة تتحول إلى شكل أو حرف، ثم وصلها وإعادة تكوينها على شريط شفاف مع تحقق ضوئي.",
  },
  {
    id: "color",
    name: "التعلم الضوئي (اللوني)",
    code: "L-PIC 7",
    color: "#8B5AB7",
    icon: "palette",
    principle: "اكتشاف الأجزاء المفرغة وتلوينها وتركيبها ومقارنتها بالنموذج المضاء.",
  },
  {
    id: "millimetric",
    name: "التعلم الميليمتري",
    code: "M-PIC 8",
    color: "#E3A63B",
    icon: "grid",
    principle: "استخدام شبكة مربعات/وحدات لتمثيل الشكل وتحديد مواقع الأجزاء وعلاقاتها.",
  },
  {
    id: "abstract",
    name: "التعلم التجريدي",
    code: "A-PIC 9",
    color: "#4B8651",
    icon: "shape-outline",
    principle: "تبسيط الفكرة الواقعية إلى أشكال هندسية أو وحدات صغيرة ثم تجميعها لتكوين الفكرة.",
  },
  {
    id: "synthetic",
    name: "التعلم التركيبي",
    code: "IN-PIC 10",
    color: "#D0B72D",
    icon: "puzzle-outline",
    principle: "ترتيب قطع تعليمية مرقمة أو مفككة على شريط شفاف لتركيب الكل ومقارنته بالنموذج.",
  },
  {
    id: "analytical",
    name: "التعلم التحليلي",
    code: "AN-PIC 11",
    color: "#337DA6",
    icon: "magnify-scan",
    principle: "تحليل عنصر أو صورة مركبة إلى أجزائها الأساسية، وتسميتها وتحديد وظيفة كل جزء.",
  },
  {
    id: "motivational",
    name: "التعلم التحفيزي",
    code: "M-PIC 12",
    color: "#28A36D",
    icon: "star-four-points",
    principle: "اكتشاف رمز مخفي داخل شكل جذاب، ثم ابتكار مشهد جديد انطلاقاً من الرمز.",
  },
  {
    id: "mental",
    name: "التعلم الذهني",
    code: "Me-PIC 13",
    color: "#E79562",
    icon: "head-lightbulb",
    principle: "حل تسلسل أو مسألة ذهنية خطوةً خطوة، ثم التحقق باختيار شفاف على شريط أو إسقاط ضوئي.",
  },
  {
    id: "cumulative",
    name: "التعلم التراكمي",
    code: "CU-PIC 14",
    color: "#E5AF2E",
    icon: "layers-triple-outline",
    principle: "إضافة طبقات شفافة متتابعة؛ تحمل كل طبقة جزءًا جديدًا من المفهوم حتى يظهر النظام الكامل.",
  },
  {
    id: "exploratory",
    name: "التعلم الاستكشافي",
    code: "Ex-PIC 15",
    color: "#6A91C6",
    icon: "compass-outline",
    principle: "البحث عن عناصر تعليمية مخفية أو مموهة داخل مشهد قصصي أو صورة، ثم حفظ مواقعها.",
  },
  {
    id: "spatial",
    name: "التعلم الفراغي",
    code: "3D-PIC 16",
    color: "#4B91C6",
    icon: "cube-outline",
    principle: "فهم العلاقات المكانية والأشكال المجسمة من مشهد ثلاثي الأبعاد، ثم إعادة تمثيلها بورق أو مجسم آمن.",
  },
  {
    id: "kinetic",
    name: "التعلم الديناميكي (الحركي)",
    code: "Mc-PIC 17",
    color: "#82B67A",
    icon: "motion-play-outline",
    principle: "ملاحظة حركة أو تغير تدريجي وتمثيل مراحله بحركة جسم أو ترتيب بطاقات ومجسمات.",
  },
  {
    id: "artistic",
    name: "التعلم الفني",
    code: "Ar-PIC 18",
    color: "#E2823F",
    icon: "brush-variant",
    principle: "صنع شكل أو دمية أو عنصر بصري بقص ولصق ورق آمن، ثم استخدامه لتمثيل المعلومة.",
  },
  {
    id: "narrative",
    name: "التعلم القصصي",
    code: "S-PIC 19",
    color: "#7789B3",
    icon: "book-open-page-variant-outline",
    principle: "تضمين المفهوم في قصة قصيرة ذات شخصيات وأحداث متسلسلة، ثم تمثيلها بمشهد أو خيال ظل.",
  },
] as const;

export const SPECIAL_PATHS = [
  {
    id: "hologram",
    name: "مسار الهولوغرام",
    code: "مشاهدة ثم تطبيق",
    color: "#4C78D0",
    icon: "cube-scan",
    principle: "مشاهدة تمثيل مرئي/هولوغرامي للمعلومة أولًا، ثم إعادة تركيبها أو تطبيقها للتحقق من الفهم.",
  },
  {
    id: "shadow",
    name: "مسار خيال الظل",
    code: "إعادة التركيب بالظل",
    color: "#675296",
    icon: "projector-screen-outline",
    principle: "إعادة تمثيل عناصر الدرس بقطع أو دمى وظلال على شاشة بسيطة، مع إشراف بالغ وعدم توجيه الضوء إلى العين.",
  },
] as const;

export const ALL_METHODS = [...TECHNIQUES, ...SPECIAL_PATHS] as const;
export type TechniqueId = (typeof TECHNIQUES)[number]["id"];
export type SpecialPathId = (typeof SPECIAL_PATHS)[number]["id"];
export type MethodId = TechniqueId | SpecialPathId;

export const GRADE_IDS = GRADES.map((grade) => grade.id) as [string, ...string[]];
export const TECHNIQUE_IDS = TECHNIQUES.map((method) => method.id) as [TechniqueId, ...TechniqueId[]];
export const METHOD_IDS = ALL_METHODS.map((method) => method.id) as [MethodId, ...MethodId[]];

export const MIN_LESSON_LENGTH = 3;
export const MAX_LESSON_LENGTH = 6000;

export function isValidLessonText(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length >= MIN_LESSON_LENGTH && trimmed.length <= MAX_LESSON_LENGTH;
}

export const generateActivityInputSchema = z.object({
  language: z.enum(["ar", "en"]).optional(),
  lesson: z.string().trim().min(MIN_LESSON_LENGTH, "Enter a concept or a part of the lesson").max(MAX_LESSON_LENGTH),
  subject: z.enum(SUBJECTS),
  gradeId: z.enum(GRADE_IDS),
  durationMinutes: z.union([z.literal(10), z.literal(15), z.literal(20), z.literal(30)]),
  methodIds: z.array(z.enum(TECHNIQUE_IDS)).min(1).max(TECHNIQUES.length).refine(
    (ids) => new Set(ids).size === ids.length,
    "Do not repeat techniques in the request",
  ),
});

export type GenerateActivityInput = z.infer<typeof generateActivityInputSchema>;

export const IMAGE_KINDS = ["exercise", "solution", "pieces"] as const;
export type ImageKind = (typeof IMAGE_KINDS)[number];
export const IMAGE_LABELS: Record<ImageKind, string> = { exercise: "صورة التمرين الناقص", solution: "النموذج المكتمل", pieces: "قطع التركيب" };
export const visualPlanSchema = z.object({
  scene: z.string().trim().min(5).max(350),
  exercise: z.string().trim().min(5).max(350),
  solution: z.string().trim().min(5).max(350),
  pieces: z.string().trim().min(5).max(350),
});
const phaseSchema = z.object({
  watch: z.string().trim().min(5).max(350),
  apply: z.string().trim().min(5).max(350),
  verify: z.string().trim().min(5).max(220),
});
export const generatedActivitySchema = z.object({
  methodId: z.enum(METHOD_IDS),
  title: z.string().trim().min(2).max(90),
  goal: z.string().trim().min(3).max(220),
  steps: z.array(z.string().trim().min(2).max(180)).min(2).max(4),
  materials: z.array(z.string().trim().min(1).max(100)).min(1).max(5),
  checkQuestion: z.string().trim().min(3).max(180),
  ageAdaptation: z.string().trim().min(3).max(180),
  // Optional for packs saved before the source-based update.
  phases: phaseSchema.optional(),
  visualPlan: visualPlanSchema.optional(),
  images: z.object({ exercise: z.string().optional(), solution: z.string().optional(), pieces: z.string().optional() }).optional(),
});

export const generatedPackContentSchema = z.object({
  title: z.string().trim().min(2).max(100),
  learningGoal: z.string().trim().min(3).max(240),
  activities: z.array(generatedActivitySchema).min(1).max(ALL_METHODS.length),
});

export type GeneratedActivity = z.infer<typeof generatedActivitySchema>;
export type GeneratedPackContent = z.infer<typeof generatedPackContentSchema>;

export type SavedActivityPack = GeneratedPackContent & {
  id: string;
  createdAt: string;
  lesson: string;
  subject: (typeof SUBJECTS)[number];
  gradeId: (typeof GRADES)[number]["id"];
  gradeLabel: string;
  durationMinutes: number;
  methodIds: MethodId[];
};

export function parseGeneratedPack(raw: string, expectedMethodIds: MethodId[]): GeneratedPackContent {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace < 0 || lastBrace <= firstBrace) {
    throw new Error("لم يصلنا محتوى بصيغة مفهومة؛ أعد المحاولة.");
  }

  let decoded: unknown;
  try {
    decoded = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
  } catch {
    throw new Error("تعذر قراءة باقة الأنشطة؛ أعد المحاولة.");
  }

  const parsed = generatedPackContentSchema.safeParse(decoded);
  if (!parsed.success) {
    throw new Error("وصلت باقة غير مكتملة؛ أعد المحاولة أو قلّل عدد التقنيات المختارة.");
  }

  const returnedIds = parsed.data.activities.map((activity) => activity.methodId);
  const unique = new Set(returnedIds);
  if (unique.size !== returnedIds.length ||
      expectedMethodIds.length !== returnedIds.length ||
      expectedMethodIds.some((id) => !unique.has(id))) {
    throw new Error("لم تتضمن الباقة نشاطًا مستقلًا لكل تقنية مختارة؛ أعد المحاولة.");
  }

  return { ...parsed.data, activities: expectedMethodIds.map(id => parsed.data.activities.find(activity => activity.methodId === id)!) };
}

// Strict contract for NEW generations; old stored packs can still be read.
export function parseSourcePack(raw: string, expected: TechniqueId[]): GeneratedPackContent {
  const pack = parseGeneratedPack(raw, expected);
  if (pack.activities.some(a => !a.phases || !a.visualPlan)) throw new Error("الباقة لا تتضمن مرحلتي التعلم وخطة الصور لكل تقنية");
  return { ...pack, activities: pack.activities.map(({ images, ...a }) => a) };
}
export const generateExerciseImageInputSchema = z.object({
  lesson: generateActivityInputSchema.shape.lesson,
  gradeId: generateActivityInputSchema.shape.gradeId,
  methodId: z.enum(TECHNIQUE_IDS),
  title: z.string().trim().min(2).max(90),
  visualPlan: visualPlanSchema,
  kind: z.enum(IMAGE_KINDS),
});
export function techniqueSpec(id: MethodId) {
  return id in TECHNIQUE_SPECS ? TECHNIQUE_SPECS[id as TechniqueId] : undefined;
}
