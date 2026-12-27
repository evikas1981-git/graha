import { describe, expect, it } from "vitest";
import { angularDistance, lahiriAyanamsha } from "../ayanamsha";
import { computeMahadashas, getActiveDasha } from "../dasha";
import { computeSkySnapshot, houseFromReference } from "../ephemeris";
import { computePanchang } from "../panchang";
import { computeUpcomingShifts } from "../upcoming";
import { detectActiveTransitSignals, evaluateGochar, isVedhaExemptPair } from "../vedha";
import type { GrahaPosition, RashiIndex } from "../../types/astro";

describe("Lahiri Ayanamsha & Ephemeris", () => {
  const dec28_2026_0330_ist = new Date("2026-12-27T22:00:00Z"); // Dec 28, 2026 03:30 IST
  const delhiLat = 28.6139;
  const delhiLon = 77.209;

  it("computes accurate Lahiri Chitrapaksha ayanamsha for Dec 28, 2026", () => {
    const ayan = lahiriAyanamsha(dec28_2026_0330_ist);
    expect(ayan).toBeGreaterThan(24.22);
    expect(ayan).toBeLessThan(24.25);
  });

  it("computes accurate sidereal signs for Dec 28, 2026 03:30 IST New Delhi", () => {
    const snap = computeSkySnapshot(dec28_2026_0330_ist, delhiLat, delhiLon);
    const byId = Object.fromEntries(snap.grahas.map((g) => [g.id, g]));

    // 0=Mesha .. 4=Simha .. 6=Tula .. 8=Dhanu, 9=Makara, 10=Kumbha, 11=Meena
    expect(byId.Surya.rashi).toBe(8); // Dhanu
    expect(byId.Chandra.rashi).toBe(4); // Simha
    expect(byId.Mangala.rashi).toBe(4); // Simha
    expect(byId.Budha.rashi).toBe(8); // Dhanu
    expect(byId.Guru.rashi).toBe(4); // Simha
    expect(byId.Shukra.rashi).toBe(6); // Tula
    expect(byId.Shani.rashi).toBe(11); // Meena
    expect(byId.Rahu.rashi).toBe(9); // Makara
    expect(byId.Ketu.rashi).toBe(3); // Karka
    expect(snap.lagnaRashi).toBe(6); // Tula Lagna at 03:30 IST New Delhi

    // Budha is ~2.8° from Surya -> should be Asta (combust)
    expect(byId.Budha.isCombust).toBe(true);
    // Rahu & Ketu are always retrograde (mean node)
    expect(byId.Rahu.isRetrograde).toBe(true);
    expect(byId.Ketu.isRetrograde).toBe(true);
  });

  it("keeps Mean Rahu and Ketu in exact 180° opposition", () => {
    const snap = computeSkySnapshot(dec28_2026_0330_ist, delhiLat, delhiLon);
    const rahu = snap.grahas.find((g) => g.id === "Rahu")!;
    const ketu = snap.grahas.find((g) => g.id === "Ketu")!;
    expect(angularDistance(rahu.longitude, ketu.longitude)).toBeCloseTo(180, 6);
    expect((rahu.rashi + 6) % 12).toBe(ketu.rashi);
  });

  it("maps whole-sign North Indian houses counter-clockwise from reference sign", () => {
    // From Simha (4): Simha=1, Kanya=2, Tula=3, Meena=8, Karka=12
    expect(houseFromReference(4, 4)).toBe(1);
    expect(houseFromReference(5, 4)).toBe(2);
    expect(houseFromReference(6, 4)).toBe(3);
    expect(houseFromReference(11, 4)).toBe(8);
    expect(houseFromReference(3, 4)).toBe(12);
  });
});

function mockGraha(id: GrahaPosition["id"], rashi: RashiIndex): GrahaPosition {
  return {
    id,
    longitude: rashi * 30 + 10,
    tropicalLongitude: rashi * 30 + 34,
    rashi,
    degInSign: 10,
    degFormatted: "10°00'",
    nakshatraIndex: 0,
    nakshatraName: "Ashwini",
    nakshatraDevanagari: "अश्विनी",
    nakshatraLord: "Ketu",
    pada: 1,
    speedDegPerDay: 1,
    isRetrograde: false,
    isCombust: false,
    dignity: null,
    isSandhi: false,
  };
}

