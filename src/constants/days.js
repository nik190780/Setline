// Days are stored as integers 0–6 with Monday = 0.
export const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// JS getDay() has Sunday = 0; shift so Monday = 0.
export function todayIndex(date = new Date()) {
  return (date.getDay() + 6) % 7;
}

export function parseDayParam(value) {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === undefined || raw === null || raw === "") return null;
  const day = Number(raw);
  return Number.isInteger(day) && day >= 0 && day < DAYS.length ? day : null;
}

// Local calendar date as YYYY-MM-DD (not UTC, so late-evening sessions land on the right day).
export function localISODate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// "YYYY-MM-DD" -> local Date at midnight.
export function parseISODate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

// Monday of the current week as YYYY-MM-DD.
export function startOfWeekISO(date = new Date()) {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - todayIndex(date));
  return localISODate(monday);
}

// "Today", "Yesterday", or e.g. "Mon 3 Nov" (year added when it isn't this year).
export function formatDate(iso) {
  if (!iso) return "";
  const date = parseISODate(iso);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((today - date) / 86400000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  const label = `${DAYS[todayIndex(date)].slice(0, 3)} ${date.getDate()} ${MONTHS[date.getMonth()].slice(0, 3)}`;
  return date.getFullYear() === now.getFullYear() ? label : `${label} ${date.getFullYear()}`;
}

// "3 Nov" (for chart axes)
export function formatShortDate(iso) {
  const date = parseISODate(iso);
  return `${date.getDate()} ${MONTHS[date.getMonth()].slice(0, 3)}`;
}

// "Thursday, 27 November"
export function formatLongDate(date = new Date()) {
  return `${DAYS[todayIndex(date)]}, ${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

// formatDate for use mid-sentence: "since today", "last trained yesterday", "since Mon 3 Nov".
export function formatDateInline(iso) {
  const label = formatDate(iso);
  return label === "Today" || label === "Yesterday" ? label.toLowerCase() : label;
}
