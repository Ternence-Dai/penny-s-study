# Penny Science Lab Unified Workspace Design

Date: 2026-12-17

## Intent
Unify the science-learning hub and the legacy astronomy classroom as one product. The current implementation inserts a separate Science tab beside six legacy astronomy routes; the two workspaces compete for primary navigation and astronomy is the default landing route.

## Goals
- Make Science Exploration the default workspace and present all eight disciplines, including astronomy, at the same product level.
- Reduce global navigation to three primary destinations: Science Exploration, Astronomy Focus, and Learning Archive.
- Preserve every astronomy workflow, but group its six routes as contextual navigation inside Astronomy Focus.
- Keep desktop and mobile navigation coherent; mobile exposes the same contextual routes without crowding the bottom bar.
- Add section-level narration controls that only play user-recorded or rights-confirmed human recordings. Do not fall back to browser speech synthesis or generated voices.
- Store recordings locally in IndexedDB, preserve attribution and rights confirmation, and clearly show when no real recording exists.

## Non-goals
- Do not remove or rewrite the existing astronomy question bank, grading, contest simulation, knowledge map, wrong-answer review, local knowledge assistant, or news/observation content.
- Do not label existing operating-system/browser TTS voices as human recordings.
- Do not fabricate narrated audio or silently use third-party audio without permission.
- Do not add paid hosted services or new runtime dependencies.

## Approaches
1. Keep two workspaces as peer tabs and only restyle them. Rejected: this preserves the underlying information-architecture split.
2. Replace the legacy astronomy system wholesale. Rejected: risks losing validated question-bank, contest, review, and local-data workflows.
3. Use one global shell with three primary destinations and a nested astronomy route group, while retaining existing route/render functions. Selected: lowest migration risk and best preservation of existing functionality.

## Structure
- Primary navigation: Science Exploration (science), Astronomy Focus (home), Learning Archive (profile).
- Astronomy contextual navigation: Knowledge Map (learn), Topic Practice (practice), Contest Simulation (exam), Wrong-answer Review (wrong), Knowledge Assistant (ai), Astronomy Reading & Observation (news).
- Science Exploration retains its own domain navigation (eight subjects, visual lessons, labs, research and portfolio).
- The science hub is the initial route. Astronomy is one science domain in the science curriculum and also retains a dedicated contest/observation workspace.

## Human narration
- Each lesson section exposes an audio recorder and an audio-file upload control.
- The user must identify the speaker and affirm recording/use rights before saving.
- Microphone recordings and uploads are stored in IndexedDB per topic and section.
- Playback controls only load saved audio blobs. No speechSynthesis fallback is allowed for lesson narration.
- Missing audio is presented as 真人讲解尚未录制; availability is not implied.

## Accessibility, privacy and offline behavior
- Keyboard-accessible buttons, labelled file inputs, status announcements, and visible recording state.
- Microphone access is requested only after an explicit user action.
- Audio files remain in the current browser profile and are not uploaded to a server.
- The service worker precaches the new interface and audio module assets; IndexedDB data itself remains local.

## Validation
- Unit tests for route grouping, human-audio metadata/renderer, and script syntax.
- Existing full suite and science browser regressions.
- PWA validator must prove all new assets are in the offline shell.
- Browser smoke checks verify the new default route, three primary destinations, all six nested astronomy routes, and section-level narration controls.