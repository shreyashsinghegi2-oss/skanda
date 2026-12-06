/**
 * The developer profile shown on /about. Only facts the developer has
 * supplied go here; an optional field left undefined is simply not shown.
 */
export interface DeveloperProfile {
  name: string;
  tagline: string;
  photo: { src: string; src2x: string; width: number; height: number; alt: string };
  /** A square head-and-shoulders crop for small round avatars. */
  avatar: string;
  github: string;
  role?: string;
  organisation?: string;
  location?: string;
  bio?: string;
  linkedin?: string;
  email?: string;
  website?: string;
}

export const DEVELOPER: DeveloperProfile = {
  name: 'Shreyash',
  tagline: 'Engineered by Shreyash',
  photo: { src: '/team/shreyash.webp', src2x: '/team/shreyash@2x.webp', width: 480, height: 585, alt: 'Portrait of Shreyash, the developer of SKANDA' },
  avatar: '/team/shreyash-avatar.webp',
  github: 'https://github.com/shreyashsinghegi2-oss',
};

/** The developer's links, in display order, leaving out the ones not supplied. */
export function developerLinks(p: DeveloperProfile): { label: string; href: string }[] {
  const out: { label: string; href: string }[] = [{ label: 'GitHub', href: p.github }];
  if (p.linkedin) out.push({ label: 'LinkedIn', href: p.linkedin });
  if (p.website) out.push({ label: 'Website', href: p.website });
  if (p.email) out.push({ label: 'Email', href: `mailto:${p.email}` });
  return out;
}
