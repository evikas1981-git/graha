/**
 * Exact Lahiri (Chitrapaksha) Ayanamsha computation.
 * Reference epoch J2000.0 (JD 2451545.0): 23° 51' 25.5324" = 23.85709233°
 * Precession rate (IAU 2006 / Swiss Ephemeris SE_SIDM_LAHIRI compatible):
 * 50.28796195"/yr + 0.0001105434 * T^2 (where T is Julian centuries from J2000.0).
 */

export function normalize360(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

export function angularDiffSigned(a: number, b: number): number {
  let d = normalize360(a - b);
  if (d > 180) d -= 360;
  return d;
}

export function angularDistance(a: number, b: number): number {
  return Math.abs(angularDiffSigned(a, b));
}

export function dateToJulianDay(date: Date): number {
  return date.getTime() / 86400000 + 2440587.5;
}

export function lahiriAyanamsha(date: Date): number {
  const jd = dateToJulianDay(date);
  const T = (jd - 2451545.0) / 36525.0;
  return 23.85709233 + (5028.796195 * T + 1.105434 * T * T) / 3600;
}

export function formatDegMin(degInSign: number): string {
  const clamped = Math.max(0, Math.min(29.9999, degInSign));
  const totalMinutes = Math.floor(clamped * 60 + 1e-6);
  const d = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(d).padStart(2, "0")}°${String(m).padStart(2, "0")}'`;
}

export function formatAyanamsha(ayan: number): string {
  const d = Math.floor(ayan);
  const remMin = (ayan - d) * 60;
  const m = Math.floor(remMin);
  const s = Math.floor((remMin - m) * 60);
  return `${d}°${String(m).padStart(2, "0")}'${String(s).padStart(2, "0")}"`;
}
