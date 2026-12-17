/**
 * Arthamind: the AI-powered financial intelligence platform from Artha Bench
 * that SKANDA is part of. Its public landing page is the default below; set
 * NEXT_PUBLIC_ARTHAMIND_URL to point every "Arthamind" button somewhere else
 * (for example a custom domain) without a code change.
 */
export const ARTHAMIND_DEFAULT_URL = 'https://artha-bench-pro.vercel.app';

export function arthamindUrl(value: string | undefined = process.env.NEXT_PUBLIC_ARTHAMIND_URL): string {
  const v = value?.trim();
  return v && /^https:\/\//.test(v) ? v : ARTHAMIND_DEFAULT_URL;
}

export const ARTHAMIND_URL = arthamindUrl();
