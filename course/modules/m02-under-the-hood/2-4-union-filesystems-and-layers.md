# Lesson 2.4 · Union filesystems and layers

**Covers:** what an image layer is; how a union filesystem (overlayfs) stacks read-only layers and one writable layer into the single folder tree a container sees; copy-on-write and deletion markers; why layers are shared between images; why a file deleted in a later layer still makes the image bigger; reading layers with `docker history` and `docker image inspect`. **Does not cover:** when the build reuses a layer from the cache (Lesson [6.4](../m06-building-images/6-4-efficient-layer-caching.md)), what each Dockerfile instruction does (Lesson [6.2](../m06-building-images/6-2-the-dockerfile-instructions.md)), separate build and run stages (Lesson [6.5](../m06-building-images/6-5-multi-stage-builds.md)), or choosing a smaller base image (Lesson [7.1](../m07-image-size-and-security/7-1-choosing-a-small-maintained-base-image.md)).

## 1 · The idea

Think of an overhead projector with a stack of transparent sheets. The bottom sheet has a map. The next one adds roads, the next one city names. Looking down from the top, you see one picture. To "remove" a road you cannot scratch it off the sheet below; you put a new sheet on top with a white patch over it. The road is still in the stack, just covered.

An image is such a stack. Each **layer** is a set of file changes: files added, changed or deleted compared with the layers below. A Dockerfile instruction that changes files (`COPY`, `RUN`) makes one layer; instructions that only set something (`ENV`, `CMD`, `EXPOSE`) make none, only a line in the image's history.

**A union filesystem shows the stack as one folder tree.** On Linux, Docker uses **overlayfs**. It takes the image's layers as read-only lower folders, adds the container's empty writable layer (Lesson 2.1) on top, and presents the merged result as the container's `/`. Where two layers have the same file, the upper one wins.

**Copy-on-write.** When a container changes a file that lives in a lower layer, overlayfs first copies the whole file up into the writable layer and changes the copy. The image's copy stays as it was. Changing one line in a large file therefore copies the large file.

**Deleting leaves a marker.** A lower layer can never change, so deleting one of its files puts a small marker (a "whiteout") in the upper layer that hides it. The file's bytes stay in the lower layer. In an image this means: if one `RUN` downloads a 50 MB archive and a later `RUN` deletes it, the image still carries those 50 MB, and so does every copy anyone pulls. Create and remove temporary files in the same `RUN`.

**Layers are shared.** Each layer is identified by a digest, a fingerprint of its content (`sha256:…`). Two images built on `python:3.15-slim-trixie` list the same base layers and store them once. Pulling a new version of your image downloads only the layers that changed.

**Two ways to read the stack.** `docker history <image>` lists one row per instruction, newest first, with the size each one added. `docker image inspect` lists the layer digests under `RootFS.Layers`, oldest first. Recent Docker versions show two sizes in `docker image ls`: disk usage (unpacked on your disk) and content size (compressed, as downloaded).

## 2 · Why it matters

- **Image size is decided layer by layer.** Deleting a file "later" never shrinks an image. Knowing this turns a mysterious 400 MB image into a short list of fat layers to fix.
- **Shared layers make updates cheap.** A shared base and a small top layer mean fast pulls and less disk on every machine that runs your service.
- **Secrets in a layer stay in the image.** A key file copied in one step and deleted in the next can still be read from the image. Lesson 7.3 shows how to keep secrets out.

## 3 · Try it

About fifteen minutes. The practice folder's Dockerfile has a wasteful layer on purpose: `head -c 50000000 /dev/urandom` writes 50 MB of random bytes, standing in for a downloaded archive, and the next step deletes it.

1. Go to your practice folder (made in Lesson 2.1) and read the stack of the base image:

```bash
cd ~/docker-practice/hood
docker history python:3.15-slim-trixie
docker image inspect --format '{{range .RootFS.Layers}}{{println .}}{{end}}' python:3.15-slim-trixie
```

2. Read the Dockerfile and build it:

```bash
cat Dockerfile
docker build --label course=docker -t dockercourse/notes-api:layers .
```

3. Look at the result: its size, its history and its layer digests:

```bash
docker image ls dockercourse/notes-api:layers
docker history dockercourse/notes-api:layers
docker image inspect --format '{{range .RootFS.Layers}}{{println .}}{{end}}' dockercourse/notes-api:layers
```

4. Check that the file is really gone for a container, then see the stack the container's `/` is made of:

```bash
docker run --rm --label course=docker dockercourse/notes-api:layers ls /tmp
docker run --rm --label course=docker dockercourse/notes-api:layers grep " / " /proc/mounts
```

5. Open `Dockerfile` in your editor and join the two lines into one `RUN`, so the file is made and deleted in the same layer:

```
RUN head -c 50000000 /dev/urandom > /tmp/download.bin && rm /tmp/download.bin
```

6. Build again and compare:

