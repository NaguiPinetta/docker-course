# Lesson 6.2 · The Dockerfile instructions

**Covers:** what each everyday instruction does and when to use it: `ARG`, `ENV`, `LABEL`, `COPY` against `ADD`, `RUN`, `USER`, `EXPOSE` and `VOLUME`; the difference between a build argument and an environment variable; how an image keeps what you set. **Does not cover:** the first Dockerfile line by line (Lesson [6.1](6-1-your-first-dockerfile.md)), `ENTRYPOINT` and `CMD` (Lesson [6.6](6-6-entrypoint-cmd-and-signals.md)), `HEALTHCHECK` (Lesson [6.7](6-7-health-checks.md)), choosing a user and securing the image (Lesson [7.2](../m07-image-size-and-security/7-2-running-as-a-non-root-user.md)), or build secrets (Lesson [7.3](../m07-image-size-and-security/7-3-keeping-secrets-out-of-images.md)).

## 1 · The idea

Think of a luggage tag, a packing list and a locked box. The tag says what the bag is and who owns it. The packing list says what goes in. Some things you only need while packing, such as the tape. Others stay in the bag for the whole trip.

Dockerfile instructions fall into the same kinds. Some set **metadata**: facts stored in the image. Some copy files. Some run commands. Some only exist while the build runs. Here are the ones you will use every week.

**`ENV`** sets an environment variable that stays in the image. Every container started from it sees the variable, and `docker run -e` can still change it (Lesson [3.2](../m03-running-containers/3-2-ports-environment-variables-and-names.md)). Use it for settings the service reads when it runs, such as `ENV PORT=8080 DATA_DIR=/data`.

**`ARG`** sets a **build argument**: a value you can change with `docker build --build-arg APP_VERSION=1.0.0`, and that exists only while the image is built. A running container does not see it. Careful: it is not private. The value is stored in the image's history (you can read it with `docker history --no-trunc`), so never use an `ARG` for a password.

**`LABEL`** stores key and value pairs in the image: who made it, which version, where the code lives. The standard names start with `org.opencontainers.image.` (Lesson [12.3](../m12-container-registries/12-3-image-tagging-best-practices.md)). Labels change nothing about how the service runs; they help people and tools find out where an image came from.

**`COPY` and `ADD`.** `COPY` copies files from the build context into the image and does nothing else. `ADD` does the same but also unpacks a local `.tar` file and can download from a URL, so what lands in the image is less obvious. Prefer `COPY`; use `ADD` only when you want the unpacking and say so in a comment.

**`RUN`** has two forms. Plain text (`RUN groupadd app && useradd app`) runs through a shell, so `&&` and `;` work. The list form (`RUN ["python", "tools/build_index.py"]`) runs the program directly. Most people write the plain form. Chain related steps with `&&` in one `RUN`: each `RUN` makes a layer, and a file deleted in a later layer is still stored in the earlier one (Lesson [7.1](../m07-image-size-and-security/7-1-choosing-a-small-maintained-base-image.md)).

**`USER`** says which user runs the instructions after it, and the container's main process. Without it, everything runs as root. Create the user in a `RUN` first, then switch with `USER 10001`.

**`EXPOSE` and `VOLUME`.** `EXPOSE` documents the port. `VOLUME ["/data"]` marks a folder as a place for state, so Docker keeps its content outside the image layers (Lesson [5.2](../m05-data-persistence/5-2-volumes.md)).

Put together, notes-api's `Dockerfile` can now say who it is, how it is set, and who runs it:

```
FROM python:3.15-slim-trixie
ARG APP_VERSION=dev
LABEL org.opencontainers.image.title="notes-api" \
      org.opencontainers.image.version="$APP_VERSION"
ENV PORT=8080 DATA_DIR=/data
```

The backslash continues the line, so one instruction can span several lines. `$APP_VERSION` is replaced with the argument's value when the image is built.

