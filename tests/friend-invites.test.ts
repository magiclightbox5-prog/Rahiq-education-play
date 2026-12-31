import { describe, expect, it } from 'vitest';
import { challengeInviteMessage, generalInviteMessage, inviteUrl } from '../shared/friend-invites';

describe('friend invitations', () => {
  it('creates a general homepage invitation without personal child details', () => {
    const message = generalInviteMessage('ar', 'https://example.test/');
    expect(message).toContain('https://example.test/');
    expect(message).toContain('توتة');
    expect(message).not.toMatch(/\b(?:childId|email|phone|طفل:|اسم الطفل)\b/i);
  });

  it('routes each private challenge invitation to the matching games axis and level', () => {
    expect(inviteUrl('family', 'https://example.test')).toBe('https://example.test/family-games');
    expect(inviteUrl('assembly', 'https://example.test')).toBe('https://example.test/assembly-games');
    expect(inviteUrl('light', 'https://example.test')).toBe('https://example.test/light-coloring');
    const message = challengeInviteMessage('assembly', 3, 'ar', 'https://example.test');
    expect(message).toContain('محور «ألعاب رحيق التركيبية»');
    expect(message).toContain('المستوى 3');
    expect(message).toContain('/assembly-games');
  });

  it('supports English copy for friend challenge invitations', () => {
    expect(challengeInviteMessage('light', 2, 'en', 'https://example.test')).toContain('level 2');
  });
});
