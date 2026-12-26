# Lesson 8.1 · Working with images

**Covers:** the `docker image` commands you use every day: listing, naming (`docker image tag`), reading (`docker image inspect`), removing (`docker image rm`) and cleaning up (`docker image prune`); why a tag is a name and not a copy; what a dangling image is; narrowing every listing with `--filter` and shaping it with `--format`. **Does not cover:** building images (Module [6](../m06-building-images/README.md)), tags and digests of other people's images (Lesson [4.2](../m04-using-third-party-images/4-2-tags-and-digests.md)), why an image is made of layers (Lesson [2.4](../m02-under-the-hood/2-4-union-filesystems-and-layers.md)), or sending images to a registry (Module [12](../m12-container-registries/README.md)).

## 1 · The idea

Think of a shelf of sealed boxes in a storeroom. Each box has a long serial number printed on it and, if you like, one or more sticky labels with names you chose. Taking a label off does not throw the box away. Only when the last label is gone, and nobody is using the box, can you bin it.

An **image** works the same way. Its **image ID** is the serial number: a long hash of its content, shown as 12 characters in listings. A **tag** is a sticky label, `name:version`, that points at an ID. One image can have several tags.

**Every image command lives under `docker image`.** The short names you will meet in other people's notes still work: `docker images` is `docker image ls`, and `docker rmi` is `docker image rm`.

**Listing and shaping.** `docker image ls` shows what is on this computer. Two options make it useful on a busy machine:

- `--filter` keeps only some rows. `--filter label=course=docker` keeps images that carry that label; `--filter dangling=true` keeps images with no name; `--filter reference='dk-m08-notes*'` matches names.
- `--format` chooses the columns with a Go template, for example `--format 'table {{.Repository}}\t{{.Tag}}\t{{.Size}}'`. Without `table`, you get one plain line per image, which is what scripts want.

Most listings can be narrowed with `--filter`. The same two options work on `docker container ls`, `docker volume ls` and `docker network ls`, which the next lessons use.

**Naming.** `docker image tag SOURCE TARGET` adds a second name to an image. Nothing is copied: both names show the same ID, and the disk does not grow.

**Removing.** `docker image rm NAME` removes that name. If it was the image's last name, the image is deleted as well, and Docker prints `Deleted:`. If other names remain, it prints only `Untagged:` and the image stays. Docker refuses to remove an image that a container uses, even a stopped container (Lesson 8.2).

**Dangling images.** A **dangling image** has no name. In listings it appears as `<untagged>` on the Docker Desktop this lesson was written on (older versions print `<none>`). The usual cause is a build without `-t`. On the older classic image store, building again under an existing tag also left the old image dangling; as of 2026-12-18 that is from the docs, because on the Docker Desktop used here (containerd image store) the old image simply disappeared and left nothing behind.

**Cleaning up.** `docker image prune` removes dangling images. With `-a` it removes every image that no container uses, named or not, which on a shared computer includes images you or a colleague need next week. `docker image prune` has no dry-run option, so you preview with the listing that has the same filters:

```
docker image ls --filter dangling=true --filter label=course=docker
docker image prune --filter label=course=docker
```

Two `--filter label=...` options must both match, so adding `--filter label=practice=m08` narrows the cleanup to this module's objects.

**Images are labelled when built.** `docker build --label course=docker ...` puts the label on the image. An image you pulled has none of your labels, so a filtered prune never touches it.

## 2 · Why it matters

- **You read before you delete.** A listing with the same filters shows exactly what a prune will look at.
- **Tags are cheap.** Adding a name costs nothing, so a release can carry `1.4.2` and `stable` at once, and moving `stable` is one command.
- **Dangling images pile up.** Every build without a tag leaves one. They are small one by one and add up over months.

## 3 · Try it

About fifteen minutes. Every object you make has two labels: `course=docker` (the whole course) and `practice=m08` (this module).

1. Get the module's starting point:

```bash
bash ~/docker-course/practice/m08-cli.sh
cd ~/docker-practice/cli
```

2. Build version 1, make a small change, build version 2:

```bash
docker build --label course=docker --label practice=m08 -t dk-m08-notes:1 .
echo "# version 2" >> app/server.py
docker build --label course=docker --label practice=m08 -t dk-m08-notes:2 .
```

3. Give version 2 a second name, then list your images only and save the list:

```bash
docker image tag dk-m08-notes:2 dk-m08-notes:stable
docker image ls --filter label=course=docker --filter label=practice=m08 --format 'table {{.Repository}}\t{{.Tag}}\t{{.ID}}\t{{.Size}}' | tee images.txt
```

4. Read the full IDs of the two names and save them:

```bash
docker image inspect --format '{{.Id}}' dk-m08-notes:2 dk-m08-notes:stable | tee ids.txt
```

5. Remove the extra name and save what Docker says:

```bash
docker image rm dk-m08-notes:stable 2>&1 | tee untag.txt
```

