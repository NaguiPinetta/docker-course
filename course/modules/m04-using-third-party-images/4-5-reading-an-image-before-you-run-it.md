# Lesson 4.5 · Reading an image before you run it

**Covers:** what an image says about itself before it runs: the user, the entrypoint and command, environment variables, exposed ports, volumes, labels and stop signal, read with `docker image inspect`; its layers and size with `docker history` and `docker image ls`; reading its entrypoint script without starting it; what to look for and which warning signs to note. **Does not cover:** how to find a trustworthy publisher (Lesson [4.1](4-1-finding-images-you-can-trust.md)), the meaning of each Dockerfile instruction (Lesson [6.2](../m06-building-images/6-2-the-dockerfile-instructions.md)), scanning for known vulnerabilities (Lesson [7.5](../m07-image-size-and-security/7-5-scanning-images-and-reading-the-report.md)), or SBOMs and provenance (Lesson [7.6](../m07-image-size-and-security/7-6-sboms-and-provenance.md)).

## 1 · The idea

Think of the leaflet in a box of medicine. Before the first dose you read what is in it, how to take it and what to watch for. It takes two minutes and it is all printed on paper you already hold.

An image carries such a leaflet: its **config**, the settings the Dockerfile wrote into it. Once the image is pulled, `docker image inspect` reads that config from your disk. Nothing runs, and nothing is downloaded.

**The settings that decide how it runs** (all under `Config` in the output):

- **User**: who the main process runs as. Empty means root. That is common, and not always bad: many official images start as root, prepare their folders, then switch to a less powerful user in their entrypoint script. Read the script to know.
- **Entrypoint** and **Cmd**: the program that starts and its default arguments. Together they are what `docker run` executes. An entrypoint is often a shell script, such as `docker-entrypoint.sh`.
- **Env**: variables set in the image, such as `PATH`, version numbers or where the data goes (`PGDATA`). A value that looks like a password or token here is a warning sign: anyone with the image can read it.
- **ExposedPorts**: the ports the program listens on. This is documentation only; nothing is reachable until you publish a port with `-p`.
- **Volumes**: folders that should live outside the container. If you do not mount anything there, Docker creates an anonymous volume on every run, which stays behind until removed.
- **Labels**: notes the publisher added, such as the source repository, version or licence. Some images carry these in the registry instead (Lesson [4.1](4-1-finding-images-you-can-trust.md)).
- **StopSignal** and **Healthcheck**: how Docker asks it to stop, and whether it reports its own health.

**The history and the size** tell you how it was built. `docker history` lists one row per build step with the size it added. Look for steps that download and run scripts from the internet, very large layers you cannot explain, and a size far beyond what the job needs.

**Read the entrypoint without starting the program.** `docker run --rm --entrypoint cat <image> <path>` prints the script and ends; nothing else runs. This is how you check what the image does on start: whether it switches user, creates files or downloads anything.

## 2 · Why it matters

- **You give the image access before you see what it does.** Two minutes of reading avoids surprises like a root process, a forgotten volume or a port you did not expect.
- **The settings explain later behaviour.** Why the data went to an anonymous volume, why the container ignores a signal, why the files are root's: it is all in the config.
- **It is a fair review step.** A teammate can repeat the same commands and agree or disagree with your reading.

## 3 · Try it

About fifteen minutes, in the folder from Lesson 4.1, with `postgres:19-trixie` and `bash:5.3` pulled. Everything except step 4 only reads; step 4 starts a container that prints a few lines of a file and ends, with no network.

1. Read how the image starts:

```bash
cd ~/docker-practice/images
docker image inspect --format 'user={{json .Config.User}} entrypoint={{json .Config.Entrypoint}} cmd={{json .Config.Cmd}}' postgres:19-trixie
```

2. Read its ports, volumes, stop signal, labels and environment:

```bash
docker image inspect --format 'ports={{json .Config.ExposedPorts}} volumes={{json .Config.Volumes}} stop={{.Config.StopSignal}} labels={{json .Config.Labels}}' postgres:19-trixie
docker image inspect --format '{{range .Config.Env}}{{println .}}{{end}}' postgres:19-trixie
```

3. Read how it was built and how big it is:

```bash
docker history postgres:19-trixie
docker image ls postgres:19-trixie
```

4. Find where the entrypoint script changes user, without starting the database:

```bash
docker run --rm --label course=docker --network none --entrypoint grep postgres:19-trixie -n -B2 "exec gosu" /usr/local/bin/docker-entrypoint.sh
```

5. Compare with the tool image from Lesson 4.4:

```bash
docker image inspect --format 'user={{json .Config.User}} entrypoint={{json .Config.Entrypoint}} cmd={{json .Config.Cmd}}' bash:5.3
docker history bash:5.3
```

6. Open `reading.md` in your editor and fill each line from what you read in steps 1 and 2.

