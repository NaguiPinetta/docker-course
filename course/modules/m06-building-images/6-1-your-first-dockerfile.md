# Lesson 6.1 · Your first Dockerfile

**Covers:** what a Dockerfile is; how Docker reads it from top to bottom and turns it into an image; the six instructions of a minimal one (`FROM`, `WORKDIR`, `COPY`, `RUN`, `EXPOSE`, `CMD`); building it with `docker build` and running what you built. **Does not cover:** every instruction in detail (Lesson [6.2](6-2-the-dockerfile-instructions.md)), what the dot in `docker build .` sends to Docker (Lesson [6.3](6-3-build-context-and-dockerignore.md)), ordering steps so rebuilds are fast (Lesson [6.4](6-4-efficient-layer-caching.md)), or a non-root user (Lesson [7.2](../m07-image-size-and-security/7-2-running-as-a-non-root-user.md)).

## 1 · The idea

Think of a recipe card taped inside a cupboard. Anyone can follow it and get the same dish: start with this tin, put these things in, run this step, serve it like this. Nobody has to remember how you made it last Tuesday.

A **Dockerfile** is that recipe card for an image. It is a plain text file, named `Dockerfile` with no extension, kept next to the code. Each line is an **instruction**: a word in capitals, then its arguments. Docker reads it from top to bottom and builds the image one layer at a time (Lesson [2.4](../m02-under-the-hood/2-4-union-filesystems-and-layers.md)). Lines that start with `#` are comments.

Here is the whole Dockerfile for the practice service, notes-api:

```
FROM python:3.15-slim-trixie
WORKDIR /srv
COPY . .
RUN python tools/build_index.py
EXPOSE 8080
CMD ["python", "app/server.py"]
```

Read it as six sentences:

- **`FROM`** names the image to start from: the **base image**. Every Dockerfile begins with it. Here it is Python on a slim Debian, pinned to a version (Lesson [4.2](../m04-using-third-party-images/4-2-tags-and-digests.md)).
- **`WORKDIR`** sets the folder inside the image where the next instructions run, and creates it if it is missing.
- **`COPY`** copies files from your folder into the image. `COPY . .` means "everything in my folder, into the current folder in the image".
- **`RUN`** runs a command while the image is being built, and saves the result as a layer. Here it builds the search index. The command runs once, at build time, not every time a container starts.
- **`EXPOSE`** records which port the service listens on. It is documentation: it does not publish the port (Lesson [3.2](../m03-running-containers/3-2-ports-environment-variables-and-names.md)).
- **`CMD`** is the command a container runs when it starts. The square brackets are the **exec form**, a list of words with no shell in between; Lesson [6.6](6-6-entrypoint-cmd-and-signals.md) shows why that matters.

**Building.** `docker build -t dockercourse/notes-api:first .` reads the Dockerfile in the folder named by the last word, the dot (this folder). `-t` gives the image a name and a tag. The dot also decides which files `COPY` can see, called the **build context**; Lesson 6.3 covers it.

**Build time and run time are different moments.** `RUN` and `COPY` happen once, when you build. `CMD` happens each time someone starts a container from the image. A common first mistake is to put the thing that should run every time in a `RUN`, and then wonder why nothing starts.

## 2 · Why it matters

- **The recipe lives with the code.** A Dockerfile in the repository means anyone, and CI, builds the same image. No one needs the one laptop that "has it set up".
- **It is readable.** Six lines tell a new teammate the base, the folder, the build step and the start command.
- **It makes every later lesson possible.** Caching, stages, signals and health checks are all changes to this one file.

## 3 · Try it

About fifteen minutes. The first build runs the index step, which takes a few seconds.

1. Get the lesson's starting point and look at its Dockerfile. It has only the base image:

```bash
bash ~/docker-course/practice/m06-first.sh
cd ~/docker-practice/first
cat Dockerfile
```

2. Build it and run it once, to see what a Dockerfile with only `FROM` does:

```bash
docker build --label course=docker -t dockercourse/notes-api:first .
docker run --rm --label course=docker dockercourse/notes-api:first
```

3. Open `Dockerfile` in your editor and add the rest, below the `FROM` line: `WORKDIR /srv`, `COPY . .`, `RUN python tools/build_index.py`, `EXPOSE 8080` and `CMD ["python", "app/server.py"]`. Build again:

```bash
docker build --label course=docker -t dockercourse/notes-api:first .
```

4. Start a container from it, in the background, with the port published on your computer only, and ask it for its health:

```bash
docker run -d --label course=docker --name dk-m06-first -p 127.0.0.1:4470:8080 dockercourse/notes-api:first
curl http://127.0.0.1:4470/health
```

5. Ask the search index that the `RUN` step built, then read the container's log:

```bash
curl "http://127.0.0.1:4470/search?q=report"
docker logs dk-m06-first
```

