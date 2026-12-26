# Lesson 4.2 · Tags and digests

**Covers:** what a tag is and why it can move; the difference between `latest`, a major tag, a full version tag and a digest; why `latest` is not a version; finding the digest of an image you pulled with `docker image inspect` and of an image in a registry with `docker buildx imagetools inspect`; pulling and running by digest; writing a tag and a digest together. **Does not cover:** how to choose a trustworthy image (Lesson [4.1](4-1-finding-images-you-can-trust.md)), pinning the base image of your own Dockerfile and its dependencies (Lesson [7.4](../m07-image-size-and-security/7-4-pinning-base-images-and-dependencies.md)), tagging your own images (Lesson [12.3](../m12-container-registries/12-3-image-tagging-best-practices.md)), or deploying by digest in production (Lesson [12.5](../m12-container-registries/12-5-pulling-by-digest-in-production.md)).

## 1 · The idea

Think of the contacts on your phone. "Mum" is a name that points to a number. If she changes her number, you update the contact, and "call Mum" now rings a different phone. The name stayed the same; what it points to moved.

A **tag** is such a name for an image: the part after the colon in `postgres:19-trixie`. The publisher can point a tag at a new image any time by pushing again. Nothing stops them, and nothing tells you.

**A digest is a fingerprint of the content.** It is `sha256:` followed by 64 hexadecimal characters, computed from the image itself. Change one byte and the digest changes. So a digest can never point to anything else: `postgres@sha256:ffa9…` is the same image today, next year and on every computer.

**Tags come in kinds, and they move at different speeds.** As of December 2026, the official PostgreSQL image's tags work like this:

- `postgres:latest`: whatever the publisher marked as latest. When a new major PostgreSQL version comes out, it moves to it. **`latest` is not a version**, only the default name Docker uses when you give no tag.
- `postgres:19`, `postgres:19-trixie`: the newest 19.x release, the second one always on Debian trixie; they move at each minor release.
- `postgres:19.0`, `postgres:19.0-trixie`: one release, the second one on one Debian version. These still move: official images are rebuilt when their base gets security fixes, so the tag points to a new image with the same PostgreSQL inside.
- `postgres@sha256:…`: one exact image. It never moves, and it never gets fixes either.

Right now `latest`, `19`, `19.0` and `19-trixie` all point to the same image, and `18` to another (the digests are shortened here):

```
latest    "sha256:ffa9a690…0422553"
19        "sha256:ffa9a690…0422553"
19.0      "sha256:ffa9a690…0422553"
18        "sha256:768da55b…0816394"
```

**One digest for every platform.** A multi-platform image is an **index**: a short list pointing to one image per processor type (`linux/amd64`, `linux/arm64` and so on), each with its own digest. The digest you pin is usually the index's, so the same reference works on a Mac with Apple silicon and on an Intel server.

**Tag and digest together.** You can write `postgres:19-trixie@sha256:ffa9…`. Docker uses the digest and ignores the tag, which stays there for people to read.

**The cost of pinning.** A digest never changes, so it never gets security fixes. A team that pins digests needs a routine (or a bot) that moves the pin forward on purpose. Lesson [13.5](../m13-container-security-at-runtime/13-5-keeping-images-patched.md) covers that.

## 2 · Why it matters

- **"It worked yesterday" often means a tag moved.** Two machines that pulled `postgres:latest` a month apart may run different major versions.
- **A database cannot jump major versions on its own.** PostgreSQL's data files must be upgraded between major versions, a step someone plans. If `latest` moves to a new major under a running service, the next restart does not simply carry on.
- **A digest makes builds and bug reports exact.** "We run `postgres@sha256:ffa9…`" leaves no doubt about what is running.

## 3 · Try it

About fifteen minutes, in the folder from Lesson 4.1, with `postgres:19-trixie` already pulled.

1. Read the digest of the image you pulled:

```bash
cd ~/docker-practice/images
docker image inspect --format '{{index .RepoDigests 0}}' postgres:19-trixie
```

2. Ask the registry what the tag points to now, without downloading anything:

```bash
docker buildx imagetools inspect postgres:19-trixie
```

3. Compare where other tags point:

```bash
docker buildx imagetools inspect --format '{{json .Manifest.Digest}}' postgres:latest
docker buildx imagetools inspect --format '{{json .Manifest.Digest}}' postgres:19
docker buildx imagetools inspect --format '{{json .Manifest.Digest}}' postgres:18
```

4. Save the digest in a file:

```bash
docker image inspect --format '{{index .RepoDigests 0}}' postgres:19-trixie > digest.txt
cat digest.txt
```

