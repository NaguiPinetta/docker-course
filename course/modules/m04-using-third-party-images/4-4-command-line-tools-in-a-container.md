# Lesson 4.4 · Command-line tools in a container

**Covers:** running a command-line tool from an image instead of installing it; the pattern `docker run --rm -v "$PWD":/work -w /work <image> <command>`; who owns the files a tool writes, and `--user "$(id -u):$(id -g)"`; keeping the command short with an alias; what this costs. **Does not cover:** bind mounts in depth (Lesson [5.3](../m05-data-persistence/5-3-bind-mounts.md)), users and file permissions in general (Lesson [1.4](../m01-linux-and-app-basics-for-containers/1-4-users-groups-and-file-permissions.md)), running your service's tests in a container (Lesson [11.3](../m11-developer-experience/11-3-running-tests-in-containers.md)), or a full development environment in a container (Lesson [11.4](../m11-developer-experience/11-4-dev-containers.md)).

## 1 · The idea

Think of a tool library: you borrow a drill for an afternoon instead of buying one. You use it on your own wall, give it back, and nothing stays in your cupboard.

Many tools ship as images: linters, formatters, database clients, cloud command-line tools, other versions of a language. Instead of installing one, you run it in a container that sees only the folder you give it, and the container is removed when the tool ends.

**The pattern** has four parts:

```
docker run --rm -v "$PWD":/work -w /work bash:5.3 bash scripts/report.sh
```

- `--rm` removes the container when the tool ends.
- `-v "$PWD":/work` shows your current folder inside the container at `/work`. This is a **bind mount**: the container reads and writes your real files, not copies.
- `-w /work` starts the tool in that folder, so relative paths such as `scripts/report.sh` work.
- `bash:5.3 bash scripts/report.sh` is the pinned image, then the command and its arguments.

The `bash` image is a Docker Official Image with a recent bash. A Mac ships a much older bash, which cannot run scripts that use newer features. The container gives you the newer one without touching your system.

**Who owns the files the tool writes.** Many tool images run as root, user number 0. On a Linux machine, files a container writes into your folder keep that number: they belong to root, and you cannot edit them without `sudo`. Docker Desktop on a Mac or Windows PC maps them to you, so you will not see the problem there, but your Linux colleagues and your CI will.

**`--user "$(id -u):$(id -g)"` runs the tool as you.** `id -u` and `id -g` print your user and group numbers, and the container's process uses the same numbers, so its files are yours everywhere. Inside the container these numbers may have no name or home folder; most tools do not care, and the ones that do work with `-e HOME=/tmp`.

**An alias keeps it short.** In your shell's startup file (`~/.zshrc` on a Mac):

```
alias bash5='docker run --rm -i -v "$PWD":/work -w /work --user "$(id -u):$(id -g)" bash:5.3 bash'
```

The single quotes matter: `$PWD` and `$(id -u)` are filled in each time you use the alias, not once when it is defined. `-i` passes your keyboard input through, for tools that read it.

**What it costs.** Each run starts a container, about 0.2 seconds here, so a tool run thousands of times in a loop is slower. The tool sees only the folder you mount; a path outside it does not exist for the tool. Every run uses the network unless you add `--network none`, which is a good default for tools that do not need it.

## 2 · Why it matters

- **Everyone runs the same version.** The tag in the command, or in a script in the repository, is the version, on every laptop and in CI.
- **Nothing to install or uninstall.** A tool you need once a month costs no setup and leaves nothing behind.
- **A smaller reach.** The tool sees one folder, not your whole disk, your SSH keys or your browser profile.

## 3 · Try it

About fifteen minutes, in the folder from Lesson 4.1. `scripts/report.sh` counts the entries in the practice service's seed file and needs bash 4 or later. The first step pulls the `bash:5.3` image.

1. Pull the tool image and compare its bash with your own:

```bash
cd ~/docker-practice/images
docker pull bash:5.3
bash --version
docker run --rm --label course=docker bash:5.3 bash --version
```

2. Try the script with your own bash:

```bash
bash scripts/report.sh
```

3. Run it in a container, with the folder mounted, and look at the user it ran as:

```bash
docker run --rm --label course=docker -v "$PWD":/work -w /work bash:5.3 bash scripts/report.sh report-root.txt
cat report-root.txt
```

4. Run it again as yourself:

```bash
docker run --rm --label course=docker -v "$PWD":/work -w /work --user "$(id -u):$(id -g)" bash:5.3 bash scripts/report.sh
cat report.txt
id -u
```

