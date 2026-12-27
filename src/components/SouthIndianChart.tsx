import React from "react";
import { GRAHA_META, RASHIS } from "../data/constants";
import type { GrahaId, GrahaPosition, RashiIndex } from "../types/astro";

interface ChartToken {
  id: GrahaId;
  code: string;
  isRetrograde: boolean;
  layer: "transit" | "natal";
  isDashaLord?: boolean;
}

interface SouthIndianChartProps {
  svgRef?: React.RefObject<SVGSVGElement | null>;
  refRashi: RashiIndex;
  refLabel: string;
  transitGrahas: GrahaPosition[];
  natalGrahas?: GrahaPosition[] | null;
  highlightDashaLords?: GrahaId[];
  subtitle?: string;
}

// Fixed-sign South Indian 4x4 perimeter grid (col 0..3, row 0..3)
// Clockwise: Meena(11) top-left, Mesha(0) top-2nd, Vrishabha(1), Mithuna(2), ...
const RASHI_CELL: Record<RashiIndex, { col: number; row: number }> = {
  11: { col: 0, row: 0 }, // Meena
  0: { col: 1, row: 0 },  // Mesha
  1: { col: 2, row: 0 },  // Vrishabha
  2: { col: 3, row: 0 },  // Mithuna
  3: { col: 3, row: 1 },  // Karka
  4: { col: 3, row: 2 },  // Simha
  5: { col: 3, row: 3 },  // Kanya
  6: { col: 2, row: 3 },  // Tula
  7: { col: 1, row: 3 },  // Vrishchika
  8: { col: 0, row: 3 },  // Dhanu
  9: { col: 0, row: 2 },  // Makara
  10: { col: 0, row: 1 }, // Kumbha
};

