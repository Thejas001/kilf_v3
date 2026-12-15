import { z } from 'zod';
import { API_URL } from './api';

const validitySchema = z.object({
  days: z.number(),
  allFestivalDays: z.boolean(),
  startsOn: z.enum(['FESTIVAL_START', 'CHOSEN_DAY', 'SHOW_DATE']),
  firstDay: z.string().nullish(),
  lastDay: z.string().nullish(),
  reentry: z.boolean().nullish(),
});

const ticketSchema = z.object({
  id: z.string(),
  festivalId: z.string().optional(),
  name: z.string(),
  description: z.string().nullish(),
  ticketType: z.string().nullish(),
  price: z.union([z.string(), z.number()]),
  /** Price before discount, shown struck through; null = no discount. */
  originalPrice: z.union([z.string(), z.number()]).nullish(),
  /** Whole percent off; null = no discount. */
  discountPercent: z.number().nullish(),
  currency: z.string().default('INR'),
  /** Null when the admin has hidden the remaining count for this ticket. */
  availableQuantity: z.number().nullish(),
  showRemaining: z.boolean().nullish(),
  salesStart: z.string().nullish(),
  salesEnd: z.string().nullish(),
  perks: z.array(z.string()).nullish(),
  requiresDate: z.boolean().nullish(),
  requiresShowSession: z.boolean().nullish(),
  minAge: z.number().nullish(),
  maxAge: z.number().nullish(),
  validity: validitySchema.nullish(),
  /** Valid dates the admin picked on the ticket calendar (YYYY-MM-DD). Empty = show no dates. */
  validDates: z.array(z.string()).nullish(),
});
const responseSchema = z.object({ success: z.boolean(), data: z.array(ticketSchema) });

export type Ticket = z.infer<typeof ticketSchema>;

/** Fetches tickets from the backend. Returns null on any failure so callers can fall back to static content. */
export async function fetchTickets(): Promise<Ticket[] | null> {
  const base = API_URL;
  if (!base) return null;
  try {
    const res = await fetch(`${base}/api/tickets?page=1&limit=50`, { next: { revalidate: 60 } });
    if (!res.ok) return null;
    const parsed = responseSchema.safeParse(await res.json());
    if (!parsed.success || !parsed.data.success || parsed.data.data.length === 0) return null;
    return parsed.data.data;
  } catch {
    return null;
  }
}

export function formatPrice(price: string | number, currency: string) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 0 }).format(Number(price));
}

export function isOnSale(t: Ticket, now = new Date()) {
  if (t.availableQuantity != null && t.availableQuantity <= 0) return false;
  if (t.salesStart && new Date(t.salesStart) > now) return false;
  if (t.salesEnd && new Date(t.salesEnd) < now) return false;
  return true;
}

/**
 * "Valid on 31 Dec – 4 Jan" from the admin-picked days; consecutive days merge into a range,
 * separate ones are listed ("Valid on 31 Dec, 2 Jan & 4 Jan"). Past days are left out; undefined when none remain.
 */
export function validDatesText(days: string[] | null | undefined): string | undefined {
  // Only upcoming days: drop any that are already over (festival time).
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  const upcoming = (days ?? []).filter((d) => d >= today);
  if (!upcoming.length) return undefined;
  const sorted = [...new Set(upcoming)].sort();
  const runs: [string, string][] = [];
  for (const d of sorted) {
    const last = runs[runs.length - 1];
    const next = last && new Date(Date.parse(`${last[1]}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
    if (last && next === d) last[1] = d;
    else runs.push([d, d]);
  }
  const parts = runs.map(([a, b]) => (a === b ? formatDay(a) : formatRange(a, b)));
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} & ${parts[parts.length - 1]}` : parts[0];
  return `Valid on ${list}`;
}

export type TicketValidity = z.infer<typeof validitySchema>;

/** "10 Jan" for a YYYY-MM-DD day (already in festival time, so formatted as UTC). */
function formatDay(iso: string, withMonth = true) {
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', ...(withMonth ? { month: 'short' } : {}), timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));
}

function formatRange(first: string, last: string) {
  if (first === last) return formatDay(first);
  const sameMonth = first.slice(0, 7) === last.slice(0, 7);
  return `${formatDay(first, !sameMonth)}–${formatDay(last)}`;
}

/** Buyer-facing line describing when a ticket admits entry, e.g. "Valid all 5 festival days · 10–14 Jan". */
export function validityText(v: TicketValidity | null | undefined): string | undefined {
  if (!v) return undefined;
  const n = v.days;
  const dayWord = n === 1 ? 'day' : 'days';
  let text: string;
  if (v.startsOn === 'CHOSEN_DAY') {
    text = n === 1 ? 'Valid for one festival day of your choice' : `Valid for ${n} days from the day you choose`;
  } else if (v.startsOn === 'SHOW_DATE') {
    text = n === 1 ? 'Valid on your chosen show date' : `Valid for ${n} days from your show date`;
  } else {
    const dates = v.firstDay && v.lastDay ? formatRange(v.firstDay, v.lastDay) : '';
    const lead = v.allFestivalDays ? `Valid all ${n} festival ${dayWord}` : n === 1 ? 'Valid for 1 day' : `Valid for ${n} days`;
    text = n === 1 && !v.allFestivalDays && dates ? `Valid on ${dates}` : dates ? `${lead} · ${dates}` : lead;
  }
  return v.reentry ? `${text} · re-entry allowed` : text;
}
