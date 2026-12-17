/**
 * Picks the narration voice for the /about intro: a natural-sounding female
 * voice in the intro's language when the device has one, then any voice in
 * that language, then (for Marathi, which few devices ship) a Hindi voice,
 * which reads the same Devanagari script.
 *
 * Browsers don't report a voice's gender, so female voices are recognised by
 * name: the common built-in Indian and English voices on Windows, macOS, iOS,
 * Android and Chrome.
 */

export interface VoiceLike { name: string; lang: string; localService?: boolean }

const FEMALE = /female|woman|\b(swara|kalpana|heera|neerja|aarohi|ananya|aditi|raveena|veena|lekha|kanya|priya|isha|kajal|sapna|samantha|karen|moira|tessa|serena|fiona|victoria|zira|aria|jenny|sonia|libby|natasha|hazel|susan|catherine|google हिन्दी|google uk english female|google us english)\b/i;
const MALE = /\b(male|man|rishi|ravi|hemant|prabhat|madhur|manohar|daniel|alex|david|mark|george|ryan|guy|aaron|fred|thomas|google uk english male)\b/i;
const NATURAL = /natural|neural|online|premium|enhanced|google/i;

const norm = (lang: string) => lang.toLowerCase().replace('_', '-');

/** Higher is better. */
export function voiceScore(v: VoiceLike, want: string): number {
  const lang = norm(v.lang);
  const target = norm(want);
  const base = target.split('-')[0];
  let s = 0;
  if (lang === target) s += 40;
  else if (lang.split('-')[0] === base) s += 30;
  else return -1;
  if (FEMALE.test(v.name)) s += 20;
  else if (MALE.test(v.name)) s -= 10;
  if (NATURAL.test(v.name)) s += 5;
  return s;
}

/** The best voice for a language, or null to let the browser choose. */
export function pickVoice<V extends VoiceLike>(voices: readonly V[], lang: string): V | null {
  const tries = norm(lang).startsWith('mr') ? [lang, 'hi-IN'] : [lang];
  for (const want of tries) {
    let best: V | null = null;
    let bestScore = -1;
    for (const v of voices) {
      const s = voiceScore(v, want);
      if (s > bestScore) { best = v; bestScore = s; }
    }
    if (best) return best;
  }
  return null;
}

export const SPEEDS = [0.8, 0.9, 1, 1.1, 1.25] as const;
export const DEFAULT_SPEED = 1;

/** Keeps a narration rate inside the range that still sounds natural. */
export function clampRate(rate: number): number {
  if (!Number.isFinite(rate)) return DEFAULT_SPEED;
  return Math.min(1.25, Math.max(0.8, rate));
}