export const SouthIndianChart: React.FC<SouthIndianChartProps> = ({
  svgRef,
  refRashi,
  refLabel,
  transitGrahas,
  natalGrahas,
  highlightDashaLords = [],
  subtitle,
}) => {
  const isOverlay = Boolean(natalGrahas && natalGrahas.length > 0);
  const byRashi: Record<number, ChartToken[]> = {};
  for (let r = 0; r < 12; r++) byRashi[r] = [];

  if (natalGrahas) {
    for (const g of natalGrahas) {
      byRashi[g.rashi].push({
        id: g.id,
        code: GRAHA_META[g.id].code,
        isRetrograde: g.isRetrograde,
        layer: "natal",
      });
    }
  }

  for (const g of transitGrahas) {
    byRashi[g.rashi].push({
      id: g.id,
      code: GRAHA_META[g.id].code,
      isRetrograde: g.isRetrograde,
      layer: "transit",
      isDashaLord: highlightDashaLords.includes(g.id),
    });
  }

  const origin = 16;
  const cell = 92; // 4 * 92 = 368 (16..384)

  return (
    <div className="relative w-full max-w-[440px] mx-auto">
      <svg
        ref={svgRef}
        viewBox="0 0 400 400"
        className="w-full h-auto rounded-lg shadow-lg shadow-black/40 border border-[#3a2f24]"
        role="img"
        aria-label={`South Indian Vedic chart from ${refLabel} (${RASHIS[refRashi].name})`}
      >
        {/* Warm parchment background */}
        <rect x="0" y="0" width="400" height="400" fill="#f4ece0" />
        <rect x="8" y="8" width="384" height="384" fill="none" stroke="#c8b8a2" strokeWidth="1" />
        <rect x="16" y="16" width="368" height="368" fill="none" stroke="#4a3b2c" strokeWidth="1.75" />

        {/* 12 Fixed-Sign Perimeter Cells */}
        {(Object.keys(RASHI_CELL) as unknown as RashiIndex[]).map((rKey) => {
          const rashiIdx = Number(rKey) as RashiIndex;
          const { col, row } = RASHI_CELL[rashiIdx];
          const x = origin + col * cell;
          const y = origin + row * cell;
          const tokens = byRashi[rashiIdx];
          const houseNum = ((rashiIdx - refRashi + 12) % 12) + 1;
          const isRef = rashiIdx === refRashi;

          const count = tokens.length;
          const cols = count <= 1 ? 1 : count <= 4 ? 2 : 3;
          const rows = Math.ceil(count / cols);
          const fontSize = count >= 7 ? 9.5 : count >= 5 ? 10.5 : count >= 3 ? 11.5 : 13;
          const colGap = cols === 3 ? 25 : 30;
          const rowGap = rows >= 3 ? 14 : 17;
          const cx = x + cell / 2;
          const cy = y + cell / 2 + 4;

          return (
            <g key={rashiIdx}>
              <rect
                x={x}
                y={y}
                width={cell}
                height={cell}
                fill={isRef ? "#e9dcc9" : "none"}
                stroke="#4a3b2c"
                strokeWidth="1.25"
              />

              {/* Diagonal reference mark in top-left corner of Reference Sign (Moon/Lagna) */}
              {isRef && (
                <g>
                  <line x1={x} y1={y + 18} x2={x + 18} y2={y} stroke="#a83c2b" strokeWidth="1.3" />
                  <line x1={x} y1={y + 23} x2={x + 23} y2={y} stroke="#a83c2b" strokeWidth="0.9" />
                </g>
              )}

              {/* Sign short label (top-left) and House number from reference (top-right) */}
              <text
                x={x + (isRef ? 24 : 6)}
                y={y + 13}
                fontSize="8.5"
                fontFamily="Inter, sans-serif"
                fontWeight="600"
                fill={isRef ? "#a83c2b" : "#8a7967"}
              >
                {RASHIS[rashiIdx].short}
              </text>
              <text
                x={x + cell - 6}
                y={y + 13}
                textAnchor="end"
                fontSize="8.5"
                fontFamily="JetBrains Mono, monospace"
                fill="#9b8a77"
              >
                H{houseNum}
              </text>

              {/* Planet tokens */}
              {tokens.map((tok, i) => {
                const r = Math.floor(i / cols);
                const c = i % cols;
                const itemsInRow = r === rows - 1 ? count - r * cols : cols;
                const tx = cx + (c - (itemsInRow - 1) / 2) * colGap;
                const ty = cy + (r - (rows - 1) / 2) * rowGap;

                const isTransit = tok.layer === "transit";
                const fill = isOverlay
                  ? isTransit
                    ? "#a83c2b"
                    : "#6e6154"
                  : tok.isDashaLord
                    ? "#a83c2b"
                    : "#2b221a";
                const label = `${tok.code}${tok.isRetrograde ? "*" : ""}`;

                return (
                  <g key={`${tok.layer}-${tok.id}`}>
                    {tok.isDashaLord && (
                      <circle
                        cx={tx}
                        cy={ty}
                        r={fontSize * 0.9}
                        fill="#a83c2b"
                        fillOpacity="0.12"
                        stroke="#a83c2b"
                        strokeWidth="0.7"
                        strokeOpacity="0.45"
                      />
                    )}
                    <text
                      x={tx}
                      y={ty}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={fontSize}
                      fontFamily="Inter, sans-serif"
                      fontWeight={isTransit ? "600" : "500"}
                      fill={fill}
                    >
                      {label}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* Center 2x2 info box */}
        <rect
          x={origin + cell}
          y={origin + cell}
          width={cell * 2}
          height={cell * 2}
          fill="#f4ece0"
          stroke="#4a3b2c"
          strokeWidth="1.25"
        />
        <text
          x="200"
          y="175"
          textAnchor="middle"
          fontSize="11"
          fontFamily="Cormorant Garamond, serif"
          fontWeight="700"
          fill="#2b221a"
        >
          GRAHA · ग्रह
        </text>
        <text
          x="200"
          y="196"
          textAnchor="middle"
          fontSize="9.5"
          fontFamily="Inter, sans-serif"
          fontWeight="600"
          letterSpacing="0.06em"
          fill="#a83c2b"
        >
          {refLabel.toUpperCase()} · {RASHIS[refRashi].name.toUpperCase()}
        </text>
        <text
          x="200"
          y="214"
          textAnchor="middle"
          fontSize="9"
          fontFamily="Noto Serif Devanagari, serif"
          fill="#6f6254"
        >
          {RASHIS[refRashi].devanagari} · South Indian Rashi
        </text>
        <text
          x="200"
          y="234"
          textAnchor="middle"
          fontSize="8"
          fontFamily="JetBrains Mono, monospace"
          fill="#8a7967"
        >
          Fixed Signs · Whole-Sign Houses
        </text>

        {subtitle && (
          <text
            x="200"
            y="395"
            textAnchor="middle"
            fontSize="8.5"
            fontFamily="JetBrains Mono, monospace"
            fill="#8a7967"
          >
            {subtitle}
          </text>
        )}
      </svg>

      {/* Chart legend */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9c9180] px-0.5">
        <div className="flex items-center gap-3">
          {isOverlay ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#a83c2b]" />
                <span>Gochar (Transit)</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#7c6f60]" />
                <span>Janma (Natal)</span>
              </span>
            </>
          ) : (
            <span>Fixed-sign grid · Lahiri</span>
          )}
          {highlightDashaLords.length > 0 && (
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full border border-[#a83c2b] bg-[#a83c2b]/20" />
              <span>MD/AD Lord</span>
            </span>
          )}
        </div>
        <span className="font-mono text-[10px]">* Vakri (Retrograde)</span>
      </div>
    </div>
  );
};
