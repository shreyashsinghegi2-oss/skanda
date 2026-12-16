/**
 * SKANDA Voice: a spoken answer about the live console, in the reader's language.
 *
 * POST /api/ai/voice
 *   body    { language: 'hi-IN', digest: LiveDigest, section?: Section, question?: string }
 *   headers X-OI-Provider / X-OI-Key / X-OI-Model: the reader's own AI engine
 *
 * The answer is written for speech: a few short sentences, no markdown, using
 * only the figures the console sent. The key travels with this request only
 * and is never stored or echoed. Without a reader key this answers 400 with
 * code NO_KEY, and the console falls back to its built-in briefing: the
 * server's own AI quota is not spent on voice.
 */
import { NextRequest, NextResponse } from 'next/server';
import { llmErrorStatus, userLlm } from '@/lib/ai-llm';
import { languageFor } from '@/lib/voice-brief';
import { cleanDigest, cleanSection, voicePrompt, voiceText } from '@/lib/voice-prompt';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const llm = userLlm(request);
  if (llm && 'error' in llm) return NextResponse.json({ error: llm.error, code: 'BAD_PROVIDER' }, { status: 400 });
  if (!llm) {
    return NextResponse.json({ error: 'Set your own AI key in OI to hear answers in any language; the built-in briefing works without one.', code: 'NO_KEY' }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Send JSON.', code: 'BAD_REQUEST' }, { status: 400 }); }
  const language = languageFor(voiceText(body.language, 20));
  const question = voiceText(body.question, 500);
  const digest = cleanDigest(body.digest ?? body.summary);
  const section = cleanSection(body.section);
  const { system, prompt } = voicePrompt(language.english, digest, question, section);

  try {
    const answer = (await llm.complete(system, prompt)).replace(/[*#_`>]+/g, '').trim();
    if (!answer) return NextResponse.json({ error: 'The AI provider sent an empty answer.', code: 'EMPTY' }, { status: 502 });
    return NextResponse.json({ text: answer.slice(0, 6000), language: language.code, provider: llm.provider, model: llm.model });
  } catch (err) {
    const { status, error, code } = llmErrorStatus(err);
    return NextResponse.json({ error, code }, { status });
  }
}
