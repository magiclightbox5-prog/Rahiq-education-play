import type { RahiqGameSection } from './rahiq-game-sections';
import { RAHIQ_GAME_SECTIONS } from './rahiq-game-sections';

export type InviteLanguage = 'ar' | 'en';
export const GENERAL_INVITE = {
  ar: 'أدعوكم للعب والتعلّم مع توتة في رحيق. يمكننا تجربة الألعاب معًا بإشراف الأهل.',
  en: 'Join us to learn and play with Tuta in Rahiq. Families can explore the games together.',
} as const;

const SECTION_PATH: Record<RahiqGameSection, string> = {
  family: '/family-games',
  assembly: '/assembly-games',
  light: '/light-coloring',
};

export function inviteUrl(section?: RahiqGameSection, baseUrl?: string): string {
  const base = (baseUrl || (typeof process !== 'undefined' ? process.env.EXPO_PUBLIC_APP_URL : '') || 'https://rahiqbox-lby6fi3g.manus.space').replace(/\/$/, '');
  return `${base}${section ? SECTION_PATH[section] : '/'}`;
}

export function challengeInviteMessage(section: RahiqGameSection, level: number, language: InviteLanguage = 'ar', baseUrl?: string): string {
  const config = RAHIQ_GAME_SECTIONS[section];
  const area = language === 'en' ? config.en : config.ar;
  const link = inviteUrl(section, baseUrl);
  return language === 'en'
    ? `You’re invited to a friendly Rahiq challenge in “${area}” (level ${level}). Open the games and join us with your family: ${link}`
    : `أدعوك إلى تحدٍ ودي في محور «${area}» (المستوى ${level}) في رحيق. افتح الألعاب وانضم إلينا مع أسرتك: ${link}`;
}

export function generalInviteMessage(language: InviteLanguage = 'ar', baseUrl?: string): string {
  return `${GENERAL_INVITE[language]} ${inviteUrl(undefined, baseUrl)}`;
}
