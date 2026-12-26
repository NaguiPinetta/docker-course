# Lesson 5.2 · Volumes

**Covers:** what a named volume is and where Docker keeps it; mounting one with `-v` and with `--mount`; why a volume outlives every container that uses it; `docker volume create`, `ls`, `inspect` and `rm`; how a new volume gets its owner, and why the app user must be able to write to it; anonymous volumes from a `VOLUME` line. **Does not cover:** sharing a folder of your computer (Lesson [5.3](5-3-bind-mounts.md)), memory-only mounts (Lesson [5.4](5-4-tmpfs-mounts.md)), backups (Lesson [5.5](5-5-backing-up-and-restoring-a-volume.md)), volumes in Compose (Lesson [10.3](../m10-docker-compose/10-3-volumes-and-networks-in-compose.md)), or cleaning up old volumes (Lesson [8.3](../m08-docker-cli-and-housekeeping/8-3-working-with-volumes.md)).

## 1 · The idea

Think of a storage unit you rent while you move between flats. The flat is temporary; the boxes in the unit are not. Whichever flat you live in next, you bring the same boxes in.

A **volume** is that storage unit: storage that Docker creates, names and looks after, separate from any container. Mount it at a path inside a container, and everything written under that path goes into the volume instead of the writable layer. Remove the container and the volume stays, with every file in it, ready for the next container.

**Where it lives.** Docker keeps volumes in its own storage area. `docker volume inspect` shows the place as `Mountpoint`, for example `/var/lib/docker/volumes/m05-notes-data/_data`. On Docker Desktop that path is inside Docker's small Linux virtual machine (Lesson 0.2), not on your Mac or Windows disk: you reach the files through a container. It is also why volumes are fast everywhere: they sit on the same Linux filesystem as the container.

**Two ways to mount one.** Both lines below mount the volume `m05-notes-data` at `/data`:

```
-v m05-notes-data:/data
--mount type=volume,source=m05-notes-data,target=/data
```

`-v` is short and common. `--mount` spells out every part, which reads better in scripts and documentation. If the part before the colon is a name, `-v` means a volume; if it is a path, such as `./data` or `/home/me/data`, it means a bind mount (Lesson 5.3).

**A typo makes a new, empty volume.** With both forms, Docker quietly creates a volume that does not exist yet. Mistype the name and the service starts with no data and no error. Create volumes on purpose and check names with `docker volume ls`.

**The commands.** `docker volume create` makes one (add `--label course=docker` in this course), `docker volume ls` lists them, `docker volume inspect` shows the details, and `docker volume rm` deletes one with all its data. Docker refuses to remove a volume that a container still uses, even a stopped one.

**Who owns a new volume.** When an empty volume is first mounted at a path that already exists in the image, Docker copies that path's files, owner and permissions into it. The practice image creates `/data` and gives it to the user `app` (Lesson 1.4), so a new volume at `/data` belongs to `app`, and the service can write. Mount the same kind of volume at a path the image does not have, and it belongs to root; a service running as `app` then cannot write there. The copy happens only into an empty volume, so fixing the image later does not fix a volume that already holds files.

**Anonymous volumes.** A Dockerfile can say `VOLUME /data`. Then every `docker run` without its own mount at `/data` gets a new volume with a long random name. It survives `docker rm`, but nobody can tell which random volume holds what (`docker run --rm` and `docker rm -v` remove it with the container). Give your data a named volume.

## 2 · Why it matters

- **Data survives updates.** With the database in a volume, replacing the container for a new image loses nothing.
- **A name you can find.** A named volume is easy to list, inspect, back up (Lesson 5.5) and hand to the next container. Random anonymous volumes pile up unnoticed.
- **Ownership is the usual trap.** Most "the volume does not work" problems are a non-root user that cannot write to a root-owned volume.

## 3 · Try it

About fifteen minutes. You keep a note in a volume, replace the container, and see the note survive. Then you break the ownership on purpose.

1. Go to the module's practice folder (run `bash ~/docker-course/practice/m05-data.sh` and the build of Lesson 5.1 first if it does not exist). Create a volume and list the course's volumes:

```bash
cd ~/docker-practice/persist
docker volume create --label course=docker m05-notes-data
docker volume ls --filter label=course=docker
```

2. Start the service with the volume at `/data`:

```bash
docker run -d --label course=docker --name m05-notes -p 127.0.0.1:4460:8080 -v m05-notes-data:/data dockercourse/notes-api:persist
```

3. Add a note, and look at the writable layer:

```bash
curl -X POST -d '{"text": "kept in a volume"}' http://127.0.0.1:4460/notes
docker diff m05-notes
```

4. Remove the container. The volume is still listed:

```bash
docker rm -f m05-notes
docker volume ls --filter label=course=docker
```

5. Start a new container with the same volume, this time with `--mount`, and save the notes:

```bash
docker run -d --label course=docker --name m05-notes -p 127.0.0.1:4460:8080 --mount type=volume,source=m05-notes-data,target=/data dockercourse/notes-api:persist
curl -s http://127.0.0.1:4460/notes | tee notes-after.txt
```

6. Save what Docker knows about the mount and the volume, and see who owns the database:

