import { duckMusic, getSoundSettings, sfx } from '@/lib/game-sounds';
import type { FamilyHeroId } from '@/shared/family-heroes';

// Cross-platform voice helper for Tuta ("Berry").
// Uses the Web Speech API (speechSynthesis) when available on web, ducks
// background music while Tuta speaks, and falls back gracefully on native
// environments without extra native dependencies.

export interface TutaSpeakOptions {
  language?: "en" | "ar";
  /** Called when speech playback begins. */
  onStart?: () => void;
  /** Called when speech finishes, errors, or is cancelled. */
  onEnd?: () => void;
  /** Bypass the voiceEnabled preference (e.g. explicit replay / test button). */
  force?: boolean;
  /** Speech rate (default 0.94 for clear child-friendly Arabic). */
  rate?: number;
  /** Speech pitch (default 1.18 for a cheerful Tuta tone). */
  pitch?: number;
}

const EMOJI_AND_SYMBOLS = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2300}-\u{23FF}\u{FE00}-\u{FE0F}\u{200D}✦•●▪▫▶►◀◄]/gu;

/** Strip emojis and decorative symbols so Arabic TTS reads cleanly. */
export function cleanForSpeech(text: string): string {
  return text.replace(EMOJI_AND_SYMBOLS, ' ').replace(/\s+/g, ' ').trim();
}

function getSynth(): SpeechSynthesis | null {
  try {
    const g = globalThis as typeof globalThis & { speechSynthesis?: SpeechSynthesis };
    return g.speechSynthesis ?? null;
  } catch {
    return null;
  }
}

export function isTutaSpeechSupported(): boolean {
  return getSynth() !== null && typeof (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance !== 'undefined';
}

export function stopTutaSpeech(): void {
  const synth = getSynth();
  try { synth?.cancel(); } catch {}
  duckMusic(false);
}

/** Speak a phrase as Tuta with music ducking and start/end callbacks for mouth/motion sync. */
export function speakTuta(text: string, opts: TutaSpeakOptions = {}): boolean {
  const clean = cleanForSpeech(text);
  if (!clean) return false;
  if (!opts.force && !getSoundSettings().voiceEnabled) return false;

  const synth = getSynth();
  const UtteranceCtor = (globalThis as typeof globalThis & { SpeechSynthesisUtterance?: typeof SpeechSynthesisUtterance }).SpeechSynthesisUtterance;

  if (!synth || !UtteranceCtor) {
    // Graceful fallback: brief pop + animated talking beat
    sfx('pop');
    duckMusic(true);
    opts.onStart?.();
    setTimeout(() => {
      duckMusic(false);
      opts.onEnd?.();
    }, 900);
    return false;
  }

  try {
    synth.cancel();
    const u = new UtteranceCtor(clean);
    const lang = opts.language ?? (/[\u0600-\u06FF]/.test(clean) ? 'ar' : 'en');
    u.lang = lang === 'ar' ? 'ar-SA' : 'en-US';
    u.rate = opts.rate ?? 0.94;
    u.pitch = opts.pitch ?? 1.18;
    const voices = synth.getVoices?.() ?? [];
    const arVoice = voices.find((v) => v.lang.toLowerCase().startsWith(lang));
    if (arVoice) u.voice = arVoice;

    let ended = false;
    const finish = () => {
      if (ended) return;
      ended = true;
      duckMusic(false);
      opts.onEnd?.();
    };
    u.onstart = () => {
      duckMusic(true);
      opts.onStart?.();
    };
    u.onend = finish;
    u.onerror = finish;
    // Safety fallback in case a browser drops onend
    setTimeout(finish, Math.max(2500, clean.length * 140));

    opts.onStart?.();
    duckMusic(true);
    synth.speak(u);
    return true;
  } catch {
    duckMusic(false);
    opts.onEnd?.();
    return false;
  }
}

export const TUTA_TIPS = [
  'You can do it, champ! 💪',
  'Take your time and think it through 🐢',
  'Every try brings you closer to success 🌟',
  'I’m always proud of you! 💚',
  'Try it and discover the answer 🔍',
  'Great job, keep playing and learning! 🎉',
];


/** Individual voice signatures for the five family heroes.
 * The browser/device speech engine supplies the Arabic or English voice;
 * each character has a distinct pitch and speaking rhythm.
 */
const FAMILY_VOICE_PROFILES: Record<FamilyHeroId, { rate: number; pitch: number }> = {
  father: { rate: 0.91, pitch: 0.88 },
  mother: { rate: 0.94, pitch: 1.08 },
  brother: { rate: 1.02, pitch: 1.18 },
  sister: { rate: 0.99, pitch: 1.31 },
  little: { rate: 0.86, pitch: 1.43 },
};

export function speakFamilyHero(
  text: string,
  hero: FamilyHeroId,
  opts: Omit<TutaSpeakOptions, 'rate' | 'pitch'> = {},
): boolean {
  const profile = FAMILY_VOICE_PROFILES[hero];
  return speakTuta(text, { ...opts, rate: profile.rate, pitch: profile.pitch });
}
