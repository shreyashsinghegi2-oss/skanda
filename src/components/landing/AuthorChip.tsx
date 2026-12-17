import Link from 'next/link';
import { PenLine } from 'lucide-react';
import { DEVELOPER } from '@/lib/developer';

/** The developer's name with a small pen mark, linking to the profile on /about.
 *  No photo here: the developer's photo appears only in the Developer section of /about. */
export default function AuthorChip({ size = 'md', label = DEVELOPER.tagline, className = '' }: { size?: 'sm' | 'md' | 'lg'; label?: string; className?: string }) {
  const px = size === 'lg' ? 56 : size === 'md' ? 36 : 24;
  return (
    <Link href="/about#developer" title="About the developer" className={`group inline-flex items-center gap-2.5 ${className}`}>
      <span aria-hidden className="flex shrink-0 items-center justify-center rounded-full border-2 border-white bg-[#0B1220] text-[#00D4FF] shadow-[0_0_0_1px_rgba(45,106,115,0.45),0_4px_14px_rgba(14,26,43,0.18)] transition-transform group-hover:scale-105" style={{ width: px, height: px }}>
        <PenLine style={{ width: px * 0.45, height: px * 0.45 }} />
      </span>
      <span className={`uppercase tracking-[0.24em] text-[#1F5A61] group-hover:text-[#0E1A2B] ${size === 'lg' ? 'text-[13px]' : 'text-[11px]'}`} style={{ fontFamily: 'var(--font-brand-sub)' }}>{label}</span>
    </Link>
  );
}