```bash
docker inspect --format '{{json .Mounts}}' m05-notes | tee volume-mounts.json
docker volume inspect m05-notes-data | tee volume.json
docker exec m05-notes ls -ln /data
```

7. Now the trap. Tell the service to keep its data in `/state`, a path the image does not have, on a new volume:

```bash
docker volume create --label course=docker m05-state
docker run -d --label course=docker --name m05-state -p 127.0.0.1:4461:8080 -e DATA_DIR=/state -v m05-state:/state dockercourse/notes-api:persist
curl http://127.0.0.1:4461/health
docker exec m05-state ls -ld /state
```

8. Clean up. This removes both containers and the volume `m05-state` with whatever was in it. Keep `m05-notes-data`: Lessons 5.4 and 5.5 use it.

```bash
docker rm -f m05-notes m05-state
docker volume rm m05-state
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 5.2`. It reads `volume.json`, `volume-mounts.json` and `notes-after.txt` and checks that the volume carries the course label, that the new container had it at `/data`, and that the note survived.

**What you should see:** (1) `m05-notes-data`, then `local   m05-notes-data` (and any other course volumes). (2) A container ID; yours differs. (3) `{"id": 1, "text": "kept in a volume"}`, then nothing from `docker diff`: the database went to the volume, not the writable layer. (4) `m05-notes`, then the volume, still listed. (5) A new ID, then `[{"id": 1, "text": "kept in a volume"}]`. (6) One mount with `"Type":"volume"`, `"Name":"m05-notes-data"` and `"Destination":"/data"`; the volume with `"Labels": {"course": "docker"}` and a `Mountpoint` under `/var/lib/docker/volumes/`; `notes.db` owned by `10001 10001`. (7) `m05-state`, an ID, then `{"status": "error", "detail": "unable to open database file"}`, and `drwxr-xr-x 2 root root ... /state`: the user `app` cannot write to a root-owned volume. (8) The two names, then `m05-state`.

## 4 · At work

Look at the volumes around your service. These commands only read.

- `docker volume ls` on a machine where the service runs. Do the names say what they hold, or are some of them long random IDs (anonymous volumes)?
- `docker inspect --format '{{json .Mounts}}' <name>` for the service's container: which volume is mounted where?
- Read the Dockerfile: is there a `VOLUME` line, and does the image create the data folder and give it to the user the service runs as?

Removing or renaming a volume deletes or hides real data: agree with your team first.

Questions to bring to the team:

- Which named volume holds our service's data, and where is that written down?
- Does our image create the data folder with the right owner, or do we fix permissions by hand?

## 5 · Check yourself

1. What happens to a named volume when you remove the container that used it? **Nothing: the volume and its files stay until someone runs `docker volume rm`.**
2. You type `-v m05-note-data:/data` instead of `m05-notes-data`. What happens? **Docker creates a new, empty volume with the mistyped name and the service starts without its data.**
3. Why can the app user write to a new volume at `/data` in the practice image? **The image's `/data` belongs to `app`, and Docker copies that owner into an empty volume on its first mount.**
4. Where is a volume's data on Docker Desktop? **Inside Docker's Linux virtual machine, under `/var/lib/docker/volumes/`; you reach it through a container.**
5. What is an anonymous volume? **A volume with a random name that Docker creates for a `VOLUME` path when you run without your own mount there.**

## 6 · Container note

In section 5 of your service container record, write the name of the volume that holds each path you listed in Lesson 5.1, and the user that must be able to write to it. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Volumes" (create, mount, populate a volume, `--mount` and `-v`), in the Engine storage section of docs.docker.com.
- Docker documentation: `docker volume` command reference.
- roadmap.sh, "Docker": topic names "Data Persistence" and "Volume Mounts" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

When you move between flats, you might rent a storage unit. The flat is temporary. The boxes in the unit are not. Wherever you live next, you bring the same boxes in.

In Docker, that storage unit is a volume. It is storage that Docker creates, names and looks after, separate from any container. You mount it at a path inside the container, and everything written under that path goes into the volume, not into the container's writable layer.

Let's try it. I create a volume and give it a clear name. I start the practice service with that volume mounted at its data folder, and add a note. Docker diff shows nothing at all: the database went into the volume.

Now I remove the container. The volume is still listed. I start a brand new container with the same volume, and list the notes. The note is there. It survived.

There are two ways to write the mount. The short one gives just the volume's name and the path. The long one spells out the type, the source and the target, which reads better in scripts. Both quietly create a volume that does not exist yet. So a typo in the name gives you a new, empty volume, and no error. Create volumes on purpose, and check the names.

Next, ownership. The practice service runs as a user called app. When an empty volume is first mounted at a path the image already has, Docker copies that folder's owner into it. The image gave the data folder to app, so the volume belongs to app.

Watch what happens with a path the image does not have. I point the service at a different folder, on a new volume. The health check says: unable to open database file. The folder belongs to root, and app cannot write there. The fix belongs in the Dockerfile: create the folder and give it to the user.

One more thing. A Dockerfile can declare a volume. Run that image without your own mount, and you get an anonymous volume with a long random name. The data can survive, but nobody knows which volume is which. Use named volumes.

Your turn: list the volumes where your service runs, and find the one that holds its data.

</details>
