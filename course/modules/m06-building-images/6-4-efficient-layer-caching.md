# Lesson 6.4 · Efficient layer caching

**Covers:** how Docker reuses the result of a build step it has run before (the build cache); the rule that decides when a step is reused and when it runs again; why one change invalidates every step after it; ordering a Dockerfile so that everyday code changes rebuild in about a second instead of rerunning a slow step. **Does not cover:** what each instruction does (Lesson [6.2](6-2-the-dockerfile-instructions.md)), keeping files out of the build with `.dockerignore` (Lesson [6.3](6-3-build-context-and-dockerignore.md)), separate build and run stages (Lesson [6.5](6-5-multi-stage-builds.md)), or sharing the cache between CI runs (Lesson [14.2](../m14-continuous-integration/14-2-build-cache-in-ci.md)).

## 1 · The idea

Think of a kitchen that preps a dish in stages: wash the vegetables, cook the sauce for an hour, then add fresh herbs. If only the herbs change, a good cook keeps the sauce and adds new herbs. A careless one throws everything out and starts again, waiting another hour.

A Dockerfile is the same kind of recipe, and Docker is the careful cook. Each instruction makes a **layer**: a saved set of file changes stacked on the layers before it (Lesson [2.4](../m02-under-the-hood/2-4-union-filesystems-and-layers.md)). Docker keeps the layers of earlier builds in its **build cache**. When you build again, it walks down the Dockerfile and asks at each step: "have I done exactly this before, on exactly this starting point?" If yes, it reuses the saved layer and prints **CACHED**. If not, it runs the step.

**How Docker decides a step is the same.** For most instructions it compares the instruction text and the layer it starts from. For `COPY` and `ADD` it also compares the content of every file being copied: change one byte in one file and that `COPY` is no longer the same step. `RUN` is judged by its text only. Docker does not know that `apt-get update` would fetch something new today; if the line and the layer below are unchanged, it reuses yesterday's result.

**One miss rebuilds everything below it.** Each layer is built on the one before. Once a step runs again, every later step has a new starting point, so none of them can come from the cache. Here is the practice service's Dockerfile:

```
FROM python:3.15-slim-trixie
WORKDIR /srv
COPY . .
RUN python tools/build_index.py
EXPOSE 8080
CMD ["python", "app/server.py"]
```

`COPY . .` copies the whole folder. Edit one line of `app/server.py` and that copy has different content, so it runs again, and so does the slow `RUN` below it, even though the index does not depend on the server code at all.

**Order the Dockerfile from what changes least to what changes most.** Put the slow step after a `COPY` of only the files it needs, and copy the code that changes every day at the end:

```
FROM python:3.15-slim-trixie
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py
COPY app/ app/
EXPOSE 8080
CMD ["python", "app/server.py"]
```

Now a code change only touches the last `COPY`. Everything above it, including the slow step, comes from the cache.

**The same pattern everywhere.** In real services the slow step is installing dependencies. A Python service copies `requirements.txt` (or `pyproject.toml` and its lock file) and runs the install before copying the code; a Node service copies `package.json` and `package-lock.json` and runs `npm ci` first. The dependency list changes rarely; the code changes all day.

**When the cache is wrong.** Because `RUN` is judged by its text, a cached `RUN apt-get update && apt-get install -y ...` can keep old package versions for months. When you want fresh results, build once without the cache: `docker build --no-cache .`. Teams often do that on a schedule in CI (Module 14).

## 2 · Why it matters

- **Fast rebuilds keep people using Docker.** If every code change costs minutes, people stop rebuilding and test something other than what ships.
- **CI time is money and waiting.** The same ordering makes CI builds faster once the cache is shared between runs (Lesson 14.2).
- **Fewer surprises.** Knowing exactly when a step reruns explains most "why did that take so long?" and "why is the old version still there?" questions.

## 3 · Try it

About fifteen minutes. The practice service's index step takes a few seconds on purpose, standing in for a dependency install.

1. Get the lesson's starting point and look at its Dockerfile:

```bash
bash ~/docker-course/practice/m06-caching.sh
cd ~/docker-practice/caching
cat Dockerfile
```

2. Build it, then build it again without changing anything:

```bash
docker build --label course=docker -t dockercourse/notes-api:caching .
docker build --label course=docker -t dockercourse/notes-api:caching .
```

3. Change one line of the service code and build again:

```bash
echo "# a small change" >> app/server.py
docker build --label course=docker -t dockercourse/notes-api:caching .
```

4. Open `Dockerfile` in your editor and reorder it as in the second example above: copy `tools/` and `seed/`, run the index step, then copy `app/`. Build once to fill the cache with the new layers:

```bash
docker build --label course=docker -t dockercourse/notes-api:caching .
```

5. Change the code again and rebuild:

```bash
echo "# another change" >> app/server.py
docker build --label course=docker -t dockercourse/notes-api:caching .
```

6. Look at the layers of the image you built:

```bash
docker history dockercourse/notes-api:caching
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 6.4`. It builds your folder, changes `app/server.py` in a throwaway copy, rebuilds to see whether the index step came from the cache, and asks a container for `/health`.

**What you should see:** (1) The six-line Dockerfile with `COPY . .` before `RUN python tools/build_index.py`. (2) The first build shows a line like `=> [4/4] RUN python tools/build_index.py` taking about 5 seconds (more or less on your machine); the second build marks every step `CACHED` and finishes almost at once. (3) `COPY . .` and the `RUN` step run again: the index is rebuilt although you only changed the server. (4) The new order builds the index once more, because the steps above it are new. (5) The build shows `=> CACHED [5/6] RUN python tools/build_index.py` and only `=> [6/6] COPY app/ app/` runs; the build takes about a second. (6) One row per instruction, newest at the top: `COPY app/ app/` (about 16 kB), the `RUN` that built the index (about 3 MB), the two smaller `COPY` layers, `WORKDIR`, and below them the layers of the Python base image. Sizes may differ slightly.

## 4 · At work

Open the Dockerfile of your service. Reading it changes nothing.

- Find the slowest step. It is usually a dependency install (`pip install`, `npm ci`, `go mod download`, `bundle install`, `mvn dependency:go-offline`) or an `apt-get install`.
- Look at what is copied before it. Is it only the dependency files, or the whole folder (`COPY . .`)? If the whole folder, every code change reruns that step.
- Time it: `docker build -t yourservice:test .` twice, then change one source file and build a third time. Note how long the third build takes.

Questions to bring to the team:

- Which files really change the dependencies, and do we copy only those before the install?
- How long does a one-line code change take to rebuild today, locally and in CI?

## 5 · Check yourself

1. When does Docker reuse a cached `COPY` step? **When the instruction, the layer below it and the content of every copied file are unchanged.**
2. A step in the middle of the Dockerfile runs again. What happens to the steps after it? **They all run again, because each one now starts from a new layer.**
3. Why does `COPY . .` before a dependency install slow down everyday builds? **Any change to any file invalidates that copy, so the install reruns even when the dependencies did not change.**
4. Docker reused a cached `RUN apt-get update && apt-get install -y curl`. Why might that be a problem? **`RUN` is judged by its text, so the cached layer may hold old package versions; build with `--no-cache` from time to time.**
5. What goes at the bottom of a well-ordered Dockerfile? **What changes most often: the application code, then the settings that say how to run it.**

## 6 · Container note

In section 6 of your service container record, write the slowest step of your service's build, how long a one-line code change takes to rebuild today, and whether the dependency files are copied on their own before it. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Docker build cache" and "Optimize cache usage in builds", in the Build section of docs.docker.com.
- Docker documentation: Dockerfile reference, `COPY` and `RUN`.
- roadmap.sh, "Docker": topic name "Efficient Layer Caching" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Picture a kitchen. You wash the vegetables, cook a sauce for an hour, then add fresh herbs. Tomorrow only the herbs change. A good cook keeps the sauce. A careless one throws everything out and waits another hour.

Docker builds your image the same way, one step at a time. Every instruction in the Dockerfile makes a layer, and Docker keeps those layers in its build cache. On the next build it walks down the file and asks at each step: have I done exactly this before, from exactly this starting point? If yes, it reuses the layer and prints "cached". If not, it runs the step.

For a copy step, "exactly this" includes the content of every file being copied. Change one byte, and the copy runs again. And here is the catch: once one step runs again, every step after it runs again too, because each layer sits on the one before.

Look at this Dockerfile. It copies the whole folder, then runs a slow step that builds a search index. Change one line of the server code, and the copy is different, so the slow step runs again, even though the index has nothing to do with the server.

The fix is to order the file from what changes least to what changes most. Copy only the files the slow step needs. Run the slow step. Copy the application code last.

Now change the server code and build again. Every step down to the index says "cached". Only the last copy runs. The build takes about a second.

In a real service the slow step is usually the dependency install. Copy the dependency list on its own, install, then copy the code. The list changes rarely. The code changes all day.

One warning. A run step is judged by its text alone. Docker does not know that a package update would bring something new today. It can keep old versions for months. So now and then, build without the cache, on purpose.

Your turn: open your service's Dockerfile, find the slowest step, and look at what is copied before it.

</details>
