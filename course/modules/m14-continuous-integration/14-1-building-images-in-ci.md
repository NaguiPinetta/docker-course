# Lesson 14.1 · Building images in CI

**Covers:** what a CI build is and how it differs from a build on your laptop; the parts of a workflow file that build an image (trigger, job, steps, `permissions`); the `actions/checkout`, `docker/setup-buildx-action` and `docker/build-push-action` steps; why actions are pinned to a full commit SHA; building on every pull request without pushing anything. **Does not cover:** reusing the cache between runs (Lesson [14.2](14-2-build-cache-in-ci.md)), scanning (Lesson [14.3](14-3-scanning-as-a-gate.md)), tags (Lesson [14.4](14-4-tags-from-git.md)), pushing (Lesson [14.5](14-5-pushing-to-a-registry-safely.md)), or what a workflow is in general (the Git course's CI lessons).

## 1 · The idea

Think of a bakery that tests every new recipe in a clean kitchen. Nothing is left over from yesterday, no ingredient is in the cupboard by luck, and nobody tastes only the dough they happened to bring from home. If the recipe works there, it works anywhere.

**Continuous integration (CI)** is that clean kitchen for your code. Each time someone opens a pull request or pushes, a service starts a fresh machine, gets your code, and runs the steps you wrote down. For a container service the main step is: build the image. A broken Dockerfile, a missing file or a base image that moved is found by the machine, not by a colleague on Monday.

On GitHub this service is **GitHub Actions**, and the steps live in a **workflow file** under `.github/workflows/`. You met workflows in the Git course; here is the shape for an image:

```yaml
on:                      # what starts it
  pull_request:
  push:
    branches: [main]
permissions:             # what the run's token may do
  contents: read
jobs:
  build:                 # a job runs on one fresh machine
    runs-on: ubuntu-latest
    steps:               # in order; a failing step stops the job
      - uses: actions/checkout@<full commit SHA>   # get the code
      - uses: docker/setup-buildx-action@<SHA>     # a modern builder
      - uses: docker/build-push-action@<SHA>       # build the image
        with:
          context: .
          push: false
          load: true
          tags: dk-m14-notes-api:ci
```

**Each job gets a new virtual machine.** GitHub's documentation (read 2026-12-22) says each GitHub-hosted runner is a new VM. Your laptop remembers every layer you built; the runner remembers nothing. That makes a CI build the honest test of your Dockerfile, and also a slow one until Lesson 14.2.

**`uses:` runs someone else's code with your repository's token.** `checkout`, `setup-buildx-action` and `build-push-action` are small programs published on GitHub. A reference like `@v4` is a tag that its owner can move later. GitHub's secure-use guidance (read 2026-12-22) says to pin references to a commit SHA, the 40-character ID of one exact commit. A SHA cannot be moved. Write the version in a comment so a human can read it:

```yaml
- uses: docker/setup-buildx-action@f87e5991a6d7451dcb8d9637bfbc97413f497069 # v4.4.1
```

The cost: you update pins by hand (or with a tool such as Dependabot, agreed with your team). Check that the SHA comes from the action's own repository and not from a fork.

**`push: false` on pull requests.** Building is safe for any pull request. Publishing is not (Lesson 14.5). Here the image is built and `load: true` keeps it on the runner for later steps, such as the scan.

**`permissions: contents: read`.** Every run gets a token called `GITHUB_TOKEN`. GitHub's docs say that once you list any permission, all the ones you do not list become `none`. Listing only `contents: read` gives the build what it needs to read your code and nothing else. `permissions: write-all` hands out everything and is never what a build needs.

## 2 · Why it matters

- **A clean machine tells the truth.** "It builds on my laptop" is not the same as "it builds from scratch".
- **Problems are found before the merge.** The pull request shows a red cross while the author is still there.
- **Pinned actions cannot change under you.** A moved tag is a way for someone else's change to run in your pipeline.
- **A small token limits the damage.** If a step misbehaves, it can only do what its permissions allow.

## 3 · Try it

About twenty minutes. Nothing here uses GitHub: you write the workflow file and run the same build on your own computer, then compare. No file is pushed anywhere.

1. Get the starting point and look around:

```bash
bash ~/docker-course/practice/m14-ci.sh
cd ~/docker-practice/ci
cat Dockerfile
ls -a .github/workflows
```

2. Create `.github/workflows/image.yml` with the workflow above: fill in the three SHAs from the course kit's [ready file](../../kit/files/.github/workflows/image.yml), keep `push: false`, and keep `permissions: contents: read`. Add `persist-credentials: false` under `with:` of the checkout step, so the checkout does not leave the token in the repository's Git settings.

3. Run the build as a new runner would, with no cache, and save the log:

```bash
docker buildx build --no-cache --progress=plain --load --label course=docker -t dk-m14-notes-api:ci . 2> out/1-build.txt
grep -E "build_index|DONE" out/1-build.txt | tail -4
```

4. Build again, this time allowed to use the cache, the way your laptop does:

```bash
docker buildx build --progress=plain --load --label course=docker -t dk-m14-notes-api:ci . 2> out/1-again.txt
grep -c CACHED out/1-again.txt
```

5. Start the image and ask it for `/health`, then remove it:

```bash
docker run -d --name dk-m14-ci --label course=docker -p 127.0.0.1:4550:8080 dk-m14-notes-api:ci
sleep 2
curl -s http://127.0.0.1:4550/health
docker rm -f dk-m14-ci
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 14.1`. It reads your workflow file and your two build logs, builds the folder, and asks a container for `/health`. Use the Check it cards of this lesson to try the workflow text in the browser.

**What you should see:** (1) The Dockerfile of the practice service with a non-root `USER`; the folder `.github/workflows` is empty. (3) A log where the step `RUN python tools/build_index.py` ran and took about 6 seconds on the machine this lesson was written on (Apple silicon, Docker Desktop); the whole build took about 7 seconds. The base image step may still say `CACHED` because the image is already on your computer; a runner would download it. (4) The second build marks six steps `CACHED` and finishes at once. (5) `{"status": "ok"}`-style output from `/health`. Your numbers will differ. On a real runner you would also wait for the base image download, which your laptop skips.

## 4 · At work

Read first, change nothing.

- Does your service repository already have a `.github/workflows/` folder? Open its files. Which steps build an image, and which actions do they use? Are they pinned to a SHA, to a version tag, or to `main`?
- What does the `permissions:` block say, if there is one? A missing block means the repository's default applies; ask who set it.
- Time your Dockerfile from a clean build on your laptop (step 3). That is the floor for a CI build.

Adding or changing a workflow is a shared change: agree it with your team first, and open it as a pull request like any other code.

Questions to bring to the team:

- Which events should build the image: every pull request, only pushes to the default branch, or both?
- Who updates the pinned SHAs, how often, and with which tool?

## 5 · Check yourself

1. Why does a CI build tell you more than a build on your laptop? **The runner is a new machine with no layers, files or settings left over, so the build shows what a clean start does.**
2. Why pin an action to a full commit SHA instead of `@v4`? **A tag can be moved by its owner, a SHA cannot, so the code that runs in your pipeline stays the one you looked at.**
3. What does `permissions: contents: read` do once it is written? **It gives the token read access to the repository and sets every permission not listed to none.**
4. Why use `push: false` on a pull request build? **Building is safe for any pull request, publishing an image is not; the image only needs to exist on the runner for later steps.**
5. Which step downloads your code into the runner? **`actions/checkout`; without it the job starts with an empty folder.**

## 6 · Container note

In section 14 of your service container record, write which events build your service's image (pull request, default branch, tags), where the workflow file is, and how its actions are pinned today. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- GitHub Docs: "GitHub-hosted runners", "Workflow syntax" (`permissions`) and "Secure use reference" (pinning actions to a commit SHA, least-privilege token), all read on 2026-12-22.
- Docker Docs: the `docker/setup-buildx-action` and `docker/build-push-action` pages. Version tags and commit SHAs were looked up with `git ls-remote` on 2026-12-22 (checkout v7.0.1, setup-buildx v4.4.1, build-push v7.4.0).
- roadmap.sh, "Docker": topic name "Continuous Integration" (used as a topic list only).

The workflow was checked with the course's workflow validator and the build was run locally with Docker 29.8 on 2026-12-22. It was not run on GitHub. All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Picture a bakery that tests every new recipe in a clean kitchen. Nothing is left over from yesterday. No ingredient is in the cupboard by luck. If the recipe works there, it works anywhere.

Continuous integration is that clean kitchen for your code. Every time someone opens a pull request or pushes to the main branch, a service starts a fresh machine, fetches your code and runs the steps you wrote down. For a container service, the main step is to build the image. If the Dockerfile is broken, or a file is missing, or the base image has moved, the machine finds out. Not a colleague on Monday.

On GitHub, the steps live in a workflow file in a hidden folder at the top of your repository. The file says what starts the run, which jobs there are, and which steps each job runs. Every job gets a brand new virtual machine, so it remembers nothing. That makes it an honest test of your Dockerfile. It also makes it slow, until we add a cache in the next lesson.

A typical build job has three steps. First it checks out the code. Then it sets up Buildx, a modern builder. Then it builds the image. On a pull request we build, but we do not push. The image stays on the runner, in case a later step wants to look at it. Publishing is a different decision, and it gets its own lesson.

Now the part that is easy to forget. Each of those steps is somebody else's program, and it runs with your repository's token. A version label such as a short release number can be moved by its owner, so tomorrow it could run different code than the code you read today. A full commit identifier cannot be moved. So pin every action to the full commit identifier, and write the human version in a comment next to it, so a person can still read what it is. The price is that you update those pins yourself, or with a tool your team agrees on. And make sure the identifier comes from the action's own repository, not from a copy of it.

Then give the run as little power as it needs. One setting at the top of the file lets the build read your code and nothing else. Once you list one permission, every permission you do not list is switched off. Never choose the setting that grants everything. A build that only reads code and builds an image has no use for it.

In the Try it, you write this file. Then you run the same build on your own computer, with no cache, the way a new runner would. You will see the slow step run, and then see the cache skip it on a second build. Nothing is pushed anywhere, and nothing runs on GitHub in this lesson.

Your turn. Open your own repository's workflow folder, if it has one. Which steps build the image? And are the actions pinned to a commit, to a version label, or to a branch that keeps moving? Write down what you find, and bring it to your team.

</details>
