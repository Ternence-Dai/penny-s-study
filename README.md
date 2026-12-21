# Penny Science Lab — Scientific Knowledge Learning Platform

> 全方位科学知识学习平台（保留星赛通天文竞赛学习能力）

A cross-disciplinary scientific learning environment combining a knowledge atlas, structured concept pathways, evidence-aware research discovery, open datasets, interactive learning resources, and measurable learner progress. Astronomy competition preparation remains a first-class learning domain.

## Product modules

- Eight-domain science atlas and a prerequisite-aware graph with typed cross-disciplinary and engineering-application relationships
- 24 structured learning topics with three-part lessons, worked examples, practical activities, original visual explanations, and local progress records
- 96 formative questions across recall, understanding, application, and analysis; all course content remains visibly pending subject review until genuinely verified
- 24 topic evidence records, 24 guided visual lessons, 24 local dynamic teaching models, and a 25-edge prerequisite/cross-disciplinary/application graph
- Shared live review scheduling through the repository's existing domain module, with FSRS-6 shadow estimates clearly separated from live scheduling
- OpenAlex research discovery and a scientific data lab with PubChem compound-property and GBIF occurrence queries, six-hour local caches, safe text rendering, and CSV export; NASA Exoplanet Archive TAP queries open through the official endpoint because a static site cannot assume cross-origin response access
- 13 open-education, Notebook, research, simulation, and scientific-data resource entry points
- Versioned local experiment notebook for questions, hypotheses, variables, methods, observations, conclusions, uncertainty, and JSON export
- Preserved astronomy competition workflows: sourced question bank, six-type grading, timed exams, wrong-answer review, and astronomy exploration

## Engineering principles

Questions and answer keys require provenance and review status. Separate verified content from generated suggestions; test scoring, timing, randomization, and accessibility.

- Modular, typed, documented code; no monolithic application entry point.
- Reproducible setup, deterministic tests, and automated quality checks.
- Secure configuration: secrets belong in environment variables or managed secret stores, never in source control.
- Accessible, responsive interface with clear loading, empty, error, and offline states.
- Open-source components are evaluated for maintenance, license compatibility, security, and fit before adoption.

## Delivery status

The modernization is staged through reviewed branches and PRs; do not treat an unmerged branch as a production release. The verified grading slice has one pure rules engine for single-choice, true/false, image-choice, multi-select, fill-in, and ordering questions. Multi-select uses typed multiset equality; fill-in normalization accepts equivalent ASCII and prime-symbol arcminute/arcsecond notation; ordering requires an exact sequence. Question-bank structure, selected content corrections, blank-attempt statistics, and storage recovery have automated checks. Practice sessions and timed exams now share the same spaced-review scheduler: wrong answers become due after one day, correct reviews extend the interval, overdue questions are prioritized in the wrong-book retry flow, and three consecutive correct reviews retire an item from the active wrong list while cumulative mastery statistics remain. Legacy wrong-book rows without schedule metadata remain readable and are treated as due for review. Every answer outcome is also appended to the on-device attempt log with FSRS review-log fields (quality, rating, and pre-answer card state); the log can be exported as an FSRS revlog CSV from the profile page for future offline scheduler evaluation, while the scheduling rules themselves remain unchanged and pre-existing log entries without those fields stay valid. The astronomy V3 interface remains a dedicated competition-learning workspace with a wide desktop layout and focused phone layout. The new Penny Science Lab workspace adds a separate cross-disciplinary science experience rather than replacing the astronomy workflows. Science-topic self-recall reuses the repository's existing live interval scheduler; FSRS-6 is calculated only as a shadow estimate and does not alter the live due date. Review history and experiment records stay on the current device unless a future reviewed sync design is implemented. The astronomy simulator remains visually distinct, and the six-type scoring rules are unchanged. The offline formula tutor is rule-based and does not call a live LLM. Domain, storage-recovery, question-bank and application integration checks cover this workflow.

Remaining delivery work includes source-backed review of the full astronomy question bank and answer explanations, broader timed-exam and teacher workflows, accessibility/browser testing, and a reviewed content-update process. Do not treat generated or unreviewed content as a verified answer key.

See [the rebuild plan](docs/REBUILD_PLAN.md), [science platform architecture and open-source reuse policy](docs/SCIENCE_PLATFORM_ARCHITECTURE.md), and [domain rules, units and validation boundaries](docs/DOMAIN_CORE.md).


## 开源项目深度对标

本项目采用的上游参考、架构借鉴、实现边界与后续验收要求见 [docs/OPEN_SOURCE_BENCHMARKS.md](docs/OPEN_SOURCE_BENCHMARKS.md)。

## 开发者信息

- **开发者：** 戴煜
- **联系方式：** [ternence.dai@outlook.com](mailto:ternence.dai@outlook.com)
