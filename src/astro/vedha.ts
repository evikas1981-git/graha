import { RASHIS } from "../data/constants";
import type {
  ActiveTransitSignal,
  GocharEvaluation,
  GrahaId,
  GrahaPosition,
  RashiIndex,
} from "../types/astro";
import { houseFromReference } from "./ephemeris";

/**
 * Classical Phaladeepika Gochar Shubh houses from Chandra Rashi (1-indexed)
 * mapped to their corresponding Vedha (obstruction) house.
 */
export const VEDHA_MAP: Record<GrahaId, Record<number, number>> = {
  Surya: { 3: 9, 6: 12, 10: 4, 11: 5 },
  Chandra: { 1: 5, 3: 9, 6: 12, 7: 2, 10: 4, 11: 8 },
  Mangala: { 3: 12, 6: 9, 11: 5 },
  Budha: { 2: 5, 4: 3, 6: 9, 8: 1, 10: 8, 11: 12 },
  Guru: { 2: 12, 5: 4, 7: 3, 9: 10, 11: 8 },
  Shukra: { 1: 8, 2: 7, 3: 1, 4: 10, 5: 9, 8: 5, 9: 11, 11: 6, 12: 3 },
  Shani: { 3: 12, 6: 9, 11: 5 },
  Rahu: { 3: 12, 6: 9, 11: 5 },
  Ketu: { 3: 12, 6: 9, 11: 5 },
};

const CAUTION_HOUSES: Record<GrahaId, number[]> = {
  Surya: [1, 4, 8, 12],
  Chandra: [4, 8, 12],
  Mangala: [1, 4, 7, 8, 12],
  Budha: [1, 3, 5, 12],
  Guru: [3, 6, 8, 12],
  Shukra: [6, 7, 10],
  Shani: [1, 2, 4, 8, 10, 12],
  Rahu: [1, 7, 8, 12],
  Ketu: [1, 7, 8, 12],
};

/**
 * Standard classical Vedha exception pairs:
 * - Surya & Shani do not cause Vedha to each other.
 * - Chandra & Budha do not cause Vedha to each other.
 */
export function isVedhaExemptPair(a: GrahaId, b: GrahaId): boolean {
  return (
    (a === "Surya" && b === "Shani") ||
    (a === "Shani" && b === "Surya") ||
    (a === "Chandra" && b === "Budha") ||
    (a === "Budha" && b === "Chandra")
  );
}

function ordinal(n: number): string {
  if (n === 1) return "1st";
  if (n === 2) return "2nd";
  if (n === 3) return "3rd";
  return `${n}th`;
}

export function evaluateGochar(
  grahas: GrahaPosition[],
  refRashi: RashiIndex,
  refLabel: "Chandra" | "Lagna" = "Chandra"
): Record<GrahaId, GocharEvaluation> {
  const houseByGraha: Record<GrahaId, number> = {} as Record<GrahaId, number>;
  const grahasByHouse: Record<number, GrahaId[]> = {};
  for (let h = 1; h <= 12; h++) grahasByHouse[h] = [];

  for (const g of grahas) {
    const h = houseFromReference(g.rashi, refRashi);
    houseByGraha[g.id] = h;
    grahasByHouse[h].push(g.id);
  }

  const out: Record<GrahaId, GocharEvaluation> = {} as Record<GrahaId, GocharEvaluation>;

  for (const g of grahas) {
    const house = houseByGraha[g.id];
    const shubhTable = VEDHA_MAP[g.id];
    const vedhaHouse = shubhTable[house] ?? null;
    const isShubhHouse = vedhaHouse !== null;

    if (isShubhHouse && vedhaHouse !== null) {
      const occupants = grahasByHouse[vedhaHouse] ?? [];
      const obstructedBy = occupants.filter(
        (other) => other !== g.id && !isVedhaExemptPair(g.id, other)
      );
      const exemptOccupants = occupants.filter(
        (other) => other !== g.id && isVedhaExemptPair(g.id, other)
      );

      if (obstructedBy.length > 0) {
        out[g.id] = {
          graha: g.id,
          houseFromRef: house,
          verdict: "Shubh · Vedha",
          isShubhHouse: true,
          vedhaHouse,
          obstructedBy,
          explanation: `${ordinal(house)} house from ${refLabel} is classically Shubh for ${g.id}, but faces Gochar Vedha from ${obstructedBy.join(", ")} in the ${ordinal(vedhaHouse)} house.`,
        };
      } else {
        const exemptNote =
          exemptOccupants.length > 0
            ? ` (${exemptOccupants.join(", ")} in ${ordinal(vedhaHouse)} is classically Vedha-exempt.)`
            : ` Vedha point (${ordinal(vedhaHouse)} house) is clear.`;
        out[g.id] = {
          graha: g.id,
          houseFromRef: house,
          verdict: "Shubh",
          isShubhHouse: true,
          vedhaHouse,
          obstructedBy: [],
          explanation: `${ordinal(house)} house from ${refLabel} is classically favorable (Shubh) for ${g.id}.${exemptNote}`,
        };
      }
    } else if (CAUTION_HOUSES[g.id].includes(house)) {
      out[g.id] = {
        graha: g.id,
        houseFromRef: house,
        verdict: "Caution",
        isShubhHouse: false,
        vedhaHouse: null,
        obstructedBy: [],
        explanation: `${ordinal(house)} house from ${refLabel} is a classically sensitive Gochar placement for ${g.id}; favor steadiness and patience.`,
      };
    } else {
      out[g.id] = {
        graha: g.id,
        houseFromRef: house,
        verdict: "Neutral",
        isShubhHouse: false,
        vedhaHouse: null,
        obstructedBy: [],
        explanation: `${ordinal(house)} house from ${refLabel} is a mixed/neutral Gochar placement for ${g.id}.`,
      };
    }
  }

  return out;
}

