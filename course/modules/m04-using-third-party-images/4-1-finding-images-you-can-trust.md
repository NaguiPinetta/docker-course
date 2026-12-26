# Lesson 4.1 · Finding images you can trust

**Covers:** where third-party images come from; how an image name tells you who published it; the three Docker Hub badges (Docker Official Image, Verified Publisher, Sponsored OSS); images that live on a publisher's own registry; the signals that an image is looked after (source, docs, update cadence, a clear build); finding an official image from the terminal and pulling it with a pinned tag. **Does not cover:** what a tag or a digest promises (Lesson [4.2](4-2-tags-and-digests.md)), reading an image's settings before you run it (Lesson [4.5](4-5-reading-an-image-before-you-run-it.md)), scanning an image for known vulnerabilities (Lesson [7.5](../m07-image-size-and-security/7-5-scanning-images-and-reading-the-report.md)), or registries in depth (Lesson [12.1](../m12-container-registries/12-1-docker-hub.md) and Lesson [12.2](../m12-container-registries/12-2-other-registries.md)).

## 1 · The idea

Think of buying medicine. The same name is on a box in a pharmacy and on a box at a market stall. The pharmacy box says who made it, has a batch number and an expiry date, and the maker answers questions. The stall box may be fine, but nothing on it tells you.

Images are the same. A **third-party image** is one your team did not build: a database, a cache, a base image, a tool. Anyone with a free account can publish an image on **Docker Hub**, Docker's public registry (a registry is a server that stores images). So "there is an image called postgres" tells you nothing until you know who published it.

**The name tells you the publisher.** On Docker Hub, a name without a slash, such as `postgres` or `python`, belongs to Docker's own curated set. A name with a slash, such as `someone/postgres`, belongs to the account `someone`. A name that starts with a host, such as `ghcr.io/org/tool`, lives on another registry.

**Docker Hub marks three kinds of publishers with a badge:**

- **Docker Official Image**: the names without a slash. Docker reviews them, their build files are public on GitHub, and they are rebuilt when their base image gets security fixes.
- **Verified Publisher**: a company whose identity Docker has checked, publishing its own product.
- **Sponsored OSS**: an open-source project that Docker supports.

A badge tells you who stands behind an image. It does not say the image fits your needs or is free of known vulnerabilities.

**Some projects publish on their own registry,** for example GitHub's `ghcr.io`, Quay or a cloud provider's registry. That is normal. Check that the project's own website or README links to that exact name; a copy elsewhere is someone else's.

**Signals worth checking, badge or not:**

- **Source:** a public repository with the Dockerfile and the build scripts.
- **Docs:** a page that lists the environment variables, ports, volumes and the user the image runs as.
- **Update cadence:** tags updated in the last weeks, not years ago. A database image nobody has rebuilt for two years carries two years of unpatched packages.
- **Tags:** version tags you can pin, not only `latest`.
- **Who answers:** an issue tracker where people get replies.

As of December 2026, Docker Hub limits how many images can be pulled anonymously in a given time. A shared office network or a busy CI runner can hit that limit; Docker's documentation on Docker Hub usage and limits has the current rules.

## 2 · Why it matters

- **An image runs with the access you give it.** A database container gets your data and often a password; a tool container gets your project folder. Only run what you would install on your own machine.
- **Maintained images get security fixes.** An unmaintained one keeps every old hole, and you inherit them.
- **The name is easy to fake.** Anyone can publish a lookalike name, with a typo or an extra word. The publisher, not the name, is the signal.

## 3 · Try it

About fifteen minutes. You choose a PostgreSQL image for the rest of the module, pull it once, and write down why you trust it.

1. Make the module's practice folder and go into it:

```bash
bash ~/docker-course/practice/m04-images.sh
cd ~/docker-practice/images
```

2. Search Docker Hub from the terminal, first only official images, then everything:

```bash
docker search --filter is-official=true postgres
docker search --limit 8 postgres
```

3. Open the official image's page in your browser, `https://hub.docker.com/_/postgres` (no sign-in needed). Find the badge, the link to the source repository, the list of tags and when they were last updated, and the section about environment variables.

4. Ask the registry where the image was built from, without downloading it:

```bash
docker buildx imagetools inspect postgres:19-trixie | grep -m1 image.source
```

5. Pull the image with a pinned tag, and see that it arrived:

```bash
docker pull postgres:19-trixie
docker image ls postgres
```

6. Open `trust.md` in your editor and fill each line: the badge, the source link, when the tag was last updated, where the docs are, and your verdict. Add one more result from the search in step 2 that has no official badge, with the badge it has (or `none`).