5. Pull and list the image by its digest:

```bash
docker pull "$(cat digest.txt)"
docker image ls postgres
```

6. Run the pinned image once and save what it says:

```bash
docker run --rm --label course=docker "$(cat digest.txt)" postgres --version > version.txt
cat version.txt
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 4.2`. It compares `digest.txt` with the digest Docker has for `postgres:19-trixie` and the version in `version.txt` with what the image prints.

**What you should see:** (1) One line, `postgres@sha256:ffa9…`. (2) `MediaType: application/vnd.oci.image.index.v1+json`, a `Digest:` equal to the one in step 1, then a list of `Manifests:`, one per platform (`linux/amd64`, `linux/arm64/v8` and others), each with its own digest, plus `unknown/unknown` entries that hold build attestations. (3) Here `latest` and `19` gave the same digest as step 1, and `18` a different one. On your day they may differ: that is the point. (4) The same `postgres@sha256:…` line. (5) `Status: Image is up to date for postgres@sha256:ffa9…` with nothing downloaded, then two rows with the same image ID: `postgres:19-trixie` and `postgres@sha256:…`. (6) `postgres (PostgreSQL) 19.0 (Debian 19.0-2.pgdg13+1)`. Digests and the exact version on your computer will differ.

## 4 · At work

Find out how your service names its images. These steps only read.

- In every Dockerfile, Compose file and deployment file of your service, mark each image as `latest` or no tag, a major tag, a full version tag, or a digest.
- On a machine where the service runs, `docker image inspect --format '{{index .RepoDigests 0}}' <image>` shows the exact image it runs. Compare two machines.

Questions to bring to the team:

- Which images do we run with `latest` or no tag, and do we know which version that is today?
- Do we pin digests anywhere, and who moves them forward?

## 5 · Check yourself

1. Why can a tag point to a different image tomorrow? **The publisher can push a new image under the same tag at any time.**
2. Is `latest` the newest version? **Not necessarily; it is only the default tag name, pointing wherever the publisher put it.**
3. Why can a digest never point to another image? **It is computed from the image's content; different content gives a different digest.**
4. In `postgres:19-trixie@sha256:ffa9…`, which part does Docker use? **The digest; the tag is there for people.**
5. What do you give up when you pin a digest? **Automatic security fixes: someone has to move the pin forward on purpose.**

## 6 · Container note

In section 4 of your service container record, write for each third-party image whether it is pinned by `latest`, a major tag, a full version tag or a digest today. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Image tags" and "Image digests" in the concepts section, and `docker image pull` (pull by digest).
- Docker documentation: `docker buildx imagetools inspect` command reference.
- Open Container Initiative: Image Format Specification, "Image Index" and "Descriptor" (digests).
- The official PostgreSQL image's page on Docker Hub: its list of supported tags.
- roadmap.sh, "Docker": topic name "Image Tagging Best Practices" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Your phone has a contact called Mum. It's a name that points to a number. If she changes her number, you update the contact, and the same name now rings a different phone.

An image tag works like that contact. It is the part of an image's name after the colon. The PostgreSQL image we use has a tag that says nineteen, for the version, and trixie, for the Debian release under it. The publisher can point it at a new image any time, just by pushing again. Nothing stops them, and nothing tells you.

A digest is different. It's a fingerprint computed from the image itself, a long string of letters and digits. Change one byte of the image, and the fingerprint changes. So a digest can never point to anything else.

Tags move at different speeds. Latest is the fastest. And here's the thing: latest is not a version. It's only the name Docker uses when you don't give one. For PostgreSQL, when a new major version comes out, latest moves to it. The tag nineteen moves at every minor release. Even a tag that names one exact release moves, because official images are rebuilt when their base gets security fixes.

Let's look. I ask Docker for the digest of the image I pulled. Then I ask the registry what the tag points to right now, without downloading anything. It shows an index: one entry per processor type, each with its own digest. The digest I pin is the index's, so the same reference works on an Apple silicon Mac and on an Intel server.

Now I compare tags. In our test, latest, nineteen and our pinned tag all gave the same digest. Eighteen gave another. On your day they may differ, and that's the point: two machines pulling latest a month apart can run different major versions, and a database cannot simply carry on with data from an older major version. Someone has to plan that upgrade.

I save the digest to a file and pull by digest. Nothing is downloaded, because I already have that exact image. Then I run it. It prints its version.

Pinning has a cost: a digest never gets security fixes. Someone has to move it forward on purpose.

Your turn: go through your service's files and mark every image as latest, a major tag, a full version, or a digest.

</details>
