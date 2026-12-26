# Lesson 0.3 · Docker and the OCI standards

**Covers:** the Open Container Initiative (OCI) and its three standards (image, runtime, distribution); what an image is made of (layers, a config, a manifest, an index); the parts of Docker you talk to without seeing them (the engine, containerd, runc, BuildKit); what is not an OCI standard; other tools that use the same images. **Does not cover:** how layers stack into one filesystem (Lesson [2.4](../m02-under-the-hood/2-4-union-filesystems-and-layers.md)), what happens step by step on `docker run` (Lesson [2.5](../m02-under-the-hood/2-5-what-happens-on-docker-run.md)), tags and digests in daily use (Lesson [4.2](../m04-using-third-party-images/4-2-tags-and-digests.md)), or registries (Module 12).

## 1 · The idea

The shipping container from Lesson 0.1 only worked because its size and its corner fittings were agreed by everyone. Any crane in any port can lift any box, because the box follows a standard, not because every port bought the same crane. Container images work the same way.

Docker made containers popular. As more tools appeared, the companies behind them agreed on common rules, so that an image built by one tool runs in another and any registry can store it. The group that keeps these rules is the **Open Container Initiative** (**OCI**), an open project under the Linux Foundation. It publishes three **specifications**, written rules that any tool can follow.

**The image specification** says what an image is made of:

- **Layers:** archives of files. Each one holds the changes made by one build step, and stacked together they form the container's filesystem (Lesson 2.4).
- **A config:** the settings, such as the command to start, the environment variables, the user and the ports.
- **A manifest:** a short list that names the config and every layer by its **digest**, a fingerprint computed from the content, written like `sha256:b70a…`. If one byte changes, the digest changes.
- **An index:** a list of manifests, one per **platform** (processor type and operating system, such as `linux/amd64` or `linux/arm64`). When you ask for `python:3.15-slim-trixie`, your computer picks the manifest for its own platform.

**The runtime specification** says how to start a container from an unpacked image and a config file: which program to run, what it may see, what limits apply. The reference tool that does this is **runc**.

**The distribution specification** says how registries talk: an HTTP interface for pushing and pulling manifests and layers. Docker Hub, GitHub's registry and every cloud provider's registry speak it, which is why `docker pull` works with all of them.

**The parts of Docker.** When you type a `docker` command, several programs work together:

- the **docker CLI**, the command you type, which is only a client;
- **Docker Engine** (the program `dockerd`), the background service that does the work;
- **containerd**, which the engine uses to store images and to manage containers;
- **runc**, which containerd calls to start each container, following the runtime specification;
- **BuildKit**, the part that builds images from a Dockerfile.

`docker version` lists most of them. This is the server part on the writer's Mac, trimmed:

```
Server: Docker Desktop 4.94.0 (241994)
 Engine:
  Version:          29.8.2
 containerd:
  Version:          v2.3.6
 runc:
  Version:          1.5.1
```

**What is not an OCI standard.** The Dockerfile is Docker's own recipe format; other build tools read it too, but the OCI does not define it. The Compose file (Module 10) has its own specification. You will also meet images in Docker's older format, which came before the OCI image format; current tools read both.

**Other tools, same images.** Podman runs containers without a background service; Kubernetes runs them through containerd or a similar runtime; Buildah and other builders make images without Docker. An image you build with Docker in this course runs on all of them, and they all pull from the same registries. Learning Docker does not lock you in.

## 2 · Why it matters

- **You are not locked in.** The image your team builds with Docker can run on Kubernetes, a cloud service or Podman without changes.
- **Digests make images exact.** A tag can move to a new image; a digest always means the same content. Production pins them (Lesson [12.5](../m12-container-registries/12-5-pulling-by-digest-in-production.md)).
- **Multi-platform matters on new laptops.** An Apple silicon Mac and an Intel server need different manifests; the index is why one name works on both, and why an image built for only one platform can fail on the other (Lesson 12.4).

## 3 · Try it

About ten minutes. Step 1 needs only a terminal. If Docker is not installed yet, do step 2 after Lesson 0.4.

1. Ask Docker Hub's registry, without signing in, which interface it speaks:

```bash
curl -sI https://registry-1.docker.io/v2/
```

2. Read the index of the course's base image. This downloads only the small index, no layers:

```bash
docker buildx imagetools inspect python:3.15-slim-trixie
```

3. Sort each item under the OCI specification that covers it, or none, in the Check it card after this one.

