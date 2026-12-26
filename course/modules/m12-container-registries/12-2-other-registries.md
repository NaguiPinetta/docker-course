# Lesson 12.2 · Other registries

**Covers:** why teams use a registry other than Docker Hub; how the first part of an image name chooses the registry; what a few common registries have in common and where they differ (from their documentation, dated); starting a small registry in a container on your own computer; tagging, pushing, listing and pulling against it; the mistake of pushing a name that has no registry host. **Does not cover:** Docker Hub itself and its pull limits (Lesson [12.1](12-1-docker-hub.md)), what to name releases (Lesson [12.3](12-3-image-tagging-best-practices.md)), images for several processors (Lesson [12.4](12-4-multi-platform-images-with-buildx.md)), or pushing from a CI job with a token (Lesson [14.5](../m14-continuous-integration/14-5-pushing-to-a-registry-safely.md)).

## 1 · The idea

Think of post boxes. Every street has one, and a letter goes into the one you walk to. The letter is the same; the address on the box decides who collects it. A registry is such a box for images, and Docker Hub is only the one on the corner that Docker puts you next to by default.

The first part of the name is the address. When the text before the first `/` contains a dot or a colon (or is `localhost`), Docker reads it as a registry host and sends the push or pull there. `ghcr.io/acme/notes-api:0.1.0` goes to `ghcr.io`. `127.0.0.1:4530/notes/api:0.1.0` goes to port 4530 on this computer. `notes/api:0.1.0` has no host, so it means Docker Hub, namespace `notes`: the classic way to push an image to the wrong place.

Why not only Docker Hub? Teams choose another registry for who can sign in (the accounts they already have), where the data lives, whether images can be private without extra cost, and what sits next to it (scanning, retention rules, a build service). As of December 2026, from each service's documentation (read 22 December 2026, not run here):

| Registry | Name looks like | Things the documentation says |
|---|---|---|
| Docker Hub | `docker.io/team/image` | The default; official images in `library` (Lesson 12.1) |
| GitHub Container Registry | `ghcr.io/owner/image` | A personal access token (classic) with the `write:packages` scope signs in; a workflow can use its own `GITHUB_TOKEN`; a new package is private first, unless a workflow pushes it with `GITHUB_TOKEN`; then it follows the repository; public images can be pulled anonymously |
| Amazon ECR | `ACCOUNT.dkr.ecr.REGION.amazonaws.com/repo` | A repository has a tag setting: mutable, or immutable (a second push to an existing tag is refused), with optional exceptions by name pattern |
| Google Artifact Registry | `LOCATION-docker.pkg.dev/PROJECT/REPOSITORY/IMAGE` | A repository lives in a project and a location; a tag you leave out becomes `latest` |
| Azure Container Registry | `NAME.azurecr.io/namespace/image` | Tag with the full lowercase registry name before you push |
| Your own, `registry:3` | `host:port/repo/image` | The open-source registry as a container; no sign-in at all unless you add it |

Every one of them speaks the same protocol, so `docker tag`, `docker push` and `docker pull` work the same. What differs is the sign-in and the settings around it.

The registry itself is an ordinary container. The image `registry:3.1.5` listens on port 5000 inside, keeps its data in `/var/lib/registry`, and has no sign-in. So you publish it on `127.0.0.1` only, as you did for every port in Module 10, and keep its data in a labelled volume. A registry reachable from the network with no sign-in and no TLS lets anyone replace the image your servers will pull. Docker allows plain HTTP for `127.0.0.0/8` by default; for any other host you need TLS (from the documentation).

Pushing is two commands. `docker tag` gives the image the registry's name, `docker push` sends that name. Docker does not guess the registry from where you are: the host has to be in the name you push. The registry also has a small HTTP API; `/v2/_catalog` lists its repositories and `/v2/<repo>/tags/list` the tags of one, which is what you use to look inside.

## 2 · Why it matters

- **Where an image lives decides who can change it.** The team that runs the registry controls who may push, who may pull and what is kept.
- **A local registry is a safe place to practise.** You can push, overwrite and delete with nothing at stake, then throw it away.
- **A missing host fails quietly or goes astray.** `docker push notes/api:0.1.0` tries Docker Hub; the host in the name is the whole difference.
- **The registry is part of your supply chain.** A registry open to the network with no sign-in is a way to swap what production pulls.

## 3 · Try it

About fifteen minutes, in `~/docker-practice/registry` from Lesson 12.1 (with `dk-m12-notes-api:0.1.0` built). Step 1 downloads the `registry:3.1.5` image, about 17 MB (about 71 MB on disk), from Docker Hub: one pull from your allowance.

1. Start the registry on 127.0.0.1 with its own labelled volume, and save how it is published:

```bash
cd ~/docker-practice/registry
docker volume create --label course=docker dk-m12-registry-data
docker run -d --name dk-m12-registry --label course=docker -p 127.0.0.1:4530:5000 -v dk-m12-registry-data:/var/lib/registry registry:3.1.5
docker ps --filter name=dk-m12-registry --format '{{.Names}} {{.Ports}} {{.Label "course"}}' | tee out/2-ps.txt
```

2. Ask it what it holds. It is new, so the answer is an empty list:

```bash
curl -s http://127.0.0.1:4530/v2/_catalog | tee out/2-empty.txt
```

3. Name the image for this registry and push it:

```bash
docker tag dk-m12-notes-api:0.1.0 127.0.0.1:4530/notes/api:0.1.0
docker push 127.0.0.1:4530/notes/api:0.1.0 2>&1 | tee out/2-push.txt
```

4. Look inside the registry:

