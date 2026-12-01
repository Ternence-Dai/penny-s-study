# penny-s-study — Agent Instructions

## Mission
Maintain an evidence-based astronomy competition learning platform. Question correctness and provenance take priority over generated volume or decorative UI.

## Content and scoring integrity
- Read the question-bank schema, docs/DOMAIN_CORE.md, question evidence registers and grading validators before changing content or scoring.
- Every question, answer key and explanation must carry source/provenance and review status. Never silently mark generated or unreviewed content as verified.
- Preserve the six existing question-type scoring semantics, including typed multi-select equality, fill-in normalization and exact ordering.
- Timed practice, exams, attempt logs and spaced-review scheduling must remain deterministic and backward-compatible.
- Do not change scheduler behavior or FSRS revlog compatibility without dedicated migration and regression tests.
- Keep NASA/OpenStax/other source attributions accurate; do not invent citations or imply source endorsement.
- Preserve offline operation and local learner privacy. No learner performance or personal data should be sent to external models/services without explicit consent.

## Validation
- Run npm test, npm run check, npm run verify, question grading/evidence validators, PWA validation, browser tests and Windows portable packaging when affected.
- Test timer boundaries, randomization determinism, all question types, empty/partial attempts, review intervals, legacy records and archive recovery.
- Verify keyboard navigation, accessible answer choices and responsive phone/desktop layouts.

## Codex security
- Use synthetic learner fixtures; never include private learner records in prompts, logs or CI artifacts. Use least privilege; merge only after green checks and post-merge verification.