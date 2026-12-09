/**
 * GenZ page registration (backend: GET /api/genz/options, POST /api/genz/register).
 * Free passes are confirmed straight away; paid passes go through Razorpay and
 * are then verified on the backend with the normal confirm-payment call.
 * Browser calls go through the /backend proxy (see lib/api.ts).
 */
import { authFetch } from './auth';
import { ApiError, confirmPayment, loadRazorpay, type FieldError, type RazorpayPayment, type RazorpaySuccess } from './bookings';

export interface GenzPass {
  id: string;
  name: string;
  description: string | null;
  /** GST-exclusive, decimal string; "0" = free */
  price: string;
  /** Price before discount (GST-exclusive); null = no discount */
  originalPrice: string | null;
  discountPercent: number | null;
  gstRate: string;
  perks: string[];
  availableQuantity: number | null;
}

export interface GenzCategoryGroup {
  code: string;
  label: string;
  categories: { code: string; label: string }[];
}

export interface GenzOptions {
  passes: GenzPass[];
  categoryGroups: GenzCategoryGroup[];
}

export interface GenzForm {
  ticketId: string;
  fullName: string;
  phone: string;
  email: string;
  course: string;
  college: string;
  categories: string[];
}

export type GenzResult =
  | { status: 'CONFIRMED'; bookingNumber: string; totalAmount: number }
  /** Paid pass where the user closed Razorpay or the payment is not captured yet. */
  | { status: 'UNPAID'; bookingNumber: string; totalAmount: number };

const withGst = (amount: number, gstRate: string | number) =>
  Math.round((amount + (amount * Number(gstRate)) / 100) * 100) / 100;

/** Price tag with GST included: what the buyer pays now, and the struck-through original. */
export function genzPrice(p: GenzPass) {
  const now = withGst(Number(p.price), p.gstRate);
  const original = p.discountPercent != null && p.originalPrice != null ? withGst(Number(p.originalPrice), p.gstRate) : null;
  return { now, original, percentOff: p.discountPercent, isFree: now === 0 };
}

export const rupees = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await authFetch(path, init);
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0);
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) {
    const errors: FieldError[] = Array.isArray(json?.errors)
      ? json.errors.map((e: { path?: unknown; message?: unknown }) => ({ path: String(e.path ?? ''), message: String(e.message ?? '') }))
      : [];
    throw new ApiError(json?.message || 'Something went wrong. Please try again.', res.status, errors);
  }
  return json.data as T;
}

/** Registration types on sale (cheapest first) and the category list. Null if the backend can't be reached. */
export async function getGenzOptions(): Promise<GenzOptions | null> {
  try {
    return await call<GenzOptions>('/api/genz/options');
  } catch {
    return null;
  }
}

interface RegisterResponse {
  booking: { bookingNumber: string; status: string; totalAmount: string };
  payment?: { keyId: string; orderId: string; amount: number; currency: string } | null;
}

export async function registerGenz(form: GenzForm, passName: string): Promise<GenzResult> {
  const { booking, payment } = await call<RegisterResponse>('/api/genz/register', {
    method: 'POST',
    body: JSON.stringify({ ...form, consent: true }),
  });
  const totalAmount = Number(booking.totalAmount);
  if (booking.status === 'CONFIRMED') return { status: 'CONFIRMED', bookingNumber: booking.bookingNumber, totalAmount };
  if (booking.status !== 'PENDING_PAYMENT' || !payment) {
    throw new ApiError('The payment could not be started. Please try again or contact us.', 500);
  }

  if (!(await loadRazorpay())) throw new ApiError('Could not load the payment window. Check your connection and try again.', 0);
  const paid = await checkout(payment, `KILF × Gen Z · ${passName}`, form);
  // Closed without paying, or paid: either way the backend asks Razorpay what happened.
  const confirmed = await confirmPayment(booking.bookingNumber, paid ?? undefined).catch(() => null);
  return confirmed?.status === 'CONFIRMED'
    ? { status: 'CONFIRMED', bookingNumber: booking.bookingNumber, totalAmount }
    : { status: 'UNPAID', bookingNumber: booking.bookingNumber, totalAmount };
}

/**
 * Razorpay Checkout that settles only when the person pays or closes the window.
 * A failed attempt is not final: Razorpay shows "retry with another method" in the
 * same window, so `payment.failed` is ignored here (unlike lib/bookings openCheckout).
 */
function checkout(p: RazorpayPayment, description: string, form: GenzForm): Promise<RazorpaySuccess | null> {
  return new Promise((resolve) => {
    const rzp = new window.Razorpay!({
      key: p.keyId,
      order_id: p.orderId,
      amount: p.amount,
      currency: p.currency,
      name: 'KILF 2027',
      description,
      prefill: { name: form.fullName, email: form.email, contact: form.phone },
      theme: { color: '#173ccb' },
      handler: (r) => resolve(r),
      modal: { ondismiss: () => resolve(null) },
    });
    rzp.on('payment.failed', () => {});
    rzp.open();
  });
}

/** Backend field errors keyed by form field (fullName, phone, …). */
export function fieldErrors(err: unknown): Record<string, string> {
  if (!(err instanceof ApiError)) return {};
  return Object.fromEntries(err.errors.map((e) => [e.path.replace(/^body\./, '').split('.')[0], e.message]));
}