## 2 · Why it matters

- **Each instruction has one job.** Knowing the job tells you where a setting belongs, and where to look when something is wrong.
- **Some choices are traps.** `ARG` is not private, `ADD` hides what it does, and no `USER` means root.
- **Labels pay off later.** Months from now, someone will hold an image and ask where it came from. A label answers without a meeting.

## 3 · Try it

About twenty minutes.

1. Get the lesson's starting point. It has a working Dockerfile, with no settings, labels or user, and a small `sample.tar`:

```bash
bash ~/docker-course/practice/m06-instructions.sh
cd ~/docker-practice/instructions
cat Dockerfile
```

2. See what `ADD` does that `COPY` does not. Write a second Dockerfile, `Dockerfile.demo`, build it with `-f`, and list what each instruction put into the image:

```bash
cat > Dockerfile.demo <<'EOF'
FROM python:3.15-slim-trixie
ADD sample.tar /tmp/added/
COPY sample.tar /tmp/copied/
EOF
docker build --label course=docker -f Dockerfile.demo -t dockercourse/notes-api:demo .
docker run --rm --label course=docker dockercourse/notes-api:demo ls -R /tmp/added /tmp/copied
```

3. Now edit `Dockerfile`. Under `FROM`, add `ARG APP_VERSION=dev` and a `LABEL` with `org.opencontainers.image.title`, `org.opencontainers.image.source` (any example address) and `org.opencontainers.image.version="$APP_VERSION"`. Add `ENV PORT=8080 DATA_DIR=/data`. Before the `COPY` lines, add a `RUN` that creates the group `app` and the user `app` with ID 10001, makes the folder `/data` and gives it to that user (as in Lesson [1.4](../m01-linux-and-app-basics-for-containers/1-4-users-groups-and-file-permissions.md)). Put `USER 10001` before `EXPOSE`. Then build, giving the argument a value:

```bash
docker build --label course=docker --build-arg APP_VERSION=1.0.0 -t dockercourse/notes-api:instructions .
```

4. Run it, and look inside:

```bash
docker run -d --label course=docker --name dk-m06-instructions -p 127.0.0.1:4471:8080 dockercourse/notes-api:instructions
curl http://127.0.0.1:4471/health
docker exec dk-m06-instructions sh -c 'id -u; echo "PORT=$PORT DATA_DIR=$DATA_DIR APP_VERSION=[$APP_VERSION]"'
```

5. Read the labels, and find the argument in the image history:

```bash
docker image inspect dockercourse/notes-api:instructions --format '{{json .Config.Labels}}'
docker history --no-trunc dockercourse/notes-api:instructions --format '{{.CreatedBy}}' | grep '^ARG'
```

6. Start a second container that overrides an `ENV` setting, and read its log; then remove both:

```bash
docker rm -f dk-m06-instructions
docker run -d --label course=docker --name dk-m06-instructions -e PORT=9000 -p 127.0.0.1:4471:9000 dockercourse/notes-api:instructions
docker logs dk-m06-instructions
docker rm -f dk-m06-instructions
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 6.2`. It builds your folder without any build argument, then checks the user, the two settings, the labels, that the version label falls back to `dev`, and that a container answers `/health` as that user.

**What you should see:** (1) The eight-line starting Dockerfile. (2) The `ADD` line unpacked the archive: `/tmp/added:` lists `README.md`. The `COPY` line kept it as it was: `/tmp/copied:` lists `sample.tar`. (3) The build shows seven numbered steps, from `[1/7] FROM` to `[7/7] COPY app/ app/`. (4) A long container ID, then `{"status": "ok"}`, then `10001` and `PORT=8080 DATA_DIR=/data APP_VERSION=[]`: the user is not root, the settings are there, and the build argument is gone at run time. (5) The labels as one line of JSON, including `"org.opencontainers.image.version":"1.0.0"` and `"course":"docker"`; the history shows `ARG APP_VERSION=1.0.0`, so the value is not private. (6) The log says `notes-api listening on port 9000, data in /data, 20000 indexed notes`: `-e` beat the image's `ENV`. Your container IDs differ.

