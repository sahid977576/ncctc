import { describe, expect, it } from "vitest";

import { attendanceAmount, dayValue, labourAmount, labourDue, paymentStatus } from "@/lib/money";

describe("wage rules", () => {
  it("counts present as 1 day, half day as 0.5 and absent as 0", () => {
    expect(dayValue("present")).toBe(1);
    expect(dayValue("half_day")).toBe(0.5);
    expect(dayValue("absent")).toBe(0);
  });

  it("totals labour as work days times the rate of each day, so old days keep their old rate", () => {
    const total = labourAmount([
      { status: "present", rate: 500 },
      { status: "present", rate: 500 },
      { status: "half_day", rate: 600 },
      { status: "present", rate: 600 },
    ]);
    expect(total).toBe(500 + 500 + 300 + 600);
  });

  it("pays overtime hours on top of the full day", () => {
    expect(attendanceAmount("overtime", 800, 2)).toBe(1000);
    expect(attendanceAmount("present", 800, 2)).toBe(800);
  });

  it("computes due as labour plus approved adjustments minus payments", () => {
    expect(labourDue(10000, 500, 4000)).toBe(6500);
    expect(labourDue(10000, -500, 9500)).toBe(0);
  });

  it("labels the payment status from earned and paid", () => {
    expect(paymentStatus(1000, 1000)).toBe("paid");
    expect(paymentStatus(1000, 400)).toBe("partial");
    expect(paymentStatus(1000, 0)).toBe("unpaid");
    expect(paymentStatus(1000, 1200)).toBe("overpaid");
  });
});
