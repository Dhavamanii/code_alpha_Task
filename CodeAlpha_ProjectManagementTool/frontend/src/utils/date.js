import { differenceInCalendarDays, format, formatDistanceToNow, isPast, isToday, parseISO } from "date-fns";

export function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  try {
    return parseISO(value);
  } catch {
    return new Date(value);
  }
}

export function formatDate(value, pattern = "MMM d, yyyy") {
  const d = toDate(value);
  if (!d || isNaN(d)) return "—";
  return format(d, pattern);
}

export function formatRelative(value) {
  const d = toDate(value);
  if (!d || isNaN(d)) return "—";
  return formatDistanceToNow(d, { addSuffix: true });
}

export function isOverdue(value) {
  const d = toDate(value);
  if (!d || isNaN(d)) return false;
  return isPast(d) && !isToday(d);
}

export function isDueToday(value) {
  const d = toDate(value);
  if (!d || isNaN(d)) return false;
  return isToday(d);
}

export function daysUntil(value) {
  const d = toDate(value);
  if (!d || isNaN(d)) return null;
  return differenceInCalendarDays(d, new Date());
}
