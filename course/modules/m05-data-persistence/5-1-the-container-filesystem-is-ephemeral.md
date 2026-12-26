# Lesson 5.1 · The container filesystem is ephemeral

**Covers:** what "ephemeral" means for a container's files; where a service's data goes when nothing else is set up (the writable layer); which commands keep that data and which throw it away; finding what a service writes with `docker diff` and where its mounts are with `docker inspect`; the three other places data can live. **Does not cover:** how the writable layer works inside (Lessons [2.1](../m02-under-the-hood/2-1-images-and-containers.md) and [2.4](../m02-under-the-hood/2-4-union-filesystems-and-layers.md)), volumes (Lesson [5.2](5-2-volumes.md)), bind mounts (Lesson [5.3](5-3-bind-mounts.md)), tmpfs mounts (Lesson [5.4](5-4-tmpfs-mounts.md)), backups (Lesson [5.5](5-5-backing-up-and-restoring-a-volume.md)), or running a database image (Lesson [4.3](../m04-using-third-party-images/4-3-running-databases.md)).

## 1 · The idea

Think of the whiteboard in a hotel room. During your stay you write on it, and it is still there when you come back from dinner. When you check out, housekeeping wipes it, and the next guest finds a clean board in an identical room.

A container works the same way. Everything a program writes inside it goes into the container's **writable layer** (Lesson 2.1): a thin layer on top of the read-only image. That layer belongs to one container and lives exactly as long as that container. This is what people mean when they say the container filesystem is **ephemeral**: short-lived, tied to one container, not meant to be kept.

**Where notes-api writes.** The practice service keeps its notes in a small SQLite database, a single file at `/data/notes.db` (the folder comes from the setting `DATA_DIR`). Nobody told Docker anything about `/data`, so the file lands in the writable layer. `docker diff` shows it:

```
C /data
A /data/notes.db
```

**Stopping is not removing.** Which commands keep that data?

- `docker stop` then `docker start`, or `docker restart`: the same container runs again with the same writable layer. The data is still there.
- `docker rm` then a new `docker run`: the old writable layer is deleted and the new container starts from the clean image. The data is gone.

The second case happens far more often than people expect. Every update of a service means a new image and therefore a new container. Tools that manage containers for you (Compose, which you meet in Module 10, or a platform in production) replace containers when a setting changes, when a machine is drained, or when a container is unhealthy. Treat every container as something that can be thrown away at any time.

**Mounts give data another home.** Docker can put a different piece of storage at a path inside the container. The program still sees an ordinary folder, but its writes go to that storage instead of the writable layer. This is called a **mount**, and there are three kinds:

- a **volume**: storage that Docker creates and manages, which outlives any container (Lesson 5.2);
- a **bind mount**: a folder of the computer Docker runs on, shared into the container (Lesson 5.3);
- a **tmpfs mount**: memory only, gone when the container stops (Lesson 5.4).

`docker inspect --format '{{json .Mounts}}' <name>` lists a container's mounts. An empty list, `[]`, means every write lands in the writable layer.

**The writable layer has other costs too.** Writes go through Docker's storage driver, which is slower than a volume for write-heavy work such as a database. And the files sit deep inside Docker's own storage, where no backup tool looks for them.

## 2 · Why it matters

- **"It worked until the first deploy."** A service that keeps data in its writable layer loses it at the first update, because the update replaces the container.
- **Throwaway containers are a feature.** Once nothing important lives in the container, you can restart, replace, move and scale it without fear. That is the point of putting state somewhere else on purpose.
- **Finding the state is the first step.** You cannot plan volumes or backups until you know which paths your service writes. `docker diff` answers that in seconds.

## 3 · Try it

About fifteen minutes. You add a note, watch where it lands, and see what survives a restart and what survives a new container.

1. Make the module's practice folder and go into it:

```bash
bash ~/docker-course/practice/m05-data.sh
cd ~/docker-practice/persist
```

2. Build the image. Its Dockerfile is the one Lesson 1.4 ended with: a user `app` (UID 10001) that owns `/data`:

```bash
docker build --label course=docker -t dockercourse/notes-api:persist .
```

3. Start the service and look at its mounts:

```bash
docker run -d --label course=docker --name m05-notes -p 127.0.0.1:4460:8080 dockercourse/notes-api:persist
docker inspect --format '{{json .Mounts}}' m05-notes
```

4. Add a note, then save the list of notes (`tee` prints and saves at once):

```bash
curl -X POST -d '{"text": "remember the milk"}' http://127.0.0.1:4460/notes
curl -s http://127.0.0.1:4460/notes | tee notes-before.txt
```

5. See where the database went:

