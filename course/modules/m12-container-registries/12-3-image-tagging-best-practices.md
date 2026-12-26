# Lesson 12.3 · Image tagging best practices

**Covers:** the four kinds of tag a team needs (a release version, a Git commit, moving tags, and the ones to avoid); why one image gets several names; the rule that a release tag is written once; what a moving tag is for; what production should name; how a registry can enforce the rule (from documentation); the characters a tag may use. **Does not cover:** what a tag and a digest are (Lesson [4.2](../m04-using-third-party-images/4-2-tags-and-digests.md)), pinning the base image in your Dockerfile (Lesson [7.4](../m07-image-size-and-security/7-4-pinning-base-images-and-dependencies.md)), pulling by digest in production (Lesson [12.5](12-5-pulling-by-digest-in-production.md)), or making tags from Git in a pipeline (Lesson [14.4](../m14-continuous-integration/14-4-tags-from-git.md)).

## 1 · The idea

Think of the labels on boxes in a warehouse. A box can carry several: "order 4711", "fragile", "next to the door". The labels are paper; sticking one on a different box takes a second. What matters is which labels may move and which never do. The order number must stay on its box for ever; "next to the door" moves all day.

An image tag is the same kind of paper label, and one image can carry many. Four kinds are enough for most teams.

Four kinds of tag. A **release tag** is the full version, such as `0.1.1`. It follows **semantic versioning**: MAJOR.MINOR.PATCH, where a patch is a fix, a minor adds something and a major may break users. A **commit tag**, such as `sha-7d938ad`, names the Git commit the image was built from, so you can go from a running image to its code. The form is `sha-` and the short commit id; the pipeline of Lesson 14.4 writes the same tag, so use it from the start. A **moving tag** follows something on purpose: `0.1` always means "the newest 0.1.x" and `stable` means "what we recommend today". The last group is **tags to avoid for releases**: `latest` (Lesson 4.2: it is only the default name, not a version) and names like `dev` or `test`, which say nothing about what is inside.

Build once, name many times. One build makes one image, and `docker tag` adds names to it. So `0.1.0`, `0.1` and `sha-7d938ad` can all point to the same bytes, and you can show it: the registry answers with the same **digest** for each, the fingerprint from Lesson 4.2. Never rebuild "the same release" a second time. A rebuild is a different image, even if the code is the same, because the base layer or a package may have changed.

Release names are written once. When you push `0.1.1`, nobody should push `0.1.1` again with other content. A registry does not stop you by default: the local registry in this lesson accepts a second push to any tag and silently moves it. Then two servers that pull `0.1.1` on different days run different images, and a bug report says "version 0.1.1" without saying which. A fix is a new version: `0.1.2`. Only moving tags are rewritten, and only by the release step. Some registries can enforce this: Amazon ECR has a repository setting that refuses a push to a tag that already exists (from its documentation, read 22 December 2026). Turn it on where you can.

In production the file names a release. A Compose or deployment file for production should say `image: registry.example/notes/api:0.1.1`, never `latest` and not a moving tag like `0.1`. With a moving tag the image can change when a server restarts, with nobody having changed the file. Lesson 12.5 goes one step further and adds the digest. A moving tag is fine where you want the newest patch on purpose, such as a test environment.

Tag characters. From Docker's documentation: a tag may contain letters, digits, underscores, periods and dashes, may not start with a period or a dash, and is at most 128 characters. A `+` from a version such as `1.4.0+build5` is not allowed; use a dash.

## 2 · Why it matters

- **You can answer "what is running?"** A full release tag and a commit tag lead straight to the code.
- **A rollback is a tag change.** If `0.1.0` is untouched, going back is deploying `0.1.0` again.
- **No surprise on restart.** A production file that names a release only changes when somebody changes the file.
- **Fewer names, fewer mistakes.** Four kinds of tag are enough; every extra convention is one more thing to explain.

## 3 · Try it

About twenty minutes, in `~/docker-practice/registry` with the registry from Lesson 12.2 running. You need `git` (from the Git course). Everything stays on your computer.

1. Make the folder a Git repository, commit it, and save the short commit id. The `.gitignore` keeps your saved output out of the commit:

```bash
cd ~/docker-practice/registry
printf 'out/\n' > .gitignore
git init -q
git add -A
git commit -qm "notes-api for the registry lessons"
git rev-parse --short HEAD | tee out/3-sha.txt
```

2. Give the image three names (release, minor, commit), push all three, and read back the digest of each. The function `digest` asks the registry; keep the same terminal for the later steps:

```bash
digest() { docker buildx imagetools inspect --format '{{json .Manifest.Digest}}' "$1" | tr -d '"'; echo; }
SHA=$(cat out/3-sha.txt)
for t in 0.1.0 0.1 sha-$SHA; do docker tag dk-m12-notes-api:0.1.0 127.0.0.1:4530/notes/api:$t; docker push -q 127.0.0.1:4530/notes/api:$t; done
for t in 0.1.0 0.1 sha-$SHA; do echo "$t $(digest 127.0.0.1:4530/notes/api:$t)"; done | tee out/3-same.txt
```

3. Release a fix. Change the code, build it as `0.1.1`, push it as `0.1.1` and move the minor tag `0.1` to it. Then read the three digests again:

```bash
echo "# a small fix" >> app/server.py
docker build --label course=docker -t dk-m12-notes-api:0.1.1 .
for t in 0.1.1 0.1; do docker tag dk-m12-notes-api:0.1.1 127.0.0.1:4530/notes/api:$t; docker push -q 127.0.0.1:4530/notes/api:$t; done
for t in 0.1.0 0.1 0.1.1; do echo "$t $(digest 127.0.0.1:4530/notes/api:$t)"; done | tee out/3-release.txt
```

