import React, { useMemo, useState } from "react";
import { CalendarClock, ChevronDown, ChevronUp } from "lucide-react";
import { computeUpcomingShifts } from "../astro/upcoming";
import type { RashiIndex } from "../types/astro";
import { formatIstDateTime } from "../utils/time";

interface UpcomingShiftsProps {
  skyDate: Date;
  refRashi: RashiIndex;
  refLabel: "Chandra" | "Lagna";
  onJumpToDate: (d: Date) => void;
}

export const UpcomingShifts: React.FC<UpcomingShiftsProps> = ({
  skyDate,
  refRashi,
  refLabel,
  onJumpToDate,
}) => {
  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState<"slow" | "all">("slow");
  const [windowDays, setWindowDays] = useState<90 | 365>(365);

  // Bucket skyDate to day granularity so dragging time doesn't recompute 365-day scan unnecessarily
  const anchorDayMs = Math.floor(skyDate.getTime() / (86400 * 1000)) * 86400 * 1000;

  const shifts = useMemo(() => {
    if (!open) return [];
    return computeUpcomingShifts(new Date(anchorDayMs), windowDays, scope, refRashi, refLabel);
  }, [open, anchorDayMs, windowDays, scope, refRashi, refLabel]);

  return (
    <div className="bg-[#1f1a14] border border-[#30281f] rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full px-3.5 py-3 flex items-center justify-between text-left hover:bg-[#262019] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <CalendarClock className="w-4 h-4 text-[#a83c2b]" />
          <div>
            <div className="text-sm font-medium text-[#efe6d8]">Upcoming Shifts</div>
            <div className="text-[11px] text-[#9c9180]">
              Rashi ingresses &amp; Vakri/Margi stations · Tap any event to jump sky
            </div>
          </div>
        </div>
        {open ? (
          <ChevronUp className="w-4 h-4 text-[#9c9180]" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[#9c9180]" />
        )}
      </button>

      {open && (
        <div className="border-t border-[#30281f] p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg bg-[#16130f] p-0.5 border border-[#30281f]">
              <button
                type="button"
                onClick={() => setScope("slow")}
                className={`px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer ${
                  scope === "slow" ? "bg-[#a83c2b] text-[#efe6d8]" : "text-[#9c9180] hover:text-[#efe6d8]"
                }`}
              >
                Slow Grahas
              </button>
              <button
                type="button"
                onClick={() => setScope("all")}
                className={`px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer ${
                  scope === "all" ? "bg-[#a83c2b] text-[#efe6d8]" : "text-[#9c9180] hover:text-[#efe6d8]"
                }`}
              >
                All Grahas
              </button>
            </div>

            <div className="inline-flex rounded-lg bg-[#16130f] p-0.5 border border-[#30281f]">
              <button
                type="button"
                onClick={() => setWindowDays(90)}
                className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                  windowDays === 90 ? "bg-[#30281f] text-[#efe6d8]" : "text-[#9c9180] hover:text-[#efe6d8]"
                }`}
              >
                90d
              </button>
              <button
                type="button"
                onClick={() => setWindowDays(365)}
                className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                  windowDays === 365 ? "bg-[#30281f] text-[#efe6d8]" : "text-[#9c9180] hover:text-[#efe6d8]"
                }`}
              >
                1y
              </button>
            </div>
          </div>

          {shifts.length === 0 ? (
            <p className="text-xs text-[#9c9180] py-2">
              No {scope === "slow" ? "slow-graha" : ""} sign ingresses or stations in this {windowDays}-day window.
            </p>
          ) : (
            <div className="divide-y divide-[#2b241c] max-h-80 overflow-y-auto pr-1">
              {shifts.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onJumpToDate(ev.date)}
                  className="w-full py-2.5 text-left hover:bg-[#262019] px-2 -mx-2 rounded-lg transition-colors flex items-start justify-between gap-2 cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-medium text-[#efe6d8]">{ev.title}</div>
                    <div className="text-[11px] text-[#9c9180] mt-0.5">{ev.detail}</div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-[11px] font-mono text-[#c8b8a2]">{formatIstDateTime(ev.date)}</div>
                    <span
                      className={`inline-block mt-0.5 px-1.5 py-0.5 rounded text-[9px] uppercase tracking-wider font-mono ${
                        ev.kind === "ingress"
                          ? "bg-[#a83c2b]/20 text-[#f3b6a9]"
                          : ev.kind === "retrograde"
                            ? "bg-[#c89b52]/20 text-[#e5be78]"
                            : "bg-[#5f9a6d]/20 text-[#8fd19e]"
                      }`}
                    >
                      {ev.kind}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