```bash
docker diff m05-notes | tee diff.txt
```

6. Stop and start the same container, then list the notes:

```bash
docker stop m05-notes
docker start m05-notes
curl http://127.0.0.1:4460/notes
```

7. Now do what an update does: remove the container and start a new one from the same image. Save the notes again:

```bash
docker rm -f m05-notes
docker run -d --label course=docker --name m05-notes -p 127.0.0.1:4460:8080 dockercourse/notes-api:persist
curl -s http://127.0.0.1:4460/notes | tee notes-after.txt
```

8. Clean up. This removes the container and, with it, the note in its writable layer; the image and your practice folder stay:

```bash
docker rm -f m05-notes
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 5.1`. It reads `notes-before.txt`, `diff.txt` and `notes-after.txt` and checks that the note was there, that the database sat in the writable layer, and that the new container started empty.

**What you should see:** (1) `Ready: .../docker-practice/persist`. (2) The build ends with `naming to docker.io/dockercourse/notes-api:persist`; most steps may say `CACHED` if you did Lesson 1.4. (3) A long container ID (yours differs), then `[]`: no mounts. (4) `{"id": 1, "text": "remember the milk"}`, then `[{"id": 1, "text": "remember the milk"}]`. (5) `C /data` and `A /data/notes.db`: the database was added to the writable layer. (6) The name twice, then the same list with your note: a restart keeps the writable layer. (7) The name, a new ID, and then `[]`: the new container has a clean `/data`. (8) `m05-notes`.

## 4 · At work

Find out where your service keeps its state today. These commands only read.

- On a machine where the service runs in containers, run `docker inspect --format '{{json .Mounts}}' <name>`. Note each `Destination` (the path inside the container) and its `Type`.
- Run `docker diff <name>` on the same container. Every path listed here is written to the writable layer. Logs and caches are usually fine there; a database file, uploads or anything a user created is not.
- Read the service's Dockerfile and settings for paths such as `DATA_DIR`, `UPLOAD_PATH` or a `VOLUME` line.

Questions to bring to the team:

- Which paths does the service write, and which of them would we miss after an update?
- Has anyone lost data because a container was replaced? What was it, and where should it have lived?

## 5 · Check yourself

1. What does "ephemeral" mean for a container's filesystem? **Its writable layer lives only as long as that one container; removing the container deletes it.**
2. You run `docker restart` on a container. Is the data in its writable layer still there? **Yes. Stopping and starting keep the same container and its writable layer.**
3. Why does an update of a service usually lose data kept in the writable layer? **An update runs a new image, which means a new container with a new, empty writable layer.**
4. What does `[]` from `docker inspect --format '{{json .Mounts}}'` tell you? **The container has no mounts, so every write goes to its writable layer.**
5. Name the three kinds of mount Docker offers. **Volumes, bind mounts and tmpfs mounts.**

## 6 · Container note

In section 5 of your service container record, list every path your service writes (from `docker diff` and its settings) and, for each, whether it is in a mount today. Mark each one decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Storage" overview (container layer, volumes, bind mounts and tmpfs), in the Engine section of docs.docker.com.
- Docker documentation: `docker container diff` and `docker container inspect` command references.
- roadmap.sh, "Docker": topic names "Data Persistence" and "Ephemeral Container Filesystem" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of the whiteboard in a hotel room. You write on it during your stay, and it is still there when you come back from dinner. When you check out, it is wiped, and the next guest gets a clean board.

A container's files work the same way. Everything a program writes goes into the container's writable layer, a thin layer on top of the read-only image. That layer belongs to one container and lives exactly as long as that container. People call this ephemeral: short-lived.

Let's watch it with the practice service. It keeps its notes in a small database file in the data folder. I start a container, add a note, and list the notes. There it is: remember the milk.

Docker diff shows where it went: one database file, added in the data folder. So it sits in the writable layer.

Now I stop the container and start it again. The note is still there. Stopping is not removing: it is the same container, with the same writable layer.

But now I do what every update does. I remove the container and start a new one from the same image. I list the notes. Empty. The old writable layer was deleted, and the new container started clean. The image did not change at all; only the container's own layer, with the note in it, is gone.

This is not a rare case. Every new version of a service means a new container. Tools like Compose, and platforms in production, replace containers all the time. So treat every container as something you can throw away.

That only works if your data lives somewhere else. Docker offers three places, called mounts. A volume is storage that Docker manages and that outlives any container. A bind mount shares a folder from the computer Docker runs on. A tmpfs mount lives in memory only. The next three lessons cover one each.

Your turn: on a machine where your service runs, use docker diff and docker inspect to find every path it writes, and ask which of them you would miss after the next update.

</details>
