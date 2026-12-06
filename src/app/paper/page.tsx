import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Download } from 'lucide-react';
import { loadPaper } from '@/lib/paper-source';
import AuthorChip from '@/components/landing/AuthorChip';
import { DEVELOPER } from '@/lib/developer';
import Markdown from '@/components/paper/Markdown';
import PrintButton from '@/components/paper/PrintButton';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: 'Research paper',
  description: 'SKANDA: an open, provenance-labelled platform for real-time spatio-temporal open-source intelligence. Purpose, people it helps, architecture, data sources, ethics and limitations.',
  alternates: { canonical: '/paper' },
};

/* The paper's single source is docs/RESEARCH_PAPER.md, read when the page is built. */
const paper = loadPaper();

export default function PaperPage() {
  return (
    <main className="docs-root min-h-screen text-[#0E1A2B] print:bg-white" style={{ background: 'linear-gradient(rgba(45,106,115,0.05) 1px, transparent 1px) 0 0 / 24px 24px, linear-gradient(90deg, rgba(45,106,115,0.05) 1px, transparent 1px) 0 0 / 24px 24px, #EEF2F5' }}>
      <header className="sticky top-0 z-20 border-b border-[#2D6A73]/15 bg-[#F4F7F9]/85 backdrop-blur-xl print:hidden">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-5">
          <Link href="/about" className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-[#0E1A2B]/70 hover:text-[#1F5A61]">
            <ArrowLeft className="h-3.5 w-3.5" /> About
          </Link>
          {/* eslint-disable-next-line @next/next/no-img-element -- the full-colour brand emblem */}
          <img src="/brand/skanda-emblem.png" alt="" width={26} height={26} className="ml-3 h-6 w-6" />
          <span className="text-xs font-extrabold tracking-[0.3em] text-[#0E1A2B]" style={{ fontFamily: 'var(--font-brand)' }}>SKANDA</span>
          <span className="hidden text-[10px] uppercase tracking-[0.3em] text-[#00D4FF] sm:inline text-[#1F5A61]" style={{ fontFamily: 'var(--font-brand-sub)' }}>Research paper</span>
          <div className="ml-auto flex items-center gap-2">
            <a href="/files/skanda-research-paper.pdf" download className="inline-flex items-center gap-2 rounded-md border-2 border-[#1F5A61] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1F5A61] hover:bg-[#1F5A61] hover:text-white">
              <Download className="h-3.5 w-3.5" /> PDF
            </a>
            <PrintButton />
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-14 lg:grid-cols-[220px_minmax(0,1fr)] print:block print:py-0">
        <nav aria-label="Contents" className="hidden lg:block print:hidden">
          <div className="sticky top-24">
            <p className="text-[10px] font-semibold uppercase tracking-[0.35em] text-[#1F5A61]">Contents</p>
            <ol className="mt-4 space-y-2 border-l border-[#2D6A73]/25 pl-4 text-[12.5px]">
              {paper.toc.map(t => <li key={t.id}><a href={`#${t.id}`} className="text-[#3D4C5A] hover:text-[#1F5A61]">{t.text}</a></li>)}
            </ol>
          </div>
        </nav>
        <article className="min-w-0 max-w-3xl">
          <p className="text-[10px] font-semibold uppercase tracking-[0.42em] text-[#1F5A61] print:text-black" style={{ fontFamily: 'var(--font-brand-sub)' }}>SKANDA · Research paper</p>
          <h1 className="mt-3 text-3xl font-bold leading-tight text-[#0E1A2B] sm:text-4xl print:text-black" style={{ fontFamily: 'var(--font-brand-sub)' }}>{paper.title}</h1>
          {/* Author byline with portrait */}
          <div className="mt-8 flex items-center gap-5 rounded-2xl border border-[#2D6A73]/25 bg-white/85 p-4 shadow-[0_20px_50px_-30px_rgba(14,26,43,0.4)] print:border-black/30 print:bg-transparent">
            {/* eslint-disable-next-line @next/next/no-img-element -- the author's static portrait */}
            <img src={DEVELOPER.photo.src} alt={DEVELOPER.photo.alt} width={96} height={117} className="h-[117px] w-24 shrink-0 rounded-xl border-2 border-white bg-[#E9EDF4] object-cover object-top" />
            <div>
              <p className="text-[10px] uppercase tracking-[0.35em] text-[#0E1A2B]/55 print:text-black">Author</p>
              <p className="mt-1 text-2xl font-extrabold tracking-[0.14em] text-[#0E1A2B] print:text-black" style={{ fontFamily: 'var(--font-brand)' }}>{DEVELOPER.name.toUpperCase()}</p>
              <p className="mt-1 text-[11px] uppercase tracking-[0.3em] text-[#1F5A61] print:text-black" style={{ fontFamily: 'var(--font-brand-sub)' }}>Developer of SKANDA · {DEVELOPER.tagline}</p>
              <p className="mt-2 font-mono text-[11px] text-[#0E1A2B]/55 print:text-black">github.com/shreyashsinghegi2-oss · December 2026</p>
            </div>
          </div>
          <Markdown blocks={paper.body} />
          <div className="mt-16 border-t border-[#2D6A73]/20 pt-6 print:hidden"><AuthorChip size="md" /></div>
        </article>
      </div>
    </main>
  );
}
