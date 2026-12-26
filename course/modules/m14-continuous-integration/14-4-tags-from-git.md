# Lesson 14.4 · Tags from Git

**Covers:** why image tags in CI come from Git and are never typed by hand; the tags a pipeline can make from a commit, a branch, a pull request and a version tag; `docker/metadata-action` and what it outputs; image labels that name the commit; why `latest` should not be the only tag; making the same tags by hand on your computer. **Does not cover:** the team's tagging policy and tag immutability in a registry (Module 12, Lesson [12.3](../m12-container-registries/12-3-image-tagging-best-practices.md)), multi-platform images (Lesson [12.4](../m12-container-registries/12-4-multi-platform-images-with-buildx.md)), or pulling by digest (Lesson [12.5](../m12-container-registries/12-5-pulling-by-digest-in-production.md)).

## 1 · The idea

Think of the label on a box leaving a warehouse. "Box" is useless. "Box 4471, packed 12 December, from order 88" lets anyone trace it. And the label is printed by the system from the order, never written by whoever packs the box that day.

An image **tag** is that label. A tag typed by hand ("v2-final", "fixed") depends on a person's memory. In CI the facts are already in Git, so the pipeline **derives** the tags from them:

| Git fact | Example | Tag |
|---|---|---|
| The commit | `11bba2a7f8a8…` | `sha-11bba2a` (the first 7 characters) |
| A branch | `main` | `main` |
| A pull request | pull request 42 | `pr-42` |
| A version tag | `v0.1.0` | `0.1.0` and `0.1` |

The first row is the one to rely on: **the commit tag always points to exactly one commit**, so "which code is in this image?" has one answer. A branch tag moves with every push. A version tag in Git is created once on one commit, so it is stable.

**`docker/metadata-action`** does this work. It reads the Git event of the run and prints tags and labels as outputs. From its README (read 2026-12-22): `type=sha` gives `sha-` plus 7 characters by default, `type=ref,event=branch` gives the branch name, `type=ref,event=pr` gives `pr-<number>`, and `type=semver,pattern={{version}}` turns the Git tag `v1.2.3` into `1.2.3`, while `{{major}}.{{minor}}` gives `1.2`. In a workflow:

```yaml
- name: Tags and labels from Git
  id: meta
  uses: docker/metadata-action@<full commit SHA> # v6.2.0
  with:
    images: ghcr.io/your-org/your-service
    flavor: latest=false
    tags: |
      type=ref,event=branch
      type=ref,event=pr
      type=semver,pattern={{version}}
      type=semver,pattern={{major}}.{{minor}}
      type=sha
```

The build step then uses `tags: ${{ steps.meta.outputs.tags }}` and `labels: ${{ steps.meta.outputs.labels }}`. A rule that does not match the event produces nothing: a branch push makes no `0.1.0`, and a pull request makes only `pr-42` and the commit tag.

**`latest` is not a tag to build a pipeline on.** The action adds `latest` by itself on version-tag events (its default `flavor` is `latest=auto`). The tagging policy of Lesson 12.3 says we do not push `latest`: it tells nobody which code they are running and it changes under them. So the course workflow sets `flavor: latest=false`. If your team decides otherwise, the README shows a rule with `enable={{is_default_branch}}`; the cost is that what runs under that name changes with every merge.

**Labels.** The same action prints OCI labels such as `org.opencontainers.image.revision` (the commit) and `org.opencontainers.image.source` (the repository). They are inside the image, so `docker image inspect` tells you the commit even if the tag is gone.

**A version tag is made by a person, in Git.** Releasing means `git tag v0.1.0` and pushing that tag. The pipeline reacts to it. Nobody edits a version into the workflow file.

## 2 · Why it matters

- **You can answer "what is running?"** The commit tag and the label lead back to one exact commit and its diff.
- **Nothing depends on memory.** The pipeline cannot forget to bump a number or tag the wrong build.
- **Rollback is a name.** The previous release is still `0.1.0` in the registry.
- **`latest` alone hides everything.** A report that says "running: latest" does not say what is running.

## 3 · Try it

About twenty minutes, in the folder `ci` of Lesson 14.1. You make by hand what the action makes, in a Git repository on your computer. Nothing leaves it.

