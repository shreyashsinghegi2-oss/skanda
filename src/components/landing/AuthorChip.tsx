import Link from 'next/link';
import { DEVELOPER } from '@/lib/developer';

/** The developer's round avatar and name, linking to the profile on /about. */
export default function AuthorChip({ size = 'md', label = DEVELOPER.tagline, className = '' }: { size?: 'sm' | 'md' | 'lg'; label?: string; className?: string }) {
  const px = size === 'lg' ? 56 : size === 'md' ? 36 : 22;
  return (
    <Link href="/about#developer" title="About the developer" className={`group inline-flex items-center gap-2.5 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a tiny static avatar */}
      <img src={DEVELOPER.avatar} alt={`${DEVELOPER.name}, developer of SKANDA`} width={px} height={px}
        className="shrink-0 rounded-full border border-[#00D4FF]/60 bg-[#C0C6D4] object-cover shadow-[0_0_14px_rgba(0,212,255,0.35)] transition-transform group-hover:scale-105"
        style={{ width: px, height: px }} />
      <span className={`uppercase tracking-[0.28em] text-[#00D4FF] group-hover:text-[#7FE9FF] ${size === 'lg' ? 'text-[12px]' : 'text-[10px]'}`} style={{ fontFamily: 'var(--font-brand-sub)' }}>{label}</span>
    </Link>
  );
}
