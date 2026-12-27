import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Download, Sparkles, User, Wifi, WifiOff } from "lucide-react";
import { formatAyanamsha } from "./astro/ayanamsha";
import { getActiveDasha } from "./astro/dasha";
import { computeSkySnapshot } from "./astro/ephemeris";
import { buildTextReport } from "./astro/report";
import { detectActiveTransitSignals, evaluateGochar } from "./astro/vedha";
import { GrahaTable } from "./components/GrahaTable";
import { InstallButton } from "./components/InstallButton";
import { JanmaTab } from "./components/JanmaTab";
import { NorthIndianChart } from "./components/NorthIndianChart";
import { PanchangDrawer } from "./components/PanchangDrawer";
import { RashiPicker } from "./components/RashiPicker";
import { SkyControls } from "./components/SkyControls";
import { SouthIndianChart } from "./components/SouthIndianChart";
import { UpcomingShifts } from "./components/UpcomingShifts";
import { getCityById } from "./data/cities";
import { RASHIS } from "./data/constants";
import type {
  ChartStyle,
  ChartViewMode,
  RashiIndex,
  ReferenceMode,
  SavedProfile,
  StepSize,
} from "./types/astro";
import { downloadSvgAsPng } from "./utils/exportPng";
import { loadPrefs, loadProfiles, mergeProfiles, savePrefs, saveProfiles } from "./utils/storage";
import { dateToIstParts, formatIstDate, formatIstDateTime, localPartsToDate, stepMs } from "./utils/time";

