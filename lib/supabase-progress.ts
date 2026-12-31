import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@/lib/supabase';

const CONSENT_KEY = 'noorbox.supabase.sync-consent.v1';
const ACTIVE_CHILD_KEY = 'noorbox.supabase.active-child.v1';

export type ChildProfile = { id: string; display_name: string };
export type CloudGameSession = { id: string; game_id: string; score: number; stars: number; played_at: string };
export type GameSessionInput = { childId: string; gameId: string; level: number; score: number; stars: number };

export async function getSyncConsent() {
  return (await AsyncStorage.getItem(CONSENT_KEY)) === 'true';
}
export async function setSyncConsent(enabled: boolean) {
  await AsyncStorage.setItem(CONSENT_KEY, String(enabled));
}
export async function getActiveChildId() { return AsyncStorage.getItem(ACTIVE_CHILD_KEY); }
export async function setActiveChildId(id: string) { await AsyncStorage.setItem(ACTIVE_CHILD_KEY, id); }

export async function listChildProfiles(): Promise<ChildProfile[]> {
  if (!supabase) return [];
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return [];
  const { data, error } = await supabase.from('children').select('id, display_name').order('created_at');
  if (error) throw error;
  return (data ?? []) as ChildProfile[];
}

export async function loadChildSessions(childId: string, fromIso: string): Promise<CloudGameSession[]> {
  if (!supabase) return [];
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return [];
  const { data, error } = await supabase.from('game_sessions')
    .select('id, game_id, score, stars, played_at')
    .eq('child_id', childId).gte('played_at', fromIso).order('played_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as CloudGameSession[];
}

/** Upload is skipped unless a parent explicitly enabled sync and an authenticated user is present. */
export async function saveGameSession(input: GameSessionInput): Promise<'saved' | 'skipped'> {
  if (!(await getSyncConsent()) || !supabase) return 'skipped';
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!auth.user) return 'skipped';
  const { error } = await supabase.from('game_sessions').insert({
    child_id: input.childId,
    game_id: input.gameId,
    level: input.level,
    score: input.score,
    stars: input.stars,
    played_at: new Date().toISOString(),
  });
  if (error) throw error;
  return 'saved';
}
