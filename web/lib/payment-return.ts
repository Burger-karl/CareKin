import type { Payment } from "./types";

/**
 * The payment the return page should confirm: the one this visitor just made.
 *
 * A guardian and a funding family member can both open a checkout on one booking, so "the newest
 * payment on the booking" may be someone else's (issue #40). Paystack adds `reference` to the
 * return link, which names the payment exactly. Without it (Stripe, or the test-mode shortcut),
 * take the newest payment this visitor made.
 */
export function pickReturnedPayment(
  payments: Payment[],
  { reference, payerId }: { reference?: string | null; payerId: string },
): Payment | null {
  if (reference) {
    const exact = payments.find((p) => p.reference === reference && p.payer_id === payerId);
    if (exact) return exact;
  }
  const mine = payments.filter((p) => p.payer_id === payerId);
  mine.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
  return mine[0] ?? null;
}
