/**
 * MOTION-27 — number and date formatting for the three exhibits.
 *
 * Written by hand instead of `Intl` on purpose: these strings are compared in
 * unit tests and drawn into SVG labels, so they must not depend on the ICU data
 * of whichever runtime is executing them (Node, jsdom, Chromium, a CI box).
 */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** 1896 → "1,896" */
export function groupThousands(value: number): string {
  const rounded = Math.round(value);
  return String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** 6127.38 → "6,127" (0 dp), 1.45 → "1.45" (2 dp). */
export function formatNumber(value: number, digits = 0): string {
  const fixed = value.toFixed(digits);
  const [whole, fraction] = fixed.split(".");
  const grouped = whole === "-0" ? "-0" : groupThousands(Number(whole));
  return fraction === undefined ? grouped : `${grouped}.${fraction}`;
}

/** "2026-05-29" → "29 May 2026". UTC, no timezone shift. */
export function formatIsoDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return iso;
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** Whole days between two ISO dates (b − a), UTC. */
export function daysBetween(a: string, b: string): number {
  const toUtc = (iso: string) => {
    const [year, month, day] = iso.split("-").map(Number);
    return Date.UTC(year, month - 1, day);
  };
  return Math.round((toUtc(b) - toUtc(a)) / 86_400_000);
}

/** Monday–Friday, read in UTC so a date string never shifts a day. */
export function isTradingDay(iso: string): boolean {
  const [year, month, day] = iso.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return weekday > 0 && weekday < 6;
}
