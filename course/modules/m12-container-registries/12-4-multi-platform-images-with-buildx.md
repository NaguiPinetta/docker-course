# Lesson 12.4 · Multi-platform images with buildx

**Covers:** what a platform is (an operating system and a processor type); why a program built for one processor fails on another; an image index that lets one tag serve several platforms; building and pushing two platforms in one `docker buildx build` command; what builders are; why a `RUN` step can stop a cross build and how a Dockerfile avoids it; seeing the platforms of a pushed image; what happens when a platform was not built. **Does not cover:** what an index digest means for pinning (Lesson [12.5](12-5-pulling-by-digest-in-production.md)), the provenance and SBOM entries in more depth (Lesson [7.6](../m07-image-size-and-security/7-6-sboms-and-provenance.md)), building in CI (Lesson [14.1](../m14-continuous-integration/14-1-building-images-in-ci.md)), or choosing a base image (Lesson [7.1](../m07-image-size-and-security/7-1-choosing-a-small-maintained-base-image.md)).

## 1 · The idea

Think of a travel plug. A charger made for one country's sockets does not fit in another, but a shop can stock one product with several plugs in the box, and the buyer takes the one that fits. A container image is the charger. A **platform** is the socket: an operating system plus a processor type, written `linux/amd64` (most servers and Intel or AMD laptops) or `linux/arm64` (Apple silicon Macs, and many cloud servers). The programs inside an image are compiled for one processor. Start one on the wrong kind and Linux answers `exec format error`: it cannot read the file.

An **index** (also called a manifest list) is the box with several plugs. It is a short document stored under one tag, listing one image per platform, each with its own digest. When Docker pulls `python:3.15-slim-trixie`, it reads the index and downloads only the entry for your computer. This is why the digest you pinned in Lesson 4.2 works on both a Mac and a server: it is the digest of the index.

You can build for several platforms in one command. The tool is **buildx**, the front end of BuildKit that `docker build` already uses (Lesson 6.4):

```
docker buildx build --platform linux/amd64,linux/arm64 -t 127.0.0.1:4530/notes/api:0.2.0 --push .
```

Docker builds the image once for each platform and pushes both with the index under the one tag. `--push` sends the result to the registry, where other machines can pull it. With the containerd image store, which is the default in current Docker, `--load` can also keep a multi-platform image on your own computer; older image stores cannot. The result also holds two extra entries named `unknown/unknown`. They are not platforms: they carry the build's provenance (Lesson 7.6).

**Builders.** A build runs on a **builder**. `docker buildx ls` lists yours, and `docker buildx inspect` shows which platforms it can build. On Docker Desktop with its default image store the default builder already lists several. On a plain Linux server the default builder may list only the machine's own platform; then you create a second one with `docker buildx create --name dk-m12-builder --driver docker-container`, which starts BuildKit in its own container, and remove it with `docker buildx rm dk-m12-builder` (from the documentation; on the Mac this lesson was written on that builder did not start within two minutes, so it is not a step).

Why a RUN step can stop a cross build. Building for a platform your computer is not means running that platform's programs, and a `RUN` line does exactly that: it starts the image's own `python` or `apt-get`. That needs **emulation**, a program that translates another processor's instructions, and it is slow. Docker's documentation says Docker Desktop includes emulation by default, but on the computer used for this lesson it did not help: the first attempt at the `amd64` build stopped with `exec format error` on the line `RUN python tools/build_index.py`.

The way out is to run slow steps on the computer that builds, once, and keep emulation out of the final image. A stage that starts `FROM --platform=$BUILDPLATFORM` runs on the build computer's own processor, whatever the target is; `$BUILDPLATFORM` is filled in by buildx. The index the build makes is plain data, the same on every platform, so it can be built there and copied into the final stage with `COPY --from=prep`. The final stage then has no `RUN` at all: even the data folder with its owner is made in the first stage and copied with `--chown`. This works for output that is the same everywhere. A compiled program must be compiled for each target (for example with Go and the automatic `$TARGETARCH`), a different recipe that this lesson does not run.

