import AsyncStorage from '@react-native-async-storage/async-storage';
import {migrateTutaProgress} from '@/shared/tuta-migration';
import { EMPTY_PROGRESS, type PlayProgress } from '@/shared/play-games';

const KEY = 'noorbox.play-progress.v1';

export async function loadPlayProgress(): Promise<PlayProgress> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const parsed = raw?JSON.parse(raw) as Partial<PlayProgress>:{};
    const original:PlayProgress = {
      stars: parsed.stars ?? {},
      starQualities: parsed.starQualities && typeof parsed.starQualities === 'object' ? parsed.starQualities : {},
      completed: Array.isArray(parsed.completed) ? parsed.completed : [],
      examPassed: parsed.examPassed && typeof parsed.examPassed === 'object' ? parsed.examPassed : {},
      totalStars: typeof parsed.totalStars === 'number' ? parsed.totalStars : 0,
      goldStars: typeof parsed.goldStars === 'number' ? parsed.goldStars : 0,
      titles: Array.isArray(parsed.titles) ? parsed.titles : [],
      rewards: parsed.rewards && typeof parsed.rewards === 'object' ? { hints: Number((parsed.rewards as any).hints ?? 0), extraTime: Number((parsed.rewards as any).extraTime ?? 0) } : { hints: 0, extraTime: 0 },
      achievements: parsed.achievements,
      bestGroupFriends: Math.max(0,Math.min(5,Number(parsed.bestGroupFriends)||0)),
      friendInvites: typeof parsed.friendInvites === 'number' ? parsed.friendInvites : 0,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      tutaUnified:parsed.tutaUnified,legacyExamUnlocked:parsed.legacyExamUnlocked,
    };
    if(original.tutaUnified)return original;
    const kids=await AsyncStorage.getItem("rahiq.kids.challenges.v1");
    let records={};try{if(kids)records=JSON.parse(kids)||{};}catch{}
    const migrated=migrateTutaProgress(original,records);
    await AsyncStorage.setItem(KEY,JSON.stringify(migrated));
    return migrated;
  } catch {
    return { ...EMPTY_PROGRESS };
  }
}

export async function savePlayProgress(p: PlayProgress): Promise<void> {
  try { await AsyncStorage.setItem(KEY, JSON.stringify(p)); } catch {}
}