**Check your work:** run `node ~/docker-course/practice/check.mjs 4.1`. It checks that `postgres:19-trixie` is on your computer and that `trust.md` names the badge and the source repository and has every line filled.

**What you should see:** (1) `Ready: …/docker-practice/images`. (2) The first search lists one row, `postgres`, with `[OK]` in the `OFFICIAL` column. The second lists the same row first, then images from other accounts named `something/postgres` with no `[OK]`. (3) A "Docker Official Image" badge, a link to `github.com/docker-library/postgres`, tags such as `19`, `19-trixie` and `19-alpine` updated recently. (4) One line: `org.opencontainers.image.source: https://github.com/docker-library/postgres.git#5f4f…:19/trixie`; your commit after `#` may differ. (5) Several `Pull complete` lines, a `Digest: sha256:ffa9…` line and `Status: Downloaded newer image for postgres:19-trixie`, in about half a minute here; then one row for `postgres:19-trixie` with its disk usage and content size. Your digest and sizes will differ.

## 4 · At work

List the third-party images your service uses. These steps only read.

- In your service's repository, search the `FROM` lines of every Dockerfile and the `image:` lines of any Compose file or deployment file.
- For each name, note the publisher (no slash, an account, or another registry), the badge on Docker Hub, and when its tag was last updated.
- Mark any image from a personal account, with no public source, or not updated for a long time.

Questions to bring to the team:

- Which third-party images do we run, and who chose each one?
- Do we have a rule for adding a new one, and who checks it?

## 5 · Check yourself

1. Who publishes an image called `postgres` on Docker Hub, with no slash in the name? **Docker's curated Docker Official Images program.**
2. What does a Verified Publisher badge tell you? **That Docker has checked the company's identity; it says nothing about vulnerabilities.**
3. An image has no badge but lives on the project's own registry, linked from its website. Can it be trusted? **It can, if the link really comes from the project and the other signals (source, docs, updates) are good.**
4. Why is an image that was last updated two years ago a risk? **It carries two years of unpatched packages from its base.**
5. Why does the badge not end the review? **It tells you who publishes the image, not whether it fits your needs or is free of known holes.**

## 6 · Container note

In section 4 of your service container record, list the third-party images your service uses today and, for each, its publisher and badge. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Docker Official Images", "Verified Publisher program" and "Docker-Sponsored Open Source program", in the Docker Hub section of docs.docker.com.
- Docker documentation: "Docker Hub usage and limits".
- Docker documentation: `docker search` and `docker buildx imagetools inspect` command references.
- The `docker-library/official-images` repository on GitHub: how official images are reviewed and rebuilt.
- roadmap.sh, "Docker": topic names "Using Third Party Images" and "Docker Hub" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Picture two boxes of the same medicine. One is on a pharmacy shelf: it says who made it, it has a batch number, an expiry date and a phone number. The other is on a market stall. It might be fine. But nothing on the box tells you.

Container images are like that. Anyone with a free account can publish an image on Docker Hub. So the fact that an image called postgres exists tells you nothing until you know who put it there.

Start with the name. A plain name with no slash in it, like postgres or python, belongs to Docker's own curated set, the Docker Official Images. A name with a slash belongs to an account. And a name that starts with a host name lives on another registry altogether.

Docker Hub adds badges. Docker Official Image: reviewed by Docker, with public build files, rebuilt when the base gets security fixes. Verified Publisher: a company whose identity Docker has checked. Sponsored open source: a project that Docker supports. A badge tells you who stands behind the image. It does not tell you the image is right for you.

Some projects publish only on their own registry, like GitHub's. That's fine, if the project's own website links to that exact name.

Badge or not, look at five things. Is the source public, with the Dockerfile? Are there docs that list the variables, ports, volumes and the user? When was the tag last updated? Are there version tags you can pin? And does anyone answer when people report problems?

Let's try it. I search Docker Hub from the terminal, official images only, and get one postgres. Without that filter, I get more, from other accounts. On the Docker Hub page, I find the badge, the link to the source on GitHub, and tags that were updated recently. From the terminal, I can also ask the registry where the image was built from, without downloading it. Then I pull it, with a pinned tag that names the PostgreSQL version, nineteen, and the Debian release under it.

Last, I write down why I trust it, in a small notes file: badge, source, last update, docs, verdict. That note is what my team can review later.

Your turn: list every third-party image your service uses, and for each one, write down who publishes it.

</details>
