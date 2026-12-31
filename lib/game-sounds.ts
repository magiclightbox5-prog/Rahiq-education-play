import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import {
  StageMusicRouter, STAGE_TRACKS, resolveStageTrack,
  type StageTrack, type StageTrackId,
} from '@/lib/stage-music';

// Central sound manager for "Play with Toota".
// Static require() calls are required by Metro — do not build paths dynamically.
const SFX_SOURCES = {
  pop: require('@/assets/sounds/pop.wav'),
  correct: require('@/assets/sounds/correct.wav'),
  wrong: require('@/assets/sounds/wrong.wav'),
  flip: require('@/assets/sounds/flip.wav'),
  star: require('@/assets/sounds/star.wav'),
  win: require('@/assets/sounds/win.wav'),
  tick: require('@/assets/sounds/tick.wav'),
  question: require('@/assets/sounds/question.wav'),
  hint: require('@/assets/sounds/hint.wav'),
  bonus: require('@/assets/sounds/bonus.wav'),
  heart: require('@/assets/sounds/heart.wav'),
  medal: require('@/assets/sounds/medal.wav'),
  'animal-lion': require('@/assets/sounds/animals/lion.mp3'),
  'animal-rabbit': require('@/assets/sounds/animals/rabbit.mp3'),
  'animal-cat': require('@/assets/sounds/animals/cat.mp3'),
  'animal-dog': require('@/assets/sounds/animals/dog.mp3'),
  'animal-horse': require('@/assets/sounds/animals/horse.mp3'),
  'animal-cow': require('@/assets/sounds/animals/cow.mp3'),
  'animal-chicken': require('@/assets/sounds/animals/chicken.mp3'),
  'animal-fish': require('@/assets/sounds/animals/fish.mp3'),
  'animal-elephant': require('@/assets/sounds/animals/elephant.mp3'),
  'animal-monkey': require('@/assets/sounds/animals/monkey.mp3'),
  'animal-frog': require('@/assets/sounds/animals/frog.mp3'),
  'animal-bird': require('@/assets/sounds/animals/bird.mp3'),
  'animal-bee': require('@/assets/sounds/animals/bee.mp3'),
  'animal-butterfly': require('@/assets/sounds/animals/butterfly.mp3'),
  'animal-tiger': require('@/assets/sounds/animals/tiger.mp3'),
  'animal-wolf': require('@/assets/sounds/animals/wolf.mp3'),
  'animal-duck': require('@/assets/sounds/animals/duck.mp3'),
  'animal-goat': require('@/assets/sounds/animals/goat.mp3'),
  'animal-donkey': require('@/assets/sounds/animals/donkey.mp3'),
  'animal-owl': require('@/assets/sounds/animals/owl.mp3'),
  'animal-sheep': require('@/assets/sounds/animals/sheep.mp3'),
  'animal-goose': require('@/assets/sounds/animals/goose.mp3'),
  'animal-turkey': require('@/assets/sounds/animals/turkey.mp3'),
  'animal-parrot': require('@/assets/sounds/animals/parrot.mp3'),
} as const;

export type SfxName = keyof typeof SFX_SOURCES;

const MUSIC_SOURCES: Record<StageTrackId, number> = {
  calm: require('@/assets/sounds/calm-music.wav'),
  stage1: require('@/assets/sounds/music-stage1.wav'),
  stage2: require('@/assets/sounds/music-stage2.wav'),
  stage3: require('@/assets/sounds/music-stage3.wav'),
};

export interface SoundSettings {
  sfxEnabled: boolean;
  musicEnabled: boolean;
  voiceEnabled: boolean;
}

export const DEFAULT_SOUND_SETTINGS: SoundSettings = {
  sfxEnabled: true,
  musicEnabled: true,
  voiceEnabled: true,
};

const SETTINGS_KEY = 'noorbox.sound-settings.v1';

let settings: SoundSettings = { ...DEFAULT_SOUND_SETTINGS };
let settingsLoaded = false;
let audioModeReady = false;
let musicWanted = false;
const sfxPlayers = new Map<SfxName, AudioPlayer>();
const listeners = new Set<(s: SoundSettings) => void>();

/** One router for the whole app: one native player per stage track, reused on every switch. */
const musicRouter = new StageMusicRouter((id) => createAudioPlayer(MUSIC_SOURCES[id]) as unknown as {
  loop: boolean; volume: number; play(): void; pause(): void;
}, { duckVolume: 0.07, maxCached: 4 });

