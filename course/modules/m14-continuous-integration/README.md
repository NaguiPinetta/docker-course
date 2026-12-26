# Module 14 · Continuous integration

A container image should be built, checked and published by a machine that starts clean every time, not by whoever remembers the commands. This module turns the build of your service into a workflow: build on every pull request, reuse the cache, stop on known flaws, name the image from Git, and push only when it is safe.

| | Page | Time |
|---|---|---|
| 14.1 | [Building images in CI](14-1-building-images-in-ci.md) | 20 min |
| 14.2 | [Build cache in CI](14-2-build-cache-in-ci.md) | 15 min |
| 14.3 | [Scanning as a gate](14-3-scanning-as-a-gate.md) | 20 min |
| 14.4 | [Tags from Git](14-4-tags-from-git.md) | 20 min |
| 14.5 | [Pushing to a registry safely](14-5-pushing-to-a-registry-safely.md) | 25 min |

**By the end of this module** you can write a workflow that builds your image on every pull request on a clean machine; pin its actions to commit SHAs and give its token only the permissions it needs; export and import the build cache; make a scan fail the build on findings you have agreed to block; derive image tags and labels from Git; and push only from the default branch and version tags, signing in with the run's own token and never with a typed password. What is pushed is the very image that was scanned, not a rebuild. You can also run the same build, scan, tag and push steps on your own computer against a local registry.

**Adds to the work kit:** the [CI build-and-push workflow](../../kit/ci-image-workflow.md).

## Milestone: use it at work

- **At work you can now:** say what happens to your service's image from a pull request to a registry, and show it in one workflow file.
- **Tool:** [CI build-and-push workflow](../../kit/ci-image-workflow.md), copied into your service repository as `.github/workflows/image.yml` (with the ready file [`image.yml`](../../kit/files/.github/workflows/image.yml) as the starting point).
- **Record section:** 14, which now holds the events that build and push, the cache backend, what fails the build, the tags made from Git, and the credential used to push.
- **Done when:**
  - [ ] `.github/workflows/image.yml` is in the repository, every action in it is pinned to a full commit SHA with the version in a comment, and the workflow-level `permissions` is `contents: read`.
  - [ ] A pull request builds and scans the image and does not push it; a push to the default branch and a version tag also push, and the push job loads the saved, scanned image instead of building it again.
  - [ ] The scan step is pinned, fails the job with `--exit-code 1` on the findings your team agreed to block, and accepted findings are in `.trivyignore` with a reason and a date.
  - [ ] Tags and labels come from `docker/metadata-action` (commit tag, version from the Git tag); `latest` is not pushed (`flavor: latest=false`).
  - [ ] No password or token is written in the file or in a command: the push job signs in with `${{ secrets.GITHUB_TOKEN }}` (or a secret agreed with your security contact), and `packages: write` is on that job only.

**Team session (optional, about an hour):** open a pull request with a small change in a test repository and read the run together: how long the clean build took, what the cache saved on the second run, what the scan found. Then break it on purpose, one thing at a time: add a finding the gate should stop, change an action to `@main`, widen the permissions. Check that each is caught or, if it is not, write down who would notice.
