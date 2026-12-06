/** Exponential backoff with full jitter: attempt 0 → up to base, capped at max. */
export function backoffDelay(attempt: number, baseMs = 2_000, maxMs = 5 * 60_000, rand: () => number = Math.random): number {
  const ceiling = Math.min(maxMs, baseMs * 2 ** Math.max(0, attempt));
  return Math.round(baseMs / 2 + rand() * (ceiling - baseMs / 2));
}
