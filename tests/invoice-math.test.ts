import { describe, it, expect } from "vitest";
import {
  computeLineItem,
  invoiceTotal,
  buildLineItemsFromTime,
  computeInvoiceStatus,
  nextInvoiceNumber,
  computeProfitability,
} from "@/lib/invoice-math";

describe("computeLineItem", () => {
  it("computes amount as hours × rate, rounded to cents", () => {
    expect(computeLineItem({ description: "Build", hours: 3.5, rate: 15000 })).toEqual({
      description: "Build",
      hours: 3.5,
      rate: 15000,
      amount: 52500,
      timeEntryIds: undefined,
    });
  });

  it("rounds fractional amounts safely", () => {
    expect(computeLineItem({ description: "Call", hours: 0.05, rate: 10000 }).amount).toBe(500);
  });
});

describe("invoiceTotal", () => {
  it("sums amounts", () => {
    expect(invoiceTotal([{ amount: 52500 }, { amount: 200 }, { amount: -100 }])).toBe(52600);
  });

  it("is zero for empty input", () => {
    expect(invoiceTotal([])).toBe(0);
  });
});

describe("buildLineItemsFromTime", () => {
  it("groups entries by description and sums hours", () => {
    const items = buildLineItemsFromTime(
      [
        { id: "a", durationMinutes: 120, description: "Design" },
        { id: "b", durationMinutes: 60, description: "Design" },
        { id: "c", durationMinutes: 30, description: "Copy" },
      ],
      10000,
    );

    const design = items.find((i) => i.description === "Design");
    const copy = items.find((i) => i.description === "Copy");

    expect(design).toMatchObject({ hours: 3, amount: 30000 });
    expect(design?.timeEntryIds).toEqual(["a", "b"]);
    expect(copy).toMatchObject({ hours: 0.5, amount: 5000 });
    expect(copy?.timeEntryIds).toEqual(["c"]);
  });
});

describe("computeInvoiceStatus", () => {
  const now = new Date(2026, 5, 15);

  it("keeps DRAFT and CANCELLED terminal", () => {
    expect(computeInvoiceStatus("DRAFT", 0, 5000, new Date(), now)).toBe("DRAFT");
    expect(computeInvoiceStatus("CANCELLED", 0, 5000, new Date(), now)).toBe("CANCELLED");
  });

  it("returns PAID when fully paid", () => {
    expect(computeInvoiceStatus("SENT", 5000, 5000, new Date(), now)).toBe("PAID");
  });

  it("returns PARTIAL when partially paid", () => {
    expect(computeInvoiceStatus("SENT", 2000, 5000, new Date(), now)).toBe("PARTIAL");
  });

  it("returns OVERDUE past due date with nothing paid", () => {
    expect(computeInvoiceStatus("SENT", 0, 5000, new Date(2026, 4, 1), now)).toBe("OVERDUE");
  });

  it("does not let overdue override PAID", () => {
    expect(computeInvoiceStatus("SENT", 5000, 5000, new Date(2026, 4, 1), now)).toBe("PAID");
  });

  it("returns SENT while within terms", () => {
    expect(computeInvoiceStatus("SENT", 0, 5000, new Date(2026, 6, 1), now)).toBe("SENT");
  });
});

describe("nextInvoiceNumber", () => {
  it("zero-pads the sequence", () => {
    expect(nextInvoiceNumber(0)).toBe("INV-0001");
    expect(nextInvoiceNumber(12)).toBe("INV-0013");
    expect(nextInvoiceNumber(999)).toBe("INV-1000");
  });
});

describe("computeProfitability", () => {
  it("computes revenue, cost, profit and margin", () => {
    const result = computeProfitability(10, 15000, 6000);
    expect(result.revenue).toBe(150000);
    expect(result.cost).toBe(60000);
    expect(result.profit).toBe(90000);
    expect(result.margin).toBeCloseTo(60);
  });

  it("handles a missing cost rate", () => {
    const result = computeProfitability(4, 10000, null);
    expect(result.cost).toBe(0);
    expect(result.profit).toBe(40000);
  });

  it("handles zero revenue", () => {
    const result = computeProfitability(4, null, 5000);
    expect(result.revenue).toBe(0);
    expect(result.profit).toBe(-20000);
    expect(result.margin).toBe(0);
  });
});