import { PageHero } from '@/components/PageHero';
import { Section } from '@/components/Section';
import { NotifyBanner } from '@/components/blocks/NotifyBanner';
import { getPasses } from '@/lib/content';
import { type Lang } from '@/i18n/ui';
import { PassSlider } from '@/components/PassSlider';
import { PassCard } from '@/components/PassCard';
import { PassAccordion } from '@/components/PassAccordion';
import { PassCompare } from '@/components/PassCompare';
import { fetchTickets, formatPrice, isOnSale, validDatesText } from '@/lib/tickets';

interface Props {
  lang: Lang;
}

export async function Passes({ lang }: Props) {
  const staticPasses = getPasses().sort((a, b) => a.data.order - b.data.order);
  const tickets = await fetchTickets();
  // Live tickets from the API; static content supplies extras (inclusions, highlight) matched by name and is the fallback.
  const passes = tickets
    ? tickets.map((t, i) => {
        const match = staticPasses.find((s) => s.data.name.toLowerCase() === t.name.toLowerCase());
        const onSale = isOnSale(t);
        return {
          id: t.id,
          data: {
            name: t.name,
            audience: match?.data.audience || (t.ticketType ? t.ticketType.replace(/_/g, ' ').toLowerCase() : ''),
            description: t.description?.trim() || match?.data.description || '',
            // The API sends perks as "• a • b • c" strings; split them into one line per inclusion.
            includes: (() => {
              const perks = (t.perks ?? []).flatMap((x) => x.split('•')).map((x) => x.trim()).filter((x) => x.length > 3);
              return perks.length ? perks : match?.data.includes ?? [];
            })(),
            highlighted: match?.data.highlighted ?? false,
            order: i,
            // A ₹0 pass reads "Free"; with an original price set, the old price is shown crossed out.
            price: Number(t.price) === 0 ? 'Free' : formatPrice(t.price, t.currency),
            isFree: Number(t.price) === 0,
            originalPrice: t.discountPercent != null && t.originalPrice != null ? formatPrice(t.originalPrice, t.currency) : undefined,
            discountPercent: t.discountPercent ?? undefined,
            priceNote: match?.data.priceNote,
            // Only the dates the admin picked on the ticket calendar.
            validity: validDatesText(t.validDates),
            remaining: onSale && t.showRemaining !== false && t.availableQuantity != null ? t.availableQuantity : undefined,
            buyUrl: onSale ? match?.data.buyUrl : undefined,
            checkout: onSale ? { ticketId: t.id, unitPrice: Number(t.price), currency: t.currency, maxQuantity: t.availableQuantity ?? undefined, requirements: { date: !!t.requiresDate, showSession: !!t.requiresShowSession, dateOfBirth: t.minAge != null || t.maxAge != null } } : undefined,
          },
        };
      })
    : staticPasses;

  const onSale = passes.some((p) => 'checkout' in p.data && p.data.checkout);
  const prices = tickets ? tickets.map((t) => Number(t.price)).filter((n) => n > 0) : [];
  const fromPrice = prices.length ? formatPrice(Math.min(...prices), tickets![0].currency) : '₹199';

  return (
    <>
      <PageHero
        chapter={1}
        label="Passes"
        text="Your seat by the"
        accent="lake."
        lead={
          onSale
            ? `Five days by the lake from ${fromPrice}. Passes are on sale now: pick yours below.`
            : `Five days by the lake from ${fromPrice}. Ticketing opens soon: register early and we’ll tell you the moment passes go on sale.`
        }
      />

      <Section tone="cream" className="!pt-0" labelledby="passes-h">
        <h2 id="passes-h" className="sr-only">
          Pass types
        </h2>
{(() => {
          const cards = passes.map((p) => ({ id: p.id, ...p.data }));
          return (
            <>
              {/* Phones: every pass in a tappable list, then a compare table. */}
              <div className="sm:hidden">
                <PassAccordion passes={cards} />
                <PassCompare passes={cards} />
              </div>
              {/* Tablet and up: cards side by side, or a slider when there are more than three. */}
              {cards.length > 3 ? (
                <div className="hidden sm:block">
                  <PassSlider passes={cards} />
                </div>
              ) : (
                <ul className="hidden border-l border-t border-line sm:grid lg:grid-cols-3" data-reveal-group>
                  {cards.map((c, i) => (
                    <PassCard key={c.id} p={c} index={i} hi={c.highlighted} />
                  ))}
                </ul>
              )}
            </>
          );
        })()}
        <p className="mt-8 max-w-2xl text-sm text-muted">Prices in Indian rupees. {onSale ? '' : 'Inclusions are indicative and will be confirmed when ticketing opens. '}Some sessions may have limited seating. Khasakkinte Ithihasam is ticketed separately.</p>
      </Section>


      <NotifyBanner
        id="notify"
        formName="passes-notify"
        kicker={onSale ? 'Stay in the loop' : 'Ticketing opens soon'}
        text={onSale ? 'Hear about' : 'Be first in line'}
        accent={onSale ? 'new passes.' : 'for passes.'}
        lead={onSale ? 'Leave your details and we’ll tell you when new passes or sessions are added.' : 'Register early and we’ll tell you the moment passes go on sale.'}
        lang={lang}
        extraField={{ name: 'pass', label: 'Pass you’re interested in', options: [...passes.map((p) => p.data.name), 'Not sure yet'] }}
      />
    </>
  );
}
