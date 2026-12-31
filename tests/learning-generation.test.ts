import { describe, expect, it } from "vitest";

import {
  ALL_METHODS,
  TECHNIQUE_IDS,
  TECHNIQUE_SPECS,
  parseSourcePack,
  generateExerciseImageInputSchema,
  GRADES,
  generateActivityInputSchema,
  isValidLessonText,
  MIN_LESSON_LENGTH,
  MAX_LESSON_LENGTH,
  parseGeneratedPack,
  type GeneratedPackContent,
  type MethodId,
} from "../shared/learning";

const completePack = (methodIds: MethodId[]): GeneratedPackContent => ({
  title: "رحلة في أجزاء النبتة",
  learningGoal: "تمييز أجزاء النبتة ووظيفة كل جزء اعتمادًا على الدرس المدخل.",
  activities: methodIds.map((methodId) => ({
    methodId,
    title: "اكتشف وارسم",
    goal: "تعرّف الجزء ثم اربطه بوظيفته كما ورد في الدرس.",
    steps: ["شاهد الرسم أو البطاقات.", "طابق الجزء مع وظيفته."],
    materials: ["ورق", "ألوان"],
    checkQuestion: "ما وظيفة الجذر بحسب الدرس؟",
    ageAdaptation: "استخدم صورًا كبيرة وخيارات قليلة للصفوف الأولى.",
  })),
});

describe("lightbox learning methods", () => {
  it("keeps fourteen source techniques and two distinct application paths", () => {
    expect(ALL_METHODS).toHaveLength(16);
    expect(new Set(ALL_METHODS.map((method) => method.id)).size).toBe(16);
    expect(ALL_METHODS[14].id).toBe("hologram");
    expect(ALL_METHODS[15].id).toBe("shadow");
    expect(GRADES).toHaveLength(9);
    expect(GRADES[0].id).toBe("kg");
    expect(GRADES[8].id).toBe("g8");
  });

  it("parses a JSON code block and returns exactly the requested activities", () => {
    const requested: MethodId[] = ["point", "hologram", "shadow"];
    const raw = `\`\`\`json\n${JSON.stringify(completePack(requested))}\n\`\`\``;
    const result = parseGeneratedPack(raw, requested);
    expect(result.activities.map((activity) => activity.methodId)).toEqual(requested);
  });

  it("rejects duplicate or missing activities rather than claiming full coverage", () => {
    const requested: MethodId[] = ["point", "color"];
    const duplicate = completePack(["point", "point"]);
    expect(() => parseGeneratedPack(JSON.stringify(duplicate), requested)).toThrow(/تقنية مختارة/);
    expect(() => parseGeneratedPack(JSON.stringify(completePack(["point"])), requested)).toThrow(/تقنية مختارة/);
  });

  it("accepts a grade-to-eight activity request and requires at least one method", () => {
    const valid = generateActivityInputSchema.parse({
      lesson: "تتحرك المياه بين الأرض والجو في دورة متكررة.",
      subject: "العلوم",
      gradeId: "g8",
      durationMinutes: 20,
      methodIds: ["point", "color"],
    });
    expect(valid.gradeId).toBe("g8");
    expect(() => generateActivityInputSchema.parse({
      lesson: "درس قصير",
      subject: "العلوم",
      gradeId: "g1",
      durationMinutes: 15,
      methodIds: [],
    })).toThrow();
  });
});

describe("lesson input validation", () => {
  it("accepts only trimmed lesson text within the shared length limits", () => {
    expect(isValidLessonText("   ")).toBe(false);
    expect(isValidLessonText("  أب  ")).toBe(false);
    expect(isValidLessonText("  درس  ")).toBe(true);
    expect(isValidLessonText("درس".repeat(MAX_LESSON_LENGTH / 3))).toBe(true);
    expect(isValidLessonText("درس".repeat(MAX_LESSON_LENGTH / 3 + 1))).toBe(false);
    expect(MIN_LESSON_LENGTH).toBe(3);
  });

  it("applies the same trimmed minimum at the API boundary", () => {
    const input = { subject: "العلوم", gradeId: "g1", durationMinutes: 15, methodIds: ["point"] };
    expect(generateActivityInputSchema.safeParse({ ...input, lesson: "   " }).success).toBe(false);
    expect(generateActivityInputSchema.safeParse({ ...input, lesson: "  درس  " }).success).toBe(true);
  });
});

const visualPlan = { scene: "رسم زهرة بثلاث بتلات", exercise: "زهرة ناقصة بتلة واحدة", solution: "زهرة مكتملة بثلاث بتلات", pieces: "بتلة منفصلة قابلة للتركيب" };
const phases = { watch: "شاهد تكوّن الزهرة", apply: "ركب البتلة الناقصة", verify: "قارن بالنموذج المضاء" };
describe("source-based generation", () => {
  it("includes the fourteen techniques with explicit source phases", () => {
    expect(TECHNIQUE_IDS).toHaveLength(14);
    expect(Object.keys(TECHNIQUE_SPECS).sort()).toEqual([...TECHNIQUE_IDS].sort());
    expect(TECHNIQUE_SPECS.motivational.watch).toContain("مخفياً");
    expect(TECHNIQUE_SPECS.color.apply).toContain("المفرغة");
  });
  it("requires both phases and the image plan for every new activity", () => {
    const pack = completePack([...TECHNIQUE_IDS]);
    expect(() => parseSourcePack(JSON.stringify(pack), TECHNIQUE_IDS)).toThrow();
    pack.activities = pack.activities.map(a => ({ ...a, phases, visualPlan }));
    expect(parseSourcePack(JSON.stringify(pack), TECHNIQUE_IDS).activities).toHaveLength(14);
  });
  it("does not allow hologram/shadow as separate new techniques", () => {
    expect(generateActivityInputSchema.safeParse({ lesson: "درس الزهرة", subject: "العلوم", gradeId: "g1", durationMinutes: 15, methodIds: ["hologram"] }).success).toBe(false);
  });
  it("validates only the three permitted image roles", () => {
    const input = { lesson: "درس الزهرة", gradeId: "g1", methodId: "point", title: "أكمل الزهرة", visualPlan };
    expect(generateExerciseImageInputSchema.safeParse({ ...input, kind: "exercise" }).success).toBe(true);
    expect(generateExerciseImageInputSchema.safeParse({ ...input, kind: "solution" }).success).toBe(true);
    expect(generateExerciseImageInputSchema.safeParse({ ...input, kind: "pieces" }).success).toBe(true);
    expect(generateExerciseImageInputSchema.safeParse({ ...input, kind: "unrelated" }).success).toBe(false);
  });
});
