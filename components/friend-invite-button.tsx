import React, { useState } from 'react';
import { Pressable, Share, Text } from 'react-native';
import type { RahiqGameSection } from '@/shared/rahiq-game-sections';
import { challengeInviteMessage, generalInviteMessage } from '@/shared/friend-invites';

export function FriendInviteButton({ section, level = 1, isEnglish = false, compact = false }: {
  section?: RahiqGameSection;
  level?: number;
  isEnglish?: boolean;
  compact?: boolean;
}) {
  const [notice, setNotice] = useState('');
  const share = async () => {
    const message = section
      ? challengeInviteMessage(section, level, isEnglish ? 'en' : 'ar')
      : generalInviteMessage(isEnglish ? 'en' : 'ar');
    try {
      await Share.share({ message });
      setNotice(isEnglish ? 'Invitation opened in the share menu.' : 'فُتحت الدعوة في قائمة المشاركة.');
    } catch {
      setNotice(isEnglish ? 'Could not open sharing.' : 'تعذّر فتح المشاركة.');
    }
  };
  const label = section
    ? (isEnglish ? 'Invite friends to this challenge' : 'دعوة صديق أو أكثر لهذا المحور')
    : (isEnglish ? 'Invite friends' : 'دعوة الأصدقاء');
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => void share()} style={({ pressed }) => ({
    backgroundColor: section ? '#E5F0E8' : '#2563EB', borderRadius: compact ? 14 : 18,
    paddingHorizontal: compact ? 12 : 16, paddingVertical: compact ? 10 : 13,
    alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.82 : 1,
  })}>
    <Text style={{ color: section ? '#176B56' : '#FFFFFF', fontWeight: '900', textAlign: 'center', fontSize: compact ? 13 : 15 }}>{label}</Text>
    {notice ? <Text accessibilityLiveRegion="polite" style={{ marginTop: 4, color: section ? '#176B56' : '#EAF2FF', fontSize: 10, textAlign: 'center' }}>{notice}</Text> : null}
  </Pressable>;
}
