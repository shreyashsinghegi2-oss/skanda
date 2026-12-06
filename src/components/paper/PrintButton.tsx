'use client';

import { Printer } from 'lucide-react';

export default function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()}
      className="inline-flex items-center gap-2 rounded-md border-2 border-[#0E1A2B]/70 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0E1A2B] hover:bg-[#0E1A2B] hover:text-white">
      <Printer className="h-3.5 w-3.5" /> Print
    </button>
  );
}
