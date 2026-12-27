import React, { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { GRAHA_META, RASHIS } from "../data/constants";
import type { GocharEvaluation, GrahaId, GrahaPosition } from "../types/astro";

interface GrahaTableProps {
  grahas: GrahaPosition[];
  evaluations: Record<GrahaId, GocharEvaluation>;
  refLabel: string;
  mahadashaLord?: GrahaId | null;
  antardashaLord?: GrahaId | null;
}

function verdictStyle(verdict: GocharEvaluation["verdict"]): string {
  switch (verdict) {
    case "Shubh":
      return "bg-[#5f9a6d]/18 text-[#8fd19e] border-[#5f9a6d]/40";
    case "Shubh · Vedha":
      return "bg-[#c89b52]/18 text-[#e5be78] border-[#c89b52]/40";
    case "Caution":
      return "bg-[#c96846]/18 text-[#e99577] border-[#c96846]/40";
    case "Neutral":
      return "bg-[#30281f]/60 text-[#b8ae9e] border-[#42382c]";
  }
}

export const GrahaTable: React.FC<GrahaTableProps> = ({
  grahas,
  evaluations,
  refLabel,
  mahadashaLord,
  antardashaLord,
}) => {
  const [expanded, setExpanded] = useState<GrahaId | null>(null);

  return (
    <div className="bg-[#1f1a14] border border-[#30281f] rounded-xl overflow-hidden">
      <div className="px-3.5 py-2.5 border-b border-[#30281f] flex items-center justify-between">
        <h2 className="text-xs uppercase tracking-wider text-[#9c9180] font-medium">
          Navagraha Positions · House from {refLabel}
        </h2>
        <span className="text-[11px] text-[#9c9180]">Tap row for Vedha detail</span>
      </div>

      <div className="divide-y divide-[#2b241c]">
        {grahas.map((g) => {
          const meta = GRAHA_META[g.id];
          const ev = evaluations[g.id];
          const isOpen = expanded === g.id;
          const isMD = mahadashaLord === g.id;
          const isAD = antardashaLord === g.id;
          const rashi = RASHIS[g.rashi];

          const verdictLabel =
            ev.verdict === "Shubh · Vedha"
              ? `Shubh · Vedha by ${ev.obstructedBy.join(", ")}`
              : ev.verdict;

          return (
            <div key={g.id} className={`transition-colors ${isMD || isAD ? "bg-[#a83c2b]/[0.06]" : ""}`}>
              <button
                type="button"
                onClick={() => setExpanded(isOpen ? null : g.id)}
                className="w-full px-3.5 py-2.5 text-left hover:bg-[#262019] transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  {/* Left: Graha name + badges */}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-medium text-[#efe6d8]">{meta.name}</span>
                      <span className="text-xs text-[#9c9180]">{meta.devanagari}</span>
                      {isMD && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#a83c2b] text-[#efe6d8]">
                          MD
                        </span>
                      )}
                      {isAD && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#a83c2b]/30 text-[#f3b6a9] border border-[#a83c2b]/60">
                          AD
                        </span>
                      )}
                      {g.isRetrograde && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#30281f] text-[#e5be78] border border-[#4a3e2e]">
                          Vakri (R)
                        </span>
                      )}
                      {g.isCombust && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#30281f] text-[#e99577] border border-[#4a352c]">
                          Asta (C)
                        </span>
                      )}
                      {g.dignity && (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono border ${
                            g.dignity === "Exalted"
                              ? "bg-[#5f9a6d]/15 text-[#8fd19e] border-[#5f9a6d]/35"
                              : "bg-[#c96846]/15 text-[#e99577] border-[#c96846]/35"
                          }`}
                        >
                          {g.dignity}
                        </span>
                      )}
                      {g.isSandhi && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#30281f] text-[#c8b8a2] border border-[#473c30]">
                          Sandhi
                        </span>
                      )}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[#9c9180]">
                      <span className="text-[#efe6d8]/90">
                        {rashi.name} <span className="font-mono text-[#c8b8a2]">{g.degFormatted}</span>
                      </span>
                      <span className="text-[#5e5447]">·</span>
                      <span>
                        {g.nakshatraName} <span className="font-mono text-[11px]">P{g.pada}</span>
                      </span>
                    </div>
                  </div>

                  {/* Right: House + Verdict */}
                  <div className="shrink-0 flex flex-col items-end gap-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-mono text-[#efe6d8] bg-[#16130f] border border-[#30281f] px-1.5 py-0.5 rounded">
                        H{ev.houseFromRef}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-3.5 h-3.5 text-[#9c9180]" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-[#9c9180]" />
                      )}
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${verdictStyle(
                        ev.verdict
                      )}`}
                    >
                      {verdictLabel}
                    </span>
                  </div>
                </div>
              </button>

              {isOpen && (
                <div className="px-3.5 pb-3 pt-0.5 text-xs text-[#c5b9a8] bg-[#191510] border-t border-[#262019]">
                  <p className="leading-relaxed">{ev.explanation}</p>
                  <div className="mt-1.5 flex flex-wrap gap-3 text-[11px] font-mono text-[#9c9180]">
                    <span>Sidereal: {g.longitude.toFixed(2)}°</span>
                    <span>Speed: {g.speedDegPerDay.toFixed(3)}°/d</span>
                    <span>Nakshatra Lord: {g.nakshatraLord}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
