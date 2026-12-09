import { PassAction, priceValue, type PassCardData } from '@/components/PassCard';

/**
 * Mobile pass list: every pass is visible at once as a row (name + price), cheapest first.
 * Tapping a row opens its details and buy button. Built on <details>, so it needs no JS
 * and works with keyboards and screen readers out of the box. All rows start closed so the whole
 * choice fits on one screen; the shared `name` keeps only one open at a time.
 */
export function PassAccordion({ passes }: { passes: PassCardData[] }) {
  const sorted = [...passes].sort((a, b) => priceValue(a) - priceValue(b));
  return (
    <div className="border-t border-line">
      {sorted.map((p) => (
        <details key={p.id} name="pass" className={`group border-b border-line open:bg-blue open:text-white ${p.isFree ? 'pass-free-row' : ''}`}>
          <summary className="flex cursor-pointer list-none items-center gap-4 px-5 py-5 [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 flex-1">
              <span className="block text-[1.15rem] font-semibold leading-tight">{p.name}</span>
              {p.audience && <span className="mt-1 block text-[0.85rem] text-muted group-open:text-white/80">{p.audience}</span>}
              {(p.isFree || p.discountPercent != null) && (
                <span className="mt-1.5 inline-block bg-lime px-2 py-0.5 text-[0.62rem] font-bold uppercase tracking-[0.14em] text-ink">
                  {p.isFree ? (p.originalPrice ? 'Now free' : 'Free entry') : `${p.discountPercent}% off`}
                </span>
              )}
            </span>
            {p.price && (
              <span className="flex shrink-0 flex-col items-end">
                {p.originalPrice && (
                  <s className="numeral text-[0.95rem] leading-none text-muted group-open:text-white/70">
                    <span className="sr-only">Was </span>
                    {p.originalPrice}
                  </s>
                )}
                <span className="numeral text-[1.6rem] leading-none text-blue-bright group-open:text-lime">{p.price}</span>
              </span>
            )}
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M3 6l5 5 5-5" />
            </svg>
          </summary>

          <div className="on-dark px-5 pb-6">
            {p.description && <p className="text-[0.98rem] leading-relaxed text-white/85">{p.description}</p>}
            {(p.priceNote || p.validity) && (
              <p className="mt-3 text-[0.9rem] text-white/85">{[p.priceNote, p.validity].filter(Boolean).join(' · ')}</p>
            )}
            {p.includes.length > 0 && (
              <ul className="mt-4 border-t border-white/20">
                {p.includes.map((inc) => (
                  <li key={inc} className="flex items-start gap-3 border-b border-white/20 py-2.5 text-[0.95rem]">
                    <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 bg-lime" />
                    <span>{inc}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-6">
              <PassAction p={p} />
            </div>
          </div>
        </details>
      ))}
    </div>
  );
}