## 2 · Why it matters

- **Laptops and servers are no longer the same processor.** An image built only on an Apple-silicon laptop will not start on an `amd64` server, and the error comes at deploy time.
- **One tag for everybody.** With an index, the team uses one name and each machine gets its own build.
- **Emulation is slow and uneven.** A build that needs it can take many times longer, or fail.
- **You can see what you published.** The index lists every platform, so you can check before anyone deploys.

## 3 · Try it

About twenty minutes, in `~/docker-practice/registry` with the registry running (Lesson 12.2). The first build downloads the other platform's `python:3.15-slim-trixie`, about 54 MB, from Docker Hub (one pull per platform). With the images in place the build takes about seven seconds.

1. See which platforms your builder offers:

```bash
cd ~/docker-practice/registry
docker buildx inspect | grep -i '^ *platforms' | tee out/4-platforms.txt
```

2. Read the Dockerfile made for this lesson, next to the one you know. Compare the last stage with `Dockerfile`: there is no `RUN`.

```bash
cat Dockerfile.cross
```

3. Build for two platforms and push under the tag `0.2.0`:

```bash
docker buildx build -f Dockerfile.cross --platform linux/amd64,linux/arm64 --label course=docker -t 127.0.0.1:4530/notes/api:0.2.0 --push . > out/4-build.txt 2>&1
tail -3 out/4-build.txt
```

4. Ask the registry what the tag is:

```bash
docker buildx imagetools inspect 127.0.0.1:4530/notes/api:0.2.0 | tee out/4-inspect.txt
```

5. List only the platforms, each with its digest:

```bash
docker buildx imagetools inspect --format '{{range .Manifest.Manifests}}{{if ne .Platform.OS "unknown"}}{{.Platform.OS}}/{{.Platform.Architecture}} {{.Digest}}{{"\n"}}{{end}}{{end}}' 127.0.0.1:4530/notes/api:0.2.0 | tee out/4-digests.txt
```

6. Run the image and ask the processor it sees. Docker pulls only the entry for your own platform:

```bash
docker run --rm --label course=docker 127.0.0.1:4530/notes/api:0.2.0 python -c "import platform; print(platform.machine())" | tee out/4-run.txt
```

7. Make the mistake on purpose: push a build for one platform only, then ask for the other:

```bash
docker buildx build -f Dockerfile.cross --platform linux/arm64 --label course=docker -t 127.0.0.1:4530/notes/api:0.2.0-arm64 --push . > /dev/null 2>&1
docker pull --platform linux/amd64 127.0.0.1:4530/notes/api:0.2.0-arm64 2>&1 | tee out/4-trap.txt
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 12.4`. It reads the files you saved in `out/` and checks the platforms, the digests and the error of Step 7.

**What you should see:** (1) One line such as `Platforms: linux/arm64, linux/amd64, linux/amd64/v2, linux/riscv64, linux/ppc64le, linux/s390x, linux/386`. On an Intel computer the order differs. If `linux/amd64` or `linux/arm64` is missing, your builder cannot build it (read the note on builders). (2) The two-stage file. (3) The last lines include `pushing manifest for 127.0.0.1:4530/notes/api:0.2.0@sha256:9074…`. (4) `MediaType: application/vnd.oci.image.index.v1+json`, a `Digest:`, then four entries: `linux/amd64`, `linux/arm64` and two `unknown/unknown` ones with `vnd.docker.reference.type: attestation-manifest`. (5) Two lines, `linux/amd64 sha256:eee8…` and `linux/arm64 sha256:e4de…`: the platforms have different digests. (6) `aarch64` on Apple silicon, `x86_64` on an Intel or AMD computer. Running the other one fails here with `exec /usr/local/bin/python: exec format error`, unless your Docker has emulation. (7) `Error response from daemon: no matching manifest for linux/amd64 in the manifest list entries: no match for platform in manifest: not found`.

