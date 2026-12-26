# REPORT-03 · Wave 2: Modules 3, 4 and 5

**Status:** done, committed locally on `main`. Not pushed.

## What landed
- 16 lessons with keys files, 3 module READMEs with milestones, kit pages `run-recipe.md` (with the ready file
  `course/kit/files/docs/run.md`), `image-vetting.md` and `data-plan.md`.
- Checks for every Try it: 16 local checks (`node practice/check.mjs N.M`, good and bad fixtures run against
  real Docker in `npm test`) and one browser card per lesson.
- Practice scripts `m03-run.sh` (one folder whose `run.sh` grows into the documented run command),
  `m04-images.sh`, `m05-data.sh`; solutions under `practice/solutions/3.*`, `4.*`, `5.*`.
  `practice/README.md` table updated.
- Engine, after review: `dockerCommand` takes `values` (an option's value must match), used by the 3.6 card;
  in the preview it had accepted `--pids-limit 100` for a prompt asking for 64. Test added.
- `.publish-allow`: `practice/solutions/3.2/notes.env` (PORT and DATA_DIR only, no secrets), which the guard
  blocks by file type.

## How it was made
Three Opus writer agents (this wave started before the owner's "Sonnet for leg work" rule; it applies from
wave 3). All three hit the 5-hour limit and were resumed after the reset. During the pause Docker Desktop was
down and the session scratchpad was cleared (most likely a restart); the writers did not start Docker
themselves. The Module 4 and 5 writers' last `npm test` ran without Docker, so Claude ran the full suite after
Docker was back.

## Evidence (Docker 29.8.2 Desktop, macOS arm64, Node 22)
- `cd app && npm test` with Docker running: 199 pass, 0 fail, 0 skipped. `npm run build`: done.
- Writers' `check.mjs` runs, starting state → after the steps: 3.1 3/6→6/6, 3.2 1/5→5/5, 3.3 0/2→2/2,
  3.4 0/4→4/4, 3.5 1/4→4/4, 3.6 1/5→5/5, 4.1 1/4→4/4, 4.2 0/3→3/3, 4.3 0/4→4/4 (a real PostgreSQL on
  127.0.0.1:4450, container replaced, row survived), 4.4 0/3→3/3, 4.5 0/3→3/3, 5.1–5.5 0→full; every bad
  fixture fails at least one check.
- Claude's review: read 4.3's Try it in full and spot-checked facts in 3.5 (restart policies), 5.4 (tmpfs
  ownership and `uid=`/`gid=` options) and 4.3 (`/var/lib/postgresql` as the volume path for current
  PostgreSQL images). Clicked the 3.6 card in the preview: a limit after the image name fails, the right
  command passes, and after the fix a wrong value fails.
- No course containers or volumes left (`docker ps -a` and `docker volume ls` with `label=course=docker`
  are empty). Publish guard: ok.
- Section word counts 1,056–1,371.

## Pulls on this Mac
`postgres:19-trixie` (about 752 MB on disk; today the same digest as `19` and `latest`), `bash:5.3`
(about 27 MB). Pulling by digest in 4.2 added a digest-only name for the same postgres image.

## Measured facts now in lessons
- `docker stop` of a process that ignores SIGTERM: 3.09 s on this Docker Desktop (`-t 10` gives 10.1 s);
  lessons call the grace period a setting.
- Logging driver on this Mac is `local`; 3.4 does not claim a default.
- `docker update --memory` above the current swap total is refused; 3.6 updates `--memory-swap` with it.
- A tmpfs is root-owned with the folder's mode; `-v` with a missing host path creates it, `--mount` refuses;
  a stopped container blocks `docker volume rm`; 3,000 small files took about 1.8 s in a bind mount and about
  0.3 s in a volume on this Mac.

## Known limits
- Module 4's lessons have learners use `dk-m04-` names and ports 4450 (the writer's hygiene prefix), while
  Module 3 uses learner names such as `notes-web`. Harmless; worth aligning in a later pass.
- Not run for real: `-p` without `127.0.0.1`; `always` vs `unless-stopped` across a Docker daemon restart
  (from the docs); interactive sessions ran through a pseudo-terminal or a pipe; the Linux bind-mount
  permission failure and the root-owned files from tools without `--user` (Docker Desktop maps ownership;
  the lessons say the problem shows on Linux and CI); Docker Desktop's volume export (one dated sentence).
- Engine wishes, not done: export the run-option parser (m03.js has its own); `dockerRun` options
  `--memory-reservation`, `--cpuset-cpus` and `-m`/`--memory` as one; a "before the image" mode for `has`;
  `--env-file` from the practice folder in the `run` step; host IP and mount target checks in `dockerRun`;
  `buildx imagetools inspect` as a probe; probes and runs that use names from the learner's files.

## Left on this Mac
37 images labelled `course=docker` (lesson, checker and test images, sharing most layers), the two pulls
above. No containers, no volumes.

## Next
Template changes 1–3 (TASK-04), then TASK-05: Modules 6, 7 and 8 with Sonnet writers.
