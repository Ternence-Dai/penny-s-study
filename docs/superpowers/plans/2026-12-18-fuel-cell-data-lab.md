# Fuel-Cell Bench Data Lab Implementation Plan

**Goal:** Turn the PEM fuel-cell lesson from a parameter-only teaching model into a local-first bench-data workspace that can validate and analyze real polarization-test CSV files.

**Architecture:** Add a standalone browser module exposing pure CSV parsing and curve-analysis functions plus a delegated DOM mount. The course platform mounts it only inside the fuel-cell lesson. Two local static assets are added to the PWA shell; no file data is persisted or transmitted.

**Tech Stack:** Existing vanilla JavaScript, SVG, CSS, Node built-in test runner, existing PWA and GitHub Actions validation.

**Spec:** User direction, 2026-12-18: real experimental data, visual/interactive learning, local processing, no fabricated measured data.

## Global Constraints
- Do not add runtime dependencies, API calls, analytics, or network uploads.
- CSV size is limited to 5 MiB and accepted data rows to 20,000.
- Required measurements: current density and individual-cell voltage; current density units A/cm², A/m², kA/m², mA/m² and mA/cm² normalize to A/cm²; mV normalizes to V. Temperature is optional and supports °C or K headers. Stack-voltage columns are rejected.
- Out-of-range or malformed rows are reported and skipped; at least three valid points are required.
- Uploaded data stays in browser memory only; no localStorage, IndexedDB, or server persistence.
- Label calculated power density as derived from imported measurements, not as a direct instrument reading.
- Preserve existing teaching model and all other science lessons.

## Review Focus
- Quoted fields, BOM, CRLF, comma/semicolon/tab separators, and Chinese/English column aliases.
- Kelvin conversion and rows without temperature.
- Invalid numerical values, physical-range violations, oversized files, and row-count bounds.
- Multiple temperatures, empty selections, duplicate current-density values, and sorting before plotting.
- Untrusted filename and CSV cell text must never be interpolated as HTML.

## Files
- Create: `assets/js/science-fuelcell-data-lab-v1.js` — CSV parsing, validation, analysis, SVG render, browser mount and export.
- Create: `assets/css/science-fuelcell-data-lab-v1.css` — dedicated instrument-panel visual language and responsive layout.
- Create: `test/science-fuelcell-data-lab.test.js` — pure behavior tests.
- Modify: `assets/js/science-knowledge-platform-v1.js` — mount only in the fuel-cell course and initialize after lesson insertion.
- Modify: `index.html` and `service-worker.js` — load and precache both assets.
- Modify: `scripts/validate-pwa.cjs` — enforce script order and offline availability.

## Interfaces
- `PennyFuelCellDataLab.parseCsv(text)` returns `{valid, rows, skippedRows, errors, temperatures, error?}`.
- Parsed rows have `{currentDensity, voltage, temperatureC}`; missing temperature is `null`.
- `PennyFuelCellDataLab.analyze(rows, temperatureKey='all')` returns sorted `points`, temperature options, and `maxPowerPoint`.
- `PennyFuelCellDataLab.render()` returns an empty-state HTML workspace. `mount(container)` attaches safe file, filter, reset and CSV-export interactions.

## Tasks
1. Add pure parsing and analysis tests first, verify the missing module fails, then implement the standalone engine.
2. Add empty/imported visual states, paired SVG charts, temperature filtering, data-quality feedback, and derived-metric export.
3. Integrate only into the PEM fuel-cell lesson, load the assets in the correct order, and precache for offline use.
4. Run the complete `npm test` and `npm run check` suites, inspect the complete PR diff, and merge only with green required checks.