6. Make a dangling image: build once more without `-t`, then look for it with the preview listing:

```bash
echo "# version 3" >> app/server.py
docker build --label course=docker --label practice=m08 .
docker image ls --filter dangling=true --filter label=course=docker --filter label=practice=m08 | tee dangling.txt
```

7. Remove it with a filtered prune. Docker asks you to confirm; read the question, then answer `y`. Save the output, then list again:

```bash
docker image prune --filter label=course=docker --filter label=practice=m08 | tee image-prune.txt
docker image ls --filter dangling=true --filter label=course=docker --filter label=practice=m08 | tee after-prune.txt
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 8.1`. It reads the six files you saved and checks that both names share one ID, that removing a name only untagged it, and that the prune removed the dangling image.

**What you should see:** (1) The ready folder, then no output from `cd`. (2) Two build logs. The first runs the slow index step (a few seconds); the second reuses everything above the last `COPY`. On Docker Desktop each ends with a `View build details` line. (3) A table with three rows, `dk-m08-notes` with tags `2`, `stable` and `1`, each about 258MB; `2` and `stable` show the same ID (yours differ). (4) Two identical lines, `sha256:03479efa…` (64 hex characters). (5) `Untagged: dk-m08-notes:stable` and nothing else. (6) A build log (about a second, because the layers are cached) and a listing with one row whose repository is `<untagged>`. (7) The question `WARNING! This will remove all dangling images. Are you sure you want to continue? [y/N]`, then `Deleted Images:` with a few `untagged:` and `deleted:` lines and a small `Total reclaimed space`; the last listing shows only its header.

## 4 · At work

Everything here only reads.

- Run `docker image ls`. Which of these images does your team build? Which did someone pull once and forget?
- Run `docker image ls --filter dangling=true`. How many are there, and how much space do they take?
- For your service's image, run `docker image inspect --format '{{.Id}} {{.Architecture}} {{json .Config.Labels}}' yourservice:tag` and see which labels it carries.

Removing images of a shared computer, a build server or a CI runner is something to agree with your team first.

Questions to bring to the team:

- Do our builds put a label on every image, so a cleanup can find ours and only ours?
- Which tags do we keep, and who moves `stable` (or `latest`) and when?

## 5 · Check yourself

1. What is the difference between an image ID and a tag? **The ID is a hash of the content; a tag is a name you give that points at an ID, and one image can have several.**
2. You run `docker image rm myapp:stable`, and it prints only `Untagged:`. What happened? **The image still has another name, so Docker removed the label and kept the image.**
3. What is a dangling image? **An image with no name, shown as `<untagged>` or `<none>`, for example left by a build without `-t`.**
4. How do you see what `docker image prune --filter label=course=docker` will look at? **List with the same filters: `docker image ls --filter dangling=true --filter label=course=docker`.**
5. Why avoid `docker image prune -a` on a shared computer? **It removes every image no container uses, whoever owns it, not only dangling ones.**

## 6 · Container note

In section 8 of your service container record, write how your service's image is labelled and named today (for example whether builds set a label, and which tags exist), and one filter you will use to list only your team's images. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: `docker image ls`, `docker image tag`, `docker image rm`, `docker image prune` and "Format command and log output", in the CLI reference on docs.docker.com.
- Docker documentation: "containerd image store" (Docker Desktop).
- roadmap.sh, "Docker": topic names "Image Management" and "Docker CLI" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Picture a storeroom with sealed boxes on a shelf. Every box has a serial number printed on it, and you can stick on as many name labels as you like. Peel a label off and the box stays. Only when the last label is gone, and nobody is using the box, can you throw it away.

That is how Docker images work. The image ID is the serial number, a hash of the content. A tag is a sticky label that points at it. Add a second tag with docker image tag, and nothing is copied. Both names show the same ID.

Remove a name with docker image rm. If another name is left, Docker prints "untagged" and keeps the image. If it was the last name, Docker prints "deleted".

Some images have no name at all. We call them dangling. A build without a tag leaves one. They show up as "untagged" in the list.

To see them, list with a filter. You can filter for dangling images, or for images that carry your own label. And the format option lets you choose the columns, so a script gets exactly what it needs.

Cleaning up is the same listing, with the word prune. Docker image prune removes dangling images. But there is no dry run. So you run the listing first, with the very same filters, and read it. Only then do you prune.

And be careful with the option that means all. It removes every image that no container uses. On a shared machine, that is not only yours.

Let us try it on the practice service. We build version one, change one line, and build version two. Then we give version two a second name, "stable". List the images with the label filter, and you see three rows. Look at the IDs: version two and stable share one. Nothing was copied.

Now remove "stable". Docker prints "untagged", and nothing else. The image is still there under its other name. Build once more without a tag, and the list shows one image called "untagged". That is a dangling image. Preview it with the filter, prune it with the same filter, and list again. Empty.

Your turn: run docker image ls on your computer, and find the dangling ones.

</details>