6. Remove the container:

```bash
docker rm -f dk-m06-first
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 6.1`. It builds your folder, looks inside the image for the index step, the exposed port and the start command, and starts a container to ask for `/health`. Then use the Check it card after this one.

**What you should see:** (1) A two-line Dockerfile: a comment and `FROM python:3.15-slim-trixie`. (2) The build works but there is almost nothing in the image to build, so it ends at once. The `docker run` prints nothing and returns: the base image's default command is a Python prompt, which has no input to read and quits. (3) The build now shows `=> [3/4] COPY . .` and `=> [4/4] RUN python tools/build_index.py`, the last one taking about 6 seconds (more or less on your machine), then `naming to docker.io/dockercourse/notes-api:first`. (4) `docker run` prints a long container ID (yours differs) and curl prints `{"status": "ok"}`. (5) The search answers with JSON that starts `{"query": "report", "count": 2037, "notes": ["the warehouse fixes the weekly report (note 3) [...` and the log has `notes-api listening on port 8080, data in /data, 20000 indexed notes` followed by one line per request, `GET /health` and `GET /search?q=report`. (6) The container name is printed back. `docker image ls dockercourse/notes-api:first` lists the image at about 258 MB on Docker Desktop for Apple silicon; most of that is the Python base.

## 4 · At work

Look at how your service is built today. Reading changes nothing.

- Find the `Dockerfile` in the service repository (it may be in a subfolder, or have a name such as `Dockerfile.prod`). Is there one at all? If the team builds with a script or a platform instead, find out where the equivalent steps are written down.
- Read it top to bottom and say each line as a sentence, as above. Which line is the base image, which line installs dependencies, which line starts the service?
- Run `docker build -t yourservice:test .` in that folder. Does it build on your computer without extra steps? If it needs something, such as a file that is not in Git, write that down.

Questions to bring to the team:

- Where is the Dockerfile that production really uses, and does CI build the same one?
- What is missing from a fresh clone of the repository that the build needs?

## 5 · Check yourself

1. What is a Dockerfile? **A text file of instructions that tells Docker how to build an image, read from top to bottom.**
2. What does `FROM` do, and where does it go? **It names the base image the new image starts from, and it is the first instruction.**
3. When does `RUN` happen, and when does `CMD`? **`RUN` happens once, while the image is built; `CMD` happens each time a container starts.**
4. Does `EXPOSE 8080` make the service reachable on your computer? **No. It only records the port; you publish it with `-p` when you run the container.**
5. What does the dot at the end of `docker build -t dockercourse/notes-api:first .` mean? **The folder to build from: its files are the build context that `COPY` can read.**

## 6 · Container note

In section 6 of your service container record, write where your service's Dockerfile lives, which base image it starts from, and whether it builds on your computer without extra steps. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Writing a Dockerfile" and the Dockerfile reference, instructions `FROM`, `WORKDIR`, `COPY`, `RUN`, `EXPOSE` and `CMD`, on docs.docker.com.
- Docker documentation: `docker build` command reference.
- roadmap.sh, "Docker": topic name "Dockerfile" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of a recipe card taped inside a cupboard. Anyone can follow it and get the same dish. Nobody has to remember how you made it last Tuesday.

A Dockerfile is that card, for an image. It is a plain text file with no extension, kept next to your code. Each line is an instruction: a word in capitals, then what it needs.

Here is the one for our practice service, six lines. FROM names the base image to start from: Python on slim Debian, pinned to a version. WORKDIR sets the folder inside the image where the next steps run. COPY brings your files in. RUN runs a command while the image is being built, and saves the result. EXPOSE notes which port the service listens on. It is a note for readers, it does not open the port. And CMD is what a container runs when it starts.

The important thing is the two moments. RUN and COPY happen once, at build time. CMD happens every time a container starts. If something should run on every start and you put it in RUN, it will run once, in the past, and never again.

To build, you type docker build, give the image a name, and end with a dot. The dot means this folder: build from the files here.

Now watch what a Dockerfile with only FROM does. We build it and run it. Nothing happens. The base image's default command is a Python prompt, there is no one typing, so it quits at once. That is the point: the image is only as useful as the lines you add.

We add the rest, build again, and the last step, the index, takes a few seconds. Then we start a container, with its port open to this computer only, and ask the service for its health. It answers OK. We search for a word, and the index built at build time answers too.

Why bother writing it down? Because the recipe then lives with the code. A new teammate reads six lines and knows the base, the folder, the build step and the start command. The build server reads the same six lines and makes the same image. Nobody needs the one laptop that has it all set up. And every lesson that follows in this module is a change to this one file: the order of the lines, the extra settings, a second stage, a health check.

Your turn: find your service's Dockerfile, read it top to bottom, and say each line out loud as a sentence.

</details>
