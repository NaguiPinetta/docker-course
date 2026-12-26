# Lesson 7.3 · Keeping secrets out of images

**Covers:** the three ways a secret ends up in an image (`ARG`, `ENV`, a copied file); how to see it with `docker history`, `docker image inspect` and a shell; keeping files out with `.dockerignore` and a narrow `COPY`; giving a build step a secret with `RUN --mount=type=secret`; passing a secret to the running container; what to do when one has leaked. **Does not cover:** the build context and `.dockerignore` in general (Lesson [6.3](../m06-building-images/6-3-build-context-and-dockerignore.md)), how a running container should receive secrets safely (Lesson [13.4](../m13-container-security-at-runtime/13-4-secrets-at-runtime.md)), or secrets in CI (Lesson [14.1](../m14-continuous-integration/14-1-building-images-in-ci.md)).

## 1 · The idea

Think of a letter in a sealed envelope that you photocopy and hand to everyone who asks. Crossing out a line on your copy changes nothing on the copies already given out.

An image is that photocopy. Anyone who can pull it can read everything in it: every layer, every setting, the history of every step. A secret you put in once (a password, a token, an API key, a private key) is there for every copy, for as long as the image exists. Deleting it in a later step does not help: the layer below still holds it (Lesson [7.1](7-1-choosing-a-small-maintained-base-image.md)).

**Three ways a secret gets in.**

- **`ENV` and `ARG`.** `ENV API_TOKEN=...` is stored in the image's settings, and `docker image inspect` prints it. `ARG API_TOKEN=...` looks private, because it exists only at build time, but Docker records build arguments in `docker history`, and a `RUN` line that uses one is recorded with its value.
- **A copied file.** `COPY . .` copies everything in the folder: `.env`, `id_rsa`, `credentials.json`, a cloud config folder. They become part of a layer.
- **A secret used in a `RUN` step.** `RUN curl -u user:password ...` writes the password into the history line.

You can see each of them with three commands: `docker history --no-trunc` for the build steps, `docker image inspect` for `ENV`, and `docker run ... cat /path` for files. The Try it does all three.

**The fixes.**

1. **Keep files out.** List them in `.dockerignore` (`**/.env`, `**/*.pem`, `.git`; a plain `.env` matches only the root of the folder, as Lesson [6.3](../m06-building-images/6-3-build-context-and-dockerignore.md) showed). Copy only what the image needs (`COPY app/ app/`), so a new file in the folder does not join the image by accident.
2. **Give a build step a secret that does not stay.** A build secret exists only while one step runs. In the Dockerfile the step says `RUN --mount=type=secret,id=api_token ...`, and the step reads the value from the file `/run/secrets/api_token`. The file appears while that step runs and is gone afterwards: it is in no layer and not in the history. At build time you hand it over with `docker build --secret id=api_token,env=API_TOKEN ...` (from an environment variable) or `--secret id=api_token,src=file` (from a file).
3. **Pass runtime secrets at run time.** A running service gets its settings when it starts: `docker run --env-file .env ...`, `-e API_TOKEN`, or a secrets feature of your platform. The image stays the same for every environment, and the secret is never in it. This is still not perfect: anyone who can run `docker inspect` on the container can read its environment. Lesson 13.4 shows safer ways.

**When one has leaked.** Treat a secret that was ever in an image you pushed or shared as burned. Deleting the image is not enough: copies may exist. Rotate it: make a new one, change it where it is used, and disable the old one.

**What not to do.** Base64 is not encryption, a `LABEL` is not private, and a private registry is not a secret store: who may pull an image is not always who may read the secret.

## 2 · Why it matters

- **Images travel.** They go to registries, CI caches and laptops. A secret in an image goes with it to all of them.
- **History is permanent.** A step that deletes the secret still leaves it in the layer below.
- **Rotation is the only cleanup.** After a leak you have to change the secret everywhere, so prevention is far cheaper.

## 3 · Try it

About fifteen minutes. The token in this exercise is fake: the script makes up a value starting with `example-not-a-secret`.

1. Get the starting point and read the three files:

```bash
bash ~/docker-course/practice/m07-secrets.sh
cd ~/docker-practice/secrets
cat Dockerfile
cat .env
cat .dockerignore
```

2. Build it, then find the token three ways:

```bash
docker build --label course=docker -t dockercourse/notes-api:secrets .
docker history --no-trunc dockercourse/notes-api:secrets
docker image inspect --format '{{json .Config.Env}}' dockercourse/notes-api:secrets
docker run --rm --label course=docker dockercourse/notes-api:secrets cat /srv/.env
```

3. Fix the Dockerfile. Delete the `ARG API_TOKEN=...` and `ENV API_TOKEN=...` lines. Replace `COPY . .` by `COPY app/ app/`. Replace the step that checks the token by this one, which gets the token as a build secret:

```
RUN --mount=type=secret,id=api_token \
    if [ -s /run/secrets/api_token ]; then echo "token present: would download private files"; else echo "no token: skipping private files"; fi
```

Add a line `.env` to `.dockerignore`. The step must pass when no secret is given, so the checker can build your image without one.

4. Build again with the secret, from an environment variable, and look at the three places again:

```bash
API_TOKEN=example-not-a-secret docker build --progress=plain --no-cache --label course=docker --secret id=api_token,env=API_TOKEN -t dockercourse/notes-api:secrets . 2>&1 | grep token
docker history --no-trunc dockercourse/notes-api:secrets
docker image inspect --format '{{json .Config.Env}}' dockercourse/notes-api:secrets
docker run --rm --label course=docker dockercourse/notes-api:secrets ls -a /srv
```

