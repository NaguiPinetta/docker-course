# Lesson 6.3 · Build context and .dockerignore

**Covers:** what the build context is and what `COPY . .` can reach; why a secret or a large file in the folder can end up in an image; keeping files out with a `.dockerignore`, including how its patterns match; checking what really landed in the image. **Does not cover:** the Dockerfile instructions (Lessons [6.1](6-1-your-first-dockerfile.md) and [6.2](6-2-the-dockerfile-instructions.md)), ordering `COPY` for the cache (Lesson [6.4](6-4-efficient-layer-caching.md)), keeping secrets out of builds with build secrets (Lesson [7.3](../m07-image-size-and-security/7-3-keeping-secrets-out-of-images.md)), or a repo-wide `.gitignore` (the Git course).

## 1 · The idea

Think of packing a removal van. The van takes whatever is in the room you point at. If a bag of cash, a broken lamp and a piano are in that room, they go too, unless you put tape on them first: "not these".

When you run `docker build .`, the dot names a folder. Docker sends that whole folder, called the **build context**, to the builder before the first step runs. `COPY` can only see what is in the context. `COPY . .` takes everything in it into the image, whatever it is.

That has two costs. First, **size and time**: a 20 MB scratch file in the folder is sent on every build and, with `COPY . .`, stored in the image. Second, **secrets**: a local `.env` file or a key in the folder goes into the image, and anyone who can pull the image can read it. A later `RUN rm .env` does not help, because the file is already saved in the earlier layer (Lesson [2.4](../m02-under-the-hood/2-4-union-filesystems-and-layers.md)).

A **`.dockerignore`** file is the tape. It sits in the context's root, next to the Dockerfile, and lists the paths Docker must leave out of the context. Ignored files are never sent, so `COPY` cannot copy them and they cannot end up in an image. It looks like `.gitignore`, one pattern per line, `#` for comments:

```
.git
.env
.env.*
scratch/
**/__pycache__
**/*.pyc
```

**How the patterns match.** This is where it differs from `.gitignore`. Patterns are matched from the context root, so `*.pyc` matches only `.pyc` files in the top folder, not `app/x.pyc`. To match in every folder, put `**/` in front: `**/*.pyc`. A folder name ends the match for everything inside it (`scratch/` leaves out the folder and all it holds). A line that starts with `!` brings a path back in, and the last matching line wins.

**What to leave out.** Anything the image does not need and anything private: the `.git` folder, `.env` files and keys, local data and caches (`data/`, `index/`), `node_modules` and virtual environments that the Dockerfile builds itself, test files and documents. Each is a kind of file your team will have its own list for.

**Two things to know.** The `Dockerfile` and `.dockerignore` are still read by Docker even when listed, but if they are not listed, `COPY . .` copies them into the image. And the `.dockerignore` must match what the build needs: ignoring `seed/` would make this lesson's index step fail.

## 2 · Why it matters

- **Secrets stay out of images.** The cheapest defence is that the file is never in the build.
- **Builds start faster.** Less data is sent to the builder, and fewer files change the `COPY` step, which helps the cache (Lesson 6.4).
- **Smaller, cleaner images.** Nobody downloads your scratch files, test data or `.git` history with the service.

## 3 · Try it

About twenty minutes. The practice folder has things that should not be in an image: a fake `.env` file (its content is `API_TOKEN=example-not-a-secret`), a 20 MB scratch file and a fake `.git` folder. The Dockerfile copies the whole folder.

1. Get the starting point, and look at what is in the folder:

```bash
bash ~/docker-course/practice/m06-context.sh
cd ~/docker-practice/context
ls -A
cat Dockerfile
```

2. Build it, and look for the line that says how much was sent to the builder:

```bash
docker build --progress=plain --label course=docker -t dockercourse/notes-api:context . 2>&1 | grep 'transferring context'
```

3. Look inside the image you built, and read the file that should not be there:

```bash
docker run --rm --label course=docker dockercourse/notes-api:context ls -A /srv
docker run --rm --label course=docker dockercourse/notes-api:context cat /srv/.env
```

4. Create a file named `.dockerignore` in this folder, with these lines, then build again and look inside again:

```
.git
.env
.env.*
scratch/
**/__pycache__
index/
data/
```

```bash
docker build --progress=plain --label course=docker -t dockercourse/notes-api:context . 2>&1 | grep 'transferring context'
docker run --rm --label course=docker dockercourse/notes-api:context ls -A /srv
```

5. See how patterns match from the root. Make a file in a subfolder, add the pattern `*.pyc` as a new last line of `.dockerignore`, rebuild, and look inside `app`:

```bash
touch app/x.pyc
echo '*.pyc' >> .dockerignore
docker build -q --label course=docker -t dockercourse/notes-api:context . > /dev/null
docker run --rm --label course=docker dockercourse/notes-api:context ls -A /srv/app
```

6. In your editor, change that last line of `.dockerignore` to `**/*.pyc`, then rebuild and look again:

