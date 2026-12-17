import { FULL_FORM } from '@/lib/landing/intro-content';

/** The full form with S, K, A, N, D and A picked out. */
export default function FullForm({ initialClass }: { initialClass: string }) {
  return (
    <>
      {FULL_FORM.split(' ').map((w, i) => {
        const lead = /^(Spatio|Knowledge|Aggregation|Network|Detection|Analysis)/.test(w);
        return (
          <span key={i}>
            {i > 0 && ' '}
            {lead ? <><span className={initialClass}>{w[0]}</span>{w.slice(1)}</> : w}
          </span>
        );
      })}
    </>
  );
}

