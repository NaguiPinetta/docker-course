# Lesson 14.2 · Build cache in CI

**Covers:** why a CI runner starts every build with an empty cache; exporting and importing the build cache with `--cache-to` and `--cache-from`; the GitHub Actions cache backend (`type=gha`) and its `mode`; what GitHub keeps and for how long; trying the same export and import on your own computer with a local cache folder. **Does not cover:** ordering a Dockerfile for the cache (Lesson [6.4](../m06-building-images/6-4-efficient-layer-caching.md)), the build step itself (Lesson [14.1](14-1-building-images-in-ci.md)), or the registry cache backend that stores the cache in a registry (named at the end, not practised).

## 1 · The idea

Think of a food truck that cooks in a borrowed kitchen every day. Each morning the kitchen is empty. If the cook can pack yesterday's sauce into a cooler and carry it in, the day starts with the sauce ready. If not, the sauce is cooked again, every day.

Lesson 6.4 showed how Docker reuses a layer it has built before. On a laptop the cache is on the same disk, so it simply works. A CI runner is a **new machine every run** (Lesson 14.1), so the build cache is gone each time and Lesson 6.4's careful ordering saves nothing. The fix is to **export** the cache at the end of a build, store it somewhere that outlives the machine, and **import** it at the start of the next one.

BuildKit, the engine behind `docker buildx build`, has two options for this:

```bash
docker buildx build --cache-to type=local,dest=out/cache,mode=max --cache-from type=local,src=out/cache ...
```

`--cache-to` says where to write the cache after the build; `--cache-from` says where to read it before. The part after `type=` is the **cache backend**: where the cache is kept.

**The GitHub Actions backend, `type=gha`.** It stores the cache in GitHub's own cache service, so it needs no registry and no password. From Docker's documentation (read 2026-12-22), with the `docker/build-push-action` the connection details are filled in for you, and the whole setup is two lines:

```yaml
cache-from: type=gha
cache-to: type=gha,mode=max
```

With the default `docker` builder, this backend works only when the containerd image store is enabled; `docker/setup-buildx-action` creates a builder that does not have that limit.

**`mode=min` or `mode=max`.** The default, `min`, exports only the layers of the final image. `max` exports the layers of every step, including build stages that do not end up in the image (Lesson 6.5). Use `max` for a multi-stage Dockerfile: the heavy compile stage is exactly what you want to cache, and `min` would leave it out. The price is a bigger cache.

**`scope`.** The default scope is `buildkit`. Docker's documentation says that if you build several images, each build overwrites the cache of the previous one, so give each image its own, for example `scope=notes-api`.

**What GitHub keeps.** GitHub's cache documentation (read 2026-12-22) says each repository gets 10 GB by default, entries not used for more than 7 days are removed, and when the repository is over its limit the least recently used entries go first. A run can restore caches from its own branch and from the default branch; a pull request can also restore from its base branch. A cache made by a pull request run is kept for that pull request only. So the first run on a new branch starts from what `main` saved. Keep `main` building often, or the cache will expire.

**Stale caches.** A cached `RUN apt-get update` keeps old packages (Lesson 6.4). A fresh runner already re-checks the base image tag on every build, so a moved base is noticed; what a cache can freeze is the packages a `RUN` installed. Many teams build with `--no-cache` on a schedule, for example once a week, so those packages are refreshed. That is an agreement to make, not a default.

**Other backends.** `type=registry` keeps the cache in an image repository, `type=local` in a folder, `type=inline` inside the image itself. Each costs something different: registry caches need push rights, `inline` supports only the final layers.

## 2 · Why it matters

- **CI minutes are time people wait for.** With the cache, a code-only change rebuilds in seconds instead of rerunning the slow dependency step.
- **Two lines do it.** `cache-from` and `cache-to` change nothing about the image; they change how long the build takes.
- **A wrong cache hides problems.** An old cached layer can keep a vulnerable package, so plan one clean build now and then.
- **The cache is shared, so it needs limits.** It has a size and an expiry; knowing them explains "why was the build slow today?"

## 3 · Try it

About fifteen minutes. GitHub's cache cannot run on your computer, so you practise the same mechanism with a cache folder. You need the folder `ci` from Lesson 14.1.

1. Build and write the cache to `out/cache`, with `mode=max`:

```bash
cd ~/docker-practice/ci
docker buildx build --progress=plain --load --label course=docker -t dk-m14-notes-api:ci --cache-to type=local,dest=out/cache,mode=max . 2> out/2-cold.txt
ls out/cache > out/2-cache.txt
cat out/2-cache.txt
du -sk out/cache
```

2. Build again, reading the cache from the folder:

```bash
docker buildx build --progress=plain --load --label course=docker -t dk-m14-notes-api:ci --cache-from type=local,src=out/cache . 2> out/2-warm.txt
grep -E "importing cache|CACHED" out/2-warm.txt
```

3. Change the code only, and build with the cache once more. A unique comment makes sure it is a change Docker has not seen:

```bash
echo "# change $(date +%s)" >> app/server.py
docker buildx build --progress=plain --load --label course=docker -t dk-m14-notes-api:ci --cache-from type=local,src=out/cache . 2> out/2-change.txt
grep -E "build_index|COPY app" -A1 out/2-change.txt
```

