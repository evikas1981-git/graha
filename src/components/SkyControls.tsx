import React from "react";
import { ChevronLeft, ChevronRight, MapPin, Pause, Play, RotateCcw } from "lucide-react";
import { CITIES } from "../data/cities";
import type { City, StepSize } from "../types/astro";
import { dateToIstParts, localPartsToDate } from "../utils/time";

interface SkyControlsProps {
  skyDate: Date;
  onChangeDate: (d: Date) => void;
  stepSize: StepSize;
  onChangeStepSize: (s: StepSize) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onStep: (dir: -1 | 1) => void;
  onResetNow: () => void;
  city: City;
  onChangeCity: (cityId: string) => void;
}

const STEPS: { value: StepSize; label: string }[] = [
  { value: "6h", label: "6h" },
  { value: "1d", label: "1d" },
  { value: "7d", label: "7d" },
  { value: "30d", label: "30d" },
];

export const SkyControls: React.FC<SkyControlsProps> = ({
  skyDate,
  onChangeDate,
  stepSize,
  onChangeStepSize,
  isPlaying,
  onTogglePlay,
  onStep,
  onResetNow,
  city,
  onChangeCity,
}) => {
  const { dateStr, timeStr } = dateToIstParts(skyDate);

  return (
    <div className="bg-[#1f1a14] border border-[#30281f] rounded-xl p-3 sm:p-3.5 space-y-3">
      {/* Row 1: Transport & Step Size */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onStep(-1)}
            aria-label="Step backward"
            className="p-2 rounded-lg bg-[#16130f] border border-[#30281f] hover:border-[#524536] text-[#efe6d8] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? "Pause sky animation" : "Play sky animation"}
            className={`px-3 py-2 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              isPlaying
                ? "bg-[#a83c2b] border-[#c94e3a] text-[#efe6d8]"
                : "bg-[#16130f] border-[#30281f] hover:border-[#a83c2b]/70 text-[#efe6d8]"
            }`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? "Pause" : "Play"}</span>
          </button>
          <button
            type="button"
            onClick={() => onStep(1)}
            aria-label="Step forward"
            className="p-2 rounded-lg bg-[#16130f] border border-[#30281f] hover:border-[#524536] text-[#efe6d8] transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onResetNow}
            className="px-2.5 py-2 rounded-lg bg-[#16130f] border border-[#30281f] hover:border-[#524536] text-xs text-[#9c9180] hover:text-[#efe6d8] inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Now</span>
          </button>
        </div>

        {/* Step size pills */}
        <div className="inline-flex items-center rounded-lg bg-[#16130f] p-0.5 border border-[#30281f]">
          {STEPS.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => onChangeStepSize(s.value)}
              className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                stepSize === s.value
                  ? "bg-[#a83c2b] text-[#efe6d8] font-medium"
                  : "text-[#9c9180] hover:text-[#efe6d8]"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Row 2: IST Date, Time, City */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        <label className="flex flex-col gap-1">
          <span className="text-[10px] uppercase tracking-wider text-[#9c9180]">Date (IST)</span>
          <input
            type="date"
            value={dateStr}
            onChange={(e) => {
              if (e.target.value) onChangeDate(localPartsToDate(e.target.value, timeStr));
            }}
            className="w-full rounded-lg bg-[#16130f] border border-[#30281f] px-2.5 py-1.5 text-xs font-mono text-[#efe6d8] focus:outline-none focus:border-[#a83c2b]"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[10px] uppercase tracking-wider text-[#9c9180]">Time (IST)</span>
          <input
            type="time"
            value={timeStr}
            onChange={(e) => {
              if (e.target.value) onChangeDate(localPartsToDate(dateStr, e.target.value));
            }}
            className="w-full rounded-lg bg-[#16130f] border border-[#30281f] px-2.5 py-1.5 text-xs font-mono text-[#efe6d8] focus:outline-none focus:border-[#a83c2b]"
          />
        </label>

        <label className="flex flex-col gap-1 col-span-2 sm:col-span-1">
          <span className="text-[10px] uppercase tracking-wider text-[#9c9180] inline-flex items-center gap-1">
            <MapPin className="w-3 h-3" /> City
          </span>
          <select
            value={city.id}
            onChange={(e) => onChangeCity(e.target.value)}
            className="w-full rounded-lg bg-[#16130f] border border-[#30281f] px-2.5 py-1.5 text-xs text-[#efe6d8] focus:outline-none focus:border-[#a83c2b]"
          >
            {CITIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
};
