# Graha (ग्रह · Live) v2.1 — Installable Offline PWA

A calm, client-side Vedic Gochar & Janma sky instrument built with React, TypeScript, Vite, Tailwind CSS, and `astronomy-engine`.

> **This is a sky instrument, not a consultation.**

## Live App

- **GitHub Pages:** https://evikas1981-git.github.io/graha/

## Features

- **Real Client-Side Ephemeris:** Exact Lahiri (Chitrapaksha) ayanamsha, true ecliptic-of-date planetary longitudes via `astronomy-engine`, mean lunar nodes (Rahu/Ketu in exact 180° opposition), true sidereal Lagna, and whole-sign houses.
- **Installable Standalone PWA (100% Offline):** Pre-caches all app assets via Workbox service worker, includes custom North Indian diamond app icons, safe-area support, header Install button, and live Offline Ready / Offline Mode indicator.
- **North & South Indian Charts (SVG):** Switch cleanly between North Indian diamond and South Indian fixed-sign grid while preserving Gochar/Overlay colors, Dasha lord rings, and PNG export.
- **Today's Plain-English Sky Brief:** Compact 2-line grounded summary of active Dasha lords, Shubh/Vedha/Caution counts, and active Sade Sati / Guru Bala flags.
- **Profile JSON Backup & Restore:** Export and import saved birth profiles as validated JSON (Merge or Replace).
- **North Indian Diamond Chart (SVG):** Symmetric counter-clockwise 12-house chart with `Gochar Only` and `Janma + Gochar Overlay` modes, `From Moon (Chandra)` and `From Lagna` reference toggles, Dasha lord rings, and high-res PNG export.
- **Phaladeepika + Classical Gochar Vedha:** Automatic obstruction checks with classical exception pairs (Surya–Shani, Chandra–Budha), status pills (`Vakri`, `Asta`, `Exalted`/`Debilitated`, `Sandhi`), and tap-to-expand explanations.
- **Active Transit Signals:** Automatic detection of Sade Sati (Rising / Peak / Setting), Ashtama Shani, Kantaka Shani, Guru Bala, and Rahu–Ketu transit axis.
- **Saved Profiles (localStorage):** Store multiple birth charts locally (49 Indian & global cities or custom lat/lon) to unlock overlay view and active Vimshottari Dasha integration.
- **365.25-Day Vimshottari Dasha:** Active MD → AD → PD strip in Gochar plus expandable full Dasha tree in Janma with **Jump Sky to Start Date**.
- **Upcoming Shifts Timeline:** Next 90 days / 1 year Rashi ingresses and Vakri/Margi stations (Slow Grahas vs All Grahas), clickable to jump the sky controls.
- **Daily Panchang Drawer:** Tithi (+ Paksha & end time IST), Vara, Nakshatra + Pada, Yoga, Karana, Sunrise/Sunset, Rahu Kaal, Yamaganda, and Abhijit Muhurta.
- **Copyable Snapshot & PNG Export:** One-click plain-text report and high-resolution North Indian chart PNG download.

## Architecture

```text
src/
├── astro/
│   ├── ayanamsha.ts      # Exact Lahiri (Chitrapaksha) ayanamsha & angular math
│   ├── ephemeris.ts      # Sidereal longitudes, Lagna, Nakshatra/Pada, Vakri/Asta/Sandhi
│   ├── vedha.ts          # Phaladeepika Shubh houses, Gochar Vedha, Sade Sati / Guru Bala
│   ├── dasha.ts          # 365.25-day Vimshottari MD / AD / PD calculations
│   ├── panchang.ts       # Tithi, Vara, Nakshatra, Yoga, Karana, Sunrise/Sunset, Kaal
│   ├── upcoming.ts       # Exact IST sign ingresses & retrograde/direct stations
│   ├── report.ts         # Structured plain-text snapshot generator
│   └── __tests__/        # Vitest astronomical verification suite
├── components/
│   ├── NorthIndianChart.tsx
│   ├── SkyControls.tsx
│   ├── RashiPicker.tsx
│   ├── GrahaTable.tsx
│   ├── UpcomingShifts.tsx
│   ├── PanchangDrawer.tsx
│   └── JanmaTab.tsx
├── data/
│   ├── cities.ts         # 49 Indian & global cities
│   └── constants.ts      # Rashis, Navagrahas, 27 Nakshatras, Tithis, Yogas, Varas
├── types/
│   └── astro.ts
└── utils/
    ├── time.ts           # IST conversion & formatting
    ├── storage.ts        # localStorage persistence
    └── exportPng.ts      # High-res SVG -> PNG export
```

## Local Development

```bash
npm install
npm test
npm run dev
npm run build
```

## Opening & Upgrading in Google Antigravity / Gemini Helium

1. Open **Google Antigravity** (or **Google AI Studio** / Codex) and import or clone `https://github.com/evikas1981-git/graha`.
2. Ask Gemini Helium to read `src/types/astro.ts` and `src/astro/` first before adding new modules (e.g., Ashtakavarga, Divisional Charts D9/D10, or Yoga detectors).
3. Run `npm test && npm run build` before pushing to `main`.
4. Every push to `main` automatically builds and deploys to GitHub Pages.