5. Make an alias for this terminal and use it:

```bash
alias bash5='docker run --rm -i --label course=docker -v "$PWD":/work -w /work --user "$(id -u):$(id -g)" bash:5.3 bash'
bash5 --version
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 4.4`. It reads `report.txt` and checks the counts, the bash version and the user it was made by.

**What you should see:** (1) A few `Pull complete` lines and `Status: Downloaded newer image for bash:5.3`. Then, on a Mac, `GNU bash, version 3.2.57(1)-release (arm64-apple-darwin…)`; on Linux your bash may be newer. From the container, `GNU bash, version 5.3.20(1)-release (aarch64-unknown-linux-musl)` (`x86_64` on an Intel or AMD machine). (2) On a Mac: `declare: -A: invalid option`, because bash 3.2 has no associative arrays. (3) `wrote report-root.txt`, then `SUBJECTS: 10`, `VERBS: 10`, `OBJECTS: 10` and `made by user 0 with bash 5.3.20(1)-release`. (4) The same counts with `made by user 501` (your number from `id -u`, often 1000 on Linux). (5) The bash 5.3 version line again. Version details may differ.

## 4 · At work

Look for tools your team installs by hand that could run from an image. These steps only read.

- Read your service's README and CI files: which tools must a new developer install (linters, formatters, database clients, code generators), and at which version?
- For one of them, look for an official or project-published image with version tags (Lesson [4.1](4-1-finding-images-you-can-trust.md)).
- In CI files, look for `docker run` lines that write into the checkout: do they use `--user`?

Questions to bring to the team:

- Which tool versions differ between laptops today, and which one causes the most trouble?
- Would a small script in the repository that runs a pinned tool image help, and who would keep its tag up to date?

## 5 · Check yourself

1. What does `-v "$PWD":/work` do? **It shows your current folder inside the container at /work, so the tool reads and writes your real files.**
2. Why add `-w /work`? **The tool then starts in your folder, so relative paths work.**
3. On Linux, a tool container writes a file into your folder without `--user`. Who owns it? **Root (user 0), so you cannot edit it without sudo.**
4. Why are the quotes in the alias single quotes? **So $PWD and $(id -u) are filled in each time the alias runs, not once when it is defined.**
5. When is a containerised tool a poor fit? **When it runs thousands of times in a loop, or needs files outside the mounted folder.**

## 6 · Container note

In section 4 of your service container record, write one tool your team installs by hand that could run from a pinned image instead, and which image and tag. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: `docker run` reference (`--rm`, `-v`, `-w`, `--user`, `--network`) and "Bind mounts".
- The official `bash` image's page on Docker Hub: its tags and what it is for.
- GNU Bash manual: "Arrays" (associative arrays) and "Shell Parameter Expansion" (case changes).
- roadmap.sh, "Docker": topic name "Command Line Utilities" under "Using Third Party Images" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of a tool library. You borrow a drill for the afternoon, use it on your own wall, give it back. Nothing stays in your cupboard.

Docker can work like that for command-line tools. Linters, formatters, database clients, other versions of a language: many ship as images. You don't install them. You run them in a container that sees only the folder you give it, and the container is gone when the tool ends.

The pattern has four parts. One option removes the container at the end. One shows your current folder inside the container. These are your real files, not copies. One makes the tool start in that folder. And last comes the image, pinned to a version, with the command to run.

Let's try it. The practice folder has a small script that needs a recent version of bash, the common Linux shell. A Mac ships a much older one, so there the script fails with an error: invalid option. Now we run the same script through the official bash image, pinned to version five point three. It works. It counts ten subjects, ten verbs and ten objects.

But look at the last line of its report: made by user zero. That's root. On a Mac or a Windows laptop, Docker Desktop maps the file to you, so you don't notice. On a Linux laptop or in CI, that file would belong to root, and you could not edit it without administrator rights.

The fix is one more option, which tells the container to run with your own user and group numbers. We run it again, and the report now says it was made by our own user number, not by root.

Nobody wants to type all that. So we put it in an alias, a short name for a long command. The quotes around it must be single quotes, so that the current folder and your user number are filled in each time you use it, not once when you define it. Now one short word runs the newer bash, and we never installed it.

It has costs. Each run starts a container, about a fifth of a second here. And the tool only sees the folder you share with it.

Your turn: find one tool your team installs by hand, and look for a pinned image that could replace it.

</details>
