import type { ChartStyle, ChartViewMode, RashiIndex, ReferenceMode, SavedProfile } from "../types/astro";

const PROFILES_KEY = "graha_v2_profiles";
const PREFS_KEY = "graha_v2_prefs";

export interface UserPrefs {
  selectedProfileId: string | null;
  cityId: string;
  chandraRashi: RashiIndex;
  viewMode: ChartViewMode;
  refMode: ReferenceMode;
  chartStyle: ChartStyle;
}

const DEFAULT_PREFS: UserPrefs = {
  selectedProfileId: null,
  cityId: "new-delhi",
  chandraRashi: 4, // Simha default
  viewMode: "gochar",
  refMode: "chandra",
  chartStyle: "north",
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
      chartStyle: parsed.chartStyle === "south" ? "south" : "north",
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

export interface ProfilesBackupEnvelope {
  app: "graha";
  schemaVersion: 1;
  exportedAt: string;
  profiles: SavedProfile[];
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

function isValidProfile(item: unknown): item is SavedProfile {
  if (!item || typeof item !== "object") return false;
  const p = item as Record<string, unknown>;
  return (
    typeof p.id === "string" &&
    p.id.trim().length > 0 &&
    typeof p.name === "string" &&
    p.name.trim().length > 0 &&
    typeof p.birthDate === "string" &&
    DATE_RE.test(p.birthDate) &&
    typeof p.birthTime === "string" &&
    TIME_RE.test(p.birthTime) &&
    typeof p.tzOffsetMinutes === "number" &&
    Number.isFinite(p.tzOffsetMinutes) &&
    p.tzOffsetMinutes >= -720 &&
    p.tzOffsetMinutes <= 840 &&
    typeof p.cityId === "string" &&
    typeof p.cityName === "string" &&
    typeof p.lat === "number" &&
    Number.isFinite(p.lat) &&
    p.lat >= -90 &&
    p.lat <= 90 &&
    typeof p.lon === "number" &&
    Number.isFinite(p.lon) &&
    p.lon >= -180 &&
    p.lon <= 180 &&
    typeof p.createdAt === "number" &&
    Number.isFinite(p.createdAt)
  );
}

export function exportProfilesJson(profiles: SavedProfile[]): string {
  const envelope: ProfilesBackupEnvelope = {
    app: "graha",
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    profiles,
  };
  return JSON.stringify(envelope, null, 2);
}

export function parseProfilesJson(
  raw: string
): { ok: true; profiles: SavedProfile[] } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: "Invalid JSON syntax." };
  }

  let candidateList: unknown;
  if (Array.isArray(parsed)) {
    candidateList = parsed;
  } else if (parsed && typeof parsed === "object" && "profiles" in parsed) {
    const env = parsed as Record<string, unknown>;
    if (env.app !== undefined && env.app !== "graha") {
      return { ok: false, error: "Backup file is not a Graha profiles export." };
    }
    candidateList = env.profiles;
  } else {
    return { ok: false, error: "Expected a Graha backup object or array of profiles." };
  }

  if (!Array.isArray(candidateList)) {
    return { ok: false, error: "Profiles field must be an array." };
  }
  if (candidateList.length === 0) {
    return { ok: false, error: "No profiles found in backup file." };
  }

  const valid: SavedProfile[] = [];
  for (let i = 0; i < candidateList.length; i++) {
    const item = candidateList[i];
    if (!isValidProfile(item)) {
      return { ok: false, error: `Profile at index ${i} is missing or has invalid fields.` };
    }
    valid.push({
      id: item.id.trim(),
      name: item.name.trim(),
      birthDate: item.birthDate,
      birthTime: item.birthTime,
      tzOffsetMinutes: item.tzOffsetMinutes,
      cityId: item.cityId,
      cityName: item.cityName,
      lat: item.lat,
      lon: item.lon,
      createdAt: item.createdAt,
    });
  }

  return { ok: true, profiles: valid };
}

export function mergeProfiles(
  existing: SavedProfile[],
  incoming: SavedProfile[],
  mode: "merge" | "replace"
): SavedProfile[] {
  if (mode === "replace") {
    return [...incoming];
  }
  const byId = new Map<string, SavedProfile>();
  for (const p of existing) byId.set(p.id, p);
  for (const p of incoming) byId.set(p.id, p);
  return Array.from(byId.values());
}
