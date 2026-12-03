import { describe, expect, it } from "vitest";
import { escrowHoldRequest } from "./escrow-hold";

describe("escrowHoldRequest", () => {
  it("pays through Paystack", () => {
    expect(escrowHoldRequest().body).toEqual({ gateway: "paystack" });
  });

  it("uses a new Idempotency-Key on every tap (#41)", () => {
    const keys = new Set(Array.from({ length: 5 }, () => escrowHoldRequest().headers["Idempotency-Key"]));
    expect(keys.size).toBe(5);
  });
});
