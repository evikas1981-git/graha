import type { StepSize } from "../types/astro";

export const IST_OFFSET_MINUTES = 330;

/**
 * Formats a UTC Date into IST YYYY-MM-DD and HH:mm strings.
 */
export function dateToIstParts(date: Date): { dateStr: string; timeStr: string } {
  const shifted = new Date(date.getTime() + IST_OFFSET_MINUTES * 60000);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  const hh = String(shifted.getUTCHours()).padStart(2, "0");
  const mm = String(shifted.getUTCMinutes()).padStart(2, "0");
  return { dateStr: `${y}-${m}-${d}`, timeStr: `${hh}:${mm}` };
}

/**
 * Parses a local date string (YYYY-MM-DD), time string (HH:mm), and tz offset in minutes into a UTC Date.
 */
export function localPartsToDate(dateStr: string, timeStr: string, tzOffsetMinutes = IST_OFFSET_MINUTES): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  if (!y || !m || !d || Number.isNaN(hh) || Number.isNaN(mm)) {
    return new Date();
  }
  const utcMs = Date.UTC(y, m - 1, d, hh, mm, 0) - tzOffsetMinutes * 60000;
  return new Date(utcMs);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatIstDateTime(date: Date): string {
  const shifted = new Date(date.getTime() + IST_OFFSET_MINUTES * 60000);
  const d = shifted.getUTCDate();
  const mon = MONTHS[shifted.getUTCMonth()];
  const y = shifted.getUTCFullYear();
  const hh = String(shifted.getUTCHours()).padStart(2, "0");
  const mm = String(shifted.getUTCMinutes()).padStart(2, "0");
  return `${d} ${mon} ${y}, ${hh}:${mm} IST`;
}

export function formatIstDate(date: Date): string {
  const shifted = new Date(date.getTime() + IST_OFFSET_MINUTES * 60000);
  const d = shifted.getUTCDate();
  const mon = MONTHS[shifted.getUTCMonth()];
  const y = shifted.getUTCFullYear();
  return `${d} ${mon} ${y}`;
}

export function formatIstTime(date: Date): string {
  const shifted = new Date(date.getTime() + IST_OFFSET_MINUTES * 60000);
  const hh = String(shifted.getUTCHours()).padStart(2, "0");
  const mm = String(shifted.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm} IST`;
}

export function stepMs(step: StepSize): number {
  switch (step) {
    case "6h":
      return 6 * 3600 * 1000;
    case "1d":
      return 24 * 3600 * 1000;
    case "7d":
      return 7 * 24 * 3600 * 1000;
    case "30d":
      return 30 * 24 * 3600 * 1000;
  }
}
