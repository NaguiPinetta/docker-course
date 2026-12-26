# Lesson 7.1 · Choosing a small, maintained base image

**Covers:** what the base image is and why it is most of your image; the three common families (full, slim, Alpine) and what each costs; why a file deleted in a later step still counts towards the size; four questions that tell you whether a base image is maintained. **Does not cover:** separate build and run stages that leave the build tools behind (Lesson [6.5](../m06-building-images/6-5-multi-stage-builds.md)), running as a non-root user (Lesson [7.2](7-2-running-as-a-non-root-user.md)), pinning the base to a digest (Lesson [7.4](7-4-pinning-base-images-and-dependencies.md)), finding known vulnerabilities (Lesson [7.5](7-5-scanning-images-and-reading-the-report.md)), or tagging your own images (Lesson [12.3](../m12-container-registries/12-3-image-tagging-best-practices.md)).

## 1 · The idea

Think of packing for a weekend away. You can take a small bag with what you will use, or the whole wardrobe. Every kilo is carried, checked and paid for, whether you wear it or not.

An image is the same. Every computer that pulls it downloads it, every scan reads it, every start unpacks it. So what goes in matters, and most of what goes in comes from one line: `FROM`. The **base image** is the image your Dockerfile starts from. It holds a small operating system's worth of files (a shell, the C library, a package manager, many tools) plus the language runtime. Your own code is a thin layer on top. In the practice service the base is nearly all of it: about 256 MB of a 258 MB image.

**Three families of base image.** The official Python images show the pattern:

- **Full** (`python:3.15`): Debian with compilers, headers and many extra tools. It is made for building, and it is the largest.
- **Slim** (`python:3.15-slim-trixie`): the same Debian (trixie is the name of Debian 13), with almost everything Python does not need taken out. No compiler, no `curl`. This is the course's default.
- **Alpine** (`python:3.15-alpine3.25`): Alpine Linux, built to be tiny. It uses `musl` instead of the usual C library, and `BusyBox` instead of the usual tools. There is no `bash` and no `apt-get`; packages come from `apk`. The cost: software prebuilt for the usual C library may not run or may need compiling, and commands you know have different options. Test your service on it first.

A fourth family exists: **minimal images with no shell and no package manager** (for example "distroless" images, or the empty `scratch`). They are the smallest, and you cannot open a shell inside. This lesson does not run them. The full image is several times the size of slim, and Alpine is smaller again; Step 3 measures slim and Alpine on your computer.

**A later layer can hide a file but never remove it.** Each instruction adds a layer on top of the earlier ones (Lesson [2.4](../m02-under-the-hood/2-4-union-filesystems-and-layers.md)). If one `RUN` downloads a 40 MB tool and a later `RUN` deletes it, the deleting layer only marks the file as gone. The 40 MB is still in the layer below, and every copy of the image carries it. Download, use and delete in the same `RUN`, joined with `&&`, and the file never reaches a layer. The same goes for package lists. Better still, keep files out of the build (Lesson [6.3](../m06-building-images/6-3-build-context-and-dockerignore.md)).

**Is the base maintained?** A small image that nobody updates is worse than a larger one that is. Four questions, answered from the image's page and the project's own site:

1. Who publishes it, and is the source public? (Lesson [4.1](../m04-using-third-party-images/4-1-finding-images-you-can-trust.md).)
2. When was this tag last rebuilt? A tag unchanged for a year gets no security fixes from its base.
3. Which operating-system release is it built on, and does it still get updates? Debian and Alpine publish support dates on their own sites; write the date down.
4. Does the language version still get fixes?

## 2 · Why it matters

- **Size is time.** A smaller image downloads, starts and scales faster, in CI and on every machine.
- **Less in it, less to attack.** Every package is code that can have a flaw. In Lesson 7.5 the same service has far fewer findings on Alpine than on slim.
- **Layers add up.** Deleting in a later step saves nothing.
- **A maintained base is a free upgrade.** When the publisher rebuilds, you get fixes by building again.

## 3 · Try it

About fifteen minutes. Docker needs the network once, for the Alpine image.

1. Get the starting point and read its Dockerfile. It makes a "tool" (40 MB of random bytes standing in for a download), uses it, and deletes it in a later step:

```bash
bash ~/docker-course/practice/m07-size.sh
cd ~/docker-practice/size
cat Dockerfile
```

2. Build it and look at the size and at the layers:

```bash
docker build --label course=docker -t dockercourse/notes-api:size .
docker image ls dockercourse/notes-api:size
docker history dockercourse/notes-api:size
```

3. Pull the Alpine variant of the base and compare the two bases:

```bash
docker pull python:3.15-alpine3.25
docker image ls python
```

4. Open `Dockerfile` and join the three `RUN` lines into one, so the file is made, used and deleted in the same step:

```
RUN head -c 40000000 /dev/urandom > /tmp/toolbox.bin \
 && python tools/build_index.py \
 && rm /tmp/toolbox.bin
```

Build again and compare:

```bash
docker build --label course=docker -t dockercourse/notes-api:size .
docker image ls dockercourse/notes-api:size
```

5. Try the same service on Alpine: copy your Dockerfile with a new `FROM` line, build it, and list both:

