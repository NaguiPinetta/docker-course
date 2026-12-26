# Lesson 7.4 · Pinning base images and dependencies

**Covers:** what can change under an unchanged Dockerfile (the base image tag and the packages it installs); pinning the base by tag and by digest; pinning Python packages with `==` and producing the list with `pip freeze`; the same idea for other languages; the price of pinning and who pays it. **Does not cover:** what tags and digests are and how to find them (Lesson [4.2](../m04-using-third-party-images/4-2-tags-and-digests.md)), tagging your own images (Lesson [12.3](../m12-container-registries/12-3-image-tagging-best-practices.md)), pulling by digest in production (Lesson [12.5](../m12-container-registries/12-5-pulling-by-digest-in-production.md)), or finding the flaws that make an update urgent (Lesson [7.5](7-5-scanning-images-and-reading-the-report.md)).

## 1 · The idea

Think of a recipe that says "a bag of flour". Last year the bag was plain flour. This year the shop changed its range and the same words give you self-raising. The recipe did not change; the cake did.

A Dockerfile has two such bags. The first is the `FROM` line: `python:3.15-slim-trixie` is a **tag**, a name the publisher can point at a new image whenever they rebuild. The second is every package your build installs: a line that says `requests` means "whatever is newest today". Build the same Dockerfile on Monday and on Friday and you may get two different images, with nothing in your repository to explain why. This is also how a surprise breakage arrives on a day nobody touched the code.

**Pinning** means writing down exactly which one you mean, so the same line gives the same result.

**Pin the base: tag and digest.** A tag like `3.15-slim-trixie` already says a version and a Debian release, and it is much better than `latest` (Lesson 4.2). But the publisher still rebuilds it for security fixes, and the tag moves to the new build. A **digest** is a fingerprint of the content, `sha256:` and 64 hexadecimal characters: it can never point to anything else. Write both:

```
FROM python:3.15-slim-trixie@sha256:b70a7fb3e60ceaf202ec9643be7d05cfddd334840ec58c54cda64242d743e41d
```

Docker uses the digest and ignores the tag. The tag stays for people: it tells the next reader what the digest is. You find the digest of an image on your computer with `docker image inspect --format '{{index .RepoDigests 0}}' python:3.15-slim-trixie`. The digest of a multi-platform image is the digest of its index, so the same line works on an Intel laptop and an Apple-silicon Mac, and each gets its own build.

**Pin the packages.** A requirements file with loose lines (`requests`, `requests>=2`) lets the installer choose. A pinned line has `==` and a full version: `requests==2.34.2`. A pinned file also lists the packages your packages need (the **transitive** dependencies), because they can change under you too. You do not write that list by hand. You install once in a throwaway environment and ask pip to print what it found: `pip freeze`. Other languages have a lock file for the same job: `package-lock.json` with `npm ci`, `poetry.lock`, `go.sum`, `Gemfile.lock`, `Cargo.lock`. Commit it, and make the Docker build install from it, not from the loose list. For even stronger protection, pip can also check a hash for each file (`--require-hashes`, from the pip documentation; this lesson does not run it).

**The price of pinning.** A pinned image does not get the publisher's security fixes by itself. Pinning swaps a surprise for a chore: somebody has to move the pin forward. Do it on purpose, on a schedule, and in a pull request, so the diff shows exactly what changed. Many teams let a bot open that request (for example Dependabot or Renovate; agree on one with your team). Pin, and also own the update.

## 2 · Why it matters

- **Same line, same image.** A build you can repeat is a build you can debug and a rollback you can trust.
- **No Friday surprises.** A new base or package version arrives as a reviewed change, not as a broken build.
- **You can prove what runs.** The digest in your Dockerfile is the one in your SBOM and provenance (Lesson 7.6).
- **It is a trade, not a rule.** A pin with no one to update it ages. Teams pin where repeatability matters most (production builds) and take an extra step to keep pins fresh.

## 3 · Try it

About fifteen minutes. The base image must be on your computer (it is, from earlier lessons). Step 4 needs the network, to download one Python package.

1. Get the starting point. The service itself has no packages, so `requirements.txt` stands in for the file your own service has:

```bash
bash ~/docker-course/practice/m07-pinning.sh
cd ~/docker-practice/pinning
cat Dockerfile
cat requirements.txt
```

2. Find the digest of the base, on your computer and in the registry. The second command reads the registry's public index and needs no login:

```bash
docker image inspect --format '{{index .RepoDigests 0}}' python:3.15-slim-trixie
docker buildx imagetools inspect python:3.15-slim-trixie
docker image ls --digests python
```

3. Open `Dockerfile` and change the `FROM` line to the tag, an `@` sign and the digest, as in the example above (the digest is the part after `@` in the first command; yours may differ from the one in this lesson). Build, and look for the line that names the base:

```bash
docker build --label course=docker --progress=plain -t dockercourse/notes-api:pinning . 2>&1 | grep 'FROM'
```

