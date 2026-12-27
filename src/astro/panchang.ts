import * as Astro from "astronomy-engine";
import { TITHI_NAMES, VARA_NAMES, YOGA_NAMES } from "../data/constants";
import type { PanchangData } from "../types/astro";
import { normalize360 } from "./ayanamsha";
import { getNakshatraFromLongitude, getSiderealLongitude } from "./ephemeris";

const MOVABLE_KARANAS: [string, string][] = [
  ["Bava", "बव"],
  ["Balava", "बालव"],
  ["Kaulava", "कौलव"],
  ["Taitila", "तैतिल"],
  ["Gara", "गर"],
  ["Vanija", "वणिज"],
  ["Vishti", "विष्टि"],
];

function getKarana(halfTithiIndex: number): { name: string; devanagari: string } {
  if (halfTithiIndex === 0) return { name: "Kimstughna", devanagari: "किंस्तुघ्न" };
  if (halfTithiIndex === 57) return { name: "Shakuni", devanagari: "शकुनि" };
  if (halfTithiIndex === 58) return { name: "Chatushpada", devanagari: "चतुष्पद" };
  if (halfTithiIndex === 59) return { name: "Naga", devanagari: "नाग" };
  const [name, devanagari] = MOVABLE_KARANAS[(halfTithiIndex - 1) % 7];
  return { name, devanagari };
}

function findTithiEndTime(date: Date, currentTithiIndex: number): Date | null {
  const targetAngle = ((currentTithiIndex + 1) % 30) * 12;
  const angleAt = (ms: number): number => {
    const d = new Date(ms);
    return normalize360(getSiderealLongitude("Chandra", d) - getSiderealLongitude("Surya", d));
  };

  // Coarse search forward up to 36 hours in 1-hour steps
  const startMs = date.getTime();
  let lo = startMs;
  let hi = startMs;
  let found = false;

  for (let h = 1; h <= 36; h++) {
    const probe = startMs + h * 3600 * 1000;
    const idx = Math.floor(angleAt(probe) / 12) % 30;
    if (idx !== currentTithiIndex) {
      hi = probe;
      lo = probe - 3600 * 1000;
      found = true;
      break;
    }
  }
  if (!found) return null;

  // Binary search to ~30 seconds
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    const a = angleAt(mid);
    // Distance forward to targetAngle
    const rem = normalize360(targetAngle - a);
    if (rem > 0 && rem < 180) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return new Date(hi);
}

// Rahu Kaal and Yamaganda 1-indexed segment of 8 daytime divisions by weekday (0=Sun..6=Sat)
const RAHU_KAAL_SLOT = [8, 2, 7, 5, 6, 4, 3];
const YAMAGANDA_SLOT = [5, 4, 3, 2, 1, 7, 6];

export function computePanchang(date: Date, latDeg: number, lonDeg: number): PanchangData {
  // IST date components for Vara & local day boundaries
  const IST_MS = 330 * 60 * 1000;
  const istShifted = new Date(date.getTime() + IST_MS);
  const weekday = istShifted.getUTCDay(); // 0=Sun..6=Sat
  const vara = VARA_NAMES[weekday];

  const sunLon = getSiderealLongitude("Surya", date);
  const moonLon = getSiderealLongitude("Chandra", date);
  const diff = normalize360(moonLon - sunLon);

  const tithiIndex = Math.floor(diff / 12) % 30;
  const paksha: "Shukla" | "Krishna" = tithiIndex < 15 ? "Shukla" : "Krishna";
  const tithiInPaksha = tithiIndex % 15;
  let [tithiName, tithiDeva] = TITHI_NAMES[tithiInPaksha];
  if (tithiIndex === 29) {
    tithiName = "Amavasya";
    tithiDeva = "अमावस्या";
  }

  const endTime = findTithiEndTime(date, tithiIndex);
  const nak = getNakshatraFromLongitude(moonLon);

  const yogaSum = normalize360(sunLon + moonLon);
  const yogaIndex = Math.floor(yogaSum / (360 / 27)) % 27;
  const [yogaName, yogaDeva] = YOGA_NAMES[yogaIndex];

  const halfTithi = Math.floor(diff / 6) % 60;
  const karana = getKarana(halfTithi);

  // Sunrise & Sunset for this IST calendar day at observer coordinates
  const istMidnightUtc = new Date(
    Date.UTC(istShifted.getUTCFullYear(), istShifted.getUTCMonth(), istShifted.getUTCDate()) - IST_MS
  );
  const observer = new Astro.Observer(latDeg, lonDeg, 0);
  const sr = Astro.SearchRiseSet(Astro.Body.Sun, observer, +1, istMidnightUtc, 1);
  const ss = Astro.SearchRiseSet(Astro.Body.Sun, observer, -1, istMidnightUtc, 1);

  const sunrise = sr ? sr.date : null;
  const sunset = ss ? ss.date : null;

  let rahuKaal: { start: Date; end: Date } | null = null;
  let yamaganda: { start: Date; end: Date } | null = null;
  let abhijitMuhurta: { start: Date; end: Date } | null = null;

  if (sunrise && sunset && sunset.getTime() > sunrise.getTime()) {
    const daySpan = sunset.getTime() - sunrise.getTime();
    const eighth = daySpan / 8;

    const rkSlot = RAHU_KAAL_SLOT[weekday] - 1;
    rahuKaal = {
      start: new Date(sunrise.getTime() + rkSlot * eighth),
      end: new Date(sunrise.getTime() + (rkSlot + 1) * eighth),
    };

    const ygSlot = YAMAGANDA_SLOT[weekday] - 1;
    yamaganda = {
      start: new Date(sunrise.getTime() + ygSlot * eighth),
      end: new Date(sunrise.getTime() + (ygSlot + 1) * eighth),
    };

    const muhurta = daySpan / 15;
    abhijitMuhurta = {
      start: new Date(sunrise.getTime() + 7 * muhurta),
      end: new Date(sunrise.getTime() + 8 * muhurta),
    };
  }

  return {
    vara,
    tithi: {
      index: tithiIndex,
      paksha,
      name: tithiName,
      devanagari: tithiDeva,
      endTime,
    },
    nakshatra: {
      name: nak.name,
      devanagari: nak.devanagari,
      pada: nak.pada,
      lord: nak.lord,
    },
    yoga: {
      index: yogaIndex,
      name: yogaName,
      devanagari: yogaDeva,
    },
    karana,
    sunrise,
    sunset,
    rahuKaal,
    yamaganda,
    abhijitMuhurta,
  };
}
