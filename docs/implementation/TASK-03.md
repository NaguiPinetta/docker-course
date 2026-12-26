# TASK-03 · Wave 2: Modules 3, 4 and 5

**Mode:** Claude coordinates; three writer agents draft one module each; Claude reviews, tests and commits.
**Go-ahead:** the owner's "Yes, resume" (2026-12-18); waves continue on their own per the master session's
pacing rules (stop if the weekly limit passes 80%, wait if the 5-hour window passes 85%).

## Scope
- Module 3 · Running containers (6 lessons; kit: run recipe → `docs/run.md`), Module 4 · Using third-party
  images (5; kit: image vetting checklist), Module 5 · Data persistence (5; kit: data plan). 16 lessons in the
  shape of Lesson 6.4, keys files, module READMEs with milestones, kit pages, checks for every Try it.
- Same writer rules as TASK-02: own files only, no shared edits; Docker names `dk-mNN-`, label
  `course=docker`, host ports on 127.0.0.1 only (M3 4440–4449, M4 4450–4459, M5 4460–4469); pulls only of
  official public images a lesson needs, listed with sizes; no registry sign-in, no push; no `~/docker-practice`.
- Containers that fixtures or lessons leave running (databases in Module 4, volumes in Module 5) are removed by
  the writer; named volumes the writer creates are prefixed `dk-mNN-` and removed by the writer.

## Done when
- 16 lessons, 3 module READMEs, 3 kit pages; `cd app && npm test` and `npm run build` pass.
- One lesson per module reviewed in full by Claude; check cards of at least two lessons clicked in the preview.
- No course containers or `dk-m0[345]-` volumes left; publish guard passes; commit; REPORT-03.
