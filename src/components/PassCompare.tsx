import { priceValue, type PassCardData } from '@/components/PassCard';

const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
/** "Young Reader Pass" → "Young Reader": the word "Pass" adds nothing in a narrow column. */
const shortName = (n: string) => n.replace(/\s+pass$/i, '');

/**
 * "Which pass is for me?" table. Rows are every inclusion across all passes (so it follows the
 * perks set in the backend), columns are passes cheapest first, and a tick shows who gets what.
 * Inclusions every pass shares are listed first, then the ones that set passes apart.
 */
export function PassCompare({ passes }: { passes: PassCardData[] }) {
  const cols = [...passes].sort((a, b) => priceValue(a) - priceValue(b));
  const rows = new Map<string, { label: string; has: Set<string> }>();
  for (const p of cols)
    for (const inc of p.includes) {
      const k = key(inc);
      if (!rows.has(k)) rows.set(k, { label: inc, has: new Set() });
      rows.get(k)!.has.add(p.id);
    }
  const sortedRows = [...rows.values()].sort((a, b) => b.has.size - a.has.size);
  if (cols.length < 2 || sortedRows.length === 0) return null;

  return (
    <div className="mt-12">
      <h3 className="eyebrow mb-4 text-muted">Compare passes</h3>
      <table className="w-full table-fixed border-collapse text-[0.85rem] text-navy">
        <caption className="sr-only">What each pass includes</caption>
        <thead>
          <tr className="border-b border-line align-bottom">
            <th scope="col" className="w-[40%] py-2 text-left font-normal">
              <span className="sr-only">Inclusion</span>
            </th>
            {cols.map((p) => (
              <th key={p.id} scope="col" className="px-1 py-2 text-center font-semibold leading-tight">
                {shortName(p.name)}
                {p.originalPrice && <s className="mt-1 block text-xs text-muted">{p.originalPrice}</s>}
                {p.price && <span className={`block font-semibold text-blue-bright ${p.originalPrice ? '' : 'mt-1'}`}>{p.price}</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sortedRows.map((r) => (
            <tr key={r.label} className="border-b border-line">
              <th scope="row" className="py-2.5 pr-2 text-left font-normal leading-snug">
                {r.label}
              </th>
              {cols.map((p) =>
                r.has.has(p.id) ? (
                  <td key={p.id} className="text-center text-blue">
                    <span aria-hidden="true">✓</span>
                    <span className="sr-only">Included</span>
                  </td>
                ) : (
                  <td key={p.id} className="text-center text-muted">
                    <span aria-hidden="true">–</span>
                    <span className="sr-only">Not included</span>
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