describe("Gochar Vedha & Transit Signals", () => {
  it("recognizes classical Vedha exception pairs (Surya–Shani, Chandra–Budha)", () => {
    expect(isVedhaExemptPair("Surya", "Shani")).toBe(true);
    expect(isVedhaExemptPair("Shani", "Surya")).toBe(true);
    expect(isVedhaExemptPair("Chandra", "Budha")).toBe(true);
    expect(isVedhaExemptPair("Budha", "Chandra")).toBe(true);
    expect(isVedhaExemptPair("Guru", "Shani")).toBe(false);
  });

  it("detects Vedha obstruction and respects exception pairs", () => {
    // Reference: Mesha (0).
    // Surya in 3rd (Mithuna=2) is Shubh; Vedha house is 9th (Dhanu=8).
    // Place Shani in 9th (Dhanu=8) -> exempt! Surya remains Shubh.
    // Place Mangala in 12th (Meena=11) -> Shani is not in 3rd, wait: Guru in 2nd (Vrishabha=1) has Vedha in 12th (Meena=11), obstructed by Mangala!
    const grahas: GrahaPosition[] = [
      mockGraha("Surya", 2), // H3 (Shubh, Vedha H9)
      mockGraha("Chandra", 0), // H1 (Shubh, Vedha H5)
      mockGraha("Mangala", 11), // H12
      mockGraha("Budha", 4), // H5 -> Chandra Vedha H5, but Budha is exempt!
      mockGraha("Guru", 1), // H2 (Shubh, Vedha H12 -> Mangala obstructs!)
      mockGraha("Shukra", 6), // H7
      mockGraha("Shani", 8), // H9 -> Surya Vedha H9, but Shani is exempt!
      mockGraha("Rahu", 9), // H10
      mockGraha("Ketu", 3), // H4
    ];

    const evals = evaluateGochar(grahas, 0, "Chandra");
    expect(evals.Surya.verdict).toBe("Shubh");
    expect(evals.Surya.obstructedBy).toEqual([]);
    expect(evals.Chandra.verdict).toBe("Shubh");
    expect(evals.Chandra.obstructedBy).toEqual([]);
    expect(evals.Guru.verdict).toBe("Shubh · Vedha");
    expect(evals.Guru.obstructedBy).toContain("Mangala");
  });

  it("detects Sade Sati (Rising/Peak/Setting), Ashtama Shani, Kantaka Shani, and Guru Bala", () => {
    // Shani in Meena (11), Guru in Simha (4)
    const snap = computeSkySnapshot(new Date("2026-12-27T22:00:00Z"), 28.6139, 77.209);

    // Mesha Moon (0): Shani in 12th -> Sade Sati Rising; Guru in 5th -> Guru Bala
    const meshaSignals = detectActiveTransitSignals(snap.grahas, 0);
    expect(meshaSignals.some((s) => s.id === "sade-sati-rising")).toBe(true);
    expect(meshaSignals.some((s) => s.id === "guru-bala")).toBe(true);

    // Meena Moon (11): Shani in 1st -> Sade Sati Peak
    expect(detectActiveTransitSignals(snap.grahas, 11).some((s) => s.id === "sade-sati-peak")).toBe(true);

    // Kumbha Moon (10): Shani in 2nd -> Sade Sati Setting
    expect(detectActiveTransitSignals(snap.grahas, 10).some((s) => s.id === "sade-sati-setting")).toBe(true);

    // Simha Moon (4): Shani in 8th -> Ashtama Shani
    expect(detectActiveTransitSignals(snap.grahas, 4).some((s) => s.id === "ashtama-shani")).toBe(true);

    // Dhanu Moon (8): Shani in 4th -> Kantaka Shani
    expect(detectActiveTransitSignals(snap.grahas, 8).some((s) => s.id === "kantaka-shani")).toBe(true);
  });
});

describe("Vimshottari Dasha & Panchang & Upcoming Shifts", () => {
  it("computes 365.25-day Vimshottari Mahadasha, Antardasha, and Pratyantardasha", () => {
    const birth = new Date("1990-01-01T06:00:00Z");
    // Moon at 0° Mesha (start of Ashwini, Ketu lord, 100% remaining = 7 years)
    const mds = computeMahadashas(0, birth);
    expect(mds).toHaveLength(9);
    expect(mds[0].lord).toBe("Ketu");
    expect(mds[0].durationYears).toBeCloseTo(7, 5);
    const totalYears = mds.reduce((acc, p) => acc + p.durationYears, 0);
    expect(totalYears).toBeCloseTo(120, 5);

    const active = getActiveDasha(0, birth, new Date("2026-12-28T00:00:00Z"));
    expect(active).not.toBeNull();
    // 36.99 years after 1990: Ketu(7) + Shukra(20) + Surya(6) = 33 -> Chandra MD (33..43)
    expect(active!.mahadasha.lord).toBe("Chandra");
    expect(active!.antardasha.start.getTime()).toBeLessThanOrEqual(new Date("2026-12-28T00:00:00Z").getTime());
    expect(active!.antardasha.end.getTime()).toBeGreaterThan(new Date("2026-12-28T00:00:00Z").getTime());
  });

  it("computes Daily Panchang including Sunrise, Sunset, Rahu Kaal, Yamaganda, and Abhijit Muhurta", () => {
    const date = new Date("2026-12-27T22:00:00Z"); // Monday Dec 28, 2026 03:30 IST
    const p = computePanchang(date, 28.6139, 77.209);
    expect(p.vara.name).toBe("Somavara");
    expect(p.sunrise).not.toBeNull();
    expect(p.sunset).not.toBeNull();
    expect(p.sunset!.getTime()).toBeGreaterThan(p.sunrise!.getTime());
    expect(p.rahuKaal).not.toBeNull();
    expect(p.yamaganda).not.toBeNull();
    expect(p.abhijitMuhurta).not.toBeNull();
    expect(p.tithi.endTime).not.toBeNull();
  });

  it("finds upcoming sign ingresses and retrograde/direct stations", () => {
    const start = new Date("2026-12-28T00:00:00Z");
    const events = computeUpcomingShifts(start, 90, "all", 4, "Chandra");
    expect(events.length).toBeGreaterThan(3);
    // Sun enters Makara around Jan 14-15, 2027 (Makar Sankranti)
    const makarSankranti = events.find((e) => e.graha === "Surya" && e.toRashi === 9);
    expect(makarSankranti).toBeDefined();
  });
});