**Check your work:** Use the Check it card after this one. It tells you which items you placed under the wrong specification.

**What you should see:** (1) A few header lines. The first says `HTTP/2 401`: the registry wants a sign-in for this address, which is fine, you are only looking. Two lines matter: `docker-distribution-api-version: registry/2.0`, the version of the distribution interface, and `www-authenticate: Bearer realm="https://auth.docker.io/token",...`, where a client gets a token. (2) A `Name:` line with the full name `docker.io/library/python:3.15-slim-trixie`, then `MediaType: application/vnd.oci.image.index.v1+json` (an OCI index) and its `Digest: sha256:…`. Below, one block per manifest, each with `MediaType: application/vnd.oci.image.manifest.v1+json` and a `Platform:` line: `linux/amd64`, `linux/arm64/v8`, `linux/arm/v7` and others. Blocks marked `unknown/unknown` hold build records, not images. The digests you see may differ, because the image is updated. (3) Layers, manifests and indexes are image; runc is runtime; pull and push are distribution; the Dockerfile and `compose.yaml` are none.

## 4 · At work

Find out which tools touch your service's images. Reading and asking change nothing.

- In the service repository, look for a `Dockerfile` or `Containerfile` (the same format, named for Podman), and for CI files that build images (`.github/workflows/`, `.gitlab-ci.yml`, a Jenkinsfile). Which tool builds the image?
- Find out which registry stores the images: Docker Hub, GitHub's registry, a cloud registry or one your company runs.
- Find out what runs the containers in production: Docker Engine, Kubernetes, a cloud service.

Questions to bring to the team:

- Which tools build, store and run our images, and who looks after each one?
- Do we build images for more than one platform, for example for Apple silicon laptops and Intel servers?

## 5 · Check yourself

1. What does the OCI do? **It keeps three open specifications, image, runtime and distribution, so that tools and registries can work with the same images.**
2. What does a manifest hold? **The digest of the image's config and of each of its layers.**
3. Why does one image name work on an Apple silicon Mac and on an Intel server? **The name points to an index with one manifest per platform, and each computer picks its own.**
4. Which program actually starts a container when you use Docker? **runc, called by containerd, which the Docker Engine uses.**
5. Is the Dockerfile an OCI standard? **No, it is Docker's own recipe format; the OCI defines the image it produces.**

## 6 · Container note

In section 0 of your service container record, write which tools build, store and run your service's images (for example Docker and GitHub Actions build, a cloud registry stores, Kubernetes runs), or "no images yet". Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Open Container Initiative, opencontainers.org: the image, runtime and distribution specifications.
- Docker documentation: "Docker Engine" overview and `docker buildx imagetools` reference, docs.docker.com.
- containerd and runc project pages, containerd.io and github.com/opencontainers/runc.
- roadmap.sh, "Docker": topic names "Docker and OCI" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

The shipping container only worked because everyone agreed on its size and its corner fittings. Any crane can lift any box, because the box follows a standard. Container images work the same way.

Docker made containers popular. As more tools appeared, their makers agreed on common rules, so that an image built by one tool runs in another, and any registry can store it. The group that keeps those rules is the Open Container Initiative, the OCI. It publishes three specifications.

The image specification says what an image is made of. Layers: archives of files, one per build step. A config: the command to start, the environment, the user, the ports. A manifest: a short list naming the config and every layer by its digest, a fingerprint of the content. Change one byte, and the digest changes. And an index: one manifest per platform, so the same name works on an Apple silicon laptop and on an Intel server.

The runtime specification says how to start a container from an unpacked image. The reference tool is called runc.

The distribution specification says how registries talk: a plain web interface for pushing and pulling. That is why the same Docker command can download from Docker Hub, from GitHub's registry, and from every cloud provider's registry.

Now, Docker itself. The docker command you type is only a client. It talks to Docker Engine, a background service. The engine hands images and containers to containerd, and containerd calls runc to start each container. BuildKit builds your images.

Two things are not OCI standards: the Dockerfile, which is Docker's recipe format, and the Compose file, which has its own specification. Other tools read Dockerfiles too, but the standard covers only the image that comes out. You will also meet images in Docker's older format; today's tools read both.

The result: an image you build with Docker runs on Podman, on Kubernetes and on cloud services, and lives in any registry. Learning Docker does not lock you in.

Your turn: ask Docker Hub which interface it speaks, and sort a few items under the right standard. Once Docker is installed, in the next lesson, also read the index of the course's base image.

</details>
