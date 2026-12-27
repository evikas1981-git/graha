export type RashiIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

export type GrahaId =
  | "Surya"
  | "Chandra"
  | "Mangala"
  | "Budha"
  | "Guru"
  | "Shukra"
  | "Shani"
  | "Rahu"
  | "Ketu";

export interface RashiInfo {
  index: RashiIndex;
  name: string;
  devanagari: string;
  english: string;
  short: string;
  lord: GrahaId;
  element: "Agni" | "Prithvi" | "Vayu" | "Jala";
}

export interface GrahaMeta {
  id: GrahaId;
  name: string;
  devanagari: string;
  english: string;
  code: string;
  exaltation: RashiIndex | null;
  debilitation: RashiIndex | null;
  combustionOrbDirect: number | null;
  combustionOrbRetro: number | null;
}

export interface NakshatraInfo {
  index: number;
  name: string;
  devanagari: string;
  lord: GrahaId;
}

export interface City {
  id: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
  tzOffsetMinutes: number;
}

export type DignityStatus = "Exalted" | "Debilitated" | null;

export interface GrahaPosition {
  id: GrahaId;
  longitude: number; // Sidereal [0, 360)
  tropicalLongitude: number;
  rashi: RashiIndex;
  degInSign: number; // [0, 30)
  degFormatted: string; // e.g. "11°55'"
  nakshatraIndex: number; // 0..26
  nakshatraName: string;
  nakshatraDevanagari: string;
  nakshatraLord: GrahaId;
  pada: 1 | 2 | 3 | 4;
  speedDegPerDay: number;
  isRetrograde: boolean;
  isCombust: boolean;
  dignity: DignityStatus;
  isSandhi: boolean;
}

export interface SkySnapshot {
  date: Date;
  julianDay: number;
  ayanamsha: number;
  lagnaLongitude: number;
  lagnaRashi: RashiIndex;
  lagnaDegInSign: number;
  lagnaDegFormatted: string;
  lagnaNakshatraName: string;
  lagnaPada: 1 | 2 | 3 | 4;
  grahas: GrahaPosition[];
}

export type GocharVerdict = "Shubh" | "Shubh · Vedha" | "Neutral" | "Caution";

export interface GocharEvaluation {
  graha: GrahaId;
  houseFromRef: number; // 1..12
  verdict: GocharVerdict;
  isShubhHouse: boolean;
  vedhaHouse: number | null;
  obstructedBy: GrahaId[];
  explanation: string;
}

export interface ActiveTransitSignal {
  id: string;
  label: string;
  detail: string;
  tone: "shubh" | "caution" | "neutral";
}

export interface SavedProfile {
  id: string;
  name: string;
  birthDate: string; // YYYY-MM-DD
  birthTime: string; // HH:mm
  tzOffsetMinutes: number; // default 330 (IST)
  cityId: string; // city.id or "custom"
  cityName: string;
  lat: number;
  lon: number;
  createdAt: number;
}

export interface DashaPeriod {
  lord: GrahaId;
  start: Date;
  end: Date;
  durationYears: number;
}

export interface ActiveDashaHierarchy {
  mahadasha: DashaPeriod;
  antardasha: DashaPeriod;
  pratyantardasha: DashaPeriod;
}

export interface UpcomingShift {
  id: string;
  date: Date;
  graha: GrahaId;
  kind: "ingress" | "retrograde" | "direct";
  title: string;
  detail: string;
  fromRashi?: RashiIndex;
  toRashi?: RashiIndex;
  houseFromRef?: number;
}

export interface PanchangData {
  vara: { name: string; devanagari: string; english: string };
  tithi: {
    index: number; // 0..29
    paksha: "Shukla" | "Krishna";
    name: string;
    devanagari: string;
    endTime: Date | null;
  };
  nakshatra: {
    name: string;
    devanagari: string;
    pada: 1 | 2 | 3 | 4;
    lord: GrahaId;
  };
  yoga: { index: number; name: string; devanagari: string };
  karana: { name: string; devanagari: string };
  sunrise: Date | null;
  sunset: Date | null;
  rahuKaal: { start: Date; end: Date } | null;
  yamaganda: { start: Date; end: Date } | null;
  abhijitMuhurta: { start: Date; end: Date } | null;
}

export type ChartViewMode = "gochar" | "overlay";
export type ReferenceMode = "chandra" | "lagna";
export type StepSize = "6h" | "1d" | "7d" | "30d";
export type ChartStyle = "north" | "south";
