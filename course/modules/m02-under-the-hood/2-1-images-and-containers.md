# Lesson 2.1 · Images and containers

**Covers:** what an image is (a read-only template) and what a container is (one running copy of it with its own writable layer); why many containers can start from one image without copying it; how to see what a container changed with `docker diff`; why removing a container loses its changes but keeps the image. **Does not cover:** how the layers are stacked and shared (Lesson [2.4](2-4-union-filesystems-and-layers.md)), the steps Docker takes to start a container (Lesson [2.5](2-5-what-happens-on-docker-run.md)), keeping data that must survive a container (Module 5, starting with Lesson [5.1](../m05-data-persistence/5-1-the-container-filesystem-is-ephemeral.md)), or writing your own image (Lesson [6.1](../m06-building-images/6-1-your-first-dockerfile.md)).

## 1 · The idea

Think of a printed form and the copies people fill in. The master stays clean in the drawer. Each person takes a copy and writes on it, and nobody's notes show up on anyone else's copy. Throw a filled-in copy away and the master is still there for the next person.

An **image** is the master. It is a read-only package of files (a small Linux system, a language runtime, your code) plus settings such as which program to start. The `python:3.15-slim-trixie` you already have from earlier modules is an image. Once an image exists, nothing changes it. A new version is a new image.

A **container** is one running copy. When Docker starts a container from an image, it does not copy the image's files. It lays a thin, empty **writable layer** on top of them. The program inside sees one normal filesystem. When it reads a file, the read comes from the image. When it writes or deletes a file, the change goes into the container's own writable layer, and the image underneath stays as it was.

**Many containers, one image.** Ten containers from the same image share the image's files on disk and each has its own writable layer. That is why a second container starts in about a second and costs almost no disk space: there is nothing to copy.

**A container has a life; an image does not.** A container is created, runs, stops and is removed. It has a name, a state (running or exited) and an exit code. An image just sits in the image store until you delete it.

**`docker diff` shows the writable layer.** It lists every path the container changed, one per line:

```
C /tmp
A /tmp/note.txt
```

`A` means added, `C` changed (a folder changes when a file inside it is added or removed) and `D` deleted. A file deleted in a container is only hidden in that container: it is still in the image, and every other container still sees it.

**Removing a container removes its writable layer.** Whatever the program wrote there is gone. The image is untouched, so a new container starts from the clean master again. Lesson 5.1 builds on this: data you want to keep does not belong in the writable layer.

## 2 · Why it matters

- **"It works in my container" can mean a hand-made change.** If someone fixed a problem by editing files inside a running container, that fix lives only in its writable layer. The next container from the same image does not have it. `docker diff` shows such changes.
- **Restarting is not resetting.** Stopping and starting the same container keeps its writable layer. Removing it and running a new one starts clean. Knowing which one you did explains many "but I changed that" surprises.
- **Disk use makes sense.** Fifty containers from one image do not use fifty times the space, but each writable layer that grows (logs, caches, uploads) uses real disk.

## 3 · Try it

About fifteen minutes. You start two containers from one image, change something different in each, and compare.

1. Make the module's practice folder and go into it:

```bash
bash ~/docker-course/practice/m02-hood.sh
cd ~/docker-practice/hood
```

2. Look at the image you will start from:

```bash
docker image ls python:3.15-slim-trixie
```

3. Start two containers from it. `sleep 600` keeps each one running for ten minutes, so you have time to look inside:

```bash
docker run -d --label course=docker --name m02-one python:3.15-slim-trixie sleep 600
docker run -d --label course=docker --name m02-two python:3.15-slim-trixie sleep 600
docker ps --filter name=m02-
```

4. Change something in each one. `docker exec` runs a command inside a running container. Add a file in the first; delete one of Python's helper programs in the second:

```bash
docker exec m02-one sh -c 'echo "hello from one" > /tmp/note.txt'
docker exec m02-two rm /usr/local/bin/pydoc3
```

5. Show each container's writable layer and save it to a file (`tee` prints and saves at once):

```bash
docker diff m02-one | tee diff-one.txt
docker diff m02-two | tee diff-two.txt
```

6. Look across: does each container see the other's change? Then compare their sizes:

```bash
docker exec m02-two cat /tmp/note.txt
docker exec m02-one ls /usr/local/bin/pydoc3
docker ps --size --filter name=m02-
```

7. Remove both containers, then start a fresh one from the same image and look for the note:

