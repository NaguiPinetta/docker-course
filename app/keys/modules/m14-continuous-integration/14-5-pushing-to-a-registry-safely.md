# Key points · 14.5 Pushing to a registry safely

## What this lesson covers
at: when a pipeline may push
Push only on the default branch and version tags, sign in with the run's own token, never type a password, and practise on a local registry.

## The loading dock
at: Think of the loading dock of a warehouse
Anyone may bring a box to the inspection table; only boxes that passed go through the door, with a key for one shift.

## Rule 1: push only trusted code
at: Three rules decide who may use it from a pipeline
Pull requests are built and scanned, never pushed. One if: on the push job, and needs: build so the scan has passed.

## Rule 2: the run's own token
at: For GHCR, GitHub's documentation (read 2026-12-22) says to use
GITHUB_TOKEN is made for this run and expires when the job ends. The pushing job needs only packages: write: it checks out no code.

## Permissions on the job
at: Write `packages: write` on the **job that pushes**
The build job and pull request runs keep read-only access. The image name must be lower case.

## Rule 3: no written passwords
at: Not in the workflow, not in a command line
docker login -p leaves the password in history and logs. Use --password-stdin, or ${{ secrets.NAME }} in a workflow. Never echo it.

## Forks
at: GitHub's documentation (read 2026-12-22): secrets are not passed
A fork's pull request gets no secrets and a read-only GITHUB_TOKEN. Avoid pull_request_target for building pull request code.

## A registry on your computer
at: You can run the rules on your own computer
registry:3.1.5 on 127.0.0.1 needs no password. ci.sh mirrors the workflow: build, scan, tags, push only from main or a version tag.

## Why it matters
at: A bad image pushed once may be pulled before anyone notices.
A leaked long-lived token works from anywhere; the run's token dies with the job; small permissions limit surprises.

## On your service
at: Read; do not sign in or push from your laptop.
Check on which events your pipeline pushes, the job's permissions, and the credential in use.
