# Lesson 14.5 · Pushing to a registry safely

**Covers:** when a pipeline may push (never on a pull request; only on the default branch and on version tags); signing in to GitHub's registry (GHCR) with the run's own `GITHUB_TOKEN` and `permissions: packages: write` on the one job that pushes; why a password is never typed into a workflow or a command; how secrets are written in a workflow; what pull requests from forks can and cannot do; practising the whole build, scan, tag and push pipeline against a registry on your own computer. **Does not cover:** choosing a registry (Lessons [12.1](../m12-container-registries/12-1-docker-hub.md) and [12.2](../m12-container-registries/12-2-other-registries.md)), tag policy (Lesson [12.3](../m12-container-registries/12-3-image-tagging-best-practices.md)), or deploying what was pushed (Module [15](../m15-deploying-containers/README.md)).

## 1 · The idea

Think of the loading dock of a warehouse. Anyone can bring a box to the inspection table. Only boxes that passed, and only from the right shelf, go through the dock door to the lorry. And the manager hands out the door key for one shift; nobody copies it and leaves it under a flower pot.

A **registry** is that dock door (Module 12). Three rules decide who may use it from a pipeline.

**1 · Push only when the code is trusted.** A pull request may come from anyone. It is built and scanned, never pushed. Push on two events only: a push to the **default branch**, and a push of a **version tag**. In the workflow it is one `if:` on the push job:

```yaml
publish:
  needs: build
  if: github.event_name != 'pull_request' && (github.ref_name == github.event.repository.default_branch || startsWith(github.ref, 'refs/tags/v'))
```

Because of `needs: build`, the push job starts only after the build and the scan (Lesson 14.3) passed. It does not build again. The build job saved the scanned image by its tags and, when the event is not a pull request, uploaded the file as an artifact. The push job downloads it, runs `docker load -i image.tar` and pushes each tag. So the registry gets the image that was scanned, even if the base tag moved meanwhile.

**2 · Sign in with the token the run already has.** For GHCR, GitHub's documentation (read 2026-12-22) says to use `GITHUB_TOKEN`: a token made for this run only, limited to this repository, which expires when the job ends. The job needs one permission, `packages: write`. It checks out no code, so it needs no `contents: read`:

```yaml
permissions:
  packages: write
steps:
  - uses: docker/login-action@<full commit SHA> # v4.8.0
    with:
      registry: ghcr.io
      username: ${{ github.actor }}
      password: ${{ secrets.GITHUB_TOKEN }}
```

Write `packages: write` on the **job that pushes**, not at the top of the file: the build job and every pull request run keep `contents: read` only. The image name must be lower case; the course workflow builds it from `github.repository`. A package pushed by a workflow takes the visibility of its repository (same documentation).

**3 · A password is never written down.** Not in the workflow, not in a command line, not in a `run:` step. The old shape `docker login -u name -p the-password` is wrong twice: the password lands in the shell history and the log, and it is a long-lived secret in a file. Where a command must sign in, the secret goes in through standard input: `docker login ... --password-stdin`. In a workflow, a secret appears only as `${{ secrets.NAME }}`, with its value in the repository's settings. Never echo it: a value built from a secret can leak.

**What pull requests from forks get.** GitHub's documentation (read 2026-12-22): secrets are not passed to the runner for a workflow triggered from a fork, except `GITHUB_TOKEN`, and that token is read-only. The trigger `pull_request_target` runs with the base repository's context instead; GitHub warns against running pull request code under it. Use `pull_request` for builds.

**Testing without a real registry.** You can run the rules on your own computer with a registry in a container (`registry:3.1.5`, pinned) on `127.0.0.1` only: no password, nothing leaves your computer. The script `ci.sh` mirrors the workflow: build, scan, tags from Git, and push only from `main` or a version tag.

## 2 · Why it matters

- **A registry is shared.** A bad image pushed once may be pulled before anyone notices.
- **A leaked long-lived token works from anywhere, for months.** A run's own token ends with the job.
- **Small permissions limit surprises.** The build job cannot write packages even if a step misbehaves.
- **A pull request is an untrusted guest.** It can show what its code does; it cannot publish.

## 3 · Try it

About twenty-five minutes, in the folder `ci` of Lessons 14.1 to 14.4 (a Git repository by now). You run a registry on `127.0.0.1:4550`. No sign-in, no outside registry.

1. Start the registry, with a labelled volume, and note where it listens:

```bash
cd ~/docker-practice/ci
docker volume create --label course=docker dk-m14-registry-data
docker run -d --name dk-m14-registry --label course=docker -p 127.0.0.1:4550:5000 -v dk-m14-registry-data:/var/lib/registry registry:3.1.5
docker ps --filter name=dk-m14-registry --format '{{.Ports}}' > out/5-ports.txt
cat out/5-ports.txt
```

2. Read `ci.sh`, then run it from a feature branch, like a pull request:

```bash
cat ci.sh
git checkout -b feature/try
bash ci.sh > out/5-feature.txt 2>&1
tail -2 out/5-feature.txt
```

3. Back on `main`, make the scan fail on purpose, and ask the registry what it holds:

```bash
git checkout main
GATE_SCAN='exit 1' bash ci.sh > out/5-gate.txt 2>&1
curl -s http://127.0.0.1:4550/v2/dk-m14-notes-api/tags/list > out/5-empty.txt
cat out/5-empty.txt
```

4. Run the pipeline on `main`, then on a version tag, and list the registry's tags:

```bash
bash ci.sh > out/5-main.txt 2>&1
git tag v0.2.0
bash ci.sh > out/5-tag.txt 2>&1
curl -s http://127.0.0.1:4550/v2/dk-m14-notes-api/tags/list > out/5-tags.json
cat out/5-tags.json
```