```bash
docker build --label course=docker -t dockercourse/notes-api:layers .
docker image ls dockercourse/notes-api:layers
docker history dockercourse/notes-api:layers
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 2.4`. It builds your folder and compares the image's size with the size of `python:3.15-slim-trixie`.

**What you should see:** (1) Nine rows for the base image, newest first, such as `CMD ["python3"]` with `0B`, a `RUN` with `76.8MB` (Python itself) and the bottom Debian layer with `110MB`; then four `sha256:` digests (here `1f75…`, `aca2…`, `0da0…`, `8185…`). Your rows and digests may differ on another processor type. (2) The eight-line Dockerfile, then a build of about seven seconds here, most of it the index step. (3) A disk usage of about `358MB` here; in the history, `RUN /bin/sh -c head -c 50000000 /dev/urandom…` with `50MB` and above it `RUN /bin/sh -c rm /tmp/download.bin…` with only `8.19kB`; nine digests, the first four identical to the base image's. (4) An empty `/tmp`; then one long `overlay / overlay` line with `lowerdir=` listing ten read-only folders and `upperdir=` the writable one, trimmed here: `lowerdir=/var/lib/…/snapshots/5563/fs:…,upperdir=/var/lib/…/snapshots/5564/fs`. (6) A disk usage of about `258MB` and a content size about 50 MB smaller than before (`105MB` became `55.2MB` here). Disk usage dropped by 100 MB because Docker keeps each layer twice on disk, compressed as downloaded and unpacked. The history has one `RUN` row of `4.1kB` where the two were. Sizes and numbers may differ slightly on your machine.

## 4 · At work

Read your service's image layer by layer. These commands only read.

- `docker history <your image>` and note the three biggest rows. Which instruction made each, and is all of that needed at run time?
- Look for a step that downloads, unpacks or installs something and a later step that removes files. The removal saved nothing.
- `docker image inspect --format '{{range .RootFS.Layers}}{{println .}}{{end}}' <your image>`: compare the first digests with those of the base image the Dockerfile names.

Questions to bring to the team:

- Which layers of our image are the biggest, and could any of them be smaller or cleaned up in the same step?
- Has a secret or key ever been copied into the image, even if a later step deleted it?

## 5 · Check yourself

1. What is an image layer? **A set of file changes (added, changed, deleted) on top of the layers below, usually made by one Dockerfile instruction.**
2. What does overlayfs do for a container? **It merges the image's read-only layers and the container's writable layer into one folder tree.**
3. A container edits one line of a large file from the image. What is stored in its writable layer? **A full copy of the file with the change (copy-on-write).**
4. One `RUN` downloads 50 MB and the next `RUN` deletes it. How much bigger is the image? **About 50 MB: the bytes stay in the first layer; the deletion only hides them.**
5. Why do two images built on the same base not use twice the disk for it? **They share the base layers, which have the same digests and are stored once.**

## 6 · Container note

In section 2 of your service container record, write your image's size today and its biggest layer (the instruction and its size from `docker history`). Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Linux kernel documentation: "Overlay Filesystem" (lower and upper directories, whiteouts, copy up).
- Docker documentation: "Storage drivers" and "OverlayFS storage driver", in the Engine storage section.
- Docker documentation: `docker image history` and `docker image inspect` command references.
- Open Container Initiative: Image Format Specification, "Image Layer Filesystem Changeset".
- roadmap.sh, "Docker": topic name "Union Filesystems" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Remember overhead projectors? You stack transparent sheets. A map on the bottom, roads on the next sheet, names on the next. From the top, you see one picture. And if you want to remove a road, you can't scratch it off the sheet below. You add a new sheet with a white patch over it. The road is still in the stack. It's just covered.

A Docker image is that stack. Every Dockerfile step that changes files makes a layer: the files it added, changed or deleted. Linux merges the layers with a union filesystem called overlayfs. The image's layers sit underneath, read-only. The container's own writable layer goes on top. The program inside sees one ordinary folder tree.

Two rules follow. First, copy on write. If a container changes a file from the image, the whole file is copied up into its writable layer first. The image never changes. Second, deleting only covers. A deleted file gets a small marker on top that hides it. The bytes are still below.

Let's see what that costs. This Dockerfile writes fifty megabytes of random data in one step, standing in for a downloaded archive, and deletes it in the next step. The container's temp folder is empty. But the image takes three hundred fifty-eight megabytes on disk. Docker history shows why: one row of fifty megabytes, and above it the delete, eight kilobytes. The file is gone from view, not from the image.

Now I join the two lines into one run step: download and delete in the same layer. Rebuild. Two hundred fifty-eight megabytes. That is fifty megabytes less for every machine that pulls the image, and a hundred less on my disk, where each layer is kept both packed and unpacked.

One more thing. Every layer has a fingerprint, called a digest, and the first four are the same as in the Python base image. Images built on the same base share those layers and store them once.

The same rule matters for secrets. A key copied in one step and deleted in the next is still in the image for anyone who has it.

Your turn: run docker history on your service's image, find the three biggest rows, and ask whether each one is needed at run time.

</details>