```bash
curl -s http://127.0.0.1:4530/v2/_catalog | tee out/2-catalog.txt
curl -s http://127.0.0.1:4530/v2/notes/api/tags/list | tee out/2-tags.txt
```

5. Remove both local names (the Hub-style name from Lesson 12.1 still keeps the image on disk, so only those two names go), then pull it back from the registry and give the local name back:

```bash
docker image rm 127.0.0.1:4530/notes/api:0.1.0 dk-m12-notes-api:0.1.0
docker pull 127.0.0.1:4530/notes/api:0.1.0 2>&1 | tee out/2-pull.txt
docker tag 127.0.0.1:4530/notes/api:0.1.0 dk-m12-notes-api:0.1.0
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 12.2`. It reads the files you saved in `out/` and checks that the registry was published on 127.0.0.1 only, that the push named the registry host and that the pull came back from it.

**What you should see:** (1) One line, `dk-m12-registry 127.0.0.1:4530->5000/tcp docker`. If it starts with `0.0.0.0`, remove the container and start again with the `127.0.0.1:` in front of the port. (2) `{"repositories":[]}`. (3) `The push refers to repository [127.0.0.1:4530/notes/api]`, then about a dozen layer lines ending in `Pushed`, and the last line `0.1.0: digest: sha256:47a3… size: 856`. Your digest differs. (4) `{"repositories":["notes/api"]}` and `{"name":"notes/api","tags":["0.1.0"]}`. (5) `0.1.0: Pulling from notes/api`, a `Digest:` line, `Status: Downloaded newer image for 127.0.0.1:4530/notes/api:0.1.0`. The registry keeps running for the next lessons. If you stop Docker, `docker start dk-m12-registry` brings it back with its data; Lesson 12.5 removes it.

## 4 · At work

Find out what registry your team uses. These steps only read.

- Find the registry host in your CI settings or deployment files. Is it Docker Hub, a cloud registry or one the team runs?
- Open the registry's web page (or ask) and look at your service's repository: how many tags does it have, and is `latest` among them?
- Find out who may push, who may pull, and whether the repository is private.

Questions to bring to the team:

- Which registry is the one place our releases are published, and who owns it?
- What happens to our deployments if that registry is down for an hour?

## 5 · Check yourself

1. Which part of `ghcr.io/acme/notes-api:0.1.0` chooses the registry? **The text before the first slash, `ghcr.io`: it contains a dot, so Docker reads it as a host.**
2. Where does `docker push notes/api:0.1.0` go? **To Docker Hub, namespace `notes`, because the name has no registry host.**
3. Why publish the local registry as `127.0.0.1:4530:5000` and not `4530:5000`? **It has no sign-in; bound to the network, anyone could replace the images you pull.**
4. What are the two commands to publish an image to a registry? **`docker tag` to give it the registry's name, then `docker push` of that name.**
5. How can you list what a registry holds without Docker? **Ask its API: `/v2/_catalog` for repositories and `/v2/<repo>/tags/list` for tags.**

## 6 · Container note

In section 12 of your service container record, write the registry your releases are published to (its host, who owns it, and whether it is private). If there is none yet, write which of the registries in the table you would ask for. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- GitHub documentation: "Working with the Container registry" (read 22 December 2026).
- Amazon ECR documentation: "Preventing image tags from being overwritten" (read 22 December 2026). The host form is from ECR's push instructions, not re-read.
- Google Cloud documentation: Artifact Registry, "Push and pull images" (read 22 December 2026).
- Microsoft documentation: Azure Container Registry, "Push your first image" with the Docker CLI (read 22 December 2026).
- Distribution (`registry`) project documentation: configuration, and the HTTP API `/v2/_catalog`.
- Docker documentation: "Test an insecure registry" (loopback addresses are allowed without TLS).
- roadmap.sh, "Docker": topic name "Other registries" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of post boxes. Every street has one. The letter is the same wherever you post it; the address on the box decides who collects it. A registry is a post box for images, and Docker Hub is only the one on the corner that Docker walks you to by default.

How does Docker know which box? By the first part of the name. If the text before the first slash contains a dot or a colon, or is the word localhost, Docker reads it as a host. A name that starts with the address of GitHub's registry goes to GitHub. A name that starts with this computer's own address and a port number goes to a registry on this very computer. And a name with no host at all, just a team name and an image name, goes to Docker Hub. That is the classic way to push an image to the wrong place.

Why use something other than Hub? Accounts the company already has, where the data lives, private repositories without extra cost, scanning and retention rules next door. The big cloud registries all speak the same protocol, so the commands are the same. What differs is the sign-in and the settings. Amazon's, for example, can refuse a second push to a tag that already exists. On GitHub's registry a new package starts private, unless a workflow pushes it with the built-in token. Then it follows the repository. All of this comes from their documentation, read in December 2026, and none of it is run in this course.

For practice, we start a registry here, with nothing to sign up for. It is an ordinary container: a pinned version of the registry image, listening on its own port inside, with its data kept in a labelled volume. We publish it on this computer's own address only, never on the network, because it has no sign-in. Open to the network, it would let anyone replace the image your servers pull.

We ask it what it holds, and the answer is an empty list. Then we give our image the registry's name, with the host first, and push. Now the catalog shows one repository, and its tag list shows the version we pushed.

To prove the round trip, we remove those two local names and pull the image back. Docker says it downloaded a newer image, from the registry we started. One more thing to remember: pulling the registry image itself is a pull from Docker Hub, so it counts against the allowance from the last lesson.

At work, the same ideas decide where your releases live. Find out which registry your team publishes to, who may push, who may pull, and whether the repository is private. Then ask what happens to your deployments if that registry is down for an hour.

Your turn: find the registry your team publishes to, and who owns it.

</details>