5. Open `.github/workflows/image.yml` and make it match the course kit's [ready file](../../kit/files/.github/workflows/image.yml): a `publish` job that needs `build`, has the `if:` above, `packages: write` on the job only, downloads the saved image, signs in with `${{ secrets.GITHUB_TOKEN }}`, then runs `docker load` and pushes each tag. It has no build step.

**Check your work:** run `node ~/docker-course/practice/check.mjs 14.5`. It reads your logs, the registry's answers and your workflow, and starts nothing.

**What you should see:** (1) `127.0.0.1:4550->5000/tcp`: only this computer can reach it. (2) The script builds and the scan passes (Lesson 14.3's Trivy, cache volume and `.trivyignore`). The last line says `not pushed: feature/try is not main and HEAD has no version tag (would have been: sha-… feature-try)`. (3) The log has no `scan passed` and no `pushed:` line; the registry answers `NAME_UNKNOWN`. (4) `pushed: sha-… main`, and later `pushed: sha-… 0.2.0 0.2`; the list holds `0.2`, `0.2.0`, `main` and a `sha-` tag. Your commit IDs differ. The push to GHCR and the artifact steps were not run: they need GitHub and a real token, so they come from the documentation. The course author ran save, load and push by tag against a local registry: the image ID was the same before and after.

When you are done, remove what you started:

```bash
docker rm -f dk-m14-registry
docker volume rm dk-m14-registry-data dk-m14-trivy-cache
docker image rm $(docker image ls "127.0.0.1:4550/dk-m14-notes-api" --format '{{.Repository}}:{{.Tag}}') $(docker image ls dk-m14-notes-api --format '{{.Repository}}:{{.Tag}}')
```

## 4 · At work

Read; do not sign in or push from your laptop.

- On which events does your pipeline push? Is the condition in the file, or does every pull request push?
- Which permissions does the pushing job have, and where are they written? Is a password or token written in a file, or typed in a `run:` step?
- Which registry and which credential does it use: the run's token, a stored secret, or a person's token?

Changing who may push, or creating a secret, is a team and security decision: agree it first.

Questions to bring to the team:

- Which branches and tags may publish, and who may create a version tag?
- Is a long-lived registry password stored in a repository's settings, and could the run's own token replace it?

## 5 · Check yourself

1. On which events may a pipeline push an image? **Only on a push to the default branch and on a version tag, never on a pull request.**
2. Why write `packages: write` on the push job and not at the top? **So the build job and pull request runs keep read-only access; only the job that must push can write packages.**
3. How does a workflow sign in to GHCR without a stored password? **With `docker/login-action`, the user `github.actor` and `${{ secrets.GITHUB_TOKEN }}`, a token made for this run.**
4. What is wrong with `docker login -u name -p the-password`? **The password ends up in the shell history, the log and the file; use `--password-stdin` or a secret reference.**
5. What can a pull request from a fork do with secrets? **Nothing: secrets are not passed to it, and its `GITHUB_TOKEN` is read-only.**

## 6 · Container note

In section 14 of your service container record, write on which events your pipeline pushes, which registry and credential it uses, and who may create a version tag. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- GitHub Docs: "Publishing and installing a package with GitHub Actions" (GHCR, `GITHUB_TOKEN`, `packages: write`, `docker/login-action`), "Events that trigger workflows" (forks, `pull_request_target`), "Workflow syntax" (`permissions`), "Secure use reference", all read 2026-12-22.
- Docker Docs: `docker login` (`--password-stdin`) and the `registry` image (Distribution).
- roadmap.sh, "Docker": topic name "Continuous Integration" (used as a topic list only).

The pipeline script was run against `registry:3.1.5` on `127.0.0.1` with Docker 29.8 on 2026-12-22. Nothing was pushed to GHCR and no workflow ran on GitHub. All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of the loading dock of a warehouse. Anyone can bring a box to the inspection table. Only boxes that passed, from the right shelf, go through the dock door to the lorry. And the manager hands out the door key for one shift. Nobody copies it and leaves it under a flower pot.

A registry is that dock door. Three rules decide who may use it from a pipeline.

The first rule: push only when the code is trusted. A pull request can come from anyone. It is built and scanned, and never pushed. Push on two events only, a push to the default branch and a push of a version tag. In the workflow that is one condition on the push job. The push job also waits for the build job, so it starts only after the scan passed.

And the push job does not build again. The build job saved the scanned image under its tags, and uploaded that file when the event was not a pull request. The push job downloads the file, loads it, and pushes each tag. So the registry receives exactly the image that was scanned. If the base image moved in the meantime, it makes no difference.

The second rule: sign in with the token the run already has. For GitHub's registry, that is a token made for this run only. It is limited to this repository and it dies when the job ends. The push job needs one permission, to write packages. It checks out no code, so it needs nothing else. Write that permission on the push job only, and not at the top of the file. Then the build job, and every pull request, keep read-only access.

The third rule: a password is never written down. Not in the workflow, not in a command, not in a run step. The old way of typing the password after a flag leaves the secret in your shell history and in the log. Pass it through standard input instead, or in a workflow use a secret reference. The value lives in the repository settings, never in the file.

What about pull requests from forks? GitHub passes them no secrets, and their token is read-only. And be careful with the trigger named pull request target. It runs with the power of the base repository, so never build pull request code under it.

One honest note. The part that talks to GitHub was not run for this course. The saving, loading and pushing of the image was run against a registry on this computer, and the image identifier was the same before and after.

In the Try it, you run a registry on your own computer, reachable from this computer only. You try a feature branch and see it refuse to push. You break the scan on purpose and see nothing pushed. Then you push from the main branch and from a version tag.

Your turn. On which events does your pipeline push, and with what credential?

</details>
