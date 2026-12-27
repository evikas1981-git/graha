import React, { useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  Pencil,
  Plus,
  Trash2,
  Upload,
  User,
} from "lucide-react";
import { computeMahadashas, computePratyantardashas, computeSubPeriods } from "../astro/dasha";
import { computeSkySnapshot } from "../astro/ephemeris";
import { CITIES, getCityById } from "../data/cities";
import { GRAHA_META, RASHIS } from "../data/constants";
import type { ChartStyle, SavedProfile } from "../types/astro";
import { exportProfilesJson, parseProfilesJson } from "../utils/storage";
import { formatIstDate, localPartsToDate } from "../utils/time";
import { NorthIndianChart } from "./NorthIndianChart";
import { SouthIndianChart } from "./SouthIndianChart";

interface JanmaTabProps {
  profiles: SavedProfile[];
  selectedProfileId: string | null;
  chartStyle: ChartStyle;
  onSelectProfile: (id: string | null) => void;
  onSaveProfile: (profile: SavedProfile) => void;
  onDeleteProfile: (id: string) => void;
  onImportProfiles: (incoming: SavedProfile[], mode: "merge" | "replace") => void;
  onJumpSkyToDate: (date: Date) => void;
}

const EMPTY_FORM = {
  id: "",
  name: "",
  birthDate: "1990-01-01",
  birthTime: "08:00",
  tzOffsetMinutes: 330,
  cityId: "new-delhi",
  customCityName: "",
  customLat: "28.6139",
  customLon: "77.2090",
};

