import { describe, expect, it } from "vitest";
import type { SavedProfile } from "../../types/astro";
import { exportProfilesJson, mergeProfiles, parseProfilesJson } from "../../utils/storage";

const sampleA: SavedProfile = {
  id: "prof-1",
  name: "Kaz",
  birthDate: "1981-09-25",
  birthTime: "07:15",
  tzOffsetMinutes: 330,
  cityId: "new-delhi",
  cityName: "New Delhi",
  lat: 28.6139,
  lon: 77.209,
  createdAt: 1700000000000,
};

const sampleB: SavedProfile = {
  id: "prof-2",
  name: "Family",
  birthDate: "1990-05-10",
  birthTime: "14:30",
  tzOffsetMinutes: 330,
  cityId: "mumbai",
  cityName: "Mumbai",
  lat: 19.076,
  lon: 72.8777,
  createdAt: 1700000005000,
};

describe("Profile JSON Backup & Restore", () => {
  it("exports and re-imports profiles with lossless round-trip", () => {
    const json = exportProfilesJson([sampleA, sampleB]);
    const parsed = parseProfilesJson(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.profiles).toHaveLength(2);
      expect(parsed.profiles[0]).toEqual(sampleA);
      expect(parsed.profiles[1]).toEqual(sampleB);
    }
  });

  it("merges or replaces profiles cleanly", () => {
    const updatedA: SavedProfile = { ...sampleA, name: "Kaz Updated" };
    const merged = mergeProfiles([sampleA], [updatedA, sampleB], "merge");
    expect(merged).toHaveLength(2);
    expect(merged.find((p) => p.id === "prof-1")?.name).toBe("Kaz Updated");

    const replaced = mergeProfiles([sampleA], [sampleB], "replace");
    expect(replaced).toHaveLength(1);
    expect(replaced[0].id).toBe("prof-2");
  });

  it("rejects invalid JSON, wrong app envelope, and malformed profile fields", () => {
    expect(parseProfilesJson("{not valid json").ok).toBe(false);
    expect(parseProfilesJson(JSON.stringify({ app: "other", profiles: [sampleA] })).ok).toBe(false);
    expect(parseProfilesJson(JSON.stringify({ app: "graha", profiles: [] })).ok).toBe(false);
    expect(
      parseProfilesJson(
        JSON.stringify({
          app: "graha",
          profiles: [{ ...sampleA, birthDate: "25-09-1981" }], // invalid date format
        })
      ).ok
    ).toBe(false);
    expect(
      parseProfilesJson(
        JSON.stringify({
          app: "graha",
          profiles: [{ ...sampleA, lat: 120 }], // out-of-range latitude
        })
      ).ok
    ).toBe(false);
  });
});
