# Science News Narrator and Solar System 3D Lab

Date: 2026-12-17

## Intent
Make Astronomy Reading a useful, current science briefing rather than a stale text list with device-dependent system speech. Add a genuinely spatial solar-system learning scene to Astronomy Focus.

## Goals
- Replace the ten stale built-in news entries with three source-attributed science briefs dated 2026-12-05, 2026-12-10 and 2026-12-08, each linked to the primary institutional source.
- Use one fixed original Mandarin documentary-style male voice and one pre-generated issue digest MP3. The news workflow must never require the user to record audio or invoke browser speech synthesis.
- Provide a page-level audio player with native seeking, volume and playback plus accessible status; keep article text and citations available without audio.
- Add a lazy-loaded Three.js solar-system scene with eight selectable planets, orbit lines, simulated time, speed control, pause/resume, reset and exact planet readouts.
- Explain that radii and orbital distances are pedagogically compressed and are not to scale.
- Provide a usable 2D fallback when WebGL or the remote Three.js module is unavailable; respect reduced motion, mobile DPR and background-tab visibility.
- Preserve the astronomy question bank, contests, wrong-answer review, NASA source panel, science learning platform and local records.

## Non-goals
- Do not imitate or clone the identifiable voice of the Human & Nature presenter.
- Do not claim that an AI-generated narration track is a human recording.
- Do not require a microphone, user recording, browser TTS or additional paid service for news playback.
- Do not turn the solar-system scene into a decorative 3D wallpaper; every interactive control must map to an explicit learning action.
- Do not add a new package dependency; load the pinned Three.js module only after the user opens the experiment.

## Approaches
1. Continue using per-device speechSynthesis. Rejected: voice availability and quality differ by device, and the user explicitly asked for one consistent narrator.
2. Generate a single fixed issue digest once and embed its playback URL with the dated source cards. Selected: consistent sound, one generation operation, no user recording, and no per-story quota consumption.
3. Generate separate AI narration for every article on demand. Rejected for this iteration: unnecessary repeated quota use and inconsistent listening experience.
4. Build the solar system entirely as CSS/SVG. Rejected as the primary renderer because orbital depth, inclination, camera orientation and spatial selection are part of the learning task; retain 2D only as fallback.
5. Bundle Three.js into the repository. Rejected for this iteration: adds package weight and a versioned vendor tree. Use a pinned, lazy-loaded CDN module with a usable fallback.

## Product structure
- Astronomy Reading: the issue digest player appears at the top; dated article cards show category, summary, source institution, source date and original-source link. Each card offers full-text reading, not a separate synthetic clip.
- Narration controls: play/pause, seek, playback rate and volume; an explicit notice identifies the narrator as AI-generated. Audio is online in this iteration; text remains usable offline.
- Solar-system lab: an experiment card in Astronomy Focus launches one full-width 3D scene; the scene owns one WebGL renderer at a time. HTML owns controls, labels, explanations and accessible summaries.
- Selection: clicking/tapping a planet updates name, orbital radius in AU, orbital period in Earth days, and its classification.
- Simulation: a single simulation clock drives all orbital angles. Pause/resume, speed control and deterministic reset are provided. Drag rotates the camera; explicit zoom/reset buttons are available.

## Scientific model and visual encoding
- Use mean heliocentric orbital radii (AU) and sidereal orbital periods (Earth days) for the eight planets.
- Compute mean orbital angle as theta(t) = initialPhase + 2*pi*t/period; this is an educational circular-orbit approximation, not a high-precision ephemeris.
- Compress radial distances and planet radii independently for visibility; always show the scale disclaimer.
- Z/inclination and perspective support spatial understanding; orbit radius is not encoded as a true-to-scale distance.
- Do not add particles or decorative glows that imply measured flux or individual objects.

## Accessibility, privacy and resilience
- All controls have labels and keyboard focus; a text planet list remains available if WebGL fails.
- `prefers-reduced-motion` starts the simulation paused and uses explicit step/run control.
- Cap device pixel ratio to 1.5 on phones; pause the render loop when the stage is hidden or the document is backgrounded; dispose geometries/materials/renderer on close.
- If Three.js cannot load or WebGL is unavailable, render a 2D orbit map and retain the same planet selection/readout.
- News content remains embedded and readable offline. The generated audio player clearly indicates that audio playback requires a network connection.

## Validation
- Unit tests verify the three news records, source attribution, narration URL, and absence of recording/TTS controls in the news render.
- Unit tests verify planet periods/radii, deterministic orbital position, and the explicit scale disclaimer.
- Browser tests verify one-click news playback controls, article/source links, no recorder gate, and mobile layout.
- Browser tests verify 3D stage launch, all eight planet selections, simulation pause/speed/reset, reduced-motion behavior, cleanup, and 2D fallback.
- Run the complete repository suite, syntax checks, PWA checks, browser/domain regression, and Windows package/launch validation before merge.