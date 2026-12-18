'use client';

import { getLayerExplanation, type ExplanationLocale } from '@/lib/layer-explanations';

export default function LayerExplainPanel({ layer, locale = 'en' }: { layer: string; locale?: ExplanationLocale }) {
  const explanation = getLayerExplanation(layer, locale);
  if (!explanation) return null;
  return (
    <aside aria-label={`Explain ${layer} layer`} className="rounded-lg border border-[#00D4FF]/20 bg-[#0B1220] p-3 text-[#C0C6D4]">
      <h3 className="text-xs font-semibold text-white">Explain this</h3>
      <dl className="mt-2 space-y-2 text-xs">
        <div><dt className="font-semibold text-[#00D4FF]">What it is</dt><dd>{explanation.what}</dd></div>
        <div><dt className="font-semibold text-[#00D4FF]">Why it matters</dt><dd>{explanation.why}</dd></div>
        <div><dt className="font-semibold text-[#00D4FF]">Data limits</dt><dd>{explanation.limits}</dd></div>
      </dl>
    </aside>
  );
}
