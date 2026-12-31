import { describe, expect, it } from 'vitest';
import { CURRICULUM_MODELS, curriculumPack } from '../shared/curriculum-models';
import { GRADES, TECHNIQUES, generatedPackContentSchema } from '../shared/learning';

describe('offline curriculum library', () => {
  it('covers all nine grades and every technique exactly once per model', () => {
    expect(CURRICULUM_MODELS.map(m => m.gradeId)).toEqual(GRADES.map(g => g.id));
    for (const model of CURRICULUM_MODELS) {
      expect(model.activities.map(a => a.methodId)).toEqual(TECHNIQUES.map(t => t.id));
      expect(generatedPackContentSchema.safeParse(curriculumPack(model)).success).toBe(true);
      expect(model.activities.every(a => a.phases && a.visualPlan)).toBe(true);
    }
  });
});
