import * as Astro from "astronomy-engine";
import { GRAHA_META, GRAHA_ORDER, NAKSHATRAS } from "../data/constants";
import type { DignityStatus, GrahaId, GrahaPosition, RashiIndex, SkySnapshot } from "../types/astro";
import {
  angularDiffSigned,
  angularDistance,
  dateToJulianDay,
  formatDegMin,
  lahiriAyanamsha,
  normalize360,
} from "./ayanamsha";

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const NAKSHATRA_SPAN = 360 / 27; // 13°20'
const PADA_SPAN = NAKSHATRA_SPAN / 4; // 3°20'

function eclipticLongitudeOfDate(body: Astro.Body, time: Astro.AstroTime): number {
  if (body === Astro.Body.Sun) {
    return normalize360(Astro.SunPosition(time).elon);
  }
  if (body === Astro.Body.Moon) {
    return normalize360(Astro.EclipticGeoMoon(time).lon);
  }
  const vecJ2000 = Astro.GeoVector(body, time, true);
  const rot = Astro.Rotation_EQJ_EQD(time);
  const vecEqd = Astro.RotateVector(rot, vecJ2000);
  const obl = Astro.e_tilt(time).tobl * DEG_TO_RAD;
  const x = vecEqd.x;
  const y = vecEqd.y * Math.cos(obl) + vecEqd.z * Math.sin(obl);
  return normalize360(Math.atan2(y, x) * RAD_TO_DEG);
}

/**
 * Mean Ascending Lunar Node (Rahu) tropical longitude (Meeus Ch. 47 / IAU).
 */
export function meanRahuTropical(date: Date): number {
  const jd = dateToJulianDay(date);
  const T = (jd - 2451545.0) / 36525.0;
  const omega =
    125.0445479 -
    1934.1362891 * T +
    0.0020754 * T * T +
    (T * T * T) / 467441 -
    (T * T * T * T) / 60616000;
  return normalize360(omega);
}

export function getTropicalLongitude(graha: GrahaId, date: Date): number {
  if (graha === "Rahu") return meanRahuTropical(date);
  if (graha === "Ketu") return normalize360(meanRahuTropical(date) + 180);

  const time = Astro.MakeTime(date);
  switch (graha) {
    case "Surya":
      return eclipticLongitudeOfDate(Astro.Body.Sun, time);
    case "Chandra":
      return eclipticLongitudeOfDate(Astro.Body.Moon, time);
    case "Mangala":
      return eclipticLongitudeOfDate(Astro.Body.Mars, time);
    case "Budha":
      return eclipticLongitudeOfDate(Astro.Body.Mercury, time);
    case "Guru":
      return eclipticLongitudeOfDate(Astro.Body.Jupiter, time);
    case "Shukra":
      return eclipticLongitudeOfDate(Astro.Body.Venus, time);
    case "Shani":
      return eclipticLongitudeOfDate(Astro.Body.Saturn, time);
  }
}

export function getSiderealLongitude(graha: GrahaId, date: Date): number {
  const trop = getTropicalLongitude(graha, date);
  const ayan = lahiriAyanamsha(date);
  return normalize360(trop - ayan);
}

export function getSiderealSpeedDegPerDay(graha: GrahaId, date: Date): number {
  if (graha === "Rahu" || graha === "Ketu") {
    return -0.0529538; // Mean lunar node motion in deg/day
  }
  const dtHours = 1;
  const ms = dtHours * 3600 * 1000;
  const lonBefore = getSiderealLongitude(graha, new Date(date.getTime() - ms));
  const lonAfter = getSiderealLongitude(graha, new Date(date.getTime() + ms));
  const diff = angularDiffSigned(lonAfter, lonBefore);
  return (diff / (2 * dtHours)) * 24;
}

