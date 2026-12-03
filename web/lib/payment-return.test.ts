import { describe, expect, it } from "vitest";
import { pickReturnedPayment } from "./payment-return";
import type { Payment } from "./types";

const GUARDIAN = "guardian-id";
const FAMILY = "family-id";

function payment(id: string, payer_id: string, created_at: string, reference = `ref-${id}`): Payment {
  return {
    id,
    booking_id: "b1",
    payer_id,
    gateway: "paystack",
    reference,
    amount_minor: 3_400_000,
    currency: "NGN",
    status: "initiated",
    paid_at: null,
    needs_review: false,
    created_at,
  };
}

// The guardian starts a checkout, then family abroad starts one a moment later (#40).
const guardians = payment("g", GUARDIAN, "2026-12-03T10:00:00Z");
const familys = payment("f", FAMILY, "2026-12-03T10:00:05Z");
const payments = [guardians, familys];

describe("pickReturnedPayment", () => {
  it("never picks another payer's newer payment (#40)", () => {
    expect(pickReturnedPayment(payments, { payerId: GUARDIAN })).toBe(guardians);
    expect(pickReturnedPayment(payments, { payerId: FAMILY })).toBe(familys);
  });

  it("uses the reference Paystack adds to the return link", () => {
    const retry = payment("g2", GUARDIAN, "2026-12-03T10:01:00Z");
    expect(pickReturnedPayment([...payments, retry], { reference: "ref-g", payerId: GUARDIAN })).toBe(guardians);
  });

  it("ignores a reference that belongs to someone else", () => {
    expect(pickReturnedPayment(payments, { reference: "ref-f", payerId: GUARDIAN })).toBe(guardians);
  });

  it("falls back to this payer's newest payment for an unknown reference", () => {
    const retry = payment("g2", GUARDIAN, "2026-12-03T10:01:00Z");
    expect(pickReturnedPayment([guardians, retry], { reference: "nope", payerId: GUARDIAN })).toBe(retry);
  });

  it("returns null when this visitor made no payment", () => {
    expect(pickReturnedPayment(payments, { payerId: "stranger" })).toBeNull();
    expect(pickReturnedPayment([], { payerId: GUARDIAN })).toBeNull();
  });
});
