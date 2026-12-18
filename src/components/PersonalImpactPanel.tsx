'use client';

import { useMemo, useState } from 'react';
import { buildPersonalImpact, professionOptions, type ImpactProfession } from '@/lib/impact/profiles';
import type { ImpactEvent, ImpactLocale } from '@/lib/impact/money-rules';

export default function PersonalImpactPanel({ events, locale = 'en' }: { events: ImpactEvent[]; locale?: ImpactLocale }) {
  const [profession, setProfession] = useState<ImpactProfession>('family');
  const items = useMemo(() => buildPersonalImpact(events, profession, locale), [events, profession, locale]);
  return (
    <section aria-label="Personal impact" className="rounded-xl border border-[#00D4FF]/20 bg-[#0B1220] p-4 text-[#C0C6D4]">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div><h2 className="text-sm font-semibold text-white">Personal impact</h2><p className="text-xs text-[#C0C6D4]/70">How events may affect your work and costs</p></div>
        <select aria-label="Profession" value={profession} onChange={(e) => setProfession(e.target.value as ImpactProfession)} className="rounded-md border border-[#00D4FF]/30 bg-[#0B1220] px-2 py-1 text-xs text-white">
          {professionOptions(locale).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </div>
      {items.length ? <ul className="space-y-3">{items.map((item, index) => (
        <li key={`${item.event.kind}-${item.event.title ?? index}`} className="border-t border-white/10 pt-2">
          <p className="text-xs font-medium text-white">{item.event.title ?? item.event.kind}</p>
          <p className="mt-1 text-xs">{item.explanation}</p>
          <p className="mt-1 text-[11px] text-[#00D4FF]">{item.affectedSectors.join(' · ')}</p>
          <p className="mt-1 text-[10px] text-[#C0C6D4]/60">{item.label}</p>
        </li>
      ))}</ul> : <p className="text-xs text-[#C0C6D4]/70">No supported events match this profile in the current feed.</p>}
      <p className="mt-3 text-[10px] text-[#C0C6D4]/50">Exposure explanation only; not a forecast.</p>
    </section>
  );
}