5. Start the service with the token as a runtime setting, look at what the container sees, and remove it:

```bash
docker run -d --label course=docker --name dk-m07-secrets --env-file .env -p 127.0.0.1:4484:8080 dockercourse/notes-api:secrets
docker exec dk-m07-secrets sh -c 'echo "${API_TOKEN%-*}"'
docker inspect --format '{{json .Config.Env}}' dk-m07-secrets
docker rm -f dk-m07-secrets
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 7.3`. It builds your folder without a secret, looks for the token from your `.env` in the history, the settings and the files of the image, and asks for `/health`.

**What you should see:** (2) `docker history` lists `ARG API_TOKEN=example-not-a-secret-…` and `ENV API_TOKEN=…` lines, and `RUN |1 API_TOKEN=example-not-a-secret-… /bin/sh -c …` for the steps after the `ARG`. `docker image inspect` prints a list that ends with `"API_TOKEN=example-not-a-secret-…"`. `cat /srv/.env` prints `API_TOKEN=example-not-a-secret-…` and `DEBUG=0`: the file is in the image. The number after the dash is different on your computer. (4) The build prints `token present: would download private files` (and `no token: skipping private files` if you leave out `API_TOKEN=...`). The history, the settings and the folder listing show no token: `ls -a /srv` lists `app`, `index`, `seed` and `tools`, and no `.env`. (5) The container's environment, not the image's, holds the token: `docker exec` prints `example-not-a-secret` (the line cuts off the number), and `docker inspect` shows the full value in the container's `Env`. That is why runtime secrets need more care (Lesson 13.4).

## 4 · At work

Look for secrets in the images your service has already built. These commands only read.

- `docker history --no-trunc yourservice:tag`: any token, password or `Authorization` header in a line? Any `ARG` with a secret name?
- `docker image inspect --format '{{json .Config.Env}}' yourservice:tag`: anything that looks like a credential?
- Read `.dockerignore`. Does it list `.env`, key files and credentials? Does the Dockerfile use `COPY . .`?
- Search your repository history for `.env` or key files that were ever committed. Do not paste any value you find into chat or a ticket: report where it is, and have it rotated.

If you find a real secret in an image that was shared or pushed, tell the owner of that secret now, so that they rotate it. Do not delete the image first: they need to know what leaked. Changing a shared Dockerfile or CI setting is a decision to take with your team.

Questions to bring to the team:

- Which secrets does our build need (private packages, a license key), and does each one come in as a build secret?
- Where do runtime secrets come from for each environment, and who can read them?

## 5 · Check yourself

1. Name two ways a secret ends up in an image without anyone meaning to. **`ENV` or `ARG` with a value, and `COPY . .` copying a file such as `.env`.**
2. A later `RUN rm .env` deletes the file. Is the secret out of the image? **No: the earlier layer still holds it, and anyone can read it from there.**
3. What does `RUN --mount=type=secret` do that `ARG` does not? **The secret exists as a file only while that one step runs, and appears in no layer and no history line.**
4. How does a running service get its secret instead? **At run time: `--env-file`, `-e`, or the platform's secrets feature, never baked into the image.**
5. A secret was in an image you pushed. What now? **Treat it as burned: rotate it and disable the old one; deleting the image is not enough.**

## 6 · Container note

In section 7 of your service container record, write which secrets your service and its build need, and how each reaches them (build secret, run-time setting, or "in the image today"). Never write a value. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Build secrets", and the Dockerfile reference for `RUN --mount=type=secret`, `ARG` and `ENV`, in the Build section of docs.docker.com.
- Docker documentation: `docker build`, option `--secret`.
- OWASP Docker Security Cheat Sheet, section on secrets.
- roadmap.sh, "Docker": topic name "Image Size and Security" (used as a topic list only).

All values in this lesson are fake. All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of a sealed letter that you photocopy and hand to everyone who asks. If you cross out a line on your own copy, the copies already given out are unchanged.

An image is that photocopy. Anyone who can pull it can read every layer, every setting, and the history of every step. A secret you put in once is in every copy, for as long as the image exists.

Three ways it gets in. First, ENV and ARG. ENV is stored in the image's settings, and docker image inspect prints it. ARG looks private, but docker history records it, and any run step that uses it. Second, a copied file. Copying the whole folder takes everything in it, including your env file. Third, a secret used inside a run step, like a password in a download command, which is written into the history line.

You can see all three. Docker history, untruncated, shows the steps. Docker image inspect shows the settings. And a container started from the image can read out the files.

The fixes. One: keep files out. List env files and key files in the dockerignore file, and copy only what the image needs. Two: for a build step that needs a secret, mount it as a build secret. The secret appears as a file only while that step runs. It is in no layer and in no history line. You hand it over when you start the build. Three: at run time, give the service its secret when it starts, with an env file or your platform's secrets, and keep the image the same everywhere.

Run time is not perfect: anyone who can inspect the container can read its environment. Module thirteen goes deeper.

And if a secret was ever in an image you shared, treat it as burned. Rotate it. Deleting the image is not enough.

A habit that helps: keep a short list of every secret your build and your service need, and next to each one write how it arrives. If the answer is "it is in the image", that is the first thing to fix, and the secret should be rotated at the same time. Never paste a real value into a ticket or a chat. Say where it is, and let its owner rotate it.

Your turn: read the full, untruncated history of your own image, line by line.

</details>
