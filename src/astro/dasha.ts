import type { ActiveDashaHierarchy, DashaPeriod, GrahaId } from "../types/astro";
import { normalize360 } from "./ayanamsha";

export const VIMSHOTTARI_ORDER: GrahaId[] = [
  "Ketu",
  "Shukra",
  "Surya",
  "Chandra",
  "Mangala",
  "Rahu",
  "Guru",
  "Shani",
  "Budha",
];

export const VIMSHOTTARI_YEARS: Record<GrahaId, number> = {
  Ketu: 7,
  Shukra: 20,
  Surya: 6,
  Chandra: 10,
  Mangala: 7,
  Rahu: 18,
  Guru: 16,
  Shani: 19,
  Budha: 17,
};

const YEAR_MS = 365.25 * 86400 * 1000;
const NAKSHATRA_SPAN = 360 / 27;

export function computeMahadashas(natalChandraLon: number, birthDate: Date): DashaPeriod[] {
  const lon = normalize360(natalChandraLon);
  const nakIndex = Math.floor(lon / NAKSHATRA_SPAN) % 27;
  const elapsedFraction = (lon - nakIndex * NAKSHATRA_SPAN) / NAKSHATRA_SPAN;
  const remainingFraction = 1 - elapsedFraction;

  const startLordIdx = nakIndex % 9;
  const periods: DashaPeriod[] = [];
  let cursorMs = birthDate.getTime();

  for (let i = 0; i < 9; i++) {
    const lord = VIMSHOTTARI_ORDER[(startLordIdx + i) % 9];
    const fullYears = VIMSHOTTARI_YEARS[lord];
    const durationYears = i === 0 ? fullYears * remainingFraction : fullYears;
    const endMs = cursorMs + durationYears * YEAR_MS;
    periods.push({
      lord,
      start: new Date(cursorMs),
      end: new Date(endMs),
      durationYears,
    });
    cursorMs = endMs;
  }

  return periods;
}

export function computeSubPeriods(parent: DashaPeriod): DashaPeriod[] {
  const startIdx = VIMSHOTTARI_ORDER.indexOf(parent.lord);
  const fullParentYears = VIMSHOTTARI_YEARS[parent.lord];
  // Scale sub-periods proportionally to parent's actual duration (handles truncated first Mahadasha cleanly)
  const parentSpanMs = parent.end.getTime() - parent.start.getTime();

  // For the first truncated Mahadasha, compute full 9 antardashas from theoretical start, then clamp to birth.
  const fullParentMs = fullParentYears * YEAR_MS;
  const isTruncated = Math.abs(parentSpanMs - fullParentMs) > 86400 * 1000 && parent.durationYears < fullParentYears;

  const theoreticalStartMs = isTruncated ? parent.end.getTime() - fullParentMs : parent.start.getTime();
  const periods: DashaPeriod[] = [];
  let cursorMs = theoreticalStartMs;

  for (let i = 0; i < 9; i++) {
    const subLord = VIMSHOTTARI_ORDER[(startIdx + i) % 9];
    const subYears = (fullParentYears * VIMSHOTTARI_YEARS[subLord]) / 120;
    const subMs = subYears * YEAR_MS;
    const endMs = cursorMs + subMs;

    if (endMs > parent.start.getTime()) {
      const clampedStart = Math.max(cursorMs, parent.start.getTime());
      const clampedEnd = Math.min(endMs, parent.end.getTime());
      if (clampedEnd > clampedStart) {
        periods.push({
          lord: subLord,
          start: new Date(clampedStart),
          end: new Date(clampedEnd),
          durationYears: (clampedEnd - clampedStart) / YEAR_MS,
        });
      }
    }
    cursorMs = endMs;
  }

  return periods;
}

export function computePratyantardashas(antardasha: DashaPeriod): DashaPeriod[] {
  const startIdx = VIMSHOTTARI_ORDER.indexOf(antardasha.lord);
  const spanMs = antardasha.end.getTime() - antardasha.start.getTime();
  const periods: DashaPeriod[] = [];
  let cursorMs = antardasha.start.getTime();

  for (let i = 0; i < 9; i++) {
    const lord = VIMSHOTTARI_ORDER[(startIdx + i) % 9];
    const weight = VIMSHOTTARI_YEARS[lord] / 120;
    const subMs = spanMs * weight;
    const endMs = cursorMs + subMs;
    periods.push({
      lord,
      start: new Date(cursorMs),
      end: new Date(endMs),
      durationYears: subMs / YEAR_MS,
    });
    cursorMs = endMs;
  }

  return periods;
}

export function getActiveDasha(
  natalChandraLon: number,
  birthDate: Date,
  targetDate: Date
): ActiveDashaHierarchy | null {
  const mds = computeMahadashas(natalChandraLon, birthDate);
  const t = targetDate.getTime();
  const md = mds.find((p) => t >= p.start.getTime() && t < p.end.getTime()) ?? null;
  if (!md) return null;

  const ads = computeSubPeriods(md);
  const ad = ads.find((p) => t >= p.start.getTime() && t < p.end.getTime()) ?? ads[0];
  if (!ad) return null;

  const pds = computePratyantardashas(ad);
  const pd = pds.find((p) => t >= p.start.getTime() && t < p.end.getTime()) ?? pds[0];
  if (!pd) return null;

  return { mahadasha: md, antardasha: ad, pratyantardasha: pd };
}
