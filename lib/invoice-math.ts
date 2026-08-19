import { hoursToMinutes, minutesToHours } from "@/lib/format";

export type InvoiceStatus =
  | "DRAFT"
  | "SENT"
  | "PARTIAL"
  | "PAID"
  | "OVERDUE"
  | "CANCELLED";

export interface LineItemInput {
  description: string;
  hours: number;
  rate: number;
  timeEntryIds?: string[];
}

export interface LineItem {
  description: string;
  hours: number;
  rate: number;
  amount: number;
  timeEntryIds?: string[];
}

/**
 * Amount for a line item is hours * rate (rate is cents per hour).
 * Rounded to whole cents.
 */
export function computeLineItem(input: LineItemInput): LineItem {
  const amount = Math.round(input.hours * input.rate);
  return {
    description: input.description,
    hours: input.hours,
    rate: input.rate,
    amount,
    timeEntryIds: input.timeEntryIds,
  };
}

export function invoiceTotal(items: Pick<LineItem, "amount">[]): number {
  return items.reduce((sum, item) => sum + item.amount, 0);
}

/**
 * Aggregates unbilled time entries per task into line items.
 * A "task" group is charged at the provided rate.
 */
export function buildLineItemsFromTime(
  entries: Array<{ id: string; durationMinutes: number; description: string }>,
  rate: number,
): LineItem[] {
  const groups = new Map<
    string,
    { description: string; minutes: number; ids: string[] }
  >();

  for (const entry of entries) {
    const group = groups.get(entry.description) ?? {
      description: entry.description,
      minutes: 0,
      ids: [],
    };
    group.minutes += entry.durationMinutes;
    group.ids.push(entry.id);
    groups.set(entry.description, group);
  }

  return [...groups.values()].map((group) =>
    computeLineItem({
      description: group.description,
      hours: minutesToHours(group.minutes),
      rate,
      timeEntryIds: group.ids,
    }),
  );
}

/**
 * Effective invoice status given payments and due date.
 * DRAFT and CANCELLED are terminal base states driven manually.
 */
export function computeInvoiceStatus(
  baseStatus: string,
  paidAmountCents: number,
  totalAmountCents: number,
  dueDate: Date,
  now: Date = new Date(),
): InvoiceStatus {
  if (baseStatus === "DRAFT" || baseStatus === "CANCELLED") {
    return baseStatus as InvoiceStatus;
  }
  if (totalAmountCents > 0 && paidAmountCents >= totalAmountCents) {
    return "PAID";
  }
  if (paidAmountCents > 0) {
    return "PARTIAL";
  }
  if (now > dueDate) {
    return "OVERDUE";
  }
  return "SENT";
}

export function nextInvoiceNumber(existingCount: number): string {
  return `INV-${String(existingCount + 1).padStart(4, "0")}`;
}

export interface Profitability {
  revenue: number;
  cost: number;
  profit: number;
  margin: number;
}

/**
 * Revenue/cost/profit for a block of hours.
 * billRate and costRate are cents per hour. Missing cost rate -> 0 cost.
 */
export function computeProfitability(
  hours: number,
  billRate: number | null,
  costRate: number | null,
): Profitability {
  const revenue = Math.round(hours * (billRate ?? 0));
  const cost = Math.round(hours * (costRate ?? 0));
  const profit = revenue - cost;
  const margin = revenue > 0 ? (profit / revenue) * 100 : 0;
  return { revenue, cost, profit, margin };
}

export function formatHoursForDisplay(minutes: number): string {
  return minutesToHours(minutes).toString();
}

export function minutesForHours(hours: number): number {
  return hoursToMinutes(hours);
}