export function detectActiveTransitSignals(
  grahas: GrahaPosition[],
  chandraRashi: RashiIndex
): ActiveTransitSignal[] {
  const signals: ActiveTransitSignal[] = [];
  const byId = Object.fromEntries(grahas.map((g) => [g.id, g])) as Record<GrahaId, GrahaPosition>;

  const shaniHouse = houseFromReference(byId.Shani.rashi, chandraRashi);
  const guruHouse = houseFromReference(byId.Guru.rashi, chandraRashi);
  const rahuHouse = houseFromReference(byId.Rahu.rashi, chandraRashi);
  const ketuHouse = houseFromReference(byId.Ketu.rashi, chandraRashi);

  if (shaniHouse === 12) {
    signals.push({
      id: "sade-sati-rising",
      label: "Sade Sati · Rising",
      detail: `Shani in 12th from ${RASHIS[chandraRashi].name} Moon (${RASHIS[byId.Shani.rashi].name})`,
      tone: "caution",
    });
  } else if (shaniHouse === 1) {
    signals.push({
      id: "sade-sati-peak",
      label: "Sade Sati · Peak",
      detail: `Shani transiting Janma Rashi (${RASHIS[byId.Shani.rashi].name})`,
      tone: "caution",
    });
  } else if (shaniHouse === 2) {
    signals.push({
      id: "sade-sati-setting",
      label: "Sade Sati · Setting",
      detail: `Shani in 2nd from ${RASHIS[chandraRashi].name} Moon (${RASHIS[byId.Shani.rashi].name})`,
      tone: "caution",
    });
  } else if (shaniHouse === 8) {
    signals.push({
      id: "ashtama-shani",
      label: "Ashtama Shani",
      detail: `Shani in 8th from ${RASHIS[chandraRashi].name} Moon (${RASHIS[byId.Shani.rashi].name})`,
      tone: "caution",
    });
  } else if (shaniHouse === 4 || shaniHouse === 10) {
    signals.push({
      id: "kantaka-shani",
      label: "Kantaka Shani",
      detail: `Shani in ${ordinal(shaniHouse)} from ${RASHIS[chandraRashi].name} Moon (${RASHIS[byId.Shani.rashi].name})`,
      tone: "caution",
    });
  }

  if ([2, 5, 7, 9, 11].includes(guruHouse)) {
    signals.push({
      id: "guru-bala",
      label: "Guru Bala",
      detail: `Guru in ${ordinal(guruHouse)} from Moon (${RASHIS[byId.Guru.rashi].name})`,
      tone: "shubh",
    });
  }

  signals.push({
    id: "rahu-ketu-axis",
    label: `Rahu–Ketu ${rahuHouse}/${ketuHouse} Axis`,
    detail: `Rahu in ${ordinal(rahuHouse)} (${RASHIS[byId.Rahu.rashi].name}) · Ketu in ${ordinal(ketuHouse)} (${RASHIS[byId.Ketu.rashi].name})`,
    tone: "neutral",
  });

  return signals;
}
