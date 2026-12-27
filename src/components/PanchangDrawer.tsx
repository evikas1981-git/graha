import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Sun } from "lucide-react";
import { computePanchang } from "../astro/panchang";
import type { City } from "../types/astro";
import { formatIstTime } from "../utils/time";

interface PanchangDrawerProps {
  skyDate: Date;
  city: City;
}

export const PanchangDrawer: React.FC<PanchangDrawerProps> = ({ skyDate, city }) => {
  const [open, setOpen] = useState(false);

  const panchang = useMemo(() => {
    if (!open) return null;
    return computePanchang(skyDate, city.lat, city.lon);
  }, [open, skyDate, city.lat, city.lon]);

  return (
    <div className="bg-[#1f1a14] border border-[#30281f] rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full px-3.5 py-3 flex items-center justify-between text-left hover:bg-[#262019] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <Sun className="w-4 h-4 text-[#c89b52]" />
          <div>
            <div className="text-sm font-medium text-[#efe6d8]">Daily Panchang · पञ्चाङ्ग</div>
            <div className="text-[11px] text-[#9c9180]">
              Tithi, Vara, Nakshatra, Yoga, Karana, Sunrise/Sunset &amp; Kaal ({city.name})
            </div>
          </div>
        </div>
        {open ? (
          <ChevronUp className="w-4 h-4 text-[#9c9180]" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[#9c9180]" />
        )}
      </button>

      {open && panchang && (
        <div className="border-t border-[#30281f] p-3.5 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="bg-[#16130f] border border-[#2b241c] rounded-lg p-2.5">
              <div className="text-[10px] uppercase tracking-wider text-[#9c9180]">Tithi</div>
              <div className="text-xs font-medium text-[#efe6d8] mt-0.5">
                {panchang.tithi.paksha} {panchang.tithi.name}
              </div>
              <div className="text-[11px] text-[#9c9180]">
                {panchang.tithi.devanagari}
                {panchang.tithi.endTime ? ` · ends ${formatIstTime(panchang.tithi.endTime)}` : ""}
              </div>
            </div>

            <div className="bg-[#16130f] border border-[#2b241c] rounded-lg p-2.5">
              <div className="text-[10px] uppercase tracking-wider text-[#9c9180]">Vara</div>
              <div className="text-xs font-medium text-[#efe6d8] mt-0.5">{panchang.vara.name}</div>
              <div className="text-[11px] text-[#9c9180]">
                {panchang.vara.devanagari} · {panchang.vara.english}
              </div>
            </div>

            <div className="bg-[#16130f] border border-[#2b241c] rounded-lg p-2.5">
              <div className="text-[10px] uppercase tracking-wider text-[#9c9180]">Nakshatra</div>
              <div className="text-xs font-medium text-[#efe6d8] mt-0.5">
                {panchang.nakshatra.name} P{panchang.nakshatra.pada}
              </div>
              <div className="text-[11px] text-[#9c9180]">
                {panchang.nakshatra.devanagari} · Lord {panchang.nakshatra.lord}
              </div>
            </div>

            <div className="bg-[#16130f] border border-[#2b241c] rounded-lg p-2.5">
              <div className="text-[10px] uppercase tracking-wider text-[#9c9180]">Yoga</div>
              <div className="text-xs font-medium text-[#efe6d8] mt-0.5">{panchang.yoga.name}</div>
              <div className="text-[11px] text-[#9c9180]">{panchang.yoga.devanagari}</div>
            </div>

            <div className="bg-[#16130f] border border-[#2b241c] rounded-lg p-2.5">
              <div className="text-[10px] uppercase tracking-wider text-[#9c9180]">Karana</div>
              <div className="text-xs font-medium text-[#efe6d8] mt-0.5">{panchang.karana.name}</div>
              <div className="text-[11px] text-[#9c9180]">{panchang.karana.devanagari}</div>
            </div>

            <div className="bg-[#16130f] border border-[#2b241c] rounded-lg p-2.5">
              <div className="text-[10px] uppercase tracking-wider text-[#9c9180]">Sunrise / Sunset</div>
              <div className="text-xs font-mono text-[#efe6d8] mt-0.5">
                {panchang.sunrise ? formatIstTime(panchang.sunrise).replace(" IST", "") : "—"} /{" "}
                {panchang.sunset ? formatIstTime(panchang.sunset).replace(" IST", "") : "—"}
              </div>
              <div className="text-[11px] text-[#9c9180]">IST ({city.name})</div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <div className="bg-[#16130f] border border-[#2b241c] rounded-lg px-2.5 py-2 flex items-center justify-between">
              <span className="text-[#9c9180]">Rahu Kaal</span>
              <span className="font-mono text-[#e99577]">
                {panchang.rahuKaal
                  ? `${formatIstTime(panchang.rahuKaal.start).replace(" IST", "")} – ${formatIstTime(panchang.rahuKaal.end)}`
                  : "—"}
              </span>
            </div>
            <div className="bg-[#16130f] border border-[#2b241c] rounded-lg px-2.5 py-2 flex items-center justify-between">
              <span className="text-[#9c9180]">Yamaganda</span>
              <span className="font-mono text-[#e5be78]">
                {panchang.yamaganda
                  ? `${formatIstTime(panchang.yamaganda.start).replace(" IST", "")} – ${formatIstTime(panchang.yamaganda.end)}`
                  : "—"}
              </span>
            </div>
            <div className="bg-[#16130f] border border-[#2b241c] rounded-lg px-2.5 py-2 flex items-center justify-between">
              <span className="text-[#9c9180]">Abhijit Muhurta</span>
              <span className="font-mono text-[#8fd19e]">
                {panchang.abhijitMuhurta
                  ? `${formatIstTime(panchang.abhijitMuhurta.start).replace(" IST", "")} – ${formatIstTime(panchang.abhijitMuhurta.end)}`
                  : "—"}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
