import { describe, it, expect } from "vitest";
import { computeProjectStats, sumInvoicedAmount } from "@/lib/project-stats";

describe("computeProjectStats", () => {
  const timeEntries = [
    { durationMinutes: 240, billable: true, invoiced: false },
    { durationMinutes: 120, billable: true, invoiced: true },
    { durationMinutes: 60, billable: false, invoiced: false },
  ];

  it("aggregates hours and money from normalized inputs", () => {
    const stats = computeProjectStats({
      budgetAmount: 1000000,
      budgetHours: 100,
      billRate: 20000,
      costRate: 5000,
      timeEntries,
      invoicedAmount: 30000,
    });

    expect(stats.loggedHours).toBe(7);
    expect(stats.billableMinutes).toBe(360);
    expect(stats.unbilledMinutes).toBe(240);
    expect(stats.unbilledHours).toBe(4);
    expect(stats.unbilledValue).toBe(80000);
    expect(stats.revenue).toBe(30000);
    expect(stats.cost).toBe(35000);
    expect(stats.potentialRevenue).toBe(140000);
    expect(stats.budgetBurn).toBeCloseTo(7);
    expect(stats.budgetValuePct).toBeCloseTo(11);
  });

  it("returns null burn/value percentages when budgets are missing", () => {
    const stats = computeProjectStats({
      budgetAmount: null,
      budgetHours: null,
      billRate: 10000,
      costRate: null,
      timeEntries: [{ durationMinutes: 60, billable: true, invoiced: false }],
      invoicedAmount: 0,
    });

    expect(stats.budgetBurn).toBeNull();
    expect(stats.budgetValuePct).toBeNull();
  });
});

describe("sumInvoicedAmount", () => {
  it("excludes cancelled invoices", () => {
    expect(
      sumInvoicedAmount([
        { status: "PAID", totalAmount: 1000 },
        { status: "SENT", totalAmount: 2000 },
        { status: "CANCELLED", totalAmount: 5000 },
      ]),
    ).toBe(3000);
  });
});