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

interface NorthIndianChartProps {
  svgRef?: React.RefObject<SVGSVGElement | null>;
  refRashi: RashiIndex;
  refLabel: string;
  transitGrahas: GrahaPosition[];
  natalGrahas?: GrahaPosition[] | null;
  highlightDashaLords?: GrahaId[];
  subtitle?: string;
}

// 400x400 symmetric North Indian diamond chart geometry (square 16..384)
interface HouseAnchor {
  cx: number;
  cy: number;
  signX: number;
  signY: number;
  maxCols: number;
}

const HOUSE_ANCHORS: Record<number, HouseAnchor> = {
  1: { cx: 200, cy: 108, signX: 200, signY: 184, maxCols: 3 },
  2: { cx: 108, cy: 48, signX: 108, signY: 94, maxCols: 3 },
  3: { cx: 48, cy: 108, signX: 90, signY: 108, maxCols: 2 },
  4: { cx: 108, cy: 200, signX: 180, signY: 200, maxCols: 3 },
  5: { cx: 48, cy: 292, signX: 90, signY: 292, maxCols: 2 },
  6: { cx: 108, cy: 352, signX: 108, signY: 312, maxCols: 3 },
  7: { cx: 200, cy: 292, signX: 200, signY: 222, maxCols: 3 },
  8: { cx: 292, cy: 352, signX: 292, signY: 312, maxCols: 3 },
  9: { cx: 352, cy: 292, signX: 310, signY: 292, maxCols: 2 },
  10: { cx: 292, cy: 200, signX: 220, signY: 200, maxCols: 3 },
  11: { cx: 352, cy: 108, signX: 310, signY: 108, maxCols: 2 },
  12: { cx: 292, cy: 48, signX: 292, signY: 94, maxCols: 3 },
};

export const NorthIndianChart: React.FC<NorthIndianChartProps> = ({
  svgRef,
  refRashi,
  refLabel,
  transitGrahas,
  natalGrahas,
  highlightDashaLords = [],
  subtitle,
}) => {
  const isOverlay = Boolean(natalGrahas && natalGrahas.length > 0);

  // Group tokens by house (1..12)
  const houses: Record<number, ChartToken[]> = {};
  for (let h = 1; h <= 12; h++) houses[h] = [];

  if (natalGrahas) {
    for (const g of natalGrahas) {
      const h = ((g.rashi - refRashi + 12) % 12) + 1;
      houses[h].push({
        id: g.id,
        code: GRAHA_META[g.id].code,
        isRetrograde: g.isRetrograde,
        layer: "natal",
      });
    }
  }

  for (const g of transitGrahas) {
    const h = ((g.rashi - refRashi + 12) % 12) + 1;
    houses[h].push({
      id: g.id,
      code: GRAHA_META[g.id].code,
      isRetrograde: g.isRetrograde,
      layer: "transit",
      isDashaLord: highlightDashaLords.includes(g.id),
    });
  }

  return (
    <div className="relative w-full max-w-[440px] mx-auto">
      <svg
        ref={svgRef}
        viewBox="0 0 400 400"
        className="w-full h-auto rounded-lg shadow-lg shadow-black/40 border border-[#3a2f24]"
        role="img"
        aria-label={`North Indian Vedic chart from ${refLabel} (${RASHIS[refRashi].name})`}
      >
        {/* Warm parchment background */}
        <rect x="0" y="0" width="400" height="400" fill="#f4ece0" />
        {/* Subtle decorative outer frame */}
        <rect x="8" y="8" width="384" height="384" fill="none" stroke="#c8b8a2" strokeWidth="1" />
        {/* Main outer square */}
        <rect x="16" y="16" width="368" height="368" fill="none" stroke="#4a3b2c" strokeWidth="1.75" />

        {/* Two main diagonals */}
        <line x1="16" y1="16" x2="384" y2="384" stroke="#4a3b2c" strokeWidth="1.25" />
        <line x1="384" y1="16" x2="16" y2="384" stroke="#4a3b2c" strokeWidth="1.25" />

        {/* Inner diamond connecting midpoints */}
        <polygon
          points="200,16 384,200 200,384 16,200"
          fill="none"
          stroke="#4a3b2c"
          strokeWidth="1.35"
        />

        {/* Reference label in House 1 top */}
        <text
          x="200"
          y="34"
          textAnchor="middle"
          fontSize="9"
          fontFamily="Inter, sans-serif"
          fontWeight="600"
          letterSpacing="0.08em"
          fill="#8a7967"
        >
          {refLabel.toUpperCase()} · {RASHIS[refRashi].name.toUpperCase()}
        </text>

        {/* 12 Houses */}
        {Array.from({ length: 12 }, (_, idx) => {
          const houseNum = idx + 1;
          const rashiNum = ((refRashi + idx) % 12) + 1; // 1..12
          const anchor = HOUSE_ANCHORS[houseNum];
          const tokens = houses[houseNum];

          const count = tokens.length;
          const cols = count <= 1 ? 1 : Math.min(anchor.maxCols, count <= 2 ? 2 : anchor.maxCols);
          const rows = Math.ceil(count / cols);

          const fontSize = count >= 6 ? 9.5 : count >= 4 ? 10.5 : count === 3 ? 11.5 : 13;
          const colGap = count >= 5 ? 23 : 27;
          const rowGap = count >= 5 ? 13.5 : 16;

          return (
            <g key={houseNum}>
              {/* Rashi number (1..12) positioned toward inner vertex */}
              <text
                x={anchor.signX}
                y={anchor.signY}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="500"
                fill="#9b8a77"
              >
                {rashiNum}
              </text>

              {/* Planet tokens centered cleanly in the house */}
              {tokens.map((tok, i) => {
                const r = Math.floor(i / cols);
                const c = i % cols;
                const itemsInThisRow = r === rows - 1 ? count - r * cols : cols;
                const x = anchor.cx + (c - (itemsInThisRow - 1) / 2) * colGap;
                const y = anchor.cy + (r - (rows - 1) / 2) * rowGap;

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
                        cx={x}
                        cy={y}
                        r={fontSize * 0.92}
                        fill="#a83c2b"
                        fillOpacity="0.12"
                        stroke="#a83c2b"
                        strokeWidth="0.7"
                        strokeOpacity="0.45"
                      />
                    )}
                    <text
                      x={x}
                      y={y}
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

        {/* Subtle footer stamp inside SVG for PNG export */}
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
            <span>Whole-sign houses · Lahiri</span>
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
