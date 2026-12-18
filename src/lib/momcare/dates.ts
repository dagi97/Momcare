// Date mathematics for gestational age, postpartum elapsed time, and infant age.
// All functions are pure and timezone-safe (UTC date math on ISO yyyy-mm-dd strings).

const DAY_MS = 86_400_000;

function toUtcDate(iso: string): Date {
  // Accepts "yyyy-mm-dd" or full ISO; normalizes to UTC midnight for date-only values.
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return new Date(`${iso}T00:00:00Z`);
  const d = new Date(iso);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export function todayIso(): string {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
}

export function daysBetween(fromIso: string, toIso: string = todayIso()): number {
  return Math.round((toUtcDate(toIso).getTime() - toUtcDate(fromIso).getTime()) / DAY_MS);
}

export function addDays(iso: string, days: number): string {
  const d = toUtcDate(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export interface GestationalInfo {
  weeks: number;
  days: number;
  totalDays: number;
  trimester: 1 | 2 | 3;
  daysRemaining: number;
  progressPct: number; // 0-100 across ~280 days
  dueDate: string;
}

/** Gestational age assumes a 280-day (40-week) pregnancy from LMP. */
export function gestationalInfo(lmpDate: string, dueDate: string): GestationalInfo {
  const totalDays = Math.max(0, daysBetween(lmpDate));
  const weeks = Math.floor(totalDays / 7);
  const days = totalDays % 7;
  const daysRemaining = Math.max(0, daysBetween(todayIso(), dueDate));
  const trimester = totalDays < 98 ? 1 : totalDays < 196 ? 2 : 3;
  const progressPct = Math.min(100, Math.round((totalDays / 280) * 100));
  return { weeks, days, totalDays, trimester, daysRemaining, progressPct, dueDate };
}

/** If only a due date is known, estimate LMP as dueDate - 280 days. */
export function estimatedLmp(dueDate: string): string {
  return addDays(dueDate, -280);
}

export function dueDateFromLmp(lmpDate: string): string {
  return addDays(lmpDate, 280);
}

export interface PostpartumInfo {
  days: number;
  weeks: number;
  daysRemainder: number;
}

export function postpartumInfo(deliveryDate: string): PostpartumInfo {
  const days = Math.max(0, daysBetween(deliveryDate));
  return { days, weeks: Math.floor(days / 7), daysRemainder: days % 7 };
}

export interface InfantAge {
  days: number;
  months: number;
  label: string; // e.g. "4 months, 12 days"
}

export function infantAge(dateOfBirth: string): InfantAge {
  const days = Math.max(0, daysBetween(dateOfBirth));
  const months = Math.floor(days / 30.44);
  const monthRemainder = Math.round(days - months * 30.44);
  let label: string;
  if (days < 14) label = `${days} day${days === 1 ? "" : "s"} old`;
  else if (months < 1) label = `${Math.floor(days / 7)} week${Math.floor(days / 7) === 1 ? "" : "s"} old`;
  else label = `${months} month${months === 1 ? "" : "s"}${monthRemainder > 0 ? `, ${monthRemainder} day${monthRemainder === 1 ? "" : "s"}` : ""} old`;
  return { days, months, label };
}

export function formatDate(iso: string): string {
  return toUtcDate(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}
