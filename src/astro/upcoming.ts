import { RASHIS } from "../data/constants";
import type { GrahaId, RashiIndex, UpcomingShift } from "../types/astro";
import {
  getSiderealLongitude,
  getSiderealSpeedDegPerDay,
  houseFromReference,
  rashiFromLongitude,
} from "./ephemeris";

const SLOW_GRAHAS: GrahaId[] = ["Shani", "Guru", "Rahu", "Ketu"];
const ALL_TRACKED_GRAHAS: GrahaId[] = [
  "Surya",
  "Mangala",
  "Budha",
  "Guru",
  "Shukra",
  "Shani",
  "Rahu",
  "Ketu",
];

function binarySearchSignChange(graha: GrahaId, loMs: number, hiMs: number, prevRashi: RashiIndex): Date {
  let lo = loMs;
  let hi = hiMs;
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) / 2;
    const r = rashiFromLongitude(getSiderealLongitude(graha, new Date(mid)));
    if (r === prevRashi) lo = mid;
    else hi = mid;
  }
  return new Date(hi);
}

function binarySearchStation(graha: GrahaId, loMs: number, hiMs: number, prevRetro: boolean): Date {
  let lo = loMs;
  let hi = hiMs;
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) / 2;
    const retro = getSiderealSpeedDegPerDay(graha, new Date(mid)) < 0;
    if (retro === prevRetro) lo = mid;
    else hi = mid;
  }
  return new Date(hi);
}

function ordinal(n: number): string {
  if (n === 1) return "1st";
  if (n === 2) return "2nd";
  if (n === 3) return "3rd";
  return `${n}th`;
}

export function computeUpcomingShifts(
  startDate: Date,
  daysAhead: 90 | 365,
  scope: "slow" | "all",
  refRashi: RashiIndex,
  refLabel: "Chandra" | "Lagna" = "Chandra"
): UpcomingShift[] {
  const grahas = scope === "slow" ? SLOW_GRAHAS : ALL_TRACKED_GRAHAS;
  const events: UpcomingShift[] = [];
  const startMs = startDate.getTime();
  const endMs = startMs + daysAhead * 86400 * 1000;

  for (const g of grahas) {
    // Coarse step: 1 day for Budha/Shukra/Mangala/Surya, 3 days for slow grahas
    const stepDays = SLOW_GRAHAS.includes(g) ? 3 : 1;
    const stepMs = stepDays * 86400 * 1000;

    let prevMs = startMs;
    let prevRashi = rashiFromLongitude(getSiderealLongitude(g, new Date(prevMs)));
    const canStation = !["Surya", "Rahu", "Ketu"].includes(g);
    let prevRetro = canStation ? getSiderealSpeedDegPerDay(g, new Date(prevMs)) < 0 : false;

    for (let t = startMs + stepMs; t <= endMs; t += stepMs) {
      const curRashi = rashiFromLongitude(getSiderealLongitude(g, new Date(t)));
      if (curRashi !== prevRashi) {
        const exactDate = binarySearchSignChange(g, prevMs, t, prevRashi);
        const house = houseFromReference(curRashi, refRashi);
        events.push({
          id: `${g}-ingress-${exactDate.getTime()}`,
          date: exactDate,
          graha: g,
          kind: "ingress",
          title: `${g} enters ${RASHIS[curRashi].name} (${RASHIS[curRashi].devanagari})`,
          detail: `From ${RASHIS[prevRashi].name} → ${ordinal(house)} house from ${refLabel}`,
          fromRashi: prevRashi,
          toRashi: curRashi,
          houseFromRef: house,
        });
        prevRashi = curRashi;
      }

      if (canStation) {
        const curRetro = getSiderealSpeedDegPerDay(g, new Date(t)) < 0;
        if (curRetro !== prevRetro) {
          const exactDate = binarySearchStation(g, prevMs, t, prevRetro);
          const signAtStation = rashiFromLongitude(getSiderealLongitude(g, exactDate));
          events.push({
            id: `${g}-station-${exactDate.getTime()}`,
            date: exactDate,
            graha: g,
            kind: curRetro ? "retrograde" : "direct",
            title: `${g} turns ${curRetro ? "Vakri (Retrograde)" : "Margi (Direct)"}`,
            detail: `In ${RASHIS[signAtStation].name} (${ordinal(houseFromReference(signAtStation, refRashi))} from ${refLabel})`,
          });
          prevRetro = curRetro;
        }
      }

      prevMs = t;
    }
  }

  events.sort((a, b) => a.date.getTime() - b.date.getTime());
  return events;
}