export function App() {
  const initialPrefs = useMemo(() => loadPrefs(), []);
  const [tab, setTab] = useState<"gochar" | "janma">("gochar");
  const [skyDate, setSkyDate] = useState<Date>(() => new Date());
  const [stepSize, setStepSize] = useState<StepSize>("1d");
  const [isPlaying, setIsPlaying] = useState(false);

  const [profiles, setProfiles] = useState<SavedProfile[]>(() => loadProfiles());
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(initialPrefs.selectedProfileId);
  const [cityId, setCityId] = useState<string>(initialPrefs.cityId);
  const [chandraRashi, setChandraRashi] = useState<RashiIndex>(initialPrefs.chandraRashi);
  const [viewMode, setViewMode] = useState<ChartViewMode>(initialPrefs.viewMode);
  const [refMode, setRefMode] = useState<ReferenceMode>(initialPrefs.refMode);
  const [chartStyle, setChartStyle] = useState<ChartStyle>(initialPrefs.chartStyle);
  const [copied, setCopied] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [swReady, setSwReady] = useState<boolean>(false);

  const chartSvgRef = useRef<SVGSVGElement | null>(null);

  const city = useMemo(() => getCityById(cityId), [cityId]);
  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === selectedProfileId) ?? null,
    [profiles, selectedProfileId]
  );

  // Track online/offline & service worker readiness
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.ready
        .then(() => setSwReady(true))
        .catch(() => setSwReady(false));
    }

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  // Persist preferences
  useEffect(() => {
    savePrefs({
      selectedProfileId,
      cityId,
      chandraRashi,
      viewMode,
      refMode,
      chartStyle,
    });
  }, [selectedProfileId, cityId, chandraRashi, viewMode, refMode, chartStyle]);

  // Play animation loop
  useEffect(() => {
    if (!isPlaying) return;
    const ms = stepMs(stepSize);
    const id = window.setInterval(() => {
      setSkyDate((prev) => new Date(prev.getTime() + ms));
    }, 650);
    return () => window.clearInterval(id);
  }, [isPlaying, stepSize]);

  // Compute natal snapshot when a profile is active
  const natalSnapshot = useMemo(() => {
    if (!activeProfile) return null;
    const birthUtc = localPartsToDate(
      activeProfile.birthDate,
      activeProfile.birthTime,
      activeProfile.tzOffsetMinutes
    );
    const snap = computeSkySnapshot(birthUtc, activeProfile.lat, activeProfile.lon);
    const moon = snap.grahas.find((g) => g.id === "Chandra")!;
    return { birthUtc, snap, moon };
  }, [activeProfile]);

  // Auto-sync Chandra Rashi when user switches profile
  const handleSelectProfile = (id: string | null) => {
    setSelectedProfileId(id);
    if (!id) {
      setViewMode("gochar");
      setRefMode("chandra");
      return;
    }
    const prof = profiles.find((p) => p.id === id);
    if (prof) {
      const birthUtc = localPartsToDate(prof.birthDate, prof.birthTime, prof.tzOffsetMinutes);
      const snap = computeSkySnapshot(birthUtc, prof.lat, prof.lon);
      const moon = snap.grahas.find((g) => g.id === "Chandra")!;
      setChandraRashi(moon.rashi);
    }
  };

  const handleSaveProfile = (prof: SavedProfile) => {
    setProfiles((prev) => {
      const idx = prev.findIndex((p) => p.id === prof.id);
      const next = idx >= 0 ? prev.map((p) => (p.id === prof.id ? prof : p)) : [...prev, prof];
      saveProfiles(next);
      return next;
    });
    const birthUtc = localPartsToDate(prof.birthDate, prof.birthTime, prof.tzOffsetMinutes);
    const snap = computeSkySnapshot(birthUtc, prof.lat, prof.lon);
    const moon = snap.grahas.find((g) => g.id === "Chandra")!;
    setChandraRashi(moon.rashi);
  };

  const handleDeleteProfile = (id: string) => {
    setProfiles((prev) => {
      const next = prev.filter((p) => p.id !== id);
      saveProfiles(next);
      return next;
    });
    if (selectedProfileId === id) {
      setSelectedProfileId(null);
      setViewMode("gochar");
      setRefMode("chandra");
    }
  };

  const handleImportProfiles = (incoming: SavedProfile[], mode: "merge" | "replace") => {
    setProfiles((prev) => {
      const next = mergeProfiles(prev, incoming, mode);
      saveProfiles(next);
      if (mode === "replace" && next.length > 0) {
        setSelectedProfileId(next[0].id);
        const birthUtc = localPartsToDate(next[0].birthDate, next[0].birthTime, next[0].tzOffsetMinutes);
        const snap = computeSkySnapshot(birthUtc, next[0].lat, next[0].lon);
        const moon = snap.grahas.find((g) => g.id === "Chandra")!;
        setChandraRashi(moon.rashi);
      }
      return next;
    });
  };

  // Live sky snapshot
  const skySnapshot = useMemo(
    () => computeSkySnapshot(skyDate, city.lat, city.lon),
    [skyDate, city.lat, city.lon]
  );

  // Active reference sign (From Moon or From Natal Lagna)
  const effectiveRefMode: ReferenceMode = natalSnapshot ? refMode : "chandra";
  const refRashi: RashiIndex =
    effectiveRefMode === "lagna" && natalSnapshot ? natalSnapshot.snap.lagnaRashi : chandraRashi;
  const refLabel: "Chandra" | "Lagna" = effectiveRefMode === "lagna" ? "Lagna" : "Chandra";

  // Gochar Vedha & Signals
  const evaluations = useMemo(
    () => evaluateGochar(skySnapshot.grahas, refRashi, refLabel),
    [skySnapshot.grahas, refRashi, refLabel]
  );

  const signals = useMemo(
    () => detectActiveTransitSignals(skySnapshot.grahas, chandraRashi),
    [skySnapshot.grahas, chandraRashi]
  );

  // Active Vimshottari Dasha for current skyDate when profile is loaded
  const activeDasha = useMemo(() => {
    if (!natalSnapshot) return null;
    return getActiveDasha(natalSnapshot.moon.longitude, natalSnapshot.birthUtc, skyDate);
  }, [natalSnapshot, skyDate]);

  const highlightDashaLords = useMemo(() => {
    if (!activeDasha) return [];
    const lords = [activeDasha.mahadasha.lord];
    if (activeDasha.antardasha.lord !== activeDasha.mahadasha.lord) {
      lords.push(activeDasha.antardasha.lord);
    }
    return lords;
  }, [activeDasha]);

  // Compact 2-line plain-English sky brief (grounded, non-fatalistic)
  const skyBrief = useMemo(() => {
    const evalList = Object.values(evaluations);
    const shubhClean = evalList.filter((e) => e.verdict === "Shubh").length;
    const shubhVedha = evalList.filter((e) => e.verdict === "Shubh · Vedha").length;
    const caution = evalList.filter((e) => e.verdict === "Caution").length;

    const notableFlags = signals
      .filter((s) => s.id !== "rahu-ketu-axis")
      .map((s) => s.label);

    const line1 = activeDasha && activeProfile
      ? `${activeProfile.name} is in ${activeDasha.mahadasha.lord} MD · ${activeDasha.antardasha.lord} AD (watch ${activeDasha.mahadasha.lord} & ${activeDasha.antardasha.lord} transits first).`
      : `Reading sky transits from ${RASHIS[refRashi].name} ${refLabel} (${RASHIS[refRashi].devanagari}).`;

    const countsPart = `${shubhClean} unobstructed Shubh, ${shubhVedha} Vedha-obstructed, ${caution} Caution.`;
    const flagsPart = notableFlags.length > 0 ? ` Active: ${notableFlags.join(" · ")}.` : "";

    return { line1, line2: `${countsPart}${flagsPart}` };
  }, [evaluations, signals, activeDasha, activeProfile, refRashi, refLabel]);

  const handleCopyReport = async () => {
    const text = buildTextReport({
      snapshot: skySnapshot,
      city,
      refRashi,
      refLabel,
      evaluations,
      signals,
      profile: activeProfile,
      activeDasha,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadPng = () => {
    const { dateStr } = dateToIstParts(skyDate);
    downloadSvgAsPng(
      chartSvgRef.current,
      `graha-${chartStyle}-${refLabel.toLowerCase()}-${dateStr}.png`
    );
  };

  const handleJumpSky = (d: Date) => {
    setIsPlaying(false);
    setSkyDate(d);
    setTab("gochar");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-[#16130f] text-[#efe6d8] flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-[#16130f]/95 backdrop-blur border-b border-[#2b241c] safe-top">
        <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <h1 className="font-serif text-2xl font-semibold tracking-tight text-[#efe6d8]">
              Graha
            </h1>
            <span className="text-sm text-[#a83c2b] font-medium">ग्रह · Live</span>
            <span className="hidden sm:inline text-xs font-mono text-[#9c9180] ml-1">
              {formatIstDateTime(skyDate)} · {city.name}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <InstallButton />

            {/* Profile Quick Switcher */}
            {profiles.length > 0 && (
              <div className="inline-flex items-center gap-1.5 bg-[#1f1a14] border border-[#30281f] rounded-lg px-2 py-1">
                <User className="w-3.5 h-3.5 text-[#c89b52]" />
                <select
                  aria-label="Active Janma Profile"
                  value={selectedProfileId ?? ""}
                  onChange={(e) => handleSelectProfile(e.target.value || null)}
                  className="bg-transparent text-xs text-[#efe6d8] focus:outline-none max-w-[120px] truncate"
                >
                  <option value="" className="bg-[#1f1a14]">
                    No Profile
                  </option>
                  {profiles.map((p) => (
                    <option key={p.id} value={p.id} className="bg-[#1f1a14]">
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Gochar / Janma Tabs */}
            <nav className="inline-flex rounded-lg bg-[#1f1a14] p-0.5 border border-[#30281f]">
              <button
                type="button"
                onClick={() => setTab("gochar")}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  tab === "gochar"
                    ? "bg-[#a83c2b] text-[#efe6d8]"
                    : "text-[#9c9180] hover:text-[#efe6d8]"
                }`}
              >
                Gochar
              </button>
              <button
                type="button"
                onClick={() => setTab("janma")}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  tab === "janma"
                    ? "bg-[#a83c2b] text-[#efe6d8]"
                    : "text-[#9c9180] hover:text-[#efe6d8]"
                }`}
              >
                Janma
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-4 space-y-4">
        {tab === "gochar" ? (
          <>
            {/* Active Dasha Strip (when Janma profile is selected) */}
            {activeProfile && activeDasha && (
              <div className="bg-[#1f1a14] border border-[#a83c2b]/45 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs">
                  <Sparkles className="w-3.5 h-3.5 text-[#c89b52] shrink-0" />
                  <span className="text-[#9c9180]">{activeProfile.name} Dasha:</span>
                  <span className="font-medium text-[#efe6d8]">
                    {activeDasha.mahadasha.lord} MD → {activeDasha.antardasha.lord} AD →{" "}
                    {activeDasha.pratyantardasha.lord} PD
                  </span>
                </div>
                <span className="text-[11px] font-mono text-[#9c9180]">
                  AD ends {formatIstDate(activeDasha.antardasha.end)}
                </span>
              </div>
            )}

            {/* Active Transit Signals Strip */}
            <div className="flex flex-wrap gap-2">
              {signals.map((sig) => (
                <div
                  key={sig.id}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center gap-2 ${
                    sig.tone === "shubh"
                      ? "bg-[#5f9a6d]/12 border-[#5f9a6d]/35 text-[#8fd19e]"
                      : sig.tone === "caution"
                        ? "bg-[#c96846]/12 border-[#c96846]/35 text-[#e99577]"
                        : "bg-[#1f1a14] border-[#30281f] text-[#c8b8a2]"
                  }`}
                >
                  <span className="font-medium">{sig.label}</span>
                  <span className="text-[11px] opacity-80 hidden sm:inline">· {sig.detail}</span>
                </div>
              ))}
            </div>

            {/* Chandra Rashi Picker */}
            <RashiPicker
              selected={chandraRashi}
              onSelect={(r) => {
                setChandraRashi(r);
                setRefMode("chandra");
              }}
              natalMoonRashi={natalSnapshot?.moon.rashi ?? null}
            />

            {/* Primary Two-Column Layout: Chart + Controls (Left) & Brief + Graha Table (Right) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Left Column */}
              <div className="lg:col-span-5 space-y-3">
                {/* Chart Mode, Style & Reference Toggles */}
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="inline-flex rounded-lg bg-[#1f1a14] p-0.5 border border-[#30281f]">
                    <button
                      type="button"
                      onClick={() => setViewMode("gochar")}
                      className={`px-2 py-1 rounded-md text-[11px] transition-colors cursor-pointer ${
                        viewMode === "gochar"
                          ? "bg-[#30281f] text-[#efe6d8] font-medium"
                          : "text-[#9c9180] hover:text-[#efe6d8]"
                      }`}
                    >
                      Gochar
                    </button>
                    <button
                      type="button"
                      disabled={!natalSnapshot}
                      title={!natalSnapshot ? "Add a profile in Janma tab to enable overlay" : ""}
                      onClick={() => setViewMode("overlay")}
                      className={`px-2 py-1 rounded-md text-[11px] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        viewMode === "overlay" && natalSnapshot
                          ? "bg-[#a83c2b] text-[#efe6d8] font-medium"
                          : "text-[#9c9180] hover:text-[#efe6d8]"
                      }`}
                    >
                      Overlay
                    </button>
                  </div>

                  {/* North | South Chart Style Toggle */}
                  <div className="inline-flex rounded-lg bg-[#1f1a14] p-0.5 border border-[#30281f]">
                    <button
                      type="button"
                      onClick={() => setChartStyle("north")}
                      className={`px-2 py-1 rounded-md text-[11px] transition-colors cursor-pointer ${
                        chartStyle === "north"
                          ? "bg-[#30281f] text-[#efe6d8] font-medium"
                          : "text-[#9c9180] hover:text-[#efe6d8]"
                      }`}
                    >
                      North
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartStyle("south")}
                      className={`px-2 py-1 rounded-md text-[11px] transition-colors cursor-pointer ${
                        chartStyle === "south"
                          ? "bg-[#30281f] text-[#efe6d8] font-medium"
                          : "text-[#9c9180] hover:text-[#efe6d8]"
                      }`}
                    >
                      South
                    </button>
                  </div>

                  <div className="inline-flex rounded-lg bg-[#1f1a14] p-0.5 border border-[#30281f]">
                    <button
                      type="button"
                      onClick={() => setRefMode("chandra")}
                      className={`px-2 py-1 rounded-md text-[11px] transition-colors cursor-pointer ${
                        effectiveRefMode === "chandra"
                          ? "bg-[#30281f] text-[#efe6d8]"
                          : "text-[#9c9180] hover:text-[#efe6d8]"
                      }`}
                    >
                      Moon
                    </button>
                    <button
                      type="button"
                      disabled={!natalSnapshot}
                      title={!natalSnapshot ? "Select a Janma profile for Lagna reference" : ""}
                      onClick={() => setRefMode("lagna")}
                      className={`px-2 py-1 rounded-md text-[11px] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        effectiveRefMode === "lagna"
                          ? "bg-[#30281f] text-[#efe6d8]"
                          : "text-[#9c9180] hover:text-[#efe6d8]"
                      }`}
                    >
                      Lagna
                    </button>
                  </div>
                </div>

                {/* North or South Indian Chart */}
                {chartStyle === "south" ? (
                  <SouthIndianChart
                    svgRef={chartSvgRef}
                    refRashi={refRashi}
                    refLabel={refLabel}
                    transitGrahas={skySnapshot.grahas}
                    natalGrahas={viewMode === "overlay" && natalSnapshot ? natalSnapshot.snap.grahas : null}
                    highlightDashaLords={highlightDashaLords}
                    subtitle={`${formatIstDateTime(skyDate)} · ${city.name} · Lahiri ${formatAyanamsha(skySnapshot.ayanamsha)}`}
                  />
                ) : (
                  <NorthIndianChart
                    svgRef={chartSvgRef}
                    refRashi={refRashi}
                    refLabel={refLabel}
                    transitGrahas={skySnapshot.grahas}
                    natalGrahas={viewMode === "overlay" && natalSnapshot ? natalSnapshot.snap.grahas : null}
                    highlightDashaLords={highlightDashaLords}
                    subtitle={`${formatIstDateTime(skyDate)} · ${city.name} · Lahiri ${formatAyanamsha(skySnapshot.ayanamsha)}`}
                  />
                )}

                {/* Utility Actions: Copy Report & Download PNG */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleCopyReport}
                    className="px-3 py-2 rounded-lg bg-[#1f1a14] border border-[#30281f] hover:border-[#524536] text-xs font-medium text-[#efe6d8] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#8fd19e]" />
                        <span className="text-[#8fd19e]">Copied Report</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#9c9180]" />
                        <span>Copy Report</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadPng}
                    className="px-3 py-2 rounded-lg bg-[#1f1a14] border border-[#30281f] hover:border-[#524536] text-xs font-medium text-[#efe6d8] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#9c9180]" />
                    <span>Download PNG</span>
                  </button>
                </div>

                {/* Sky Time Controls */}
                <SkyControls
                  skyDate={skyDate}
                  onChangeDate={(d) => {
                    setIsPlaying(false);
                    setSkyDate(d);
                  }}
                  stepSize={stepSize}
                  onChangeStepSize={setStepSize}
                  isPlaying={isPlaying}
                  onTogglePlay={() => setIsPlaying((p) => !p)}
                  onStep={(dir) => {
                    setIsPlaying(false);
                    setSkyDate((prev) => new Date(prev.getTime() + dir * stepMs(stepSize)));
                  }}
                  onResetNow={() => {
                    setIsPlaying(false);
                    setSkyDate(new Date());
                  }}
                  city={city}
                  onChangeCity={setCityId}
                />

                {/* Live Sky Lagna & Ayanamsha Metadata */}
                <div className="bg-[#1f1a14] border border-[#30281f] rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9c9180]">
                  <span>
                    Sky Lagna:{" "}
                    <strong className="text-[#efe6d8] font-medium">
                      {RASHIS[skySnapshot.lagnaRashi].name} {skySnapshot.lagnaDegFormatted}
                    </strong>{" "}
                    ({skySnapshot.lagnaNakshatraName} P{skySnapshot.lagnaPada})
                  </span>
                  <span className="font-mono">Lahiri {formatAyanamsha(skySnapshot.ayanamsha)}</span>
                </div>
              </div>

              {/* Right Column: Plain-English Sky Brief + Graha Table */}
              <div className="lg:col-span-7 space-y-3">
                <div className="bg-[#1f1a14] border border-[#30281f] rounded-xl px-3.5 py-2.5 space-y-0.5">
                  <div className="text-[10px] uppercase tracking-wider text-[#c89b52] font-medium">
                    Sky Brief
                  </div>
                  <p className="text-xs text-[#efe6d8] leading-snug">{skyBrief.line1}</p>
                  <p className="text-xs text-[#9c9180] leading-snug">{skyBrief.line2}</p>
                </div>

                <GrahaTable
                  grahas={skySnapshot.grahas}
                  evaluations={evaluations}
                  refLabel={`${refLabel} (${RASHIS[refRashi].name})`}
                  mahadashaLord={activeDasha?.mahadasha.lord ?? null}
                  antardashaLord={activeDasha?.antardasha.lord ?? null}
                />
              </div>
            </div>

            {/* Collapsible Sections: Upcoming Shifts & Daily Panchang */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
              <UpcomingShifts
                skyDate={skyDate}
                refRashi={refRashi}
                refLabel={refLabel}
                onJumpToDate={handleJumpSky}
              />
              <PanchangDrawer skyDate={skyDate} city={city} />
            </div>
          </>
        ) : (
          <JanmaTab
            profiles={profiles}
            selectedProfileId={selectedProfileId}
            chartStyle={chartStyle}
            onSelectProfile={handleSelectProfile}
            onSaveProfile={handleSaveProfile}
            onDeleteProfile={handleDeleteProfile}
            onImportProfiles={handleImportProfiles}
            onJumpSkyToDate={handleJumpSky}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#2b241c] py-4 mt-8 safe-bottom">
        <div className="max-w-5xl mx-auto px-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9c9180]">
          <span>This is a sky instrument, not a consultation.</span>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono">
              Lahiri Chitrapaksha · Mean Rahu/Ketu · Whole-Sign · 365.25d Vimshottari
            </span>
            {!isOnline ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#c89b52]/15 border border-[#c89b52]/35 text-[#e5be78] text-[10px]">
                <WifiOff className="w-3 h-3" />
                <span>Offline Mode</span>
              </span>
            ) : swReady ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#5f9a6d]/12 border border-[#5f9a6d]/30 text-[#8fd19e] text-[10px]">
                <Wifi className="w-3 h-3" />
                <span>Offline Ready</span>
              </span>
            ) : null}
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
