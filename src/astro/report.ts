import { RASHIS } from "../data/constants";
import type {
  ActiveDashaHierarchy,
  ActiveTransitSignal,
  City,
  GocharEvaluation,
  GrahaId,
  RashiIndex,
  SavedProfile,
  SkySnapshot,
} from "../types/astro";
import { formatAyanamsha } from "./ayanamsha";
import { formatIstDate, formatIstDateTime } from "../utils/time";

export function buildTextReport(params: {
  snapshot: SkySnapshot;
  city: City;
  refRashi: RashiIndex;
  refLabel: "Chandra" | "Lagna";
  evaluations: Record<GrahaId, GocharEvaluation>;
  signals: ActiveTransitSignal[];
  profile: SavedProfile | null;
  activeDasha: ActiveDashaHierarchy | null;
}): string {
  const { snapshot, city, refRashi, refLabel, evaluations, signals, profile, activeDasha } = params;
  const lines: string[] = [];

  lines.push("GRAHA (ग्रह · Live) — Sidereal Gochar Snapshot");
  lines.push("──────────────────────────────────────────────");
  lines.push(`Sky Time   : ${formatIstDateTime(snapshot.date)}`);
  lines.push(`Location   : ${city.name} (${city.lat.toFixed(2)}°N, ${city.lon.toFixed(2)}°E)`);
  lines.push(`Ayanamsha  : Lahiri (Chitrapaksha) ${formatAyanamsha(snapshot.ayanamsha)}`);
  lines.push(`Sky Lagna  : ${RASHIS[snapshot.lagnaRashi].name} ${snapshot.lagnaDegFormatted} (${snapshot.lagnaNakshatraName} P${snapshot.lagnaPada})`);
  lines.push(`Reference  : ${refLabel} — ${RASHIS[refRashi].name} (${RASHIS[refRashi].devanagari})`);

  if (profile) {
    lines.push(`Profile    : ${profile.name} (${profile.birthDate} ${profile.birthTime}, ${profile.cityName})`);
  }
  if (activeDasha) {
    lines.push(
      `Active Dasha: ${activeDasha.mahadasha.lord} MD → ${activeDasha.antardasha.lord} AD → ${activeDasha.pratyantardasha.lord} PD (AD ends ${formatIstDate(activeDasha.antardasha.end)})`
    );
  }

  if (signals.length > 0) {
    lines.push("");
    lines.push("ACTIVE SIGNALS");
    for (const s of signals) {
      lines.push(`• ${s.label}: ${s.detail}`);
    }
  }

  lines.push("");
  lines.push(`GRAHAS (House from ${refLabel})`);
  for (const g of snapshot.grahas) {
    const ev = evaluations[g.id];
    const flags: string[] = [];
    if (g.isRetrograde) flags.push("Vakri");
    if (g.isCombust) flags.push("Asta");
    if (g.dignity) flags.push(g.dignity);
    if (g.isSandhi) flags.push("Sandhi");
    const flagStr = flags.length > 0 ? ` [${flags.join(", ")}]` : "";
    const vedhaStr =
      ev.verdict === "Shubh · Vedha"
        ? `Shubh (Vedha by ${ev.obstructedBy.join(", ")})`
        : ev.verdict;
    lines.push(
      `${g.id.padEnd(8)} | ${RASHIS[g.rashi].name.padEnd(10)} ${g.degFormatted} | ${g.nakshatraName} P${g.pada} | H${String(ev.houseFromRef).padEnd(2)} | ${vedhaStr}${flagStr}`
    );
  }

  lines.push("");
  lines.push("Note: Whole-sign houses, mean Rahu/Ketu, 365.25-day Vimshottari. Sky instrument, not a consultation.");
  return lines.join("\n");
}
