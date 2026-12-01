// Calendar dates (tournament start/end, session date, match date) come from the
// API as 'YYYY-MM-DD'. `new Date('2026-03-01')` parses that as UTC midnight, which
// shows as Feb 28 west of UTC, so build the date from its parts in local time.
// Also accepts an ISO date-time and uses its date part.
const DATE_PREFIX = /^(\d{4})-(\d{2})-(\d{2})/;

export function parseCalendarDate(value: string): Date {
  const match = value.match(DATE_PREFIX);
  return match ? new Date(+match[1], +match[2] - 1, +match[3]) : new Date(value);
}

export function formatDate(value: string | null | undefined): string {
  return value ? parseCalendarDate(value).toLocaleDateString() : '';
}

// 'YYYY-MM-DD' for <input type="date">.
export function toDateInputValue(value: string | null | undefined): string {
  return value?.match(DATE_PREFIX)?.[0] ?? '';
}
