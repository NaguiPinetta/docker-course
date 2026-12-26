# Lesson 6.5 · Multi-stage builds

**Covers:** why the tools that build a service should not ship with it; writing a Dockerfile with more than one `FROM` (stages), naming a stage with `AS`, taking files from another stage with `COPY --from`, and stopping at one stage with `--target`; what it does to the cache and to the image. **Does not cover:** choosing a smaller base image or removing packages (Lesson [7.1](../m07-image-size-and-security/7-1-choosing-a-small-maintained-base-image.md)), the order of steps inside one stage (Lesson [6.4](6-4-efficient-layer-caching.md)), build secrets (Lesson [7.3](../m07-image-size-and-security/7-3-keeping-secrets-out-of-images.md)), or building for several CPU types (Lesson [12.4](../m12-container-registries/12-4-multi-platform-images-with-buildx.md)).

## 1 · The idea

Think of a restaurant kitchen and the dining room. The kitchen has knives, pans, raw ingredients and a mess. The dining room has the finished plate. Nobody carries the whole kitchen to the table.

An image built in one go carries its kitchen with it. Whatever you needed to build the service (a compiler, header files, a package manager's cache, test tools, the source of a build script) is still in the layers when the container runs. It adds download size, and every extra tool is one more thing an attacker could use.

A **multi-stage build** fixes that inside one Dockerfile. Each `FROM` starts a new **stage**: a fresh image to build in. Earlier stages can be named with `AS`. The last stage is the image you ship, and it takes only the finished files from the others with `COPY --from=`:

```
FROM python:3.15-slim-trixie AS build
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py

FROM python:3.15-slim-trixie
WORKDIR /srv
COPY --from=build /srv/index/ index/
COPY app/ app/
EXPOSE 8080
CMD ["python", "app/server.py"]
```

Read it in two halves. The first stage, called `build`, has the index builder and its seed data, and makes `index/`. The second stage starts again from a clean base image and copies in only two things: the finished `index/` from the `build` stage, and the service code. The builder, the seed data and anything else the first stage left behind are not in the final image. The stages are separate images; nothing carries over unless you copy it.

**The cache still works.** Each stage's steps are cached like any other (Lesson 6.4), and steps that match an earlier build, even a build of a one-stage Dockerfile, are reused.

**Stop early with `--target`.** `docker build --target build .` builds up to the end of the stage called `build` and tags that. It is handy for looking at the build stage on its own, or running tests in it.

**How much does it save?** It depends on what the build stage needed. For a compiled language (Go, Java, Rust) or a front end with many dev packages, the build stage is large and the final stage small: often most of the image. For this lesson's Python service the build stage holds only a tiny script, so the gain is small, about 1 MB. You will see the mechanism, and the real saving comes when you apply it to a service with real build tools.

## 2 · Why it matters

- **Smaller images.** Less to pull, less to store, faster starts on a new machine.
- **Less to attack.** A final image with no compiler and no build tools gives an intruder less to work with.
- **One file, one build command.** No separate "build" script that makes the artifact outside Docker, so CI and laptops build the same way.

## 3 · Try it

About twenty minutes.

1. Get the starting point, a one-stage Dockerfile, and build it. Then look inside the image:

```bash
bash ~/docker-course/practice/m06-stages.sh
cd ~/docker-practice/stages
docker build --label course=docker -t dockercourse/notes-api:stages-single .
docker run --rm --label course=docker dockercourse/notes-api:stages-single ls -A /srv
```

2. Rewrite `Dockerfile` as the two-stage file above: name the first stage `build`, start the second with a new `FROM`, and use `COPY --from=build /srv/index/ index/` before `COPY app/ app/`. Build it and look inside:

```bash
docker build --label course=docker -t dockercourse/notes-api:stages .
docker run --rm --label course=docker dockercourse/notes-api:stages ls -A /srv
```

3. Compare the sizes:

```bash
docker image ls --filter reference='dockercourse/notes-api:stages*' --format '{{.Tag}}  {{.Size}}'
```

4. Change the service code and build again. Watch which steps are cached:

```bash
echo "# a small change" >> app/server.py
docker build --label course=docker -t dockercourse/notes-api:stages .
```

5. Build only the first stage, and look inside it:

```bash
docker build --label course=docker --target build -t dockercourse/notes-api:stages-build .
docker run --rm --label course=docker dockercourse/notes-api:stages-build ls -A /srv
```

6. Run the final image and ask it for its health:

```bash
docker run -d --label course=docker --name dk-m06-stages -p 127.0.0.1:4472:8080 dockercourse/notes-api:stages
curl http://127.0.0.1:4472/health
docker rm -f dk-m06-stages
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 6.5`. It checks that your Dockerfile has two stages and a `COPY --from`, builds it, lists `/srv` in the image, changes `app/server.py` in a throwaway copy to see that the index step stays cached, and asks a container for `/health`.

**What you should see:** (1) The single-stage image holds `app`, `index`, `seed` and `tools`. (2) The build log names steps with their stage, such as `[build 5/5] RUN python tools/build_index.py` and `[stage-1 3/4] COPY --from=build /srv/index/ index/`. The first four steps of the `build` stage show `CACHED`, because the single-stage build already made identical layers. The final image holds only `app` and `index`. (3) The two-stage image is about 1 MB smaller (about 257 MB against 258 MB on Docker Desktop for Apple silicon): `tools/` and `seed/` are gone, and the layer for `index/` is a little smaller too. (4) Every `build` step is `CACHED`, and only `[stage-1 4/4] COPY app/ app/` runs: the build takes about a second. (5) `--target build` builds the first stage only, and the image holds `index`, `seed` and `tools`, but no `app`. (6) `{"status": "ok"}` from the final image, then the container name is printed back.

## 4 · At work

Open your service's Dockerfile. Reading it changes nothing.

- How many `FROM` lines does it have? One means everything used to build ships with the service.
- List what the image needs to build (compiler, package manager, dev headers, test tools) and what it needs to run. What is only in the first list?
- Run `docker image ls yourservice` and `docker history yourservice:test`. Which layers are big, and are they build tools or runtime files?
- Is there a build or compile step outside Docker (a script or a CI job) that makes a file the Dockerfile then copies in? A build stage could do that step in the same file. Agree with your team first, since it changes how CI builds.

Questions to bring to the team:

- What is in our final image that the running service never uses?
- Do we ever need the build stage on its own (for example to run tests), so `--target` would help?

## 5 · Check yourself

1. What starts a new stage in a Dockerfile? **A new `FROM` line.**
2. How does the final stage get a file from an earlier stage? **With `COPY --from=<stage name> <path in that stage> <path here>`.**
3. What does `AS build` do? **It names the stage, so `COPY --from=build` and `--target build` can refer to it.**
4. What ends up in the image you run? **Only the last stage: its base image and what it copied in, nothing else from the earlier stages.**
5. Why was the saving small in this lesson? **The build stage only held a tiny script and its seed data; the big gain comes when the build stage needs a compiler or many dev packages.**

## 6 · Container note

In section 6 of your service container record, write whether your service's image is built in one stage or several, and what the final image carries that it does not need to run. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Multi-stage builds", in the Build section of docs.docker.com.
- Docker documentation: Dockerfile reference, `FROM ... AS` and `COPY --from`; `docker build --target`.
- roadmap.sh, "Docker": topic name "Multi-stage builds" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of a restaurant. The kitchen has knives, pans, raw ingredients and a mess. The dining room has the finished plate. Nobody carries the whole kitchen to the table.

A normal image does carry its kitchen. Whatever you needed to build the service, a compiler, header files, caches, build scripts, is still in the layers when the container runs. It makes the image bigger, and every extra tool is one more thing an attacker could use.

A multi-stage build fixes this in one Dockerfile. Every FROM starts a new stage, a fresh image to work in. You can name a stage with AS. The last stage is the one you ship, and it takes only the finished files from the others, with a COPY that names the stage.

In our service, the first stage is called build. It has the index builder and its seed data, and it makes the index. The second stage starts again from a clean base and copies in two things: the index, and the service code. The builder and the seed stay behind.

We build it. The first steps of the build stage say cached, because we had already built the same layers in the one-stage version. Inside the final image, only the app and the index. The image is about one megabyte smaller. That is a small win, because our build stage holds only a tiny script and its data. The big wins come when the first stage needs a compiler, or hundreds of development packages.

You can also stop at a stage, with the target option. We build only the build stage and look inside: the index, the seed and the tools, but no app.

One more thing. The copy line can also take files from another image, not only from an earlier stage. And you can have more than two stages: one to install dependencies, one to compile, one to run the tests, and a last one that only collects the result. The rule stays the same. Whatever you do not copy into the last stage does not ship.

Your turn: open your service's Dockerfile and count the FROM lines. If there is one, list what it needs to build, and what it needs to run.

</details>
