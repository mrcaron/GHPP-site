/**
 * Pure time helpers for the news feature (no Astro imports, so they can be
 * unit-tested with plain node/tsx). Re-exported from src/lib/news.ts.
 */

const TZ = 'America/Chicago';

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/i;

const fmt = new Intl.DateTimeFormat('en-US', {
  timeZone: TZ,
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
});

/** Offset (ms, negative for Chicago) of America/Chicago at a given instant. */
function chicagoOffsetAt(utcMs: number): number {
  const p: Record<string, number> = {};
  for (const part of fmt.formatToParts(new Date(utcMs))) {
    if (part.type !== 'literal') p[part.type] = Number(part.value);
  }
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(utcMs / 1000) * 1000;
}

/** Epoch ms for a wall-clock time in America/Chicago (DST-aware). */
function chicagoWallToInstant(y: number, mo: number, d: number, h = 0, mi = 0, s = 0): number {
  const naive = Date.UTC(y, mo - 1, d, h, mi, s);
  // Two passes handle the offset changing across the DST boundary.
  let guess = naive - chicagoOffsetAt(naive);
  guess = naive - chicagoOffsetAt(guess);
  return guess;
}

/** True if the string is YYYY-MM-DD (a real date) or a parseable ISO datetime. */
export function isValidDateString(value: string): boolean {
  const s = value.trim();
  const m = DATE_ONLY.exec(s);
  if (m) {
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
    const dt = new Date(Date.UTC(y, mo - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
  }
  const t = DATE_TIME.exec(s);
  if (!t) return false;
  const [y, mo, d] = [Number(t[1]), Number(t[2]), Number(t[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return false;
  try {
    return Number.isFinite(toChicagoInstant(s));
  } catch {
    return false;
  }
}

/** True for a Date at exactly 00:00:00.000 UTC (what YAML makes of a bare YYYY-MM-DD). */
export function isUtcMidnight(d: Date): boolean {
  return d.getTime() % 86400000 === 0;
}

/**
 * Convert a front-matter date value to epoch ms.
 *  - Date object (YAML parses bare 2027-01-06 as UTC midnight) or 'YYYY-MM-DD'
 *    → that calendar date at 12:00 am America/Chicago.
 *  - ISO string with Z / ±hh:mm → parsed as-is.
 *  - ISO string with a time but no offset → America/Chicago wall-clock time.
 */
export function toChicagoInstant(value: string | Date): number {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) throw new Error('Invalid Date');
    // A Date with a time of day was an unquoted datetime (rejected by the schema);
    // be defensive and treat it as an exact instant.
    if (value.getTime() % 86400000 !== 0) return value.getTime();
    return chicagoWallToInstant(value.getUTCFullYear(), value.getUTCMonth() + 1, value.getUTCDate());
  }
  const s = value.trim();
  const d = DATE_ONLY.exec(s);
  if (d) return chicagoWallToInstant(Number(d[1]), Number(d[2]), Number(d[3]));
  const t = DATE_TIME.exec(s);
  if (!t) throw new Error(`Invalid date "${value}" (use YYYY-MM-DD or an ISO datetime)`);
  if (t[7]) {
    const ms = Date.parse(s.replace(' ', 'T'));
    if (Number.isNaN(ms)) throw new Error(`Invalid date "${value}"`);
    return ms;
  }
  return chicagoWallToInstant(+t[1], +t[2], +t[3], +t[4], +t[5], t[6] ? +t[6] : 0);
}

/** Calendar date (YYYY-MM-DD) of a front-matter value, as written. */
export function toDateString(value: string | Date): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return value.trim().slice(0, 10);
}

/** Visible when started (or no start) and not yet expired (or no expiry). */
export function isVisible(
  item: { startsAt: number | null; expiresAt: number | null },
  now: number,
): boolean {
  return (
    (item.startsAt == null || now >= item.startsAt) &&
    (item.expiresAt == null || now < item.expiresAt)
  );
}
