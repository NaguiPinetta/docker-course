# TASK-06 · Wave 4: Modules 9, 10 and 11

**Mode:** Claude (Opus) plans and reviews; three Sonnet writer agents draft one module each; an independent Opus
review reads the Sonnet work before the commit.
**Go-ahead:** the master session after the 06:00 UTC reset (5-hour 0%, weekly 76%): "start wave 4 … likely the
last wave this week: if weekly passes 80% mid-wave, finish and commit what's done, then stop."

## Scope
- Module 9 · Networking: 5 lessons, README with milestone, kit `network-map.md` (record section 9).
- Module 10 · Docker Compose: 6 lessons, README, kit `compose-standard.md` plus the ready file
  `course/kit/files/compose.yaml`.
- Module 11 · Developer experience: 5 lessons, README, kit `dev-setup.md` plus ready files
  `course/kit/files/compose.override.yaml` and `course/kit/files/.devcontainer/devcontainer.json`.
- 16 lessons in the shape of Lesson 6.4; a local check (`node practice/check.mjs N.M`, good and bad fixtures in
  `npm test`) and a browser card for every Try it.

## Rules for writers (TASK-05's rules, plus what the wave 3 review found)
- Own files only: module folder, keys, `app/src/lib/check/modules/mNN.js`, `practice/mNN-*.sh`,
  `practice/solutions/N.*`, their kit page and ready files, fixtures for their module. No edits to shared engine
  files (`lint.js`, `text.js`, `docker.js`, `index.js`, `check.mjs`), `practice/README.md` or other modules;
  engine wishes go in the report. The engine's card options are listed in `app/src/lib/check/README.md`
  ("Card options added in TASK-05"); use them.
- Docker names `dk-mNN-` (Compose project names too: `name: dk-m10-…` or `-p dk-m10-…`), label
  `course=docker` on every container, volume and network (in Compose: `labels:` on services, volumes and
  networks), host ports on 127.0.0.1 only (M9 4500–4509, M10 4510–4519, M11 4520–4529). Remove everything you
  start (`docker compose down -v` for your own projects). Never an unfiltered prune. No registry sign-in, no push,
  no `~/docker-practice` on this Mac (use the session scratchpad). Pulls only of public images a lesson needs,
  pinned, listed with sizes.
- **Every browser card must reject the mistake its lesson warns about.** List those answers in the card's
  `wrongs: [...]` (npm test runs them). Examples of what slipped last wave: `0.0.0.0` publishes, `:latest` tags,
  missing required instructions, values that differ from the prompt.
- **Hint step numbers must match the lesson's numbered steps.** Re-read each hint against its lesson.
- **Facts:** measure on this Mac (Docker Desktop 29.8.2, arm64) or mark as from the docs with a date. Say plainly
  where Docker Desktop differs from Linux (e.g. `--network host`, `host.docker.internal`). Size, time and count
  figures in prose must match the lesson's own tables.
- Length: sections 1–6 at most 1,400 words; video scripts 350–550 words (style guide).

## Done when
- 16 lessons, 3 READMEs, 3 kit pages with ready files; `cd app && npm test` and `npm run build` pass with
  Docker running.
- Independent Opus review, findings fixed; two check cards clicked in the preview.
- No course containers, volumes, networks or Compose projects left; publish guard passes; commit; REPORT-06.
