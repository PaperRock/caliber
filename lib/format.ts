import { format, parseISO, startOfWeek } from "date-fns";

export function minutesToHours(minutes: number): number {
  return Math.round((minutes / 60) * 100) / 100;
}

export function hoursToMinutes(hours: number): number {
  return Math.round(hours * 60);
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? parseISO(date) : date;
  return format(d, "MMM d, yyyy");
}

export function toDateInputValue(date: Date | string): string {
  const d = typeof date === "string" ? parseISO(date) : date;
  return format(d, "yyyy-MM-dd");
}

export function todayInputValue(): string {
  return format(new Date(), "yyyy-MM-dd");
}

export function daysFromTodayIso(days: number): string {
  return toDateInputValue(new Date(Date.now() + days * 24 * 60 * 60 * 1000));
}

export function currentWeekStart(): Date {
  return startOfWeek(new Date(), { weekStartsOn: 1 });
}