let pendingStage: { gameId: string | null; level: 1 | 2 | 3 | 4 | 5 | null } = { gameId: null, level: null };

function notify() {
  listeners.forEach((fn) => {
    try { fn({ ...settings }); } catch {}
  });
}

export function getSoundSettings(): SoundSettings {
  return { ...settings };
}

export function subscribeSoundSettings(fn: (s: SoundSettings) => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

export async function loadSoundSettings(): Promise<SoundSettings> {
  if (settingsLoaded) return getSoundSettings();
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SoundSettings>;
      settings = {
        sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : DEFAULT_SOUND_SETTINGS.sfxEnabled,
        musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : DEFAULT_SOUND_SETTINGS.musicEnabled,
        voiceEnabled: typeof parsed.voiceEnabled === 'boolean' ? parsed.voiceEnabled : DEFAULT_SOUND_SETTINGS.voiceEnabled,
      };
    }
  } catch {}
  settingsLoaded = true;
  notify();
  return getSoundSettings();
}

export async function saveSoundSettings(next: Partial<SoundSettings>): Promise<SoundSettings> {
  settings = { ...settings, ...next };
  settingsLoaded = true;
  notify();
  if (!settings.sfxEnabled) sfxPlayers.forEach(p => { try { p.pause(); } catch {} });
  try { await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch {}
  if (settings.musicEnabled) void startMusic();
  else stopMusic();
  return getSoundSettings();
}

async function ensureAudioMode() {
  if (audioModeReady) return;
  audioModeReady = true;
  try {
    await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'doNotMix' });
  } catch {}
}

/** Play a short sound effect once. Safe to call anywhere; failures are ignored. */
export async function playSfx(name: SfxName): Promise<void> {
  if (!settings.sfxEnabled) return;
  await ensureAudioMode();
  if (!settings.sfxEnabled) return;
  try {
    let player = sfxPlayers.get(name);
    if (!player) {
      player = createAudioPlayer(SFX_SOURCES[name]);
      sfxPlayers.set(name, player);
    }
    player.volume = 0.55;
    await player.seekTo(0);
    if (settings.sfxEnabled) player.play();
  } catch {}
}

/** Fire-and-forget variant for event handlers (taps, answers, flips). */
export function sfx(name: SfxName): void {
  void playSfx(name);
}

/** Play a sequence of star sounds, one per earned star. */
export function playStars(count: number): void {
  const n = Math.max(0, Math.min(5, Math.round(count)));
  for (let i = 0; i < n; i++) {
    setTimeout(() => sfx('star'), i * 180);
  }
}

/** Start (or resume) the menu background loop. */
export async function startMusic(): Promise<void> {
  musicWanted = true;
  if (!settings.musicEnabled) return;
  await ensureAudioMode();
  if (!settings.musicEnabled || !musicWanted) return;
  musicRouter.switchTo(STAGE_TRACKS.calm);
}

/** Switch to the music of a specific game stage (level 1..3). */
export async function startMusicFor(gameId: string | null, level: 1 | 2 | 3 | 4 | 5 | null): Promise<StageTrack> {
  pendingStage = { gameId, level };
  musicWanted = true;
  const track = resolveStageTrack(gameId, level);
  if (!settings.musicEnabled) return track;
  await ensureAudioMode();
  if (!settings.musicEnabled || !musicWanted) return track;
  musicRouter.switchTo(track);
  return track;
}

/** Pause the background music. Call when leaving the play screen. */
export function stopMusic(): void {
  musicWanted = false;
  musicRouter.stop();
}

/** Lower the music volume briefly (e.g. while Tuta speaks a question). */
export function duckMusic(ducked: boolean): void {
  musicRouter.duck(ducked);
}

/** Current stage track id (null when stopped). */
export function currentMusicTrack(): StageTrackId | null {
  return musicRouter.getCurrent()?.id ?? null;
}

/** Router counters — used by tests/diagnostics to prove players are reused, not re-created. */
export function musicDiagnostics() {
  return { ...musicRouter.getStats(), cached: musicRouter.cachedCount(), pending: { ...pendingStage } };
}

/** Release all native players. Call on app teardown only. */
export function releaseAllSounds(): void {
  musicWanted = false;
  musicRouter.dispose();
  sfxPlayers.forEach((p) => { try { p.remove(); } catch {} });
  sfxPlayers.clear();
}

export { STAGE_TRACKS, resolveStageTrack };
export type { StageTrack, StageTrackId };
