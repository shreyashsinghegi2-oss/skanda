import type { ReactNode } from 'react';
import { type Block, type Inline } from '@/lib/markdown-lite';

function renderInline(v: Inline[], key = ''): ReactNode[] {
  return v.map((n, i) => {
    const k = `${key}${i}`;
    switch (n.t) {
      case 'text': return n.v;
      case 'code': return <code key={k} className="rounded bg-[#2A2F3A]/70 px-1.5 py-0.5 font-mono text-[0.86em] text-[#7FE9FF] print:bg-transparent print:text-black">{n.v}</code>;
      case 'strong': return <strong key={k} className="font-semibold text-[#E6E9F0] print:text-black">{renderInline(n.v, `${k}-`)}</strong>;
      case 'link': return <a key={k} href={n.href} target="_blank" rel="noopener noreferrer" className="text-[#00D4FF] underline decoration-[#00D4FF]/40 underline-offset-2 hover:decoration-[#00D4FF] print:text-black">{renderInline(n.v, `${k}-`)}</a>;
      case 'em': return <em key={k}>{renderInline(n.v, `${k}-`)}</em>;
    }
  });
}

/** Renders parsed Markdown blocks in the paper's typographic style. */
export default function Markdown({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) => {
        switch (b.t) {
          case 'h': {
            if (b.level === 1) return <h1 key={i} id={b.id} className="scroll-mt-24 text-3xl font-bold leading-tight text-[#E6E9F0] sm:text-4xl print:text-black" style={{ fontFamily: 'var(--font-brand-sub)' }}>{renderInline(b.v)}</h1>;
            if (b.level === 2) return <h2 key={i} id={b.id} className="mt-14 scroll-mt-24 border-b border-[#00D4FF]/20 pb-2 text-2xl font-semibold text-[#E6E9F0] print:mt-8 print:border-black/30 print:text-black" style={{ fontFamily: 'var(--font-brand-sub)' }}>{renderInline(b.v)}</h2>;
            return <h3 key={i} id={b.id} className="mt-8 scroll-mt-24 text-lg font-semibold text-[#7FE9FF] print:text-black" style={{ fontFamily: 'var(--font-brand-sub)' }}>{renderInline(b.v)}</h3>;
          }
          case 'p': return <p key={i} className="mt-4 text-[15.5px] leading-[1.8] text-[#C0C6D4] print:text-[11pt] print:text-black">{renderInline(b.v)}</p>;
          case 'quote': return <blockquote key={i} className="mt-6 rounded-xl border-l-2 border-[#00D4FF] bg-[#00D4FF]/[0.05] px-5 py-4 text-[15px] leading-[1.8] text-[#C0C6D4] print:border-black print:bg-transparent print:text-black">{renderInline(b.v)}</blockquote>;
          case 'ul': return <ul key={i} className="mt-4 list-disc space-y-2 pl-6 text-[15.5px] leading-[1.75] text-[#C0C6D4] marker:text-[#00D4FF] print:text-black">{b.items.map((it, j) => <li key={j}>{renderInline(it)}</li>)}</ul>;
          case 'ol': return <ol key={i} className="mt-4 list-decimal space-y-2 pl-6 text-[15.5px] leading-[1.75] text-[#C0C6D4] marker:text-[#00D4FF] print:text-black">{b.items.map((it, j) => <li key={j}>{renderInline(it)}</li>)}</ol>;
          case 'table': return (
            <div key={i} className="mt-6 overflow-x-auto rounded-xl border border-white/10 print:border-black/30">
              <table className="w-full border-collapse text-left text-[13.5px]">
                <thead className="bg-[#00D4FF]/[0.07] print:bg-transparent">
                  <tr>{b.head.map((c, j) => <th key={j} className="border-b border-white/10 px-4 py-2.5 font-semibold text-[#E6E9F0] print:border-black/30 print:text-black">{renderInline(c)}</th>)}</tr>
                </thead>
                <tbody>
                  {b.rows.map((r, j) => (
                    <tr key={j} className="odd:bg-white/[0.015]">
                      {r.map((c, k) => <td key={k} className="border-b border-white/[0.05] px-4 py-2.5 align-top leading-relaxed text-[#C0C6D4] print:border-black/20 print:text-black">{renderInline(c)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
      })}
    </>
  );
}
