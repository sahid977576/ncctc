import { describe, expect, it } from "vitest";

import { rupeesToPaise, subscriptionGrantsAccess, subscriptionRenews } from "@/lib/billing";

const now = new Date("2026-12-27T00:00:00Z");
const later = "2027-01-20T00:00:00Z";
const earlier = "2026-12-01T00:00:00Z";

describe("paid plan access", () => {
  it("never turns a plan on before the payment is verified", () => {
    expect(subscriptionGrantsAccess("created", later, now)).toBe(false);
    expect(subscriptionGrantsAccess("authenticated", later, now)).toBe(false);
  });

  it("keeps the plan on while active or while a failed charge is retried", () => {
    expect(subscriptionGrantsAccess("active", earlier, now)).toBe(true);
    expect(subscriptionGrantsAccess("pending", earlier, now)).toBe(true);
    expect(subscriptionRenews("active")).toBe(true);
  });

  it("turns the plan off when every retry failed", () => {
    expect(subscriptionGrantsAccess("halted", later, now)).toBe(false);
  });

  it("keeps a cancelled plan only until the paid period ends", () => {
    expect(subscriptionGrantsAccess("cancelled", later, now)).toBe(true);
    expect(subscriptionGrantsAccess("cancelled", earlier, now)).toBe(false);
    expect(subscriptionGrantsAccess("cancelled", null, now)).toBe(false);
    expect(subscriptionRenews("cancelled")).toBe(false);
  });

  it("charges rupees as paise", () => {
    expect(rupeesToPaise(299)).toBe(29900);
  });
});