export function computeSiderealLagna(date: Date, latDeg: number, lonDeg: number): number {
  const time = Astro.MakeTime(date);
  const gmstHours = Astro.SiderealTime(time);
  const lstRad = normalize360(gmstHours * 15 + lonDeg) * DEG_TO_RAD;
  const oblRad = Astro.e_tilt(time).tobl * DEG_TO_RAD;
  const latRad = latDeg * DEG_TO_RAD;

  const y = Math.cos(lstRad);
  const x = -(Math.sin(lstRad) * Math.cos(oblRad) + Math.tan(latRad) * Math.sin(oblRad));
  const ascTropical = normalize360(Math.atan2(y, x) * RAD_TO_DEG);
  return normalize360(ascTropical - lahiriAyanamsha(date));
}

export function getNakshatraFromLongitude(siderealLon: number): {
  index: number;
  name: string;
  devanagari: string;
  lord: GrahaId;
  pada: 1 | 2 | 3 | 4;
} {
  const lon = normalize360(siderealLon);
  const index = Math.floor(lon / NAKSHATRA_SPAN) % 27;
  const offsetInNak = lon - index * NAKSHATRA_SPAN;
  const pada = (Math.floor(offsetInNak / PADA_SPAN) + 1) as 1 | 2 | 3 | 4;
  const nak = NAKSHATRAS[index];
  return {
    index,
    name: nak.name,
    devanagari: nak.devanagari,
    lord: nak.lord,
    pada: Math.min(4, Math.max(1, pada)) as 1 | 2 | 3 | 4,
  };
}

export function rashiFromLongitude(siderealLon: number): RashiIndex {
  return (Math.floor(normalize360(siderealLon) / 30) % 12) as RashiIndex;
}

export function houseFromReference(planetRashi: RashiIndex, refRashi: RashiIndex): number {
  return ((planetRashi - refRashi + 12) % 12) + 1;
}

export function computeSkySnapshot(date: Date, latDeg: number, lonDeg: number): SkySnapshot {
  const julianDay = dateToJulianDay(date);
  const ayanamsha = lahiriAyanamsha(date);
  const lagnaLongitude = computeSiderealLagna(date, latDeg, lonDeg);
  const lagnaRashi = rashiFromLongitude(lagnaLongitude);
  const lagnaDegInSign = lagnaLongitude % 30;
  const lagnaNak = getNakshatraFromLongitude(lagnaLongitude);

  // Compute Surya first for combustion checks
  const sunTrop = getTropicalLongitude("Surya", date);
  const sunSid = normalize360(sunTrop - ayanamsha);

  const grahas: GrahaPosition[] = GRAHA_ORDER.map((id) => {
    const tropicalLongitude = id === "Surya" ? sunTrop : getTropicalLongitude(id, date);
    const longitude = id === "Surya" ? sunSid : normalize360(tropicalLongitude - ayanamsha);
    const rashi = rashiFromLongitude(longitude);
    const degInSign = longitude % 30;
    const nak = getNakshatraFromLongitude(longitude);
    const speedDegPerDay = getSiderealSpeedDegPerDay(id, date);
    const isRetrograde = id !== "Surya" && id !== "Chandra" && speedDegPerDay < 0;

    const meta = GRAHA_META[id];
    const orb = isRetrograde ? meta.combustionOrbRetro : meta.combustionOrbDirect;
    const isCombust = orb !== null && id !== "Surya" && angularDistance(longitude, sunSid) < orb;

    let dignity: DignityStatus = null;
    if (meta.exaltation === rashi) dignity = "Exalted";
    else if (meta.debilitation === rashi) dignity = "Debilitated";

    const isSandhi = degInSign < 1 || degInSign > 29;

    return {
      id,
      longitude,
      tropicalLongitude,
      rashi,
      degInSign,
      degFormatted: formatDegMin(degInSign),
      nakshatraIndex: nak.index,
      nakshatraName: nak.name,
      nakshatraDevanagari: nak.devanagari,
      nakshatraLord: nak.lord,
      pada: nak.pada,
      speedDegPerDay,
      isRetrograde,
      isCombust,
      dignity,
      isSandhi,
    };
  });

  return {
    date,
    julianDay,
    ayanamsha,
    lagnaLongitude,
    lagnaRashi,
    lagnaDegInSign,
    lagnaDegFormatted: formatDegMin(lagnaDegInSign),
    lagnaNakshatraName: lagnaNak.name,
    lagnaPada: lagnaNak.pada,
    grahas,
  };
}
