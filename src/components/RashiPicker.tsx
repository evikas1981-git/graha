import React from "react";
import { RASHIS } from "../data/constants";
import type { RashiIndex } from "../types/astro";

interface RashiPickerProps {
  selected: RashiIndex;
  onSelect: (r: RashiIndex) => void;
  natalMoonRashi?: RashiIndex | null;
  disabled?: boolean;
}

export const RashiPicker: React.FC<RashiPickerProps> = ({
  selected,
  onSelect,
  natalMoonRashi,
  disabled = false,
}) => {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between px-0.5">
        <span className="text-[11px] uppercase tracking-wider text-[#9c9180]">
          Chandra Rashi (Moon Sign)
        </span>
        <span className="text-[11px] text-[#9c9180] font-serif italic">
          {RASHIS[selected].devanagari} · {RASHIS[selected].name} ({RASHIS[selected].english})
        </span>
      </div>

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {RASHIS.map((r) => {
          const isActive = r.index === selected;
          const isNatal = natalMoonRashi === r.index;
          return (
            <button
              key={r.index}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(r.index)}
              className={`shrink-0 px-2.5 py-1.5 rounded-lg border text-left transition-colors cursor-pointer disabled:opacity-50 ${
                isActive
                  ? "bg-[#a83c2b] border-[#c94e3a] text-[#efe6d8]"
                  : "bg-[#1f1a14] border-[#30281f] hover:border-[#524536] text-[#efe6d8]/85"
              }`}
            >
              <div className="flex items-center gap-1">
                <span className="text-xs font-medium leading-tight">{r.devanagari}</span>
                {isNatal && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${isActive ? "bg-[#efe6d8]" : "bg-[#c89b52]"}`}
                    title="Natal Moon"
                  />
                )}
              </div>
              <div className={`text-[10px] leading-tight mt-0.5 ${isActive ? "text-[#efe6d8]/90" : "text-[#9c9180]"}`}>
                {r.name}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
