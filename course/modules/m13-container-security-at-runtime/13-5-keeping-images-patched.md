# Lesson 13.5 · Keeping images patched

**Covers:** why an image that was safe on the day you built it is not safe a month later; the two reasons a pinned image goes stale (its base moves on, its own packages age); asking the registry whether the base tag has moved; labelling an image with its build date and base so you can tell its age; the rebuild with `--pull` and `--no-cache`; a patch routine: rebuild on a schedule, scan, test, deploy; accepting the cost of a pin. **Does not cover:** pinning a base by digest (Lesson [7.4](../m07-image-size-and-security/7-4-pinning-base-images-and-dependencies.md)), reading a scan report (Lesson [7.5](../m07-image-size-and-security/7-5-scanning-images-and-reading-the-report.md)), a scheduled rebuild and a scan as a gate in CI (Lessons [14.1](../m14-continuous-integration/14-1-building-images-in-ci.md) and [14.3](../m14-continuous-integration/14-3-scanning-as-a-gate.md)), or rolling a new image out (Module [15](../m15-deploying-containers/15-1-what-deploying-a-container-means.md)).

## 1 · The idea

Think of a loaf of bread from the baker. Fresh on the day, fine for a few days, and then it turns, though nobody opened it. An image is the same: you built it once, and the world kept moving. New weaknesses are found in software that was already in your image on the day you built it.

An image has two parts that age.

- **The base.** `python:3.15-slim-trixie` is a tag, and a tag is a label that the maintainers move. When Debian fixes a weakness in one of its packages, the maintainers publish a new image and move the tag to it. Your image still contains the old one.
- **Your own packages.** The things you installed on top (`pip install`, `apt-get install`) are as old as the day of the build.

**Pinning makes it your job.** Lesson 7.4 taught you to pin the base by digest, so builds repeat exactly. The price is that your build never gets a fix by accident again: if the tag moves, your pin stays on the old image until you change it, on purpose. That is a good trade only if someone does change it.

**First, find out whether the base moved.** Your computer remembers the digest of the base it last downloaded. The registry knows the digest the tag points to now. If they differ, the tag moved:

```
python@sha256:b70a7fb3e60c...      (on this computer, created 2026-12-08)
sha256:614f36057c9e...             (the registry, on 2026-12-22)
```

That is a read-only question. `docker buildx imagetools inspect <tag>` asks the registry; it downloads nothing and needs no sign-in.

**Second, make an image tell you its age.** A running container shows its image name, not when it was built. Two standard labels fix that: `org.opencontainers.image.created` (the date) and `org.opencontainers.image.base.name` (what it was built on). The Dockerfile takes the date as a build argument:

```
ARG BUILD_DATE=unknown
LABEL org.opencontainers.image.created=$BUILD_DATE \
      org.opencontainers.image.base.name=python:3.15-slim-trixie
```

and the build gives it: `--build-arg BUILD_DATE="$(date -u +%Y-%m-%dT%H:%M:%SZ)"`. Now `docker image inspect --format '{{json .Config.Labels}}' yourimage` answers "how old is this?".

**Third, rebuild on purpose.** A patch rebuild means: move the pin to the new digest, then `docker build --pull --no-cache`. `--pull` asks the registry for a newer base even though one is on your computer. `--no-cache` makes sure the `apt-get` and `pip` steps run again (Lesson [6.4](../m06-building-images/6-4-efficient-layer-caching.md): a cached `RUN` is judged by its text, so it can hold packages from months ago).

**Then scan, test and deploy.** A scan (Lesson 7.5) of the new image says what is left. A test run says nothing broke. Only then does it reach users. On the practice image, scanned on 2026-12-22 with Trivy 0.77.0, there were 56 HIGH findings, and only 3 had a fix. The rest wait for upstream, so the finding to act on is the fixable one, and the routine runs again next time.

**A routine beats a heroic day.** Decide how often to rebuild (every two weeks, for example, and at once for a serious weakness in something you use), who owns it, and what the gate is. In Module 14 a CI workflow can do the rebuild and the scan on a schedule.

## 2 · Why it matters

- **Most break-ins use known weaknesses.** Old, unpatched software is the common way in, and a scan finds the same list an attacker would.
- **A pin without a refresh is a time bomb.** Reproducible builds are good; they are only safe with a rhythm of deliberate updates.
- **Age is a fact you can read.** With two labels, "which images are older than a month?" is a command, not a guess.

## 3 · Try it

About fifteen minutes. This uses `~/docker-practice/harden` from Lesson 13.1. It asks the public registry for one digest (a read; no download, no sign-in) and changes no image on your computer except the one it builds. Step 5 is optional.

1. Get the folder if you do not have it (the script from Lesson 13.1), then read the local base's digest and creation date:

```bash
cd ~/docker-practice/harden
docker image inspect python:3.15-slim-trixie --format '{{index .RepoDigests 0}}' | tee out/5-local-digest.txt
docker image inspect python:3.15-slim-trixie --format '{{.Created}}' | tee out/5-base-created.txt
```

2. Ask the registry which digest the tag points to now, and compare it with step 1:

```bash
docker buildx imagetools inspect python:3.15-slim-trixie --format '{{.Manifest.Digest}}' | tee out/5-registry-digest.txt
```

3. Open `Dockerfile`. Change the `FROM` line to the tag, `@`, and the digest from step 1 (the part after the `@`). After it, add the `ARG` and `LABEL` lines from the example above. Build with the date and read the labels:

```bash
docker build --label course=docker --build-arg BUILD_DATE="$(date -u +%Y-%m-%dT%H:%M:%SZ)" -t dockercourse/notes-api:harden .
docker image inspect --format '{{json .Config.Labels}}' dockercourse/notes-api:harden | tee out/5-labels.txt
```

4. Write your patch plan in `patch-plan.md`, three lines. Choose your own numbers and owner; the check only needs a number of days between 1 and 90, `scan-before-deploy: yes` and a name:

```
rebuild-every-days: 14
scan-before-deploy: yes
owner: platform team
```

5. Optional, if you did Lesson 7.5 (needs the scanner image and its database, about 150 MB, once): save the image, scan it for fixable HIGH and CRITICAL findings, and note the number. This is what you would do after a patch rebuild:

```bash
docker save -o image.tar dockercourse/notes-api:harden
docker volume create --label course=docker dk-m13-trivy-cache
docker run --rm --label course=docker -v dk-m13-trivy-cache:/root/.cache -v "$PWD":/work aquasec/trivy:0.77.0 image --input /work/image.tar --severity HIGH,CRITICAL --ignore-unfixed
```

When you finish, remove what you made: `docker volume rm dk-m13-trivy-cache`. (A real patch rebuild would now pull the new base, move the digest and build with `--pull --no-cache`. This lesson stops before the pull.)

**Check your work:** run `node ~/docker-course/practice/check.mjs 13.5`. It reads your Dockerfile and the files in `out/`, and compares the digest in your Dockerfile with the one on your computer. It does not run the scanner. Use the Check it card after this one to write the rebuild command.

**What you should see:** (1) `python@sha256:b70a…` (yours may differ) and a date such as `2026-12-08T22:18:11.797365066Z`. (2) A line `sha256:614f…`. If it is the same as step 1, your base is up to date; on 2026-12-22 on this computer it was not: the base was two weeks old and the tag had moved. (3) `{"course":"docker","org.opencontainers.image.base.name":"python:3.15-slim-trixie","org.opencontainers.image.created":"2026-12-22T11:51:54Z"}` with your own time. The build works with no network, because the pinned digest is already on your computer. (5) Two `Total:` lines in the report: for this image, `Total: 2 (HIGH: 2, CRITICAL: 0)` for the Debian packages and `Total: 1 (HIGH: 1, CRITICAL: 0)` for the Python packages, 3 in all; your numbers change from day to day.

## 4 · At work

Reading changes nothing.

- List your service's images and their age: `docker image ls --format '{{.Repository}}:{{.Tag}} {{.CreatedSince}}'`. Which are older than a month?
- Open the Dockerfile. Is the base pinned? Is there a date label? When did anyone last change the pin?

A scheduled rebuild or a deploy of a patched image is something to agree with your team first.

Questions to bring to the team:

- Who owns patching the base image, and how often does it happen?
- What is our rule for a serious weakness: how fast, and who decides?

## 5 · Check yourself

1. Why does an image get less safe over time with no change? **New weaknesses are found in the software already inside it, and its base and packages are as old as the build.**
2. How do you ask whether a base tag has moved? **Compare the digest on your computer with the one `docker buildx imagetools inspect` reads from the registry.**
3. What do `--pull` and `--no-cache` do in a patch rebuild? **`--pull` fetches a newer base even if one is local; `--no-cache` reruns `apt-get` and `pip` steps instead of reusing old layers.**
4. A scan shows 56 HIGH findings and 3 with a fix. What do you act on? **The 3 with a fix: rebuild, update the pin or the package; the rest wait for upstream and come back next time.**
5. What does pinning by digest cost? **Nothing updates by itself, so someone must move the pin on a schedule.**

## 6 · Container note

In section 13 of your service container record, write how often your images are rebuilt for patches, who owns it, and the age of the oldest image in use today. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: `docker build` reference (`--pull`, `--no-cache`, `--build-arg`) and `docker buildx imagetools inspect`, docs.docker.com (read 2026-12-22).
- Open Container Initiative image specification: pre-defined annotation keys, `org.opencontainers.image.created` and `org.opencontainers.image.base.name`.
- roadmap.sh, "Docker": topic list only.

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of a loaf of bread. Fresh on the day, fine for a few days, then it turns, though nobody opened the bag. An image is the same. You built it once, and the world kept moving. New weaknesses are found in software that was already inside.

An image has two parts that age. The base: a tag like the Python slim one is a label the maintainers move when they ship fixes. And your own packages, as old as the day you built.

Pinning by digest makes updates your job. Builds repeat exactly, but the tag can move and your pin stays behind. That is a good trade only if somebody moves the pin on a schedule.

First step: find out whether the base moved. Your computer remembers the digest it downloaded. The registry knows the digest the tag points to today. One buildx command reads it with no sign-in and no download. On the day this lesson was written, the two were different: the base on the computer was two weeks old.

Second step: let an image tell its age. Add two labels, the creation date and the base name, with the date passed as a build argument. Then inspecting the image answers the question: how old is this?

Third step: rebuild on purpose. Move the pin, then build with the pull option and the no-cache option. Pull asks for a newer base. No cache reruns the install steps, which would otherwise be judged by their text only, so a cached step would keep the old packages.

Then scan, test, deploy. On the practice image, scanned on the day of writing, there were fifty-six high findings and only three with a fix. Act on the three, and expect the rest next time, because the others wait for upstream.

A routine beats a heroic day. Choose how often, who owns it, and what the gate is. Write it down. Every two weeks is a reasonable start, with an extra rebuild when a serious weakness is announced in something you use. In Module fourteen, a scheduled job in your CI can do the rebuild and the scan, and a person only looks at the result.

Your turn: list your images by age and ask who patches the base.

</details>
