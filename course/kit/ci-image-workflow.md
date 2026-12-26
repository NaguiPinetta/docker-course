# CI build-and-push workflow

How does an image of our service get built, checked and published, the same way, every time, by a machine? Module 14
builds this tool. It lands in your service repository as `.github/workflows/image.yml` and fills section 14 of the
[service container record](container-record.md).

The ready-to-copy file is [`files/.github/workflows/image.yml`](files/.github/workflows/image.yml). It builds the
image with Buildx, uses the GitHub Actions cache, scans the image with a pinned Trivy before anything is published,
makes tags and labels from Git (never `latest`), saves the scanned image by its tags, and pushes exactly that image
to GitHub's registry (GHCR) only from the default branch and from `v*` tags. The publish job does not rebuild: it
downloads the saved file, loads it and pushes each tag.
Keep the shape and the rules; change the branch name, the scan policy and the image name for your service. It builds
on the [Dockerfile standard](dockerfile-standard.md) and the [image checklist](image-checklist.md); the registry and
tag decisions come from Module 12.

The pins in the file were looked up with `git ls-remote` on 2026-12-22 (checkout v7.0.1, setup-buildx v4.4.1,
metadata-action v6.2.0, build-push-action v7.4.0, login-action v4.8.0, upload-artifact v7.0.2, download-artifact v8.0.2). Check for newer versions and look up their
commit SHAs in each action's own repository before you copy them. The file was checked with the course's workflow
validator. The save, load and push-by-tag part was run locally against `registry:3.1.5` on `127.0.0.1` (the image ID was
the same before the save and after the load); the artifact upload and download and the push to GHCR were not run. The
file has never run on GitHub.

## The rules

| # | Rule | Why | Lesson | Our answer: follow, or exception and reason | Decided, guess (?) or open |
|---|---|---|---|---|---|
| 1 | The file lives in `.github/workflows/` and starts on `pull_request` and on pushes to the default branch and `v*` tags. | Every change is built; releases are made from Git. | 14.1 | | |
| 2 | Every `uses:` is a full 40-character commit SHA with the version in a comment. | A tag can be moved; a SHA cannot. | 14.1 | | |
| 3 | The workflow has `permissions: contents: read`; `packages: write` is written only on the job that pushes, and that job has no other permission (it checks out nothing). | A step can do only what its token allows. | 14.1, 14.5 | | |
| 4 | The build step sets `push: false` and `load: true`; nothing is pushed from a pull request. The image is saved by its tags (`docker save $TAGS`), and uploaded only when the event is not a pull request. | Building is safe for anyone, publishing is not. | 14.1, 14.5 | | |
| 5 | The build step has `cache-from: type=gha` and `cache-to: type=gha,mode=max` (with a `scope` per image if there are several). | The runner is new every time; the cache is not. | 14.2 | | |
| 6 | A scan step with a pinned scanner image and `--exit-code 1` runs after the build and before the push. Accepted findings are in `.trivyignore` with a reason and a date. | A known flaw stops before it is published. | 14.3, 7.5 | | |
| 7 | The scan step has no `continue-on-error` and no `|| true`. | Otherwise it is a notebook, not a gate. | 14.3 | | |
| 8 | Tags and labels come from `docker/metadata-action`: commit tag, branch or pull request, and the version from the Git tag. `flavor: latest=false`: we do not push `latest` (tagging policy rule 6). | Every tag traces back to a commit. | 14.4, 12.3 | | |
| 9 | The push job `needs` the build job and runs only when the event is not a pull request and the ref is the default branch or a `v*` tag. It downloads the saved image, runs `docker load` and pushes each tag: no rebuild, so the pushed image is the scanned one. | Only trusted code is published. | 14.5 | | |
| 10 | The push job signs in with `docker/login-action`, the user `github.actor` and `${{ secrets.GITHUB_TOKEN }}`. No password is typed in a file or a command; no `pull_request_target`. | The run's token expires with the job. | 14.5 | | |
| 11 | The image name is in lower case and comes from `github.repository`. | A registry refuses upper case. | 14.5 | | |
| 12 | Someone owns the pins: who updates the SHAs, how often, and with which tool. | Pinned code also gets old. | 14.1 | | |

## Check it

- Run the workflow text through the course's `workflow` card (in the Module 14 lessons) and read it once from top to
  bottom against the rules above: the card checks the file's shape, not your policy.
- The cards of Lessons 14.1 to 14.5 check the exercise of their own lesson (pins, permissions, push events, the
  scan command, tags and the login command). The local checks (`node ~/docker-course/practice/check.mjs 14.N`) read
  your workflow file and the output of the commands of the Try it. Neither is a review of your whole file.
- Run the same steps on your computer with `ci.sh` (Lesson 14.5): build, scan, tags and a push to a registry on
  `127.0.0.1`. Do not sign in to a real registry from your laptop to test a workflow.
- Open a pull request in a test repository and read the run. This part cannot be checked from here; it needs GitHub.

## Done when

The same checks as the [Module 14 milestone](../modules/m14-continuous-integration/README.md#milestone-use-it-at-work).
