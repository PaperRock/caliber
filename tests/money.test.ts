import { describe, it, expect } from "vitest";
import { formatMoney, toCents, toDollars, formatRate } from "@/lib/money";

describe("money helpers", () => {
  it("formats cents as currency", () => {
    expect(formatMoney(150000)).toBe("$1,500.00");
    expect(formatMoney(52500)).toBe("$525.00");
  });

  it("converts dollars to cents without float drift", () => {
    expect(toCents(150)).toBe(15000);
    expect(toCents(0.1)).toBe(10);
    expect(toCents(19.99)).toBe(1999);
    expect(toDollars(1999)).toBe(19.99);
  });

  it("formats an hourly rate", () => {
    expect(formatRate(15000)).toBe("$150/hr");
    expect(formatRate(18033)).toBe("$180.33/hr");
  });
});