export const JanmaTab: React.FC<JanmaTabProps> = ({
  profiles,
  selectedProfileId,
  chartStyle,
  onSelectProfile,
  onSaveProfile,
  onDeleteProfile,
  onImportProfiles,
  onJumpSkyToDate,
}) => {
  const [showForm, setShowForm] = useState(profiles.length === 0);
  const [form, setForm] = useState(EMPTY_FORM);
  const [expandedMD, setExpandedMD] = useState<string | null>(null);
  const [expandedAD, setExpandedAD] = useState<string | null>(null);
  const [importMode, setImportMode] = useState<"merge" | "replace">("merge");
  const [backupNotice, setBackupNotice] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeProfile = profiles.find((p) => p.id === selectedProfileId) ?? null;

  const natalData = useMemo(() => {
    if (!activeProfile) return null;
    const birthUtc = localPartsToDate(
      activeProfile.birthDate,
      activeProfile.birthTime,
      activeProfile.tzOffsetMinutes
    );
    const snapshot = computeSkySnapshot(birthUtc, activeProfile.lat, activeProfile.lon);
    const moon = snapshot.grahas.find((g) => g.id === "Chandra")!;
    const mahadashas = computeMahadashas(moon.longitude, birthUtc);
    return { birthUtc, snapshot, moon, mahadashas };
  }, [activeProfile]);

  const startNew = () => {
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const startEdit = (p: SavedProfile) => {
    setForm({
      id: p.id,
      name: p.name,
      birthDate: p.birthDate,
      birthTime: p.birthTime,
      tzOffsetMinutes: p.tzOffsetMinutes,
      cityId: p.cityId,
      customCityName: p.cityId === "custom" ? p.cityName : "",
      customLat: String(p.lat),
      customLon: String(p.lon),
    });
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    const isCustom = form.cityId === "custom";
    const cityObj = isCustom ? null : getCityById(form.cityId);
    const lat = isCustom ? parseFloat(form.customLat) || 28.6139 : cityObj!.lat;
    const lon = isCustom ? parseFloat(form.customLon) || 77.209 : cityObj!.lon;
    const cityName = isCustom ? form.customCityName.trim() || "Custom Location" : cityObj!.name;

    const saved: SavedProfile = {
      id: form.id || `prof-${Date.now()}`,
      name: form.name.trim(),
      birthDate: form.birthDate,
      birthTime: form.birthTime,
      tzOffsetMinutes: Number(form.tzOffsetMinutes) || 330,
      cityId: form.cityId,
      cityName,
      lat,
      lon,
      createdAt: Date.now(),
    };

    onSaveProfile(saved);
    onSelectProfile(saved.id);
    setShowForm(false);
  };

  const handleExportJson = () => {
    if (profiles.length === 0) {
      setBackupNotice({ tone: "err", text: "Add at least one profile before exporting." });
      return;
    }
    const json = exportProfilesJson(profiles);
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `graha-profiles-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setBackupNotice({ tone: "ok", text: `Exported ${profiles.length} profile(s) to JSON.` });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const result = parseProfilesJson(text);
      if (!result.ok) {
        setBackupNotice({ tone: "err", text: result.error });
        return;
      }
      onImportProfiles(result.profiles, importMode);
      setBackupNotice({
        tone: "ok",
        text: `Imported ${result.profiles.length} profile(s) (${importMode === "merge" ? "merged" : "replaced"}).`,
      });
    } catch {
      setBackupNotice({ tone: "err", text: "Could not read selected file." });
    }
  };

  const nowMs = Date.now();

  return (
    <div className="space-y-4">
      {/* Saved Profiles Strip */}
      <div className="bg-[#1f1a14] border border-[#30281f] rounded-xl p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-medium text-[#efe6d8]">Saved Janma Profiles</h2>
            <p className="text-[11px] text-[#9c9180]">
              Stored locally in your browser · Export/Import JSON anytime
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleExportJson}
              className="px-2.5 py-1.5 rounded-lg bg-[#16130f] border border-[#30281f] hover:border-[#524536] text-xs text-[#efe6d8] inline-flex items-center gap-1 transition-colors cursor-pointer"
              title="Export saved profiles as JSON"
            >
              <Download className="w-3.5 h-3.5 text-[#9c9180]" />
              <span>Export JSON</span>
            </button>

            <div className="inline-flex items-center rounded-lg bg-[#16130f] border border-[#30281f] overflow-hidden">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-2.5 py-1.5 hover:bg-[#262019] text-xs text-[#efe6d8] inline-flex items-center gap-1 transition-colors cursor-pointer"
                title="Import profiles from a JSON backup"
              >
                <Upload className="w-3.5 h-3.5 text-[#9c9180]" />
                <span>Import JSON</span>
              </button>
              <button
                type="button"
                onClick={() => setImportMode((m) => (m === "merge" ? "replace" : "merge"))}
                className="px-2 py-1.5 border-l border-[#30281f] text-[10px] font-mono text-[#9c9180] hover:text-[#efe6d8] cursor-pointer"
                title="Toggle Import mode: Merge keeps existing profiles; Replace overwrites them"
              >
                {importMode}
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />

            <button
              type="button"
              onClick={startNew}
              className="px-3 py-1.5 rounded-lg bg-[#a83c2b] hover:bg-[#c94e3a] text-xs font-medium text-[#efe6d8] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Profile</span>
            </button>
          </div>
        </div>

        {backupNotice && (
          <div
            className={`px-2.5 py-1.5 rounded-lg text-xs border flex items-center justify-between gap-2 ${
              backupNotice.tone === "ok"
                ? "bg-[#5f9a6d]/12 border-[#5f9a6d]/35 text-[#8fd19e]"
                : "bg-[#c96846]/12 border-[#c96846]/35 text-[#e99577]"
            }`}
          >
            <span>{backupNotice.text}</span>
            <button
              type="button"
              onClick={() => setBackupNotice(null)}
              className="text-[11px] opacity-80 hover:opacity-100 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {profiles.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {profiles.map((p) => {
              const isSelected = p.id === selectedProfileId;
              return (
                <div
                  key={p.id}
                  className={`rounded-lg border p-2.5 flex items-center justify-between gap-2 transition-colors ${
                    isSelected
                      ? "bg-[#a83c2b]/15 border-[#a83c2b]"
                      : "bg-[#16130f] border-[#2b241c] hover:border-[#473c30]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectProfile(p.id)}
                    className="flex-1 text-left min-w-0 cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-[#c89b52] shrink-0" />
                      <span className="text-xs font-medium text-[#efe6d8] truncate">{p.name}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-[#8fd19e] shrink-0" />}
                    </div>
                    <div className="text-[11px] text-[#9c9180] font-mono mt-0.5 truncate">
                      {p.birthDate} {p.birthTime} · {p.cityName}
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(p)}
                      aria-label={`Edit ${p.name}`}
                      className="p-1.5 rounded hover:bg-[#2a231b] text-[#9c9180] hover:text-[#efe6d8] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProfile(p.id)}
                      aria-label={`Delete ${p.name}`}
                      className="p-1.5 rounded hover:bg-[#2a231b] text-[#9c9180] hover:text-[#e99577] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Create / Edit Form */}
        {showForm && (
          <form onSubmit={handleSubmit} className="pt-2 border-t border-[#30281f] space-y-3">
            <div className="text-xs font-medium text-[#c89b52]">
              {form.id ? "Edit Birth Profile" : "New Birth Profile"}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="flex flex-col gap-1">
                <span className="text-[10px] uppercase tracking-wider text-[#9c9180]">Name</span>
                <input
                  type="text"
                  required
                  placeholder="e.g. Self, Family"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="rounded-lg bg-[#16130f] border border-[#30281f] px-2.5 py-1.5 text-xs text-[#efe6d8] focus:outline-none focus:border-[#a83c2b]"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[10px] uppercase tracking-wider text-[#9c9180]">Birth City</span>
                <select
                  value={form.cityId}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === "custom") {
                      setForm((f) => ({ ...f, cityId: "custom" }));
                    } else {
                      const c = getCityById(val);
                      setForm((f) => ({
                        ...f,
                        cityId: val,
                        tzOffsetMinutes: c.tzOffsetMinutes,
                      }));
                    }
                  }}
                  className="rounded-lg bg-[#16130f] border border-[#30281f] px-2.5 py-1.5 text-xs text-[#efe6d8] focus:outline-none focus:border-[#a83c2b]"
                >
                  {CITIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.region})
                    </option>
                  ))}
                  <option value="custom">Custom Coordinates (Lat / Lon)</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[10px] uppercase tracking-wider text-[#9c9180]">Birth Date</span>
                <input
                  type="date"
                  required
                  value={form.birthDate}
                  onChange={(e) => setForm((f) => ({ ...f, birthDate: e.target.value }))}
                  className="rounded-lg bg-[#16130f] border border-[#30281f] px-2.5 py-1.5 text-xs font-mono text-[#efe6d8] focus:outline-none focus:border-[#a83c2b]"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1">
                  <span className="text-[10px] uppercase tracking-wider text-[#9c9180]">Birth Time</span>
                  <input
                    type="time"
                    required
                    value={form.birthTime}
                    onChange={(e) => setForm((f) => ({ ...f, birthTime: e.target.value }))}
                    className="rounded-lg bg-[#16130f] border border-[#30281f] px-2.5 py-1.5 text-xs font-mono text-[#efe6d8] focus:outline-none focus:border-[#a83c2b]"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[10px] uppercase tracking-wider text-[#9c9180]">UTC Offset (min)</span>
                  <input
                    type="number"
                    value={form.tzOffsetMinutes}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, tzOffsetMinutes: parseInt(e.target.value, 10) || 0 }))
                    }
                    className="rounded-lg bg-[#16130f] border border-[#30281f] px-2.5 py-1.5 text-xs font-mono text-[#efe6d8] focus:outline-none focus:border-[#a83c2b]"
                  />
                </label>
              </div>

              {form.cityId === "custom" && (
                <>
                  <label className="flex flex-col gap-1 sm:col-span-2">
                    <span className="text-[10px] uppercase tracking-wider text-[#9c9180]">Location Label</span>
                    <input
                      type="text"
                      placeholder="City / Town Name"
                      value={form.customCityName}
                      onChange={(e) => setForm((f) => ({ ...f, customCityName: e.target.value }))}
                      className="rounded-lg bg-[#16130f] border border-[#30281f] px-2.5 py-1.5 text-xs text-[#efe6d8]"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-[10px] uppercase tracking-wider text-[#9c9180]">Latitude (°N)</span>
                    <input
                      type="number"
                      step="0.0001"
                      value={form.customLat}
                      onChange={(e) => setForm((f) => ({ ...f, customLat: e.target.value }))}
                      className="rounded-lg bg-[#16130f] border border-[#30281f] px-2.5 py-1.5 text-xs font-mono text-[#efe6d8]"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-[10px] uppercase tracking-wider text-[#9c9180]">Longitude (°E)</span>
                    <input
                      type="number"
                      step="0.0001"
                      value={form.customLon}
                      onChange={(e) => setForm((f) => ({ ...f, customLon: e.target.value }))}
                      className="rounded-lg bg-[#16130f] border border-[#30281f] px-2.5 py-1.5 text-xs font-mono text-[#efe6d8]"
                    />
                  </label>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg bg-[#a83c2b] hover:bg-[#c94e3a] text-xs font-medium text-[#efe6d8] cursor-pointer"
              >
                Save Profile
              </button>
              {profiles.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-3 py-1.5 rounded-lg bg-[#16130f] border border-[#30281f] text-xs text-[#9c9180] hover:text-[#efe6d8] cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        )}
      </div>

      {/* Active Natal Chart & Vimshottari Dasha Tree */}
      {activeProfile && natalData && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left: Natal Summary + North/South Indian Lagna Chart */}
          <div className="lg:col-span-5 space-y-3">
            <div className="bg-[#1f1a14] border border-[#30281f] rounded-xl p-3.5 grid grid-cols-3 gap-2">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#9c9180]">Janma Lagna</div>
                <div className="text-sm font-medium text-[#efe6d8] mt-0.5">
                  {RASHIS[natalData.snapshot.lagnaRashi].name}
                </div>
                <div className="text-[11px] font-mono text-[#9c9180]">
                  {natalData.snapshot.lagnaDegFormatted}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#9c9180]">Chandra Rashi</div>
                <div className="text-sm font-medium text-[#efe6d8] mt-0.5">
                  {RASHIS[natalData.moon.rashi].name}
                </div>
                <div className="text-[11px] text-[#9c9180]">{RASHIS[natalData.moon.rashi].devanagari}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#9c9180]">Janma Nakshatra</div>
                <div className="text-sm font-medium text-[#efe6d8] mt-0.5">
                  {natalData.moon.nakshatraName}
                </div>
                <div className="text-[11px] font-mono text-[#9c9180]">Pada {natalData.moon.pada}</div>
              </div>
            </div>

            {chartStyle === "south" ? (
              <SouthIndianChart
                refRashi={natalData.snapshot.lagnaRashi}
                refLabel="Janma Lagna"
                transitGrahas={natalData.snapshot.grahas}
                subtitle={`${activeProfile.name} · ${activeProfile.birthDate} ${activeProfile.birthTime}`}
              />
            ) : (
              <NorthIndianChart
                refRashi={natalData.snapshot.lagnaRashi}
                refLabel="Janma Lagna"
                transitGrahas={natalData.snapshot.grahas}
                subtitle={`${activeProfile.name} · ${activeProfile.birthDate} ${activeProfile.birthTime}`}
              />
            )}
          </div>

          {/* Right: Expandable Vimshottari Dasha Tree */}
          <div className="lg:col-span-7 bg-[#1f1a14] border border-[#30281f] rounded-xl overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-[#30281f] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-[#efe6d8]">Vimshottari Dasha (365.25-day)</h3>
                <p className="text-[11px] text-[#9c9180]">
                  Expand any Mahadasha → Antardasha → Pratyantardasha
                </p>
              </div>
            </div>

            <div className="divide-y divide-[#2b241c]">
              {natalData.mahadashas.map((md) => {
                const mdKey = `${md.lord}-${md.start.getTime()}`;
                const isCurrentMD = nowMs >= md.start.getTime() && nowMs < md.end.getTime();
                const isMDOpen = expandedMD === mdKey;
                const ads = isMDOpen ? computeSubPeriods(md) : [];

                return (
                  <div key={mdKey} className={isCurrentMD ? "bg-[#a83c2b]/[0.07]" : ""}>
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setExpandedMD(isMDOpen ? null : mdKey);
                          setExpandedAD(null);
                        }}
                        className="flex-1 flex items-center gap-2 text-left cursor-pointer"
                      >
                        {isMDOpen ? (
                          <ChevronDown className="w-4 h-4 text-[#9c9180]" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-[#9c9180]" />
                        )}
                        <span className="text-sm font-medium text-[#efe6d8]">
                          {md.lord} <span className="text-xs text-[#9c9180]">{GRAHA_META[md.lord].devanagari}</span>
                        </span>
                        {isCurrentMD && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#a83c2b] text-[#efe6d8]">
                            Active
                          </span>
                        )}
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] font-mono text-[#9c9180]">
                          {formatIstDate(md.start)} – {formatIstDate(md.end)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onJumpSkyToDate(md.start)}
                          title="Jump Sky to Mahadasha Start"
                          className="p-1 rounded bg-[#16130f] border border-[#30281f] hover:border-[#a83c2b] text-[#9c9180] hover:text-[#efe6d8] cursor-pointer"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {isMDOpen && (
                      <div className="bg-[#16130f] border-t border-[#2b241c] divide-y divide-[#231d16]">
                        {ads.map((ad) => {
                          const adKey = `${mdKey}-${ad.lord}-${ad.start.getTime()}`;
                          const isCurrentAD = nowMs >= ad.start.getTime() && nowMs < ad.end.getTime();
                          const isADOpen = expandedAD === adKey;
                          const pds = isADOpen ? computePratyantardashas(ad) : [];

                          return (
                            <div key={adKey}>
                              <div className="pl-8 pr-3.5 py-2 flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => setExpandedAD(isADOpen ? null : adKey)}
                                  className="flex-1 flex items-center gap-1.5 text-left cursor-pointer"
                                >
                                  {isADOpen ? (
                                    <ChevronDown className="w-3.5 h-3.5 text-[#9c9180]" />
                                  ) : (
                                    <ChevronRight className="w-3.5 h-3.5 text-[#9c9180]" />
                                  )}
                                  <span className="text-xs text-[#efe6d8]">
                                    {md.lord} / <span className="font-medium">{ad.lord}</span>
                                  </span>
                                  {isCurrentAD && (
                                    <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-[#a83c2b]/30 text-[#f3b6a9] border border-[#a83c2b]/60">
                                      Now
                                    </span>
                                  )}
                                </button>

                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="text-[11px] font-mono text-[#9c9180]">
                                    {formatIstDate(ad.start)} – {formatIstDate(ad.end)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onJumpSkyToDate(ad.start)}
                                    title="Jump Sky to Antardasha Start"
                                    className="px-1.5 py-0.5 rounded text-[10px] bg-[#1f1a14] border border-[#30281f] hover:border-[#a83c2b] text-[#9c9180] hover:text-[#efe6d8] cursor-pointer"
                                  >
                                    Jump
                                  </button>
                                </div>
                              </div>

                              {isADOpen && (
                                <div className="bg-[#120f0c] border-t border-[#231d16] divide-y divide-[#1d1812]">
                                  {pds.map((pd) => {
                                    const isCurrentPD =
                                      nowMs >= pd.start.getTime() && nowMs < pd.end.getTime();
                                    return (
                                      <div
                                        key={`${adKey}-${pd.lord}-${pd.start.getTime()}`}
                                        className={`pl-14 pr-3.5 py-1.5 flex items-center justify-between gap-2 text-[11px] ${
                                          isCurrentPD ? "text-[#f3b6a9]" : "text-[#9c9180]"
                                        }`}
                                      >
                                        <span>
                                          {md.lord} / {ad.lord} / <strong className="text-[#efe6d8]">{pd.lord}</strong>
                                        </span>
                                        <div className="flex items-center gap-2">
                                          <span className="font-mono">
                                            {formatIstDate(pd.start)} – {formatIstDate(pd.end)}
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() => onJumpSkyToDate(pd.start)}
                                            className="text-[10px] underline hover:text-[#efe6d8] cursor-pointer"
                                          >
                                            Sky
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