```bash
docker build -q --label course=docker -t dockercourse/notes-api:context . > /dev/null
docker run --rm --label course=docker dockercourse/notes-api:context ls -A /srv/app
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 6.3`. It reads your `.dockerignore`, builds the folder, lists `/srv` in the image to see that `.env`, `.git` and `scratch` are not there, and asks a container for `/health`.

**What you should see:** (1) `ls -A` lists `.env`, `.git`, `Dockerfile`, `README.md`, `app`, `scratch`, `seed` and `tools`; the Dockerfile is the six-line one with `COPY . .`. (2) `#5 transferring context: 20.01MB 0.2s done`: the scratch file is sent although the service does not need it. (3) The image lists `.env`, `.git` and `scratch` next to `app`, and `cat` prints `API_TOKEN=example-not-a-secret`: anyone who pulls this image can read it. (4) The context line now shows a few hundred bytes (Docker sends only what changed since the last build, so your number may differ), and `ls -A` shows `.dockerignore`, `Dockerfile`, `README.md`, `app`, `index`, `seed` and `tools`; `.env`, `.git` and `scratch` are gone. `docker image ls dockercourse/notes-api:context` shows about 20 MB less than before (about 278 MB, then about 258 MB). (5) `ls -A /srv/app` still lists `server.py` and `x.pyc`: `*.pyc` matched only the top folder. (6) `x.pyc` is gone and `server.py` remains. The `.dockerignore` and `Dockerfile` themselves are in the image, because nothing ignored them.

## 4 · At work

Look at your service's context. Reading changes nothing.

- Is there a `.dockerignore` next to the Dockerfile? If not, everything in the folder, including local `.env` files, goes into every build.
- Compare it to your `.gitignore`. A file that Git ignores because it is private or local usually belongs in `.dockerignore` too. The reverse is not always true: the build may need files that Git ignores, and not need files that Git tracks.
- Build once and read the `transferring context` line. Many megabytes for a small service means something large is in the folder.
- Look inside an image you built: `docker run --rm yourservice:test ls -A /app` (use your own folder). Is anything there that the service does not need?

Questions to bring to the team:

- Which folders and files must never be in an image: local data, `.env` files, keys, `.git`?
- If a secret was in an image that was already pushed, who must change it? Rotate it, and tell your lead; deleting the image is not enough.

## 5 · Check yourself

1. What is the build context? **The folder named in `docker build`, which Docker sends to the builder; `COPY` can only read files in it.**
2. Why is `.env` in an image a problem, even if a later `RUN rm .env` deletes it? **The file is still stored in the earlier layer, so anyone with the image can read it.**
3. Where does `.dockerignore` go? **In the root of the build context, next to the Dockerfile.**
4. `.dockerignore` has `*.pyc`. Does it skip `app/x.pyc`? **No. Patterns match from the context root; use `**/*.pyc` for every folder.**
5. What breaks if you ignore `seed/` in this lesson's service? **The index step cannot find its seed data, so the build fails.**

## 6 · Container note

In section 6 of your service container record, write whether your service has a `.dockerignore`, and list three paths it must keep out of the image. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Build context" and ".dockerignore file", in the Build section of docs.docker.com.
- Docker documentation: Dockerfile reference, `COPY`.
- roadmap.sh, "Docker": topic name "Build context and .dockerignore" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Picture packing a removal van. The van takes whatever is in the room you point at. If a bag of cash, a broken lamp and a piano are in that room, they go too, unless you put tape on them first.

When you run docker build with a dot, the dot names a folder. Docker sends the whole folder, called the build context, to the builder before the first step. COPY can only see what is in the context. And a COPY of the whole folder takes all of it.

That costs you twice. First, size: a twenty megabyte scratch file is sent on every build, and stored in the image. Second, secrets. A local env file, the kind that holds passwords, goes into the image, and anyone who can pull the image can read it. Deleting it in a later step does not help. The file is still in the earlier layer.

The tape is a file called dockerignore, with a dot in front, next to the Dockerfile. It lists what Docker must leave out. Ignored files are never sent, so they can never be copied.

It looks like a gitignore file, with one difference. Patterns match from the top folder. A pattern for compiled Python files catches only the ones in the top folder, not the ones in subfolders. To match everywhere, the pattern has to say so, with two stars and a slash in front.

In the demo, our folder has a fake env file, a twenty megabyte file and a fake Git folder. We build, and the log says it is transferring twenty megabytes of context. We look inside the image: the env file is there, and we can read it. Then we add the dockerignore, build again: the context is a few hundred bytes, and the image has lost twenty megabytes and the env file. Then we test a pattern with a file in a subfolder, and see it survive until the pattern covers every folder.

What goes on the list? The git folder, env files and keys, local data and caches, and folders your Dockerfile builds again by itself. Your team will have its own list, so write it once, keep it next to the Dockerfile, and review it when someone adds a new kind of file to the project. A good test is simple: if you would not want a stranger to read this file, it belongs in the dockerignore.

Your turn: look for a dockerignore next to your service's Dockerfile, build once, and read how much context was sent.

</details>
