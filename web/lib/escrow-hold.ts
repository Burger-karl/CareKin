import { newId } from "./utils";

/**
 * Request options for "Pay into escrow". Every tap gets a new Idempotency-Key.
 *
 * Reusing a key returns the payment that key first made, even after it failed, and with no
 * checkout link, so the button would stop working until a reload (issue #41). A new key can't
 * charge twice: while this payer has a checkout open, the API hands back that same checkout.
 */
export function escrowHoldRequest() {
  return {
    body: { gateway: "paystack" as const },
    headers: { "Idempotency-Key": newId() },
  };
}