```bash
docker rm -f m02-one m02-two
docker run --rm --label course=docker python:3.15-slim-trixie ls /tmp/note.txt
docker image ls python:3.15-slim-trixie
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 2.1`. It reads `diff-one.txt` and `diff-two.txt` and checks that each holds its own container's change and nothing of the other's.

**What you should see:** (1) `Ready: .../docker-practice/hood`. (2) One row: `python:3.15-slim-trixie`, an ID like `b70a…`, a disk usage of about 256MB and a smaller content size (the download, compressed). (3) Two long IDs, then two rows with status `Up` and names `m02-one` and `m02-two`; your IDs differ. (4) No output: no news is good news. (5) For `m02-one`: `C /tmp` and `A /tmp/note.txt`. For `m02-two`: `C /usr`, `C /usr/local`, `C /usr/local/bin` and `D /usr/local/bin/pydoc3`. (6) `cat: /tmp/note.txt: No such file or directory`, then `/usr/local/bin/pydoc3`: each change stayed in its own container. The size column shows a few kB for each (`12.3kB (virtual 199MB)` and `24.6kB (virtual 199MB)` here): the first number is the writable layer, the virtual one includes the shared image. (7) The two names, then `ls: cannot access '/tmp/note.txt': No such file or directory`, and the image row exactly as in step 2.

## 4 · At work

Look at how your team runs the service today. These commands only read.

- On a machine where the service runs in containers, list them with `docker ps` and note which image each one runs.
- Pick one container and run `docker diff <name>`. Expect some files (logs, caches, temporary files). Anything else, such as an edited config file, is a change that the next container from that image will not have.
- If the same image runs as several containers, check whether they all show the same kind of changes or one of them is different.

Questions to bring to the team:

- Has anyone ever fixed something by editing files inside a running container? Did the fix make it back into the image?
- Which files does the service write while it runs, and is any of that data we would miss if the container were removed?

## 5 · Check yourself

1. What is the difference between an image and a container? **An image is a read-only template; a container is one running copy of it with its own writable layer and a state.**
2. You start five containers from one image. How many copies of the image's files are made? **None: all five read the same image files and each gets only a thin writable layer.**
3. A container deletes a file that came from the image. Is the file gone from the image? **No. It is hidden in that container's writable layer only; the image and other containers still have it.**
4. What does `A /tmp/note.txt` in `docker diff` mean? **The container added that file; it lives in the container's writable layer.**
5. You remove a container and run a new one from the same image. What happened to the files the first one wrote? **They are gone with its writable layer; the new container starts from the unchanged image.**

## 6 · Container note

In section 2 of your service container record, write whether anyone on your team changes files inside running containers by hand, and where those changes should go instead. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "What is an image?" and "What is a container?", in the Get started section of docs.docker.com.
- Docker documentation: `docker container diff` command reference.
- Docker documentation: "Storage drivers" (the container layer), in the Engine storage section.
- roadmap.sh, "Docker": topic names "Underlying Technologies" and "Images and Containers" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of a printed form. The master copy stays clean in a drawer. Each person takes a photocopy and writes on it. Nobody's notes appear on anyone else's copy, and when you throw a copy away, the master is still there.

In Docker, the master is called an image. It is a read-only package: a small Linux system, a language runtime, your code, and a note saying which program to start. Once an image exists, nothing changes it.

A container is one running copy. But Docker does not photocopy the files. It lays a thin, empty, writable layer on top of the image. When the program reads a file, the read comes from the image. When it writes or deletes a file, the change lands in the container's own layer. The image underneath stays the same.

Let's watch it. I start two containers from the same Python image. In the first, I add a note in the temp folder. In the second, I delete one of Python's helper programs.

Now docker diff. For the first container it lists the note, marked as added. For the second it lists the helper program, marked as deleted. Each change lives in its own container. The second one cannot see the note, and the first one still has the program that the second one deleted.

Look at the sizes. Each container uses a few kilobytes of its own. The big number, the virtual size, is the shared image. Ten containers from one image do not use ten times the disk.

Now I remove both containers and start a fresh one. The note is gone. The image is exactly as it was.

So two lessons. First, a change made by hand inside a running container lives only in that container. The next container from the same image does not have it. Second, removing a container throws away whatever it wrote. Data you want to keep needs another home, and Module 5 shows you where.

Your turn: on a machine where your service runs, pick a container, run docker diff, and look for anything that should not be there.

</details>
