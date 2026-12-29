import { describe, expect, it } from "vitest";

import { codeChannelFor, needsPassword, whatsappNumber } from "@/lib/login";

describe("sign-in rules", () => {
  it("contractors use a password and get the code by email", () => {
    expect(needsPassword("contractor")).toBe(true);
    expect(codeChannelFor("contractor")).toBe("email");
  });
  it("the admin uses a password and gets the code on WhatsApp", () => {
    expect(needsPassword("super_admin")).toBe(true);
    expect(codeChannelFor("super_admin")).toBe("whatsapp");
  });
  it("workers and staff need no password and get the code on WhatsApp", () => {
    for (const kind of ["worker", "team_member"] as const) {
      expect(needsPassword(kind)).toBe(false);
      expect(codeChannelFor(kind)).toBe("whatsapp");
    }
  });
});

describe("whatsappNumber", () => {
  it("keeps a number that has its country code", () => {
    expect(whatsappNumber("+91 89183 86575")).toBe("918918386575");
  });
  it("treats a bare 10-digit number as Indian", () => {
    expect(whatsappNumber("8918386575")).toBe("918918386575");
    expect(whatsappNumber("08918386575")).toBe("918918386575");
  });
  it("rejects something that is not a phone number", () => {
    expect(whatsappNumber("12345")).toBeNull();
  });
});
