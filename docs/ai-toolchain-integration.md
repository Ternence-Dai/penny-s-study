# AI toolchain integration contract

## Scope
Map the six tools to astronomy learning content while protecting answer-key correctness and scientific provenance.

- Python: deterministic astronomy calculations, question validation and learner analytics.
- Manim: equation, orbit and coordinate-system explainers derived from reviewed solutions.
- Three.js: optional interactive celestial-sphere and orbital visualizations.
- Blender: optimized, licensed celestial-body and instrument assets.
- Remotion: batch lesson and worked-solution videos from reviewed content.
- ComfyUI: optional decorative backgrounds only; never generate authoritative astronomical observations, star charts, answer keys or source evidence.

Separate verified curriculum/question content from generated suggestions. CI uses deterministic fixtures and tests scoring, units, timing and accessible captions. External rendering remains opt-in.

## Delivery gates
1. Scientific claims and answer keys require reviewed sources; generated visuals are explanatory, not evidence.
2. Use pinned dependencies, documented licenses and reproducible scene manifests.
3. Use synthetic or public-domain fixtures in CI; never use learner personal data in external generation services.
4. Keep media generation optional and independent from core learning/practice flows.
5. Do not schedule GitHub Actions rendering while repository/account Actions quota is constrained.
