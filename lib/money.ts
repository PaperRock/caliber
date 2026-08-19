const DEFAULT_CURRENCY = "USD";

export function formatMoney(cents: number, currency = DEFAULT_CURRENCY): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(cents / 100);
}

export function toCents(dollars: number): number {
  return Math.round(dollars * 100);
}

export function toDollars(cents: number): number {
  return cents / 100;
}

export function formatRate(
  centsPerHour: number,
  currency = DEFAULT_CURRENCY,
): string {
  const perHour = centsPerHour / 100;
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: perHour % 1 === 0 ? 0 : 2,
  }).format(perHour);
  return `${formatted}/hr`;
}
