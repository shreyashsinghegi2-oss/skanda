import { describe, expect, it } from 'vitest';
import { clampRate, pickVoice } from './intro-voice';

const v = (name: string, lang: string) => ({ name, lang });

describe('intro narration voice', () => {
  it('prefers a female voice in the language', () => {
    const voices = [v('Microsoft Madhur Online (Natural) - Hindi (India)', 'hi-IN'), v('Microsoft Swara Online (Natural) - Hindi (India)', 'hi-IN'), v('Samantha', 'en-US')];
    expect(pickVoice(voices, 'hi-IN')?.name).toMatch(/Swara/);
  });

  it('prefers Indian English, female, over a male voice', () => {
    const voices = [v('Rishi', 'en-IN'), v('Google UK English Male', 'en-GB'), v('Veena', 'en-IN')];
    expect(pickVoice(voices, 'en-IN')?.name).toBe('Veena');
  });

  it('falls back to a Hindi voice for Marathi, then to anything in the language', () => {
    expect(pickVoice([v('Lekha', 'hi-IN'), v('Karen', 'en-AU')], 'mr-IN')?.name).toBe('Lekha');
    expect(pickVoice([v('Aarohi', 'mr-IN'), v('Lekha', 'hi-IN')], 'mr-IN')?.name).toBe('Aarohi');
    expect(pickVoice([v('Rishi', 'en-IN')], 'en-IN')?.name).toBe('Rishi');
    expect(pickVoice([v('Karen', 'en-AU')], 'hi-IN')).toBeNull();
  });

  it('keeps the speed natural', () => {
    expect(clampRate(1)).toBe(1);
    expect(clampRate(3)).toBe(1.25);
    expect(clampRate(0.2)).toBe(0.8);
    expect(clampRate(Number.NaN)).toBe(1);
  });
});
