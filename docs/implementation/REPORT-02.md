# REPORT-02 · Wave 1: Modules 0, 1 and 2

**Status:** done, committed locally on `main`. Not pushed.

## What landed
- 17 lessons with keys files, 3 module READMEs with milestones, 3 kit pages (`setup-checklist.md`,
  `service-profile.md`, `debug-card.md`), checks for every Try it:
  - **local** (`node practice/check.mjs N.M`): 0.4, 0.5, 0.6, 1.1–1.6, 2.1–2.5 (14), each with good and bad
    fixtures run against real Docker in `npm test`;
  - **browser** cards in all 17 lessons (`classify`, `dockerCommand`, `dockerRun`, `shellScript`, `dockerfile`).
- Practice scripts `m00-first-run.sh`, `m01-{shell,entrypoint,packages,users,runtime,profile}.sh`, `m02-hood.sh`;
  solutions under `practice/solutions/`. `practice/README.md` table updated.
- Engine additions (Claude, before the writers started): `collect()` steps `files`, `probe` (read-only commands
  only, enforced), `runs` (one-shot `--rm --network none`); validators `classify`, `dockerCommand`,
  `shellScript`; unit tests. After review: `dockerCommand` no longer counts option values as command words;
  the `docker.js` header documents all steps; the style guide says `npm test` (Node 22 rejects
  `node --test test/`).

## How it was made
Three writer agents, one module each, with no shared files. All three hit the 5-hour usage limit partway
through and were resumed after the reset. Claude reviewed lessons 1.2 and 2.3 in full and re-ran one claim
(below), clicked the check cards of 0.1 and 1.2 in the preview, and ran the suite.

## Evidence (Docker 29.8.2 Desktop, macOS arm64, Node 22)
- `cd app && npm test` → 112 pass, 0 fail, 0 skipped (all local fixtures against real Docker).
- `npm run build` → done. Preview: 0.1 card flags each wrongly sorted item; 1.2 card fails the prefilled script
  with the `set -e` and `exec "$@"` hints.
- Writers' `check.mjs` runs: every local check fails on the starting state and passes after the steps
  (for example 1.2: 2/5 → 5/5; 2.3: 1/3 → 3/3; 0.6: 3/4 with a broken CMD → 4/4).
- Lesson 1.2 says `docker stop` kills a shell-as-PID-1 container after "about 3 seconds". Docker documents
  10 seconds; Claude re-ran it (`alpine:3.22`, `sh -c 'sleep 100'`): `real 3.11`, exit 137, no stop timeout in
  `~/.docker/daemon.json`. The lesson keeps its hedged wording ("the grace period is a setting").
- No course container left running; `bash .github/publish-guard.sh tree` → ok.
- Section word counts 1,162–1,470; 1.2, 1.3 and 1.4 run up to 70 words over the 1,400 guide, mostly commands.

## Pulls on this Mac (all public, anonymous; lock row 31's known gap)
`hello-world:latest` (about 23 kB), `fedora:45` (about 293 MB), `alpine:3.22` (about 13 MB). Inside throwaway
containers, Lesson 1.3 downloaded packages with apt, apk and dnf.

## Deviations and known limits
- **Lesson 1.3's local check builds with the network on**, because the build installs `sqlite3` with apt-get.
  It is the only exception to the checker's offline builds; `practice/README.md` says so.
- **0.1–0.3 check cards follow the Try it card** (their Try its say "Use the Check it card after this one").
- **0.4 and 0.5 are checked in 0.6**, because the checker arrives with the course download in 0.6.
- **hello-world is used without a tag in 0.4** (it only has `latest`); the lesson says why and points to 4.2.
- **Not run for real:** installing Docker Desktop; the Linux Engine install in 0.5 (apt steps, `systemctl`,
  `usermod`, rootless; shown and marked as such, apt lines checked against Docker's install page); `git clone`
  of the course (repo not public yet); interactive `-it` prompts were run piped (`-i`); the curl message
  `(52) Empty reply from server` in 1.4 is curl's standard text, not copied from a run; the debug card's
  commands except `docker stats --no-stream`.
- Writers ran with `dk-mNN-` names and 44xx ports; lessons show learner names, so names in shown output were
  swapped.

## Engine wishes, not done
- Allow `docker diff` and `docker top` of the checker's own run container (1.6 could compare the profile with
  what the service wrote).
- A shared parser for "- Label: value" answer files (m01.js has its own).
- A strict mode for the Dockerfile apt rule (errors instead of warnings).
- `runs` that can use values from the learner's saved files.

## Left on this Mac
24 images labelled `course=docker` (checker, test and lesson images; they share most layers). No containers.
Nothing was deleted except containers the writers started.

## Next
TASK-03: Modules 3, 4 and 5.