```bash
sed 's/^FROM .*/FROM python:3.15-alpine3.25/' Dockerfile > Dockerfile.alpine
docker build -f Dockerfile.alpine --label course=docker -t dockercourse/notes-api:size-alpine .
docker image ls --filter 'reference=dockercourse/notes-api:size*'
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 7.1`. It builds your folder, compares the image with the size of the slim base (the 40 MB must be gone), checks the base has a version tag, and asks for `/health`.

**What you should see:** (1) A Dockerfile with `RUN head -c 40000000 /dev/urandom > /tmp/toolbox.bin`, then `RUN python tools/build_index.py`, then `RUN rm /tmp/toolbox.bin`. (2) `docker image ls` shows about 338 MB under DISK USAGE (unpacked on disk) and about 95 MB under CONTENT SIZE (stored and downloaded). `docker history` shows a layer of about 40 MB for the `head` line and a few kB for `rm`: the deleted file is still there. (3) Two Python bases, measured on Docker Desktop on an Apple-silicon Mac on 2026-12-18 (yours may differ):

```
IMAGE                     ID             DISK USAGE   CONTENT SIZE
python:3.15-alpine3.25    13776e2caf0d       85.6MB         20.8MB
python:3.15-slim-trixie   b70a7fb3e60c        256MB         56.6MB
```

(4) After the fix, about 258 MB on disk: 80 MB less. Compare DISK USAGE only: the CONTENT SIZE of a multi-platform base counts every platform in its index, so it can look larger than an image built on it. The `head` layer now holds only the index, about 3 MB. (5) The Alpine build takes a few seconds, and the list shows `dockercourse/notes-api:size` at about 258 MB and `dockercourse/notes-api:size-alpine` at about 89 MB. The service runs on both.

## 4 · At work

Read what your service's image is made of; this changes nothing.

- `docker image ls yourservice` and `docker history yourservice:tag`: which layers are the biggest? Start with one you cannot explain.
- Which family is your base: full, slim, Alpine, minimal? Did the team choose it, or did a tutorial?
- Look for a `RUN` that deletes something an earlier `RUN` made. Agree with your team before changing a shared Dockerfile.
- Open the base image's page: who publishes it, when was your tag last rebuilt, and until when does its operating-system release get updates?

Questions to bring to the team:

- Does our service need anything only the full image has, or can it run on slim? Did anyone try?
- Who watches the support date of our base image, and where is it written down?

## 5 · Check yourself

1. Where does most of a small service's image size come from? **From the base image named in `FROM`; your own code is a thin layer on top.**
2. A `RUN` downloads a 40 MB file and the next `RUN` deletes it. How big is the image? **It still carries the 40 MB: the deleting layer only hides the file.**
3. How do you stop a temporary file from reaching the image? **Create, use and delete it in the same `RUN`, joined with `&&`, or keep it out of the build.**
4. Name one cost of choosing Alpine. **It uses `musl` and BusyBox, so some software needs compiling or does not run; test your service on it.**
5. Why is a tiny base that nobody rebuilds a poor choice? **It gets no security fixes, so you carry old flaws.**

## 6 · Container note

In section 7 of your service container record, write the base image of your service, the size of its image today, and a size you would be happy with. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Building best practices" and the Dockerfile reference (`FROM`, `RUN`), in the Build section of docs.docker.com.
- The Docker Official Image pages for Python, Debian and Alpine on Docker Hub, for the variants and their release names.
- Debian and Alpine release pages on their own websites, for support dates (read them on the day).
- roadmap.sh, "Docker": topic names "Image Size and Security" and "Docker Hub" (used as a topic list only).

Sizes in this lesson were measured on Docker Desktop (Apple silicon) on 2026-12-18. All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of packing for a weekend. A small bag, or the whole wardrobe. The airline does not ask why. Every kilo is carried, checked and paid for.

An image is the same. Every computer that pulls it downloads all of it. Every scan reads all of it. And most of it comes from one line: FROM. The base image is a small operating system, with a shell, tools and your language runtime. Your code is a thin layer on top. In our practice service, the base is two hundred and fifty-six megabytes of a two hundred and fifty-eight megabyte image.

You mostly choose between three families. The full image has compilers and is the biggest, made for building. The slim image is the same Debian with almost everything not needed to run taken out. Alpine is tiny, but it uses a different C library and different tools. It has its own package manager, some commands you know behave differently, and software built for the usual library may not run. Test before you commit. A fourth family has no shell at all. It is the smallest, and you cannot open a shell inside it.

Now the trap. Layers only add. If one step downloads a forty-megabyte tool and a later step deletes it, the file is hidden, not gone. The forty megabytes are still in the layer below, and everyone who pulls the image carries them. Look at docker history and you see the layer, with a tiny one for the delete on top.

The fix is simple. Download, use and delete in the same RUN. The file never reaches a layer. In the Try it, that takes the image from three hundred and thirty-eight to two hundred and fifty-eight megabytes.

One more question, and it matters as much as size: is the base maintained? Who publishes it? When was the tag last rebuilt? Does its operating system release still get updates, and until when? A tiny image nobody rebuilds is worse than a bigger one somebody does.

Your turn: run docker history on your own image and find the biggest layer you cannot explain.

</details>
