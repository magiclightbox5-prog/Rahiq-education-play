import { describe, expect, it } from 'vitest';
import { newGroup } from '../shared/friend-groups';

describe('axis-specific friends challenge', () => {
  it('uses only questions from the chosen game axis', () => {
    const group = newGroup(3, 2, ['animals', 'shapes']);
    expect(group.size).toBe(3);
    expect(group.questions).toHaveLength(15);
    expect(new Set(group.questions.map(question => question.sourceGameId))).toEqual(new Set(['animals', 'shapes']));
  });

  it('retains the original mixed question pool when no axis is supplied', () => {
    const group = newGroup(2, 1);
    expect(new Set(group.questions.map(question => question.sourceGameId))).toEqual(new Set(['colors', 'shapes', 'animals', 'counting', 'math']));
  });
});
