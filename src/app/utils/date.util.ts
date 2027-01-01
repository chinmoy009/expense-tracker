/** Local calendar date as YYYY-MM-DD (unlike toISOString, which is UTC). */
export function toLocalISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Today's local calendar date as YYYY-MM-DD. */
export function todayLocalISODate(): string {
  return toLocalISODate(new Date());
}

const MONTH_NAMES = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

function validYMD(y: number, m: number, d: number): Date | null {
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return null;
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d ? date : null;
}

/**
 * Tolerant date reader for values that may come from Google Sheets or old imports.
 * Accepts YYYY-MM-DD (with optional time), YYYY/MM/DD, D/M/YYYY or M/D/YYYY
 * (the slash form is read as month-first unless the first number cannot be a month),
 * "10 Jan 2026" / "Jan 10, 2026", and Sheets serial numbers. Returns null if unreadable.
 */
export function tryParseDate(raw: unknown): Date | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') {
    // Sheets/Excel serial day number (1899-12-30 epoch)
    return raw > 20000 && raw < 80000 ? new Date(1899, 11, 30 + Math.floor(raw)) : null;
  }
  const text = String(raw).trim();
  if (!text) return null;

  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s].*)?$/.exec(text);
  if (m) return validYMD(+m[1], +m[2], +m[3]);

  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(text);
  if (m) {
    const a = +m[1], b = +m[2], y = +m[3];
    return a > 12 ? validYMD(y, b, a) : validYMD(y, a, b);
  }

  m = /^(\d{1,2})[\s-]([A-Za-z]{3,})[a-z]*[\s,-]*(\d{4})$/.exec(text);
  if (m) {
    const mi = MONTH_NAMES.indexOf(m[2].slice(0, 3).toLowerCase());
    return mi >= 0 ? validYMD(+m[3], mi + 1, +m[1]) : null;
  }

  m = /^([A-Za-z]{3,})[a-z]*\s+(\d{1,2}),?\s+(\d{4})$/.exec(text);
  if (m) {
    const mi = MONTH_NAMES.indexOf(m[1].slice(0, 3).toLowerCase());
    return mi >= 0 ? validYMD(+m[3], mi + 1, +m[2]) : null;
  }

  return null;
}

/** Normalises any readable date to YYYY-MM-DD; unreadable values are returned unchanged. */
export function normalizeDate(raw: unknown): string {
  const parsed = tryParseDate(raw);
  return parsed ? toLocalISODate(parsed) : String(raw ?? '');
}

/** Parses YYYY-MM-DD (or an ISO timestamp, or another readable format) as a local-midnight Date. */
export function parseLocalISODate(iso: string): Date {
  const parsed = tryParseDate(iso);
  if (parsed) return parsed;
  const [y, m, d] = String(iso ?? '').split('T')[0].split('-').map(Number);
  return new Date(y, m - 1, d);
}
