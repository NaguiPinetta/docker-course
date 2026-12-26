# Lesson 1.3 · Package managers: apt, apk and dnf

**Covers:** what a package and a package manager are; the three you will meet in images (apt on Debian and Ubuntu, apk on Alpine, dnf on Fedora and the Red Hat family); how to tell which one an image uses; why a package name differs between them; installing a tool in a Dockerfile without leaving the package lists in the image. **Does not cover:** a language's own package manager such as pip or npm (Lesson [1.5](1-5-programming-languages-and-their-runtimes.md)), choosing a base image (Lesson [7.1](../m07-image-size-and-security/7-1-choosing-a-small-maintained-base-image.md)), pinning package versions (Lesson [7.4](../m07-image-size-and-security/7-4-pinning-base-images-and-dependencies.md)), or how layers store files (Lesson [2.4](../m02-under-the-hood/2-4-union-filesystems-and-layers.md)).

## 1 · The idea

Think of a phone's app store. You do not hunt the web for an installer; you name the app, the store fetches it from a trusted place, checks it, installs it with whatever it needs, and remembers that it is there. Linux distributions have had stores like that for decades, run from the command line.

A **package** is one program (or library) in an archive, plus a note of what it needs: its **dependencies**. A **package manager** is the tool that downloads packages from a **repository** (the distribution's trusted server), works out the dependencies, installs everything and records what it did. Before it can find a package, it needs the repository's **index**: the list of every package and version on offer.

**Three families, three tools.** Which one an image uses depends on the Linux distribution it was built from:

| Family | Images you will meet | Tool | Package files |
|---|---|---|---|
| Debian and Ubuntu | `python:3.15-slim-trixie`, `ubuntu:24.04`, most official language images | `apt-get` (and `apt` by hand) | `.deb` |
| Alpine | `alpine:3.22`, the `-alpine` variants of official images | `apk` | `.apk` |
| Fedora and the Red Hat family | `fedora:45`, Red Hat UBI, Rocky Linux, AlmaLinux | `dnf` (or `microdnf` in minimal images) | `.rpm` |

`cat /etc/os-release` in any of them says which distribution you are in. In scripts and Dockerfiles use `apt-get` rather than `apt`: `apt` is made for people at a keyboard and warns that its output may change between versions.

**Same tool, different names.** The SQLite command-line tool is the package `sqlite3` on Debian and `sqlite` on Alpine and Fedora. Names, versions and even the set of available packages differ between families. A Dockerfile line copied from a blog for another distribution often fails with "unable to locate package". Search the distribution's package site, or run `apt-cache search`, `apk search` or `dnf search` in a throwaway container.

**Slim images ship without an index.** To stay small, the Debian-based images delete the downloaded index when they are built. So the first `apt-get install` in a fresh container fails to find anything; you run `apt-get update` first to download the index (about 10 MB to download and 21 MB on disk on the writer's Mac), then install. `apk add --no-cache` fetches the index, installs and keeps nothing. `dnf` downloads its metadata on every run unless it has a cache, and `dnf clean all` removes it afterwards.

**Installing in a Dockerfile: one RUN, cleaned in the same step.** Each `RUN` line becomes a layer, and a file stored in one layer stays in the image even if a later step deletes it. So update, install and clean up in a single `RUN`:

```
RUN apt-get update \
 && apt-get install -y --no-install-recommends sqlite3 \
 && rm -rf /var/lib/apt/lists/*
```

`-y` answers "yes" to the install question, since no one is there to type it. `--no-install-recommends` installs what the package needs, not what it merely suggests. The last line deletes the index before the layer is saved. On Alpine the same job is `RUN apk add --no-cache sqlite`; on Fedora, `RUN dnf install -y sqlite && dnf clean all`.

**Separate lines go stale.** A `RUN apt-get update` on its own line is cached by the build like any other step (Lesson 6.4). Weeks later a new `apt-get install` line runs against that old cached index and may fail or fetch outdated versions. Joining them keeps the index exactly as fresh as the install.

## 2 · Why it matters

- **Your service may need more than its code.** Database clients, image libraries, certificates and fonts come from the distribution's package manager, and the Dockerfile has to say so.
- **Copied install lines break across families.** Knowing which family a base image belongs to explains most "unable to locate package" errors in a minute.
- **Careless installs make big images.** An index left in a layer adds megabytes that every server downloads, for no benefit.

## 3 · Try it

About twenty minutes. Steps 1 to 3 install the same tool in three families; steps 4 to 6 fix a Dockerfile that installs it carelessly. Steps 2 and 3 need two more images. Download them once:

```bash
docker pull alpine:3.22
docker pull fedora:45
```

1. In a throwaway Debian-based container, try to install the SQLite tool, then do it properly:

```bash
docker run --rm --label course=docker -it python:3.15-slim-trixie bash
sqlite3 --version
apt-get install -y sqlite3
apt-get update
apt-get install -y --no-install-recommends sqlite3
sqlite3 --version
exit
```

2. Do the same on Alpine, in one line:

```bash
docker run --rm --label course=docker alpine:3.22 sh -c "apk add --no-cache sqlite && sqlite3 --version"
```

3. And on Fedora:

```bash
docker run --rm --label course=docker fedora:45 sh -c "dnf install -y sqlite && sqlite3 --version && dnf clean all"
```

4. Get the lesson's starting point, read the Dockerfile, build it and look at its layers:

```bash
bash ~/docker-course/practice/m01-packages.sh
cd ~/docker-practice/packages
cat Dockerfile
docker build --label course=docker -t dockercourse/notes-api:packages-before .
docker history dockercourse/notes-api:packages-before
```

5. Open `Dockerfile` in your editor. Replace the two `apt-get` lines with the single `RUN` from section 1, then build again under the final tag:

```bash
docker build --label course=docker -t dockercourse/notes-api:packages .
```

6. Compare the two images and use the tool:

```bash
docker history dockercourse/notes-api:packages
docker image ls dockercourse/notes-api
docker run --rm --label course=docker dockercourse/notes-api:packages sqlite3 --version
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 1.3`. It reads your Dockerfile, builds it (this check lets the build use the network, because `apt-get` downloads from the Debian servers), and runs the image to see that `sqlite3` works and no package lists were left behind.

**What you should see:** (1) `bash: sqlite3: command not found`; then `E: Unable to locate package sqlite3`; `apt-get update` fetches the index (`Fetched 10.0 MB in 5s`, your numbers differ); the install says `The following NEW packages will be installed: sqlite3` and prints a few `debconf` warnings that are harmless in a container; then a version line starting with `3.`. (2) `fetch https://dl-cdn.alpinelinux.org/…` twice, four packages installed (`ncurses-terminfo-base`, `libncursesw`, `readline`, `sqlite`), and a version line. (3) `Updating and loading repositories`, a table of what will be installed, `Complete!`, a version line, and `dnf clean all` reporting how much metadata it removed (89 MiB on the writer's run). It takes about 15 seconds. (4) Two separate `RUN` lines for `apt-get`; the build runs both; in the history, `RUN /bin/sh -c apt-get update` is about 21.5 MB and the install about 856 kB. (5) The build runs the new single `RUN` (about 8 seconds). (6) The history has one install layer of about 860 kB and no 21.5 MB layer; `docker image ls` shows the new image smaller than the old one (259 MB against 297 MB on disk on the writer's Mac); `sqlite3` prints its version.

## 4 · At work

Find out what your service installs beyond its code. Reading changes nothing.

- If there is a Dockerfile, list every `apt-get install`, `apk add`, `dnf install` or `yum install` line and what each package is for. Is the index cleaned in the same `RUN`?
- Check the base image's family: the `FROM` line usually says it (`-slim`, `-alpine`, `ubi`), and `docker run --rm <image> cat /etc/os-release` confirms it.
- Without a Dockerfile, look at how the service is installed on servers today: a setup script, a wiki page, or the packages someone installed by hand years ago. That list is what the image will need.

Questions to bring to the team:

- Which system packages does our service need at run time, and which only at build time?
- Which Linux family do our servers and images use today, and do we want to keep it?

## 5 · Check yourself

1. Which package manager does an image based on `alpine:3.22` use? **apk.**
2. Why does `apt-get install` fail in a fresh `python:3.15-slim-trixie` container? **The image ships without the package index; run `apt-get update` first.**
3. Why must `rm -rf /var/lib/apt/lists/*` be in the same `RUN` as the install? **A file saved in one layer stays in the image, even if a later step deletes it.**
4. What does `--no-install-recommends` change? **apt installs only what the package needs, not the extras it recommends.**
5. A line copied from a blog says `apk add sqlite`, but your base image is Debian-based. What do you write instead? **`apt-get update && apt-get install -y --no-install-recommends sqlite3`, cleaning the lists in the same `RUN`.**

## 6 · Container note

In section 1 of your service container record, write the system packages your service needs to run (not its language libraries), and the Linux family it runs on today. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Debian documentation: `apt-get(8)` manual page, and the Debian Administrator's Handbook chapter on APT.
- Alpine Linux wiki: "Alpine Package Keeper".
- Fedora documentation: "Using the DNF software package manager".
- Docker documentation: "Building best practices", the section on `apt-get` in `RUN`.
- roadmap.sh, "Docker": topic name "Package Managers" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

On your phone, you don't hunt the web for installers. You open the app store, name the app, and the store fetches it from a trusted place, with everything it needs. Linux has had stores like that for decades. They are called package managers.

A package is one program in an archive, plus a note of what else it needs. The package manager downloads it from the distribution's repository, installs it and its dependencies, and remembers what it did.

In containers you will meet three families. Debian and Ubuntu use apt. Alpine uses apk. Fedora and the Red Hat family use dnf. A small text file inside every image tells you which distribution you are in.

Let's install the same tool, the command line for the SQLite database, in each family. First the Python image, which is Debian. The tool is not there, so we ask apt to install it, and apt says: unable to locate package. Nothing is broken. Slim images delete the package index to stay small. We update first, which downloads the index, about ten megabytes. Now the install works.

On Alpine it takes one command. But note the name: the package is called sqlite there, and sqlite three on Debian. Names differ between families, which is why install lines copied from a blog so often fail.

On Fedora, dnf loads a lot of metadata first, and we tell it to clean that up afterwards.

Now the same job in a Dockerfile. The careless version updates in one step and installs in the next. The image history shows the problem. The update layer holds more than twenty-one megabytes of index, and it stays in the image. Deleting it in a later step wouldn't help: a file saved in one layer stays there.

The fix is one single step that updates, installs only what is needed, and removes the index again. Build it, and the twenty-one megabyte layer is gone, the image is smaller, and the tool still works.

There's a second reason to keep them together. An update step on its own gets cached. Weeks later, a new install runs against an old index. Joined together, they are always equally fresh.

Your turn: list the system packages your service needs, and find out which Linux family it runs on.

</details>