**Check your work:** run `node ~/docker-course/practice/check.mjs 4.5`. It reads the image's config itself and compares it with each line of `reading.md`.

**What you should see:** (1) `user="" entrypoint=["docker-entrypoint.sh"] cmd=["postgres"]`: it starts as root and runs the script with `postgres` as its argument. (2) `ports={"5432/tcp":{}} volumes={"/var/lib/postgresql":{}} stop=SIGINT labels=null`, then six variables, among them `PG_MAJOR=19` and `PGDATA=/var/lib/postgresql/19/docker`. (3) About two dozen rows, newest first: `CMD ["postgres"]`, `EXPOSE`, `STOPSIGNAL`, `ENTRYPOINT` with `0B`, then the steps that install PostgreSQL, the biggest by far, and at the bottom the Debian base layer; then one row with the image's disk usage and content size. (4) Three lines from the script: `if [ "$(id -u)" = '0' ]; then`, a comment, and `exec gosu postgres "$BASH_SOURCE" "$@"`: when started as root it restarts itself as the user `postgres`. (5) `user="" entrypoint=["docker-entrypoint.sh"] cmd=["bash"]`, and a short history: an Alpine base, one `RUN` step (about 10 MB here) that adds bash, and the entrypoint. Sizes and line numbers may differ on your computer.

## 4 · At work

Read one third-party image your service uses. These commands only read.

- `docker image inspect --format '{{json .Config}}' <image>`: note the user, entrypoint, command, ports and volumes.
- If the user is empty, find the entrypoint script in its source repository or with `--entrypoint cat`, and see whether it switches user.
- `docker history <image>`: note the biggest layer and any step that fetches a script from the internet.
- Compare the volumes with where your team mounts data. An image volume with no mount means a new anonymous volume on every run.

Questions to bring to the team:

- Which of our third-party containers run as root, and do we know why?
- Do we mount every volume the image declares, or do anonymous volumes pile up?

## 5 · Check yourself

1. What does an empty `User` in the image config mean? **The main process starts as root, unless the entrypoint switches to another user.**
2. Does `EXPOSE 5432` make the database reachable from your computer? **No; it is documentation, and only `-p` publishes a port.**
3. What happens on every run if an image declares a volume and you mount nothing there? **Docker creates a new anonymous volume, which stays until removed.**
4. Why is a password in the image's `Env` a problem? **Anyone who has the image can read it with docker image inspect.**
5. How do you read an image's entrypoint script without starting its program? **Run it with --entrypoint cat (or grep) and the script's path, with --rm.**

## 6 · Container note

In section 4 of your service container record, write, for one third-party image your service runs, the user it runs as and the volumes it declares, and whether your setup mounts them. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: `docker image inspect` and `docker image history` command references, and "Format command and log output" (Go templates).
- Open Container Initiative: Image Format Specification, "Image Configuration" (the `config` fields and their meaning) and "Annotations" (pre-defined label keys).
- The `docker-library/postgres` repository on GitHub: `docker-entrypoint.sh`.
- roadmap.sh, "Docker": topic name "Using Third Party Images" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Every box of medicine has a leaflet. Before the first dose, you read what's in it and what to watch for. Two minutes, and it's already in your hand.

A container image has a leaflet too: its config, the settings its Dockerfile wrote into it. Once you've pulled the image, docker image inspect reads that config from your own disk. Nothing runs. Nothing is downloaded.

Let's read the PostgreSQL image. First, the user. It's empty. Empty means root. That sounds bad, but many official images start as root on purpose, prepare their folders, and then switch to a weaker user. To know, you read the entrypoint.

The entrypoint is a shell script, and the command is postgres. Together, that's what docker run executes.

Next, the port: 5432, the usual one for PostgreSQL. That's documentation only. Nothing is reachable until you publish it. Then the volume: the folder that holds the database. If you don't mount something there, Docker makes a new anonymous volume on every run, and they pile up. The image also names the signal Docker sends to stop it, and one of its environment variables says exactly where the data files go.

Docker history shows how it was built: one row per step. The step that installs PostgreSQL is by far the biggest. Look for steps that download scripts from the internet, or layers you can't explain.

Now the entrypoint itself. I start the image with a search tool in place of its entrypoint, and with no network, and look for the place where the script changes user. Three lines: if it runs as root, it restarts itself as the user postgres. So the database itself does not run as root. Question answered, and the database never started.

For contrast, the bash tool image: also root, also an entrypoint script, and a short history on a small Alpine base.

Last, I write what I read into a notes file, line by line. The checker reads the same config and compares.

A few minutes of reading, and I know who the process runs as, what starts, which port it listens on and where the data goes. A teammate can run the same commands and check my reading.

Your turn: pick one third-party image your service runs, and read its user, its entrypoint and its volumes before you trust it.

</details>
