# Rebuild plan — Penny Science Lab 全方位科学知识学习平台

## Product intent

Build a cross-disciplinary scientific learning environment where learners move from questions and concepts to active recall, experiments, data analysis, research evidence, and reproducible projects. Preserve the existing astronomy competition system as a first-class domain rather than discarding its question bank, grading rules, review ledger, simulator, or offline capability.

## Target capabilities

1. Cross-disciplinary knowledge graph spanning mathematics, physics, chemistry, life sciences, computing and AI, earth and environmental science, engineering and materials, and astronomy
2. Versioned, source-backed learning content with difficulty, prerequisites, units, and review status
3. Interactive practice, worked explanations, active recall, and adaptive spaced review
4. Open research discovery and provenance-aware scientific datasets
5. Reproducible experiments using simulations, code notebooks, and real-world data
6. Learner progress, evidence-based mastery diagnosis, accessible teacher workflows, and privacy-safe synchronization

## Non-negotiable correctness and safety gates

Questions and answer keys require provenance and review status. Separate verified content from generated suggestions; test scoring, timing, randomization, and accessibility.

## Delivery sequence

1. Inventory current behavior, assets, data formats, and dependencies.
2. Define domain model, API contracts, permissions, and migration/import strategy.
3. Implement the smallest end-to-end vertical slice with typed interfaces.
4. Add unit, integration, and browser-level tests for critical workflows.
5. Add CI, security/dependency scanning, and reproducible build instructions.
6. Validate with reference datasets and document known limitations.
7. Review deployment, backup, recovery, and release process before production use.

## Open-source adoption policy

For each dependency or reference project, record its repository URL, license, maintenance activity, security posture, exact component being reused or adapted, and attribution obligations. Prefer stable standards and small interoperable components over copying whole applications.

## Status

- [ ] Existing repository and data audit complete
- [ ] Domain model and architecture approved
- [x] Six-type question grading and shared practice/exam mastery statistics
- [x] Recovery-safe wrong-question ledger with due-dated spaced review
- [x] Three-consecutive-correct retirement from the active wrong book
- [ ] Source-backed review of every answer and explanation
- [ ] Timed-exam, teacher and browser accessibility workflows
- [ ] Deployment and backup procedure verified
- [ ] Release candidate reviewed