## 4 · At work

Find out which processors your service meets. These steps only read.

- On a laptop and on a server where the service runs: `docker version --format '{{.Server.Os}}/{{.Server.Arch}}'`. Are they the same?
- For the base image in your Dockerfile: `docker buildx imagetools inspect <image>` lists its platforms. Is every platform you need there?
- Check which processor your CI builds on, and for which platforms.

Questions to bring to the team:

- Which platforms must our image run on this year: only `linux/amd64`, or `linux/arm64` too (Apple-silicon laptops, cheaper cloud servers)?
- Does any step of our build run a program that only exists for one processor?

## 5 · Check yourself

1. What does `exec format error` mean here? **The program inside the image was built for another processor than the one it runs on.**
2. What is an image index? **A short document under one tag that lists one image per platform, each with its own digest.**
3. Why is `--push` used when building two platforms? **It sends the image and its index to the registry, where other machines can pull it; with the containerd image store `--load` can also keep it locally, older stores cannot.**
4. What does `FROM --platform=$BUILDPLATFORM` do? **It makes that stage run on the computer that builds, so its `RUN` steps need no emulation.**
5. You pushed only `linux/arm64` and an `amd64` server pulls the tag. What happens? **It fails with "no matching manifest for linux/amd64".**

## 6 · Container note

In section 12 of your service container record, write the platforms your image must support (laptops, CI, servers) and whether your build can make them without emulation. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Multi-platform builds", "Builders" and the `docker buildx build` and `docker buildx imagetools inspect` references.
- Docker documentation: Dockerfile reference, automatic platform ARGs (`BUILDPLATFORM`, `TARGETARCH`).
- Open Container Initiative: Image Format Specification, "Image Index".
- roadmap.sh, "Docker": topic name "Multi-platform images with buildx" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of a travel plug. A charger made for one country does not fit the sockets in another. But a shop can put several plugs in the box, and the buyer takes the one that fits.

An image is the charger. The socket is the platform: an operating system and a processor type. Linux on amd64 is most servers and many laptops. Linux on arm64 is Apple silicon Macs and many cloud machines. A program built for one does not start on the other. Linux says exec format error, which means it cannot read the file.

The box with several plugs is called an index. It is a small document stored under one tag, listing one image for each platform, each with its own digest. When you pull, Docker reads the index and downloads only the plug that fits. That is why a digest you pinned works on a laptop and on a server: it is the digest of the index.

You make one with buildx, the front end of the builder that the ordinary build command already uses. One command names both platforms, names the image with the registry host in front, and ends with the push option. The push sends the result to the registry, where other machines can pull it. With the containerd image store, which is the default today, the load option can also keep a multi-platform image on your own computer. Older image stores cannot.

There is a catch. A run step in a Dockerfile starts the image's own programs. For a platform your computer is not, that needs emulation, which is slow. Docker's documentation says Docker Desktop includes emulation by default, yet on the computer used for this lesson, the build for the other platform stopped with exec format error on that very step.

The way out is to do the slow step once, on the computer that builds. The first stage is told to run on the platform of the build machine, whatever the target is. It makes the search index, which is plain data, the same on every platform. The final stage only copies that index and the data folder, with the right owner, and has no run line at all. This works for output that is the same everywhere. A compiled program needs a different recipe for each target, which this lesson does not run.

Then we inspect the tag. It is an index, with an amd64 entry and an arm64 entry that have different digests, plus two entries called unknown that carry provenance. They are not platforms. We run the image, and it prints the processor of this computer. And if we push only one platform and ask for the other? Docker answers that there is no matching manifest.

One caution: pulling the other platform's base image counts as a pull from Docker Hub, once for each platform.

Your turn: find which processors your laptops and servers use, and whether any step of your build only works on one of them.

</details>
