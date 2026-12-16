# Illustrated science lessons: research and implementation notes

Updated: 2026-12-16

## Design patterns adopted

- Oppia (Apache-2.0) treats learning as a sequence of interactive activities with learner responses and feedback. Penny keeps its local-first lesson flow and uses this pattern for concept checks rather than adding a passive content wall.
- PhET simulations demonstrate the value of changing parameters and observing outcomes. Penny implements original lightweight SVG diagrams and native local simulations; it does not copy PhET simulation code, images, branding or content.
- OpenStax course organization contributes the sequence of learning objectives, concept explanation, worked example, hands-on task and summary. Penny links to original chapters instead of reproducing protected text or textbook figures.
- NASA Exoplanet Archive, NASA Earthdata, OpenDSA, scikit-learn, DoITPoMS and MIT OpenCourseWare provide topic-specific source trails. Data records and source-specific licenses must be retained when future live datasets are imported.
- Our World in Data illustrates strong chart provenance and downloadable metadata. Its current Grapher code license is restrictive, so Penny does not copy or bundle that implementation.

## Asset and licensing policy

- The 16 diagrams in the science visual lesson module are original local SVG schematics written for this repository. They are conceptual teaching figures, not copied textbook artwork, screenshots or measured data.
- Each topic figure links to the corresponding source already recorded in the science topic evidence registry. The source link does not mark Penny authored lessons as expert-reviewed.
- OpenStax textbook content currently uses CC BY-NC-SA terms. Do not copy or adapt its prose, images or assessment items into a commercial product without checking the exact version and obtaining necessary permission.
- PhET simulations use CC BY-NC terms for regular HTML simulations; commercial or monetized use is not permitted under that license. Link to PhET rather than rebundling it.
- Individual Wikimedia Commons images have file-specific licenses and attribution requirements. No Commons image is bundled by this feature.
- External live data must be clearly separated from explanatory schematics and preserve source, retrieval time, units, data definition, license and citation metadata.

## Visual coverage

| Topic | Figure |
|---|---|
| Functions | Position-time slope and units |
| Statistics | Population-to-sample and interval estimate |
| Mechanics | Projectile path and velocity components |
| Energy | System boundary, heat, work and internal energy |
| Reactions | Balanced molecular equation and atom counts |
| Electrochemistry | Zinc-copper galvanic cell, electron and ion paths |
| Cell biology | DNA transcription and mRNA translation |
| Ecosystems | Energy pyramid with illustrative values |
| Algorithms | Two-step binary search on a sorted array |
| Machine learning | Train/validation/test separation and leakage boundary |
| Climate | Shortwave/longwave energy balance |
| Remote sensing | Satellite scan, pixel grid and spectral features |
| Materials | Qualitative stress-strain curve |
| Systems and controls | Feedback loop and first-order step response |
| Solar system | Elliptical orbit, focus and orbital speed |
| Stars | Hertzsprung-Russell diagram |

All figures require subject-matter review before they can be labelled verified or certified.
