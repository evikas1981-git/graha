import type { ChartViewMode, RashiIndex, ReferenceMode, SavedProfile } from "../types/astro";

const PROFILES_KEY = "graha_v2_profiles";
const PREFS_KEY = "graha_v2_prefs";

export interface UserPrefs {
  selectedProfileId: string | null;
  cityId: string;
  chandraRashi: RashiIndex;
  viewMode: ChartViewMode;
  refMode: ReferenceMode;
}

const DEFAULT_PREFS: UserPrefs = {
  selectedProfileId: null,
  cityId: "new-delhi",
  chandraRashi: 4, // Simha default
  viewMode: "gochar",
  refMode: "chandra",
};

export function loadProfiles(): SavedProfile[] {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProfiles(profiles: SavedProfile[]): void {
  try {
    localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
  } catch {
    // Ignore quota errors
  }
}

export function loadPrefs(): UserPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw);
    return {
      selectedProfileId: typeof parsed.selectedProfileId === "string" ? parsed.selectedProfileId : null,
      cityId: typeof parsed.cityId === "string" ? parsed.cityId : DEFAULT_PREFS.cityId,
      chandraRashi:
        typeof parsed.chandraRashi === "number" && parsed.chandraRashi >= 0 && parsed.chandraRashi <= 11
          ? (parsed.chandraRashi as RashiIndex)
          : DEFAULT_PREFS.chandraRashi,
      viewMode: parsed.viewMode === "overlay" ? "overlay" : "gochar",
      refMode: parsed.refMode === "lagna" ? "lagna" : "chandra",
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePrefs(prefs: UserPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore quota errors
  }
}