1. Turn the folder into a Git repository with one commit and a version tag (the folder's `.gitignore` keeps `out/` and `*.tar` out):

```bash
cd ~/docker-practice/ci
git init -b main
git add -A
git commit -m "notes-api for CI"
git tag v0.1.0
```

2. Derive the three tags from Git and save the commit ID next to them:

```bash
v=$(git describe --tags --exact-match); v=${v#v}
printf '%s\n' "sha-$(git rev-parse --short=7 HEAD)" "$v" "${v%.*}" > out/4-tags.txt
git rev-parse HEAD > out/4-sha.txt
cat out/4-tags.txt
```

3. Build one image that carries all three tags and the commit as a label, then list and inspect it:

```bash
docker buildx build --load --label course=docker --label "org.opencontainers.image.revision=$(git rev-parse HEAD)" $(sed 's|^|-t dk-m14-notes-api:|' out/4-tags.txt) .
docker image ls dk-m14-notes-api --format '{{.Tag}}' > out/4-images.txt
docker image inspect dk-m14-notes-api:0.1.0 --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' > out/4-label.txt
cat out/4-images.txt out/4-label.txt
```

4. Make a second commit and compare it with the tag:

```bash
git commit --allow-empty -m "next change"
git rev-parse --short=7 HEAD
git rev-parse --short=7 v0.1.0^{commit}
```

5. Add the metadata step to `.github/workflows/image.yml` before the build step, as in the course kit's [ready file](../../kit/files/.github/workflows/image.yml), and make the build step use its `tags` and `labels` outputs instead of the fixed tag.

**Check your work:** run `node ~/docker-course/practice/check.mjs 14.4`. It reads your tag list, the commit ID, your image listing and the label, and checks the three tags and the workflow; it starts nothing. Use the Check it cards to sort tags and try the build command.

**What you should see:** (2) Three lines, for example `sha-11bba2a`, `0.1.0` and `0.1`; yours start with `sha-` and the first seven characters of your own commit. (3) The listing shows the same three tags (in any order) and the label is the full 40-character commit ID, equal to `out/4-sha.txt`. (4) Two different short IDs: the tag `v0.1.0` still names the first commit, while the new `sha-` tag would be new. (5) A workflow with a metadata step and `steps.meta.outputs.tags` in the build step. If a tag line is missing, check that the version tag exists with `git tag`. The metadata action itself was not run here, since it needs GitHub's runner; its tag rules are from its README.

## 4 · At work

Read; do not push anything.

- What tags do images of your service have in the registry today? Are they derived from Git or typed? Is there a `latest`, and who relies on it?
- Does the image say which commit it came from? Run `docker image inspect` on a real image and look at its labels.
- How does a release happen: a Git tag, a button, a manual step? Who does it?

The tag rules are a team rule (Module 12 has the policy side): change the workflow only after you agree on which tags exist and which are kept.

Questions to bring to the team:

- Which tag does production use, and does it point to one commit?
- Does `latest` exist for our image, and if it does, what exactly does it mean?

## 5 · Check yourself

1. Why derive image tags from Git instead of typing them? **The pipeline cannot forget or mistype them, and each tag then traces back to a real commit.**
2. Which tag always points to exactly one commit? **The commit tag, `sha-` plus the first 7 characters of the commit ID.**
3. What does `type=semver,pattern={{version}}` make from the Git tag `v1.2.3`? **`1.2.3`; and `{{major}}.{{minor}}` makes `1.2`.**
4. Why is `latest` as the only tag a bad idea? **It says nothing about which code it holds and it changes under the people who use it.**
5. How can you find the commit of an image without its tag? **Read its label `org.opencontainers.image.revision` with `docker image inspect`.**

## 6 · Container note

In section 14 of your service container record, write which tags your pipeline makes from Git for your service, which one production uses, and whether `latest` exists. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- `docker/metadata-action`, README on GitHub: tag types `ref`, `sha` and `semver`, `flavor` and `latest=auto`, outputs (read 2026-12-22).
- Open Container Initiative: image annotation keys `org.opencontainers.image.*` (image-spec, annotations).
- roadmap.sh, "Docker": topic name "Continuous Integration" (used as a topic list only).

Tags, labels and Git commands were run locally with Docker 29.8 on 2026-12-22. The action was not run. All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of the label on a box leaving a warehouse. Just the word box is useless. A label that says box number, packed on this date, from this order lets anyone trace it. And the system prints that label from the order. The person packing never writes it by hand.

An image tag is that label. A tag typed by hand, like final or fixed, depends on somebody's memory. In CI, the facts are already in Git, so the pipeline derives the tags from them.

The commit gives a tag that starts with the letters sha, a dash, and the first seven characters of the commit identifier. It always points to exactly one commit, so the question which code is in this image has one answer. A branch gives a tag with the branch's name, and that one moves with every push. A pull request gives a tag with its number. And a version tag in Git gives the plain version number, and also a shorter one with only the major and minor parts.

One action does all of this, the metadata action from Docker. It reads the Git event of the run and prints tags and labels. You list the rules you want: branch, pull request, version, and commit. A rule that does not match the event simply makes nothing. So a branch push never makes a version tag, and a pull request makes only its own tag and the commit tag.

The same action adds labels inside the image, including the commit. Even if the tag is gone, inspecting the image still tells you where it came from.

Now the word latest. By default the action would add it whenever a version tag is pushed. Our tagging policy says we do not push it. It says nothing about the code, and it changes under whoever uses it. So the workflow switches it off with one setting, and the tags that remain are all ones you can trace.

Notice who makes a release. A release is a person's decision, made in Git. Someone creates a version tag and pushes it, and the pipeline reacts. Nobody edits a version number into the workflow file. And because the version is a tag in Git, going back later is just a name in the registry that still points to the older image.

In the Try it, you make a small repository, tag a commit, work out the three tags by hand, build one image that carries all of them, and read the commit back from its label.

Your turn. Look at the tags of your service's image today. Are they derived from Git, or typed? Is there a latest, and who relies on it?

</details>
