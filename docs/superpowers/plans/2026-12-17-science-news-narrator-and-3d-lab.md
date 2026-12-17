# News Narrator and Solar System 3D Lab Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give Astronomy Reading a single fixed professional Mandarin narrator and add a useful, lazy-loaded 3D solar-system experiment.

**Architecture:** A small news module owns verified story data and a single MP3 player; the existing `renderNews()` uses that module instead of `Reader`/`speechSynthesis`. A separate scene module owns the one Three.js renderer and its 2D fallback; `renderAstronomyClassroom()` includes a launch surface that mounts the experiment only on demand.

**Tech Stack:** Existing vanilla JavaScript, Node `node:test`, Playwright, Three.js r187 ES module loaded from jsDelivr on demand.

**Spec:** `docs/superpowers/specs/2026-12-17-science-news-narrator-and-3d-lab-design.md`

## Global Constraints
- No new npm dependency.
- No browser TTS or user-recording requirement in news.
- No imitation or cloning of a recognizable real presenter.
- Narration URL is the pre-generated `Penny天文科学读报.mp3`; no additional TTS generation is included.
- Audio may need an internet connection; the textual news and sources remain available offline.
- Planet radii and orbital distances are pedagogically compressed.

## Review Focus
- Missing or unreachable audio URL: player reports unavailable state while text remains usable.
- Offline launch: do not block page startup while the audio or Three.js CDN is unavailable.
- WebGL unavailable/context lost: 2D fallback and all eight planet readouts remain usable.
- Reduced motion/background tab: simulation is paused and does not burn a continuous animation loop.
- Mobile portrait/touch: controls remain reachable, renderer DPR is capped, no horizontal overflow.

---

### Task 1: Source-backed news data and fixed voice player

**Files:**
- Create: `assets/js/science-news-brief-v1.js`
- Create: `assets/css/science-news-brief-v1.css`
- Modify: `assets/js/legacy-app.js`
- Modify: `index.html`
- Test: `test/science-news-brief.test.js`

**Interfaces:** `window.PennyScienceNewsBrief.items`, `.renderPage(filter)`, `.renderDetail(id)`, `.mount(container)`; `window.PennyScienceNewsAudio.play()`, `.pause()`, `.seek(seconds)`, `.setRate(rate)`.

- [ ] Write failing tests for three source-attributed items, date metadata, player controls, no recorder gate and no browser TTS use in the news page.
- [ ] Run the focused test and verify it fails because the fixed narration player/news module is absent.
- [ ] Implement the data/player module using the saved MP3 playback URL and source-linked news cards.
- [ ] Replace `renderNews()` and `showNewsDetail()` with module-backed renderers; remove the old global reader panel from the app shell.
- [ ] Verify focused tests, syntax checks and the full `npm test` suite.

### Task 2: Solar-system model and 2D fallback

**Files:**
- Create: `assets/js/science-solar-system-3d-v1.js`
- Create: `assets/css/science-solar-system-3d-v1.css`
- Modify: `assets/js/astronomy-classroom-v3.js`
- Test: `test/science-solar-system-3d.test.js`

**Interfaces:** `window.PennySolarSystem3D.planets`, `.positionAt(planetId, day)`, `.renderLaunchCard()`, `.mount(container)`, `.dispose()`.

- [ ] Write failing tests for the eight planets, their AU/period fields, deterministic orbital positions, and scale disclaimer.
- [ ] Run the focused test and verify it fails before the scene module exists.
- [ ] Implement orbital math and static 2D fallback first; validate Earth at one orbital period returns to its initial phase.
- [ ] Add the astronomy-workspace launch surface and accessible readout list.
- [ ] Verify focused tests and the full `npm test` suite.

### Task 3: Lazy-loaded 3D renderer and interaction lifecycle

**Files:**
- Modify: `assets/js/science-solar-system-3d-v1.js`
- Modify: `assets/css/science-solar-system-3d-v1.css`
- Modify: `index.html`
- Modify: `service-worker.js`
- Test: `test/browser-smoke.test.js`
- Modify: `scripts/browser-pwa-smoke.cjs`

**Interfaces:** Renderer API in Task 2 remains stable; internal renderer owns at most one WebGL context and one animation clock.

- [ ] Add browser assertions for launch, eight selectable planets, pause/resume, speed, reset, zoom and close/cleanup; assert visible pixels or scene bounds.
- [ ] Run the focused browser test and verify it fails because the WebGL scene is not implemented.
- [ ] Load Three.js r187 only on explicit launch; implement camera drag, picking, simulation clock, capped DPR, visibility/reduced-motion pause and resource disposal.
- [ ] Fall back to 2D when CDN, WebGL or context initialization fails.
- [ ] Add new CSS/JS assets to the PWA app shell and bump cache version.
- [ ] Verify desktop/mobile browser flows, PWA offline textual news, full repository tests, syntax checks and Windows package/launch.

### Task 4: Merge and deployment verification

**Files:** GitHub PR only.

- [ ] Inspect the final diff and run all required CI checks.
- [ ] Open PR to `main` with news source and audio attribution notes.
- [ ] Merge only after green checks; verify `main` SHA and GitHub Pages deployment for that exact commit.