4. Make a pinned requirements file. This installs `requests` in a throwaway container and saves what pip found:

```bash
docker run --rm --label course=docker python:3.15-slim-trixie sh -c 'pip install -q --root-user-action=ignore --disable-pip-version-check requests && pip freeze' > requirements.txt
cat requirements.txt
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 7.4`. It builds your folder, compares the digest in your `FROM` line with the digest of the image on your computer, checks that every line of `requirements.txt` has `==`, and asks a container for `/health`.

**What you should see:** (2) The first command prints `python@sha256:b70a…` (yours may differ). The second prints the image index (`MediaType: application/vnd.oci.image.index.v1+json`) with the same `Digest:` line, then one entry per platform, each with its own digest, which is not the one you pin. The third lists the tags you have for `python`, each with its own digest; the same image can carry several names, which is how tags work in general. (3) The `FROM` line of the build reads `FROM docker.io/library/python:3.15-slim-trixie@sha256:b70a…`. (4) A file of five lines, as of 2026-12-18 (versions will be newer when you run it):

```
certifi==2026.11.20
charset-normalizer==3.5.3
idna==3.22
requests==2.34.2
urllib3==2.8.1
```

You asked for one package and got five: the other four are the ones `requests` needs.

## 4 · At work

Read your service's Dockerfile and dependency files. Reading changes nothing.

- `FROM`: `latest`, a tag, or a digest? Is it the same in every Dockerfile your team has?
- The dependency file: loose lines, or pinned? Is there a lock file, and does the Dockerfile install from it (`npm ci`, `pip install -r` of a pinned file, `go mod download` with `go.sum`)?
- `apt-get install` and `apk add` lines: they take whatever version the repository has. Distribution packages are usually pinned by the base image's release, which is one more reason to pin the base.
- Look in the repository for an update bot or a scheduled job. Who gets the pull request, and who merges it?

Changing how your team pins is a decision to take together, in a pull request.

Questions to bring to the team:

- What do we pin today, and what do we leave loose on purpose?
- Who moves the pins forward, how often, and how do we know when a pinned image has a security fix we are missing?

## 5 · Check yourself

1. Why can the same Dockerfile give two different images? **The base tag can move to a new build, and loose dependency lines pick whatever is newest on the day.**
2. What does a digest add to a tag? **A fingerprint of the content: it can never point to anything else, while a tag can be moved.**
3. Why write the tag and the digest together? **Docker uses the digest; the tag tells the next reader which version it is.**
4. How do you get a complete pinned list of Python packages? **Install once in a throwaway environment and run `pip freeze`; it includes the packages your packages need.**
5. What does pinning cost? **Security fixes no longer arrive by themselves, so someone must move the pins forward on purpose.**

## 6 · Container note

In section 7 of your service container record, write how your service pins its base image and its dependencies today (tag, digest, lock file) and who moves the pins forward. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Building best practices", section on pinning base image versions; the Dockerfile reference for `FROM`.
- Python documentation: pip, `pip freeze` and "Secure installs" (`--require-hashes`), at pip.pypa.io.
- Documentation of your language's lock file (npm, Poetry, Go modules, Bundler, Cargo).
- roadmap.sh, "Docker": topic name "Image Size and Security" (used as a topic list only).

The five package versions in this lesson were what pip installed on 2026-12-18. All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of a recipe that says "a bag of flour". Last year it was plain. This year the shop changed its range, and the same words give you self-raising. The recipe did not change. The cake did.

A Dockerfile has two such bags. The first is the FROM line. A tag, even one that names a Python version and a Debian release, is a name the publisher can point at a new image whenever they rebuild. The second is every package your build installs. A line that says just "requests" means whatever is newest today. Build on Monday and on Friday and you can get two different images, with nothing in your repository to explain it.

Pinning means writing down exactly which one you mean.

For the base image, keep the tag and add the digest. A digest is a long fingerprint of the content, and it can never point to anything else. Docker uses the digest and ignores the tag. The tag stays for the next person who reads the file. You find the digest with docker image inspect on the image you have.

For packages, a pinned line names one exact, full version. You do not write the list by hand. Install once in a throwaway container and let pip print what it found, with pip freeze. In the Try it, we asked for one package and got five, because the other four are what it needs. Other languages have lock files for the same job, like the package lock file in Node projects.

Now the price. A pinned image does not receive the publisher's security fixes by itself. Pinning swaps a surprise for a chore: somebody has to move the pin forward. So do it on purpose, on a schedule, in a pull request, where the diff shows what changed. Many teams let a bot open that request.

Pin, and own the update. And remember that the digest is only worth something if the people who read your Dockerfile can tell which version it means, so keep the tag next to it, and say in the pull request why the pin moved.

Your turn: open your Dockerfile and your dependency file. What is pinned, what is loose, and who moves it?

</details>
