# REPORT-07 · Wave 5: Modules 12, 13, 14 and 15

**Status:** done, committed locally on `main`. Not pushed. All 87 lessons of the outline now exist. The review of
the video scripts of Modules 0 to 11 follows as TASK-08.

## What landed
- 20 lessons with keys: 12.1–12.5 (registries), 13.1–13.5 (security at runtime), 14.1–14.5 (CI), 15.1–15.5
  (deploying); four READMEs with milestones; kit pages `tagging-policy.md`, `runtime-baseline.md` (with
  `files/compose.security.yaml`), `ci-image-workflow.md` (with `files/.github/workflows/image.yml`) and
  `deploy-decision.md` (with `files/deploy/`: Kubernetes, Swarm and Nomad examples).
- A local check and browser cards for every Try it; practice scripts `m12-registry.sh`, `m13-harden.sh`, `m14-ci.sh`,
  `m15-deploy.sh`; solutions `12.*` to `15.*`; `practice/README.md` rows.
- Engine: `workflow` cards take `require`/`forbid`; a `final` option for rules on a Dockerfile's last stage; a
  disabled health check (`NONE`, `disable`) no longer counts as one.
- `.github/publish-guard.sh` synced from `university/guard/guard.sh`: systemd unit names no longer count as emails.
- All solution scripts now have the same file mode (14 older ones were executable; they are run with `bash`).

## How it was made
Opus: TASK-07, decisions, final checks. Sonnet: four writers and two fixers. Opus: an independent review, which
said "not ready to commit" and listed 25 items (8 must-fix). All were addressed. The main ones:
- the hardened database in the kit started once and failed on every restart (`DAC_READ_SEARCH` was missing); a new
  test starts, restarts and recreates it from the kit file, and fails without the fix;
- the CI workflow scanned one image and published a rebuilt one; the scanned image is now saved, loaded and pushed;
- 15.1's last step removed a container that was still running;
- Module 12 used the image names of another course (see the incident below);
- the 14.1 workflow card accepted every mistake its lesson warns about;
- wrong claims: one replica makes every update an outage; multi-platform images cannot be kept locally;
- the workflow published `latest` against the course's own tagging policy.

## Incident: another course's image tags overwritten
While prototyping, the Module 12 writer overwrote the tags `notes-api:0.1.0` and `notes-api:0.1.1` on the owner's Mac.
They belong to the practice of the production course. `0.1.0` is gone from Docker's image list and `0.1.1` was put
back on the wrong image (the labelled copy of that course's Lesson 6.4). The originals are intact on that course's
practice cluster nodes (one image, two tags) and can be rebuilt from its `practice/notes-api`. Nothing there was
changed; restoring the two tags waits for the owner's yes. Prevention: Module 12 now uses `dk-m12-notes-api`, and
the test scripts use names unique to each run.

## Evidence (Docker 29.8.2 Desktop, Compose 5.5.1, macOS arm64, Node 22)
- `cd app && npm test`, run alone: 514 pass, 0 fail, 0 skipped. `npm run build`: done. Publish guard: ok.
  The scattered failures in the writers' own runs came from several test runs sharing Docker: the suite passed
  510 of 510 alone before the fixes too.
- Database: old kit file, first start healthy, restart fails with "Permission denied"; fixed file, start, restart and
  recreate healthy.
- Scanned image is the pushed image: same image ID before saving and after loading, pushed to a local
  `registry:3.1.5` on 127.0.0.1.
- Action pins matched their version tags (`git ls-remote`, 2026-12-22). 215 links and anchors resolve.
- Preview: the 14.1 workflow card rejects its 14 wrong answers and the 15.1 Compose card its 13; both pass the
  right answer.
- Video scripts of these 20 lessons: rewritten after the review, 350 to 550 words each.
- No containers, volumes, networks or builders of the course left.
- Commit: gitleaks first blocked a hint with the made-up commit tag `sha-1234567` after the letters `api:`. A false
  alarm; the hint was reworded and the scan was not bypassed.

## Pulls on this Mac
`registry:3.1.5` (71 MB on disk), the amd64 variant of `python:3.15-slim-trixie` (about 54 MB).

## Known limits
- Not run for real: anything on GitHub runners (cache, metadata action, artifacts, GHCR), Kubernetes, Swarm, Nomad,
  rootless mode and user namespaces, other registries. These come from their docs, read 2026-12-22.
- Google and Azure registry details and GitHub's fork rules were not re-read by the reviewer.
- TASK-06 and TASK-07 first gave writers a script length of 330–420 words; the style guide says 350–550. Corrected in
  both files; Modules 9 to 11 are fixed in TASK-08.

## Next
TASK-08: every video script of Modules 0 to 11 checked against its final lesson, then a test of a clean copy.
