'use client';

import { Printer } from 'lucide-react';

export default function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()}
      className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C0C6D4] hover:border-[#00D4FF]/50 hover:text-[#00D4FF]">
      <Printer className="h-3.5 w-3.5" /> Print
    </button>
  );
}
