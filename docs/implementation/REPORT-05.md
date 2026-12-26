# REPORT-05 · Wave 3: Modules 6, 7 and 8

**Status:** done, committed locally on `main`. Not pushed.

## What landed
- 17 lessons with keys: 6.1–6.3 and 6.5–6.7 (6.4 existed), 7.1–7.6, 8.1–8.5; READMEs with milestones for
  Modules 7 and 8; kit pages `image-checklist.md` and `cli-card.md`, plus `course/kit/files/cleanup.sh` (previews
  by default, refuses to run without a label filter, never prunes images with `-a`, removes volumes only with
  `--volumes`).
- A local check and a browser card for every Try it; practice scripts `m06-*.sh`, `m07-*.sh`, `m08-cli.sh`;
  solutions `6.*`, `7.*`, `8.*`; `practice/README.md` rows and an offline note (7.4–7.6 need the network for
  Trivy, its database and `pip`; the checks stay offline).
- Engine: card options to reject the mistake a lesson warns about (dockerfile `require`, `forbid`, `userNumeric`,
  `healthcheck`; dockerRun `ref`; dockerCommand `match`, `forbid`) and `wrongs` lists that `npm test` runs.
  Documented in the check README.

## How it was made (owner rule: Opus plans and reviews, Sonnet does the leg work)
- Opus: TASK-05, the writer briefs, the practice README, the final checks.
- Sonnet: three writers (one per module, about 217k, 285k and 243k tokens) and one fixer (about 195k).
- Opus: an independent review (about 220k tokens) that had not seen the writers' reports. It found no safety
  problems: every prune filtered, no `-a`, ports on 127.0.0.1, no sign-in or push, fake secrets built at run time,
  gitleaks clean. It found 11 issues, all fixed:
  - cards in 6.1, 6.7, 7.2, 7.3, 7.5, 7.6 and 8.4 accepted the lesson's own warned-against mistake (unpinned
    scanner, Docker socket mount, `0.0.0.0` publish, provenance `min`, no `CMD`, name instead of UID, slow health
    interval);
  - the 6.6 milestone "stops well under ten seconds" passed a killed service (exit 137 after about 3 s on this
    Docker Desktop), so it now asks for exit code 0 and the steps use `docker stop -t 10`;
  - wrong hint step numbers in 7.2–7.5;
  - 7.3's `.dockerignore` contradicted 6.3 (now `**/.env`, `**/*.pem`);
  - 7.5 claimed most base findings go away on a newer base, against its own report;
  - 6.7 missed `--start-interval`;
  - 7.4 showed a tag no lesson pulls;
  - the label inheritance trap for team cleanup labels (now in `cli-card.md` and `cleanup.sh`);
  - size figures that made the image look smaller than its base;
  - the claim that Compose checks for a numeric UID (it's Kubernetes `runAsNonRoot`);
  - 7.6's wording on what signing proves.
- How the rule went: Sonnet writers used about as many tokens as Opus writers in wave 2, at a lower price. Their
  drafts passed their own tests but needed the Opus review for card strength and cross-lesson consistency; it was
  worth it.

## Evidence (Docker 29.8.2 Desktop, macOS arm64, Node 22)
- `cd app && npm test`: 290 pass, 0 fail, 0 skipped. `npm run build`: done. Publish guard: ok.
- Writers' `check.mjs` runs from start to finished steps: 6.1 2/6→6/6, 6.2 2/6→6/6, 6.3 2/6→6/6, 6.5 4/7→7/7,
  6.6 2/6→6/6, 6.7 1/6→6/6, 7.1 3/4→4/4, 7.2 3/7→7/7, 7.3 2/8→8/8, 7.4 3/7→7/7, 7.5 0/5→5/5,
  7.6 0/5→5/5, 8.1 0/6→6/6, 8.2 0/5→5/5, 8.3 0/7→7/7, 8.4 0/6→6/6, 8.5 0/7→7/7. Every bad fixture fails
  at least one check. The reviewer reran all 37 local checks with Docker: pass.
- Preview (Opus): the 8.4 card says "Not yet" to `-p 0.0.0.0:8080:8080` and passes the right command; the 7.5
  card rejects `aquasec/trivy:latest` and a Docker socket mount, and passes the pinned command.
- No containers, volumes, networks or buildx builders labelled or named for the course are left.

## Pulls on this Mac
`python:3.15-alpine3.25` (85.6 MB on disk), `aquasec/trivy:0.77.0` (259 MB), Trivy's database (about 149 MiB,
in a volume since removed). BuildKit's SBOM scanner image was already cached.

## Known limits
- Four lessons are still above the 1,400-word guide: 8.5 1,478, 7.5 1,485, 7.6 1,492, 7.1 1,466.
- Not run for real: registry attestations, signing, Docker Scout sign-in features, `pip --require-hashes`,
  distroless images, port 80 as non-root on Linux, unfiltered prunes (from `--help` and the docs), the classic
  image store's dangling behaviour. Marked as from the docs.
- One early 8.5 run produced no dangling image and was not reproduced in two reruns; watch for flakiness.
- Engine wishes, not done: Dockerfile stage and `COPY --from` checks; a build-context size probe; `READ_ONLY`
  probes for `container ls` with filters; probes built from the learner's files.

## Left on this Mac
The two pulls above and the `dk-check-test:*` images from `npm test`, all labelled `course=docker`.

## Next
Wave 4: Modules 9, 10 and 11, if the weekly limit is under 80%.
