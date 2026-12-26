# REPORT-06 · Wave 4: Modules 9, 10 and 11

**Status:** done, committed locally on `main`. Not pushed.

## What landed
- 16 lessons with keys: 9.1–9.5 (networking), 10.1–10.6 (Docker Compose), 11.1–11.5 (developer experience);
  three READMEs with milestones; kit pages `network-map.md`, `compose-standard.md` (with the ready
  `files/compose.yaml`, `files/notes.env`, `files/db.env.example`) and `dev-setup.md` (with
  `files/compose.override.yaml` and `files/.devcontainer/devcontainer.json`).
- A local check and a browser card for every Try it, with `wrongs` lists of the mistakes each lesson warns about;
  practice scripts `m09-net.sh`, `m09-debug.sh`, `m10-compose.sh`, `m11-devloop.sh`; solutions `9.*`, `10.*`,
  `11.*`; `practice/README.md` rows and a network note for the 11.x `debugpy` install.
- Engine: `compose` card args `loopbackPorts`, `pinned`, `labels`, `require`/`forbid`; `healthy` now needs
  `service_healthy` and a health check on the dependency; a secret-named variable with a default value is an error;
  `dockerCommand` `envPrefix` (for `COMPOSE_PROFILES=… docker compose …`); `alsoOk` lists of extra right answers
  that `npm test` runs. Documented under "Card options" in the check README.
- `.publish-allow`: `course/kit/files/notes.env` (PORT and DATA_DIR only), which the guard blocks by file type.

## How it was made
- Opus: TASK-06 (carrying the wave 3 review's lessons into the brief), practice README, final checks.
- Sonnet: three writers (about 241k, 286k and 273k tokens) and one fixer (about 192k).
- Opus: an independent review (about 202k tokens). No port open beyond 127.0.0.1, no prune, login, push or real
  secret. It found 12 issues, all fixed:
  - Compose cards in 10.1–10.4 and 11.1 accepted open ports, `:latest`, missing labels, a missing `env_file`,
    a secret-looking default in `${…:-…}`, and a 10.4 file with no `depends_on` or health check at all (engine gap,
    fixed with the args above);
  - "you cannot label the default network" was wrong (verified with Compose 5.5.1);
  - the 10.5 card passed `docker compose up -d --profile tools`, which Compose rejects;
  - Module 11 fixtures ran `down -v --rmi all` on the learner's own project name (now a per-run project);
  - the ready dev container's user had no home directory (now created in the dev stage);
  - the 10.4 check did not catch an unescaped `${POSTGRES_USER}` (now requires `$$`);
  - right answers rejected (`--publish`, `exec api bash`, `COMPOSE_PROFILES=tools`);
  - `docker compose ls` shows running projects only; first-person lines; leftover images in 11.2–11.3; a
    "six files" count that was five; curls right after start with no wait; practice names in kit files.
- Claude also removed one test container (`dk-check-test-0.6-good-…`, labelled `course=docker`) leaked by an
  earlier test run, reset 15 earlier `try.sh` files that a writer had made executable, and stopped one stuck
  heredoc shell left by the fixer before it ran.
- The rule worked as in wave 3: Sonnet drafts pass their own tests; the Opus review is where card strength and
  cross-lesson facts get fixed. Carrying the last review's findings into the brief helped: no hint step numbers
  were wrong and no plain `0.0.0.0` publish slipped through this time.

## Evidence (Docker 29.8.2 Desktop, Compose 5.5.1, macOS arm64, Node 22)
- `cd app && npm test`: 386 pass, 0 fail, 0 skipped (check.test.js ran: 128 local-check subtests, 32 for
  9.x–11.x). `npm run build`: done. Publish guard: ok.
- Writers' `check.mjs` runs, start → finished steps: 9.1 0/6→6/6, 9.2 0/8→8/8, 9.3 0/8→8/8, 9.4 0/5→5/5,
  9.5 1/8→8/8; 10.x good fixtures pass all checks, bad ones fail 3–9; 11.1 0/8→8/8, 11.2 2/7→7/7,
  11.3 2/7→7/7, 11.4 0/10→10/10, 11.5 0/3→3/3.
- Preview (Opus): the 10.5 card rejects `--profile` after `up` and passes both `--profile tools up -d` and
  `COMPOSE_PROFILES=tools`; the 10.4 Compose card, with health checks and `depends_on` removed, gives three
  specific reasons; the 10.4 command card asks for `--wait`.
- No containers, volumes or networks labelled `course=docker` and no `dk-m1*` images left.

- Commit: gitleaks blocked the first attempt on a made-up `tok-live-…` value in an 11.1 wrong-answer case.
  Not a real secret; the value is now built at run time (`FAKE_TOKEN` in `m11.js`). The scan was not bypassed;
  `check.test.js` reran clean (222 pass) after the change.

## Pulls on this Mac
None. Lessons 11.1–11.4 install `debugpy` 1.8.23 (about 3 MB) with `pip` in the dev stage.

## Known limits
- Not run for real: Linux-only behaviour (`host-gateway` address, firewall rules, host networking, `connection
  reset`), Docker Desktop's optional host networking, the Dev Containers CLI and an editor (keys from
  containers.dev, read 2026-12-19), the Compose-based dev container form, an unsafe `"4521:5678"` publish (shown
  with `docker compose config` only).
- Module 11 fixtures still use fixed host ports 4520–4525, so a test run can clash with a learner's running
  Module 11 project on the same machine (no data at risk).
- The practice 11.4 solution keeps `/workspaces/devloop` because its check expects it; the kit file is generic.
- Engine wishes: `compose` checks for `develop.watch` and `pids_limit`; Compose commands as read-only probes; a
  `dockerCommand` "must contain" option.

## Next
Wave 5: Modules 12–14, when the master session gives the go (weekly limit close to 80%).
