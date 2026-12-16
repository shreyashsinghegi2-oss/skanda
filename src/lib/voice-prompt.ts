/** Server side of SKANDA Voice: the request reduced to safe values, and the prompt. */
import { summaryLines, type LiveSummary } from './voice-brief';

const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(Math.round(v), 10_000_000) : 0);
export const voiceText = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, max) : '');

/** The summary as sent, reduced to numbers and short strings. */
export function cleanSummary(raw: unknown): LiveSummary {
  const s = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const q = s.strongestQuake as Record<string, unknown> | null | undefined;
  const mag = typeof q?.magnitude === 'number' && Number.isFinite(q.magnitude) ? Math.max(-2, Math.min(10, q.magnitude)) : null;
  return {
    flights: count(s.flights), military: count(s.military), ships: count(s.ships), satellites: count(s.satellites),
    quakes: count(s.quakes),
    strongestQuake: mag === null ? null : { magnitude: mag, place: voiceText(q?.place, 120) },
    fires: count(s.fires), weather: count(s.weather), conflicts: count(s.conflicts), cyber: count(s.cyber),
    cameras: count(s.cameras), news: count(s.news),
    headlines: (Array.isArray(s.headlines) ? s.headlines : []).map(h => voiceText(h, 200)).filter(Boolean).slice(0, 3),
    kp: typeof s.kp === 'number' && Number.isFinite(s.kp) ? Math.max(0, Math.min(9, s.kp)) : null,
  };
}

export function voicePrompt(languageName: string, summary: LiveSummary, question: string): { system: string; prompt: string } {
  const system = [
    'You are SKANDA Voice, the spoken assistant of SKANDA, a real-time open-source geospatial intelligence console.',
    `Reply only in ${languageName}, in its usual script.`,
    'Your reply is read aloud: 3 to 6 short sentences, plain text, no markdown, no lists, no emojis.',
    'Use only the live figures given. Do not invent events, places or numbers; if something is not in the data, say it is not available.',
    'After the facts, say briefly how this information could help the listener (for example disaster response, travel, logistics, security or research).',
  ].join(' ');
  const ask = question
    ? `The listener asked: "${question}"\nAnswer that question from the live data.`
    : 'Give the listener a short spoken briefing of what the console shows now, then how it could be useful.';
  return { system, prompt: `Live data on the console right now:\n${summaryLines(summary)}\n\n${ask}` };
}

