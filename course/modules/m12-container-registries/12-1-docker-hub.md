# Lesson 12.1 · Docker Hub

**Covers:** what a registry, a repository, a namespace and a tag are; reading a full image name such as `docker.io/library/python:3.15-slim-trixie`; what Docker Hub is and what lives on it; why the name of an image decides where `docker push` sends it; what signing in changes; the pull limits of anonymous use; naming your own image for Docker Hub without pushing it. **Does not cover:** other registries and running one yourself (Lesson [12.2](12-2-other-registries.md)), how to tag your own releases (Lesson [12.3](12-3-image-tagging-best-practices.md)), images for several processors (Lesson [12.4](12-4-multi-platform-images-with-buildx.md)), pulling by digest in production (Lesson [12.5](12-5-pulling-by-digest-in-production.md)), or choosing a third-party image you can trust (Lesson [4.1](../m04-using-third-party-images/4-1-finding-images-you-can-trust.md)).

## 1 · The idea

Think of a big public library. The whole building is the **registry**: a server that stores images and hands them out. One shelf holds every edition of one book: that shelf is a **repository**. The sticker on a single copy ("2nd edition") is a **tag**. Shelves are grouped by publisher, and that group is the **namespace**.

A full image name has up to four parts, and Docker writes them in this order: `docker.io/library/python:3.15-slim-trixie`. Here `docker.io` is the registry, `library` is the namespace, `python` is the repository and `3.15-slim-trixie` is the tag. Docker lets you drop the parts it can guess. With no registry it assumes `docker.io`; with no tag it assumes `latest`; and for a one-word name it assumes the namespace `library`. So `python:3.15-slim-trixie` and the long form are the same image. You can ask the registry for the long form:

```
Name:      docker.io/library/python:3.15-slim-trixie
MediaType: application/vnd.oci.image.index.v1+json
Digest:    sha256:614f…9f5f
```

**Docker Hub** is the registry at `docker.io`, run by Docker, and the default for every `docker pull`. Three kinds of image live there. **Official images** are in the `library` namespace (`python`, `postgres`, `nginx`) and are curated by Docker with the upstream projects. **Verified publisher** images come from companies Docker has checked. Everything else is **community**: any person or team with an account has a namespace named after them and can push there. Lesson 4.1 says how to judge them. A repository is public or private; anyone can pull a public one.

The name decides where an image goes. `docker push acme/notes-api:0.1.0` reads as `docker.io/acme/notes-api:0.1.0`, so it goes to Docker Hub, into the namespace `acme`, and only works if you are signed in as someone allowed to write there. `docker push dk-m12-notes-api:0.1.0` would aim at `docker.io/library/dk-m12-notes-api`, a namespace that belongs to Docker, and fails. Signing in is `docker login`, which stores a credential on your computer. This course never runs it and never pushes to Docker Hub: the pushes in this module go to a registry on your own computer (Lesson 12.2). What you can do safely is give an image the name it would have on Hub, and read what Hub allows anonymous visitors.

**Pull limits.** Hub is shared by everyone, so it limits pulls. As of December 2026, Docker's documentation says anonymous pulls are limited per IP address, that signed-in free accounts get a larger allowance, and that paid plans get more; a multi-platform image counts once for each platform you pull, and a check that only asks "is my copy current?" does not count. Docker's page gave a six-hour window; the response on the Mac this lesson was written on said one hour (`w=3600`). Trust the headers on your own network. A whole office or a CI server often shares one IP address, so the allowance can run out for everybody at once.

## 2 · Why it matters

- **The name is an address.** A missing registry or namespace sends your image somewhere you did not mean, or nowhere.
- **Public means public.** Anything inside an image you push to a public repository is readable by the world, including a secret that Lesson 7.3 warned about.
- **Anonymous pulls run out.** A CI job that pulls the same base image on every run can hit the limit and fail on a day nothing changed.
- **A pull is a decision.** Where an image comes from decides who can change it under you (Lessons 4.2 and 12.5).

## 3 · Try it

About fifteen minutes. Nothing is pushed and you do not sign in anywhere. Steps 2 to 4 only read from Docker Hub and need the network.

1. Get the practice folder for this module and build the image under a plain name:

```bash
bash ~/docker-course/practice/m12-registry.sh
cd ~/docker-practice/registry
docker build --label course=docker -t dk-m12-notes-api:0.1.0 .
```

2. Ask Docker Hub for the full name of an image you already know, and keep the first three lines:

```bash
docker buildx imagetools inspect python:3.15-slim-trixie 2>&1 | head -3 | tee out/1-name.txt
```

3. Read your anonymous pull allowance. The first command asks Hub for a read-only token for a public test repository, the second asks for its headers. This is a header request: it does not count as a pull and you stay anonymous.

```bash
TOKEN=$(curl -s "https://auth.docker.io/token?service=registry.docker.io&scope=repository:ratelimitpreview/test:pull" | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')
curl -sI -H "Authorization: Bearer $TOKEN" https://registry-1.docker.io/v2/ratelimitpreview/test/manifests/latest | grep -i '^ratelimit' | tee out/1-limit.txt
```

4. Search Docker Hub from the command line for official images:

```bash
docker search --limit 5 --filter is-official=true python | tee out/1-search.txt
```

5. Give your image the name it would have on Docker Hub in a namespace called `acme` (a made-up name; nothing is sent anywhere), then list both names:

```bash
docker tag dk-m12-notes-api:0.1.0 acme/notes-api:0.1.0
docker image ls --format '{{.Repository}}:{{.Tag}} {{.ID}}' --filter reference=dk-m12-notes-api:0.1.0 --filter reference=acme/notes-api:0.1.0 | tee out/1-names.txt
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 12.1`. It reads the files you saved in `out/`; it starts nothing and talks to no registry.

**What you should see:** (1) `Ready: …/registry`, then the build ends with the image named `dk-m12-notes-api:0.1.0`. (2) Three lines: `Name:      docker.io/library/python:3.15-slim-trixie`, the media type of an **index** (a list of one image per processor, Lesson 12.4) and a `Digest:` of `sha256:` and 64 characters; yours may differ. (3) Two lines such as `ratelimit-limit: 100;w=3600` and `ratelimit-remaining: 79;w=3600`: 100 pulls in a window of 3,600 seconds, 79 left. Your numbers differ; they change with every pull anyone makes from your address. (4) A header row and one line, `python  Python is an interpreted, interactive, objec…  …  [OK]`. The `[OK]` marks an official image. (5) Two rows with the same ID: `dk-m12-notes-api:0.1.0` and `acme/notes-api:0.1.0`. One image has two names, as in Lesson 8.1. Keep both; Lesson 12.5 removes them.

## 4 · At work

Find out where your service's images come from. These steps only read.

- List the `FROM` lines of every Dockerfile and the `image:` lines of every Compose or deployment file. For each one, write the registry (a name with no host means Docker Hub).
- Look in your CI settings for a registry sign-in. Does the pipeline pull from Docker Hub signed in, or anonymously?
- Ask who owns the team's namespace on any registry, and whether the repositories are public or private.

Questions to bring to the team:

- Which of our images come from Docker Hub, and what happens to our builds if Docker Hub is slow or limits us for a day?
- Who is allowed to push to our namespace, and where is that credential kept?

## 5 · Check yourself

1. Which part of `docker.io/library/python:3.15-slim-trixie` is the registry? **`docker.io`; `library` is the namespace, `python` the repository and `3.15-slim-trixie` the tag.**
2. What does Docker assume when a name has no registry and no tag? **Registry `docker.io` and tag `latest`; a one-word name also gets the namespace `library`.**
3. Why does `docker push dk-m12-notes-api:0.1.0` fail on Docker Hub? **It means `docker.io/library/dk-m12-notes-api`, a namespace you cannot write to; you need your own namespace, `yourteam/notes-api:0.1.0`, and a signed-in account.**
4. What can run out for a CI server that pulls base images anonymously? **The pull allowance of its IP address, which everyone behind that address shares.**
5. Does reading the headers of Step 3 use up a pull? **No: it is a header request, and checks of that kind are not counted.**

## 6 · Container note

In section 12 of your service container record, write which registry each of your service's images comes from today (Docker Hub, another registry, or unknown) and which one you push to, if any. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Docker Hub" overview, "Usage and limits" and "Pull usage and limits" (read 22 December 2026; the numbers of every plan change, so the lesson gives none).
- Docker documentation: `docker image tag`, `docker image push` and `docker search` command references.
- Open Container Initiative: Distribution Specification (how a registry is asked for manifests).
- roadmap.sh, "Docker": topic name "Docker Hub" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Picture a big public library. The whole building is the registry: a server that stores images and hands them out. One shelf holds every edition of one book. That shelf is a repository. The sticker on a single copy, say second edition, is a tag. And shelves are grouped by publisher: that group is the namespace.

An image name has the same four parts, written in the same order: registry, namespace, repository, tag. Take the long name of the Python image we use in this course. It starts with the address of Docker Hub, then the word library, then python, then a colon and the tag that says which Python version and which slim base. Docker lets you drop whatever it can guess. No registry means Docker Hub. No tag means latest. A one-word name means the namespace library. So the short form and the long form are the very same image, and the registry can prove it by printing the long form for you.

Docker Hub is the registry that Docker runs, and the default for every pull. Official images live in library. Verified publishers are companies that Docker has checked. Everyone else is community, in a namespace named after them. A repository is public or private, and anyone can pull a public one.

Here is the important part. The name decides where an image goes. A push of a name inside a team namespace goes to Docker Hub, into that namespace, and only works if you are signed in as someone who may write there. A push of a plain one-word name aims at library, which belongs to Docker, and fails. In this course we never sign in and never push to Hub. We give the image the name it would have on Hub, with the tag command, and that is all. Nothing leaves the computer, and the one image now has two names.

What we can do is read the rules. Hub limits pulls, and anonymous visitors get the smallest allowance, counted per address and shared by everyone behind it. We ask Hub for a read-only token, then for the headers of a public test repository. Two lines come back: the limit, and how many pulls are left. When the lesson was written, the window was one hour, although Docker's own page said six, so trust the headers on your own network. That request only asks for headers, so it does not use up a pull.

Why care? A whole office, or a CI server, often shares one address. A job that pulls the same base image on every run can use up the allowance for everybody, on a day when nothing changed. And remember that public means public: anything inside an image pushed to a public repository can be read by the world.

Your turn: list the image names in your service, and write down which registry each one comes from. Then ask who owns your team's namespace.

</details>
