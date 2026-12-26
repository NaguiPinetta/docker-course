# Key points · 12.4 Multi-platform images with buildx

## What this lesson covers
at: what a platform is (an operating system and a processor type)
Why a program built for one processor fails on another, how one tag can serve several platforms, and how to build and push two of them.

## A travel plug
at: Think of a travel plug
One product with several plugs in the box. A platform is the socket: an operating system and a processor type, such as linux/amd64 or linux/arm64.

## exec format error
at: The programs inside an image are compiled for one processor
Started on the wrong kind of processor, Linux answers exec format error: it cannot read the file.

## An index
at: An **index** (also called a manifest list)
A short document under one tag that lists one image per platform, each with its own digest. Docker downloads only the entry for your computer.

## One command, two platforms
at: You can build for several platforms in one command
docker buildx build with --platform linux/amd64,linux/arm64 and --push builds once per platform and pushes both under one tag.

## Why --push
at: Docker builds the image once for each platform
The flag --push sends the result to the registry for other machines to pull. With the containerd image store, --load can also keep it locally. The two unknown/unknown entries are provenance, not platforms.

## Builders
at: A build runs on a **builder**
docker buildx ls and docker buildx inspect show them. A second builder runs BuildKit in a container and is removed with docker buildx rm; never change the default builder.

## RUN needs emulation
at: Why a RUN step can stop a cross build.
A RUN line starts the image's own programs. For a foreign platform that needs emulation, which is slow and may be missing: here the amd64 build stopped with exec format error.

## Run slow steps on the build computer
at: The way out is to run slow steps on the computer that builds
FROM --platform=$BUILDPLATFORM runs a stage natively. Its plain-data output is copied into a final stage that has no RUN at all, with --chown.

## Why it matters
at: An image built only on an Apple-silicon laptop will not start
One tag with an index gives every machine its own build, and the index lets you check what you published before anyone deploys.

## On your service
at: Find out which processors your service meets
Compare laptop and server platforms, check your base image's platforms and see where CI builds.
