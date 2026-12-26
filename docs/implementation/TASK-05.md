# TASK-05 · Wave 3: Modules 6, 7 and 8

**Mode:** Claude (Opus) plans and reviews; three Sonnet writer agents draft one module each (owner rule:
"plan and design with opus, but do the leg work with sonnet"); an independent Opus review reads the Sonnet work
before the commit.
**Go-ahead:** the owner's "Yes, resume" (2026-12-18) and the master session's start after the 5-hour reset
(5-hour 3%, weekly 54%). Stop starting new waves if the weekly limit passes 80%.

## Scope
- Module 6 · Building images: 6 new lessons (6.1–6.3, 6.5–6.7; 6.4 exists), keys, checks; README exists.
  Kit: the Dockerfile standard exists; writers only link it.
- Module 7 · Image size and security: 6 lessons, README with milestone, kit `image-checklist.md`.
- Module 8 · Docker CLI and housekeeping: 5 lessons, README with milestone, kit `cli-card.md`.
- 17 lessons in the shape of Lesson 6.4; a local check (`node practice/check.mjs N.M`, good and bad fixtures in
  `npm test`) and a browser card for every Try it.

## Rules for writers
- Own files only: their module folder, keys, `app/src/lib/check/modules/mNN.js`, `practice/mNN-*.sh`,
  `practice/solutions/N.*`, their kit page, test fixtures for their module. No edits to shared engine files
  (`lint.js`, `text.js`, `docker.js`, `index.js`, `check.mjs`), `practice/README.md` or other modules; engine
  wishes go in the report.
- Docker names `dk-mNN-`, label `course=docker`, host ports on 127.0.0.1 only (M6 4470–4479, M7 4480–4489,
  M8 4490–4499). Remove everything they start. Never an unfiltered `prune`: every prune in lessons, scripts and
  fixtures carries `--filter label=course=docker`. No registry sign-in, no push, no `~/docker-practice`.
- Pulls only of public images a lesson needs, pinned, listed with sizes. Any `buildx` builder a writer creates
  is named `dk-m07-…` and removed.
- Facts about tools that a writer could not run (registry-only attestations, scanner databases) are dated and
  marked as from the docs.

## Done when
- 17 lessons, 2 new READMEs, 2 kit pages; `cd app && npm test` and `npm run build` pass with Docker running.
- Independent Opus review of the Sonnet work, findings fixed; check cards of at least two lessons clicked in the
  preview.
- No course containers, volumes, networks or builders left; publish guard passes; commit; REPORT-05.
