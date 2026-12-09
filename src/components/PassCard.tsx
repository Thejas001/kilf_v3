import type { CSSProperties } from 'react';
import { LimeButton } from '@/components/LimeButton';
import { BuyButton } from '@/components/BuyButton';
import type { TicketRequirements } from '@/lib/bookings';

export interface PassCardData {
  id: string;
  name: string;
  audience: string;
  description: string;
  includes: string[];
  highlighted: boolean;
  price?: string;
  /** Price before discount, shown struck through next to price. */
  originalPrice?: string;
  discountPercent?: number;
  /** ₹0 pass: price reads "Free" and the card gets a highlighted "Free" badge and outline. */
  isFree?: boolean;
  priceNote?: string;
  /** Admin-picked valid dates, e.g. "Valid on 31 Dec – 4 Jan". */
  validity?: string;
  /** Tickets left, when the backend allows showing it. */
  remaining?: number;
  buyUrl?: string;
  /** Set for live API tickets that are on sale: shows the in-page checkout. */
  checkout?: { ticketId: string; unitPrice: number; currency: string; maxQuantity?: number; requirements?: TicketRequirements };
}

/** Colour that blends from `off` to `on` as the card's --t (0..1) goes from resting to highlighted. */
const mix = (off: string, on: string) =>
  `color-mix(in srgb, ${on} clamp(0%, calc((var(--t) - 0.5) * 400%), 100%), ${off})`;
const c = (n: string) => `var(--color-${n})`;

const s = {
  card: { backgroundColor: mix(c('cream'), c('blue')), color: mix(c('navy'), '#fff') },
  muted: { color: mix(c('muted'), 'rgb(255 255 255 / 0.85)') },
  price: { color: mix(c('blue-bright'), c('lime')) },
  rule: { borderColor: mix(c('line'), 'rgb(255 255 255 / 0.2)') },
  dot: { backgroundColor: mix(c('blue'), c('lime')) },
  badge: { opacity: 'clamp(0, calc((var(--t) - 0.5) * 4), 1)' },
} satisfies Record<string, CSSProperties>;

/**
 * A pass card. Its look is driven by the CSS variable --t (0 = resting, 1 = highlighted),
 * so a slider can animate it continuously by updating --t as the card crosses the centre.
 * `data-pass-card` + the `on-dark` class (flipped by the slider past t > 0.5) restyle the button.
 */
export function PassCard({ p, index, hi, className = '' }: { p: PassCardData; index: number; hi: boolean; className?: string }) {
  return (
    <li
      data-pass-card
      className={['flex flex-col border-b border-r border-line p-8 sm:p-10', hi ? 'on-dark' : '', p.isFree ? 'pass-free' : '', className].join(' ')}
      style={{ '--t': hi ? 1 : 0, ...s.card } as CSSProperties}
    >
      <div className="flex items-start justify-between gap-4">
        <p className="eyebrow">
          <span lang="en">{String(index + 1).padStart(2, '0')}</span> / {p.audience}
        </p>
        {p.isFree ? (
          <span className="bg-lime px-2.5 py-1 text-[0.66rem] font-bold uppercase tracking-[0.14em] text-ink">
            {p.originalPrice ? 'Now free' : 'Free entry'}
          </span>
        ) : (
          <span className="bg-lime px-2.5 py-1 text-[0.66rem] font-bold uppercase tracking-[0.14em] text-ink" style={s.badge} aria-hidden={!hi}>
            Most complete
          </span>
        )}
      </div>
      <h3 className="display mt-10 text-[2.2rem] sm:text-[2.5rem]">{p.name}</h3>
      <p className="mt-4 text-[1.02rem] leading-relaxed" style={s.muted}>
        {p.description}
      </p>
      {p.price && (
        <p className="mt-7 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          {p.originalPrice && (
            <s className="numeral text-[1.6rem] leading-none sm:text-[1.8rem]" style={s.muted}>
              <span className="sr-only">Was </span>
              {p.originalPrice}
            </s>
          )}
          <span className="numeral text-[3.4rem] leading-none sm:text-[3.8rem]" style={s.price}>
            {p.originalPrice && <span className="sr-only">Now </span>}
            {p.price}
          </span>
          {p.discountPercent != null && !p.isFree && (
            <span className="bg-lime px-2 py-0.5 text-[0.72rem] font-bold uppercase tracking-[0.12em] text-ink">{p.discountPercent}% off</span>
          )}
          {p.priceNote && (
            <span className="text-[0.95rem]" style={s.muted}>
              {p.priceNote}
            </span>
          )}
        </p>
      )}
      {p.validity && (
        <p className="mt-4 flex items-start gap-2 text-[0.95rem]" style={s.muted}>
          <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-[0.2em] size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="2" y="3" width="12" height="11" rx="1" />
            <path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" />
          </svg>
          <span>{p.validity}</span>
        </p>
      )}
      <ul className="mt-7 flex-1 border-t" style={s.rule}>
        {p.includes.map((inc) => (
          <li key={inc} className="flex items-start gap-3 border-b py-3 text-[0.98rem]" style={s.rule}>
            <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0" style={s.dot}></span>
            <span>{inc}</span>
          </li>
        ))}
      </ul>
      <div className="mt-9">
        <PassAction p={p} mutedStyle={s.muted} />
      </div>
    </li>
  );
}

/** Buy button for a pass: in-page checkout, external link, or "Notify me" when it isn't on sale yet. */
export function PassAction({ p, mutedStyle }: { p: PassCardData; mutedStyle?: CSSProperties }) {
  if (p.checkout) return <BuyButton name={p.name} {...p.checkout} />;
  if (p.price && p.buyUrl) return <LimeButton href={p.buyUrl} label={`Buy · ${p.price}`} className="w-full" external />;
  return (
    <>
      <p className="eyebrow mb-4 text-muted" style={mutedStyle}>
        On sale soon
      </p>
      <LimeButton href="#notify" label="Notify me" className="w-full justify-between" />
    </>
  );
}

/** Numeric value of a display price like "₹1,500", for sorting. Passes without a price sort last. */
export const priceValue = (p: PassCardData) => (p.price ? Number(p.price.replace(/[^\d.]/g, '')) || 0 : Infinity);