4. Add the two cache lines to the build step of `.github/workflows/image.yml`, below `tags:`, with the same indentation:

```yaml
          cache-from: type=gha
          cache-to: type=gha,mode=max
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 14.2`. It reads your three logs, the cache listing and your workflow file; it starts nothing. Use the Check it cards to try the command and the workflow lines in the browser.

**What you should see:** (1) `blobs`, `index.json`, `oci-layout` (and an `ingest` folder) in the cache folder, about 53 MB on this machine; the log shows `exporting cache to client directory` and `writing cache image manifest`. (2) A line `importing cache manifest from local:…` and every step `CACHED`. (3) The step `RUN python tools/build_index.py` says `CACHED` (the slow step did not run again) and only `COPY app/ app/` and the layers after it run. (4) The workflow has both lines. On your own computer the layers were probably cached by Docker already, so steps 2 and 3 would look the same without `--cache-from`; a runner has no such memory, which is why the export matters there. A fresh runner was not simulated here: it needs a second builder, and the effect on GitHub's runners is from the documentation.

## 4 · At work

Look; do not change.

- Open your service's workflow. Does the build step have `cache-from` and `cache-to`? Which backend? Which `mode`?
- How long does a pull request build take today, and how long when only the code changed? The run's timing is in the Actions page of the repository.
- Check the repository's Actions cache usage in its settings (you may need access), and whether the 10 GB default was changed.

Turning the cache on or off, or scheduling a clean build, changes shared pipeline behaviour: agree it with your team.

Questions to bring to the team:

- Do we build with `mode=max` because the Dockerfile has stages, and have we given each image its own scope?
- When do we deliberately build with `--no-cache` so the packages installed by cached `RUN` steps are refreshed?

## 5 · Check yourself

1. Why does the ordering of Lesson 6.4 not help in CI on its own? **The runner is new each time, so the cache it would reuse is gone unless it is exported and imported.**
2. What do `--cache-to` and `--cache-from` do? **`--cache-to` writes the build cache to a backend after the build; `--cache-from` reads it before the next one.**
3. When is `mode=max` the right choice? **When the Dockerfile has several stages: `max` also exports the layers of stages that are not in the final image.**
4. How long does GitHub keep a cache entry that nobody uses? **7 days; and the oldest entries go first when a repository is over its 10 GB default limit.**
5. Why build without the cache now and then? **A cached `RUN` keeps the packages it installed; a clean build installs current ones. The base image tag is re-checked on every build anyway.**

## 6 · Container note

In section 14 of your service container record, write which cache backend your CI build uses (or that it has none), the `mode`, and how long a code-only change takes to build there. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker Docs: "Cache storage backends" and "GitHub Actions cache" (`type=gha`, `mode`, `scope`, the containerd note), read 2026-12-22.
- GitHub Docs: "Dependency caching reference" (10 GB default, 7-day eviction, which branches a run can restore from), read 2026-12-22.
- roadmap.sh, "Docker": topic name "Continuous Integration" (used as a topic list only).

The local export and import were run with Docker 29.8 on Docker Desktop (Apple silicon, containerd image store) on 2026-12-22. `type=gha` was not run: it needs GitHub's runner. All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Picture a food truck that cooks in a borrowed kitchen every morning. The kitchen is always empty. If the cook packs yesterday's sauce in a cooler and carries it in, the day starts with the sauce ready. If not, the sauce is cooked again, every single day.

In an earlier lesson you saw Docker reuse layers it already built. On your laptop that cache sits on your disk. A CI runner is a brand new machine every run, so the cache is gone. All that careful ordering of your Dockerfile saves nothing, unless you carry the cache in a cooler.

BuildKit, the engine behind the build, has two options for that. One writes the cache somewhere after the build. The other reads it before the next build. The place is called the cache backend.

On GitHub there is a backend built in. It uses GitHub's own cache service, so you need no registry and no password. With the Docker build action, it is two lines, one to read and one to write. For the writing line, choose the mode that exports everything.

What does that mode mean? The default exports only the layers of the final image. The other one also exports the layers of build stages that do not end up in the image. If your Dockerfile has a heavy compile stage, that is exactly the stage you want to keep. And give each image its own scope. Otherwise builds of different images overwrite each other's cache.

GitHub keeps ten gigabytes per repository by default. Entries that nobody used for seven days are removed, and the least recently used go first when the limit is reached. A pull request can read the cache of its base branch. So keep the main branch building often, or its cache expires and every new branch starts cold.

There is one warning, and it is about what a cache freezes. A fresh runner already checks the base image for changes on every build, so a moved base is noticed. What a cache can keep stale are the packages installed by a cached step. A step that runs a package update stays exactly as it was the day it was cached. So many teams build without the cache on a schedule, for example once a week, so those packages are refreshed. That is an agreement to make with your team. It is not a default.

In the Try it, you do the same thing with a cache folder on your own computer. You export it, then import it, then change only the code, and you watch the slow index step stay cached. Then you write the two cache lines into the workflow.

Your turn. Look at your service's workflow. Does the build step have cache lines? And when does anyone build without them on purpose?

</details>