4. See that a tag is only a name. Push a throwaway tag `scratch` twice, with two different images, and read its digest each time:

```bash
docker tag dk-m12-notes-api:0.1.0 127.0.0.1:4530/notes/api:scratch
docker push -q 127.0.0.1:4530/notes/api:scratch
echo "first $(digest 127.0.0.1:4530/notes/api:scratch)" | tee out/3-scratch.txt
docker tag dk-m12-notes-api:0.1.1 127.0.0.1:4530/notes/api:scratch
docker push -q 127.0.0.1:4530/notes/api:scratch
echo "second $(digest 127.0.0.1:4530/notes/api:scratch)" | tee -a out/3-scratch.txt
```

5. List the tags the registry has now:

```bash
curl -s http://127.0.0.1:4530/v2/notes/api/tags/list | tee out/3-tags.txt
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 12.3`. It reads your commit id and the files you saved in `out/`, and compares the digests.

**What you should see:** (1) A short id such as `7d938ad`. (2) Each push prints the name it sent. Then three lines with the same digest, for example `0.1.0 sha256:1158…`, `0.1 sha256:1158…` and `sha-7d938ad sha256:1158…`: one image, three names. (3) `0.1.0` keeps `sha256:1158…`; `0.1` and `0.1.1` now share a different one, `sha256:fc37…`. The release `0.1.0` did not move; the minor tag did. Digests differ on your computer. (4) Two lines: `first sha256:1158…` and `second sha256:fc37…`. The registry let the tag `scratch` change without a word. (5) `{"name":"notes/api","tags":["0.1","0.1.0","0.1.1","sha-7d938ad","scratch"]}` and no `latest`: you never pushed a name without a tag.

## 4 · At work

Look at how your service's images are named. These steps only read.

- In the registry (or `docker image ls` on a server), list the tags of your service. Which are releases, which are moving, and is there a `latest`?
- Search the production deployment files for the `image:` lines. Do they name a full release, a moving tag or `latest`?
- Check whether the registry has a setting that refuses a second push to an existing tag.

Questions to bring to the team:

- If we had to roll back to last month's release right now, which tag would we deploy, and does it still point to the same image?
- Who is allowed to move `stable` (or any moving tag), and how does everyone else find out?

## 5 · Check yourself

1. Why can `0.1.0`, `0.1` and `sha-7d938ad` show the same digest? **One image was built once and given three names with `docker tag`.**
2. What is wrong with fixing a bug and pushing the result as `0.1.1` again? **Servers that already pulled `0.1.1` keep the old image; two machines with the same tag run different images. A fix is `0.1.2`.**
3. Which tags may move? **Moving tags such as `0.1` or `stable`, on purpose and by the release step; never a release tag.**
4. What should a production Compose file name, and what not? **A full release such as `0.1.1` (later with its digest); not `latest` and not a moving tag.**
5. Is `1.4.0+build5` a valid tag? **No: `+` is not allowed; use letters, digits, `_`, `.` and `-`, not starting with `.` or `-`.**

## 6 · Container note

In section 12 of your service container record, write your tag scheme: the form of a release tag, whether you add a commit tag, which moving tags you keep (if any), and what production names. Then fill in the [tagging policy](../../kit/tagging-policy.md). Mark each decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: `docker image tag` (the rules for tag names) and "Best practices for tagging and versioning Docker images".
- Amazon ECR documentation: "Preventing image tags from being overwritten" (read 22 December 2026).
- Semantic Versioning 2.0.0 (semver.org).
- Distribution (`registry`) project documentation: the HTTP API for tag lists and manifests.
- roadmap.sh, "Docker": topic name "Image Tagging Best Practices" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of the labels on boxes in a warehouse. One box can carry several: an order number, fragile, next to the door. The labels are paper, and moving one is easy. What matters is which labels may move and which never do. The order number stays on its box for ever. Next to the door moves all day.

Image tags are the same, and four kinds are enough. A release tag: the full version, in three numbers. A commit tag, which starts with the three letters sha and a dash, followed by the short identifier of the Git commit, so you can go from a running image to its code. The pipeline in Module fourteen writes the very same form, so use it from the start. A moving tag, such as the minor version, which always means the newest patch of it, or a name like stable. And the ones to avoid for releases: latest, which is only a default name, and names like dev that say nothing about what is inside.

Build once, name many times. We build one image and add three names with the tag command: the release, the minor version, and the commit tag. We push all three and ask the registry for each digest. Same fingerprint, three names.

Now we release a fix. A new build, a new release tag, and we move the minor tag to the new image. We read the digests again. The first release has not moved. The minor tag and the new release share the new digest.

Here is the trap. We push a throwaway tag called scratch with one image, then again with another. The registry says nothing, and the digest changed. A tag is only a name, and by default a registry lets you move any of them. If someone does that to a release, two servers pulling the same version run different images, and a bug report that names the version does not say which one. A fix is always a new version.

So release tags are written once. Some registries can enforce it: Amazon's has a setting that refuses a second push to an existing tag. Turn it on where you can. Only moving tags are rewritten, on purpose, by the release step.

And in production, the file names a release. Never latest, and not a moving tag, because with a moving tag the image can change when a server restarts, with nobody having changed the file. The next lesson goes one step further and adds the digest.

A last small rule: a tag may use letters, digits, underscores, periods and dashes, and may not start with a period or a dash. A plus sign from a version number is not allowed.

Your turn: look at the image lines in your production files. Do they name a release, a moving tag, or nothing at all?

</details>
