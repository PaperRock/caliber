import { computeProfitability } from "@/lib/invoice-math";

export type ProjectInput = {
  budgetAmount: number | null;
  budgetHours: number | null;
  billRate: number | null;
  costRate: number | null;
  timeEntries: Array<{
    durationMinutes: number;
    billable: boolean;
    invoiced: boolean;
  }>;
  invoicedAmount: number;
};

export type ProjectStats = {
  loggedMinutes: number;
  loggedHours: number;
  billableMinutes: number;
  unbilledMinutes: number;
  unbilledHours: number;
  rate: number;
  potentialRevenue: number;
  unbilledValue: number;
  revenue: number;
  cost: number;
  profit: number;
  margin: number;
  budgetBurn: number | null;
  budgetValuePct: number | null;
};

/**
 * Aggregates logged time and money for a project from normalized inputs.
 */
export function computeProjectStats(input: ProjectInput): ProjectStats {
  const loggedMinutes = input.timeEntries.reduce(
    (sum, entry) => sum + entry.durationMinutes,
    0,
  );
  const billableMinutes = input.timeEntries
    .filter((entry) => entry.billable)
    .reduce((sum, entry) => sum + entry.durationMinutes, 0);
  const unbilledMinutes = input.timeEntries
    .filter((entry) => entry.billable && !entry.invoiced)
    .reduce((sum, entry) => sum + entry.durationMinutes, 0);

  const loggedHours = loggedMinutes / 60;
  const unbilledHours = unbilledMinutes / 60;
  const rate = input.billRate ?? 0;

  const { revenue: potentialRevenue, profit, margin } = computeProfitability(
    loggedHours,
    rate,
    input.costRate,
  );

  const unbilledValue = Math.round(unbilledHours * rate);
  const revenue = input.invoicedAmount;

  const budgetBurn =
    input.budgetHours != null && input.budgetHours > 0
      ? (loggedHours / input.budgetHours) * 100
      : null;

  const budgetValuePct =
    input.budgetAmount != null && input.budgetAmount > 0
      ? ((revenue + unbilledValue) / input.budgetAmount) * 100
      : null;

  return {
    loggedMinutes,
    loggedHours,
    billableMinutes,
    unbilledMinutes,
    unbilledHours,
    rate,
    potentialRevenue,
    unbilledValue,
    revenue,
    cost: Math.round(loggedHours * (input.costRate ?? 0)),
    profit,
    margin,
    budgetBurn,
    budgetValuePct,
  };
}

/**
 * Total value of non-cancelled invoices for a project.
 */
export function sumInvoicedAmount(
  invoices: Array<{ status: string; totalAmount: number }>,
): number {
  return invoices
    .filter((invoice) => invoice.status !== "CANCELLED")
    .reduce((sum, invoice) => sum + invoice.totalAmount, 0);
}