## 4 · At work

Open your service's Dockerfile. Reading it changes nothing.

- List every `ENV` and `ARG`. Does any name or value look like a secret (a password, token or key)? If so, tell your lead today, and do not paste it into chat; Lesson 7.3 shows the safe way.
- Look for `ADD`. Is it unpacking an archive or downloading a file on purpose, or should it be `COPY`?
- Look for `USER`. If there is none, the service runs as root inside its container.
- Run `docker image inspect yourservice:test --format '{{json .Config.Labels}}'` on an image you built. Would a stranger know where it came from?

Questions to bring to the team:

- Which settings belong in the image as defaults (`ENV`), and which must always come from outside at run time?
- Which labels do we want on every image of every service?

## 5 · Check yourself

1. What is the difference between `ENV` and `ARG`? **`ENV` stays in the image and is visible to the running container; `ARG` exists only while building, and is saved in the history but not in the container's environment.**
2. Is an `ARG` a safe place for a password? **No. Its value is stored in the image history, where anyone with the image can read it.**
3. What does `ADD` do that `COPY` does not? **It unpacks a local tar archive and can download from a URL; prefer `COPY` unless you want that.**
4. What runs the service as a non-root user? **A `RUN` that creates the user, then a `USER` instruction before `CMD`.**
5. Does `docker run -e PORT=9000` change a setting made with `ENV PORT=8080`? **Yes. The value given at run time wins, and the service reads 9000.**

## 6 · Container note

In section 6 of your service container record, write which settings your service's image sets with `ENV`, which user it runs as, and which labels it carries. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: Dockerfile reference, instructions `ARG`, `ENV`, `LABEL`, `COPY`, `ADD`, `RUN`, `USER`, `EXPOSE` and `VOLUME`, on docs.docker.com.
- Docker documentation: "Best practices for writing Dockerfiles".
- Open Container Initiative: pre-defined annotation keys (`org.opencontainers.image.*`).
- roadmap.sh, "Docker": topic name "Dockerfile instructions" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of a luggage tag, a packing list and a locked box. The tag says whose bag it is. The packing list says what goes in. Some things you only need while you pack, like the tape. Others stay in the bag for the whole trip.

Dockerfile instructions fall into the same kinds. ENV sets a variable that stays in the image. Every container sees it, and you can still change it when you start one. Use it for settings the service reads when it runs.

ARG is a value for the build only. You can give it a different value for each build, and a running container does not see it. But do not mistake it for a safe. The value is written into the image history, and anyone with the image can read it. Never put a password in an ARG.

LABEL stores facts in the image: the title, the version, where the code lives. They change nothing at run time, and they answer the question "where did this image come from" months later.

COPY puts your files in. ADD does that too, but it also unpacks a tar file and can download a URL. That makes it less obvious, so use COPY unless you want the unpacking.

RUN runs a command and saves the result. Join related steps into one RUN, so they make one layer.

USER picks who runs the service. Without it, everything is root. Make the user in a RUN, then switch with USER.

In the demo we build a tiny image with ADD and COPY of the same tar file. ADD shows the file unpacked. COPY shows the archive untouched. Then we add ENV, ARG, labels and a user to our service. Inside the container the user is number ten thousand and one, not root, the settings are there, and the build argument is gone. But the image history still shows its value.

A few rules of thumb. Put settings the service reads at run time in ENV, with safe defaults. Put facts about the image in labels. Keep ARG for things that only matter while building, like a version number, and never for anything private. Prefer COPY. And always end up with a user that is not root, because a service that is broken into should not own the whole container.

Your turn: open your service's Dockerfile, list every ENV and ARG, and ask whether any of them is a secret.

</details>
