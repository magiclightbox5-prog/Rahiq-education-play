import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/game-sounds', () => ({
  duckMusic: vi.fn(),
  getSoundSettings: vi.fn(() => ({ sfxEnabled: true, musicEnabled: true, voiceEnabled: true })),
  sfx: vi.fn(),
}));

import { cleanForSpeech, speakTuta, TUTA_TIPS } from '../lib/tuta-voice';

describe('tuta voice helper', () => {
  it('strips emojis and extra spaces for clean Arabic TTS', () => {
    expect(cleanForSpeech('أحسنت يا بطل! 🎉⭐')).toBe('أحسنت يا بطل!');
    expect(cleanForSpeech('  هيا   نركّب الديناصورات 🦕  ')).toBe('هيا نركّب الديناصورات');
    expect(cleanForSpeech('✦ 🔊 •')).toBe('');
  });

  it('provides encouraging Arabic tips', () => {
    expect(TUTA_TIPS.length).toBeGreaterThanOrEqual(5);
    for (const tip of TUTA_TIPS) {
      expect(cleanForSpeech(tip).length).toBeGreaterThan(5);
    }
  });

  it('falls back gracefully when speechSynthesis is unavailable', () => {
    const onStart = vi.fn();
    expect(speakTuta('أحسنت يا بطل! 🎉', { onStart })).toBe(false);
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(speakTuta('🎉⭐')).toBe(false);
  });
});
