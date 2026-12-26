# Lesson 1.4 · Users, groups and file permissions

**Covers:** users and groups as numbers (UID and GID); the root user; reading permissions in `ls -l`; changing them with `chmod` and owners with `chown`; why a container runs as root unless told otherwise; giving a service a non-root user and a data folder it may write to. **Does not cover:** the full reasons and options for non-root images (Lesson [7.2](../m07-image-size-and-security/7-2-running-as-a-non-root-user.md)), volumes in depth (Lesson [5.2](../m05-data-persistence/5-2-volumes.md)), a read-only root filesystem (Lesson [13.2](../m13-container-security-at-runtime/13-2-read-only-root-filesystem.md)), or rootless Docker and user namespaces (Lesson [13.3](../m13-container-security-at-runtime/13-3-rootless-mode-and-user-namespaces.md)).

## 1 · The idea

Think of an office building with key cards. Each person has a card with a number; teams share door groups; every door says who may open it. One card, the caretaker's, opens every door in the building. You would not hand that card to a visitor just because it is the easiest one to find.

Linux works the same way. Every process runs as a **user** and belongs to one or more **groups**, and every file says who may do what with it.

**Users and groups are numbers.** The system knows a user by its **UID** (user ID) and a group by its **GID** (group ID). Names such as `app` are just labels kept in `/etc/passwd` and `/etc/group`. The `id` command prints all three: who you are, your main group, and every group you belong to.

**Root is UID 0.** The **root** user may read, change and delete anything, and permission checks simply do not apply to it. Unless an image says otherwise, the main process of a container runs as root:

```
uid=0(root) gid=0(root) groups=0(root)
```

That root is still fenced in by the container (Module 2 shows how), but it is the caretaker's card. If an attacker takes over the service, they hold it too.

**Reading permissions.** `ls -l` starts each line with ten characters, such as `drwxr-xr-x`. The first says what it is: `d` for a folder, `-` for a file. The other nine are three groups of three, for the **owner**, the file's **group**, and **others** (everyone else). In each group, `r` is read, `w` is write and `x` is execute (for a folder: may enter it). A `-` means not allowed. So `drwxr-xr-x 2 root root /srv` is a folder that root may change and everyone else may only read and enter.

```
drwxr-xr-x 2 root root 4096 Nov 23 00:00 /srv
drwxrwxrwt 2 root root 4096 Nov 23 00:00 /tmp
```

`/tmp` lets everyone write; the `t` at the end stops people from deleting each other's files.

**Changing them.** `chmod` changes the permissions: `chmod +x script.sh` adds execute for everyone, `chmod 750 dir` sets them by number (7 is rwx, 5 is r-x, 0 is nothing). `chown` changes the owner and group: `chown app:app /data`. Only root may give a file away, which is why these steps run in the Dockerfile before the image switches to its user.

**A UID needs no name, but it should have one.** `docker run --user 10001` runs a container as UID 10001 even if no such user exists. It works, but `id` shows `gid=0(root)`: with no entry in `/etc/passwd`, the process falls back to the root group, and the user owns no folder at all. A service that needs to write somewhere then fails.

**The fix is to make a real user** with a fixed ID and its own group, give it the one folder it writes to, and switch to it with `USER`:

```
RUN groupadd --gid 10001 app \
 && useradd --uid 10001 --gid app --no-create-home --shell /usr/sbin/nologin app \
 && mkdir /data \
 && chown app:app /data
USER 10001
```

`--no-create-home` and the `nologin` shell say this user exists to run one service, not for people to sign in. The code in `/srv` stays owned by root, so the service can read it but cannot change it. A fixed number, rather than whatever `useradd` picks, matters because files on volumes and on servers are owned by numbers: the same UID in every build means the same owner everywhere.

**Volumes follow the folder.** When an empty named volume is mounted at `/data` for the first time, Docker copies the folder's owner and contents from the image into it. So a `/data` owned by `app` in the image becomes a volume the service can write to.

## 2 · Why it matters

- **Least privilege limits the damage.** A service that is broken into as UID 10001 can do far less than one running as root.
- **Permission errors are the most common surprise** when a team first moves a service to a non-root user. Knowing how to read `ls -l` and `id` turns a confusing crash into a two-line fix.
- **Owners are numbers everywhere.** Volumes, shared folders and servers all compare UIDs, so a fixed UID saves a class of "works on my machine" problems.

## 3 · Try it

About fifteen minutes. The practice script gives you notes-api set to run as UID 10001, with nowhere to write.

1. See who a container runs as by default, and what it may touch:

```bash
docker run --rm --label course=docker python:3.15-slim-trixie id
docker run --rm --label course=docker python:3.15-slim-trixie ls -ld / /tmp /srv /root
docker run --rm --label course=docker python:3.15-slim-trixie head -3 /etc/passwd
```

2. Run as a bare UID and try to write:

```bash
docker run --rm --label course=docker --user 10001 python:3.15-slim-trixie id
docker run --rm --label course=docker --user 10001 python:3.15-slim-trixie mkdir /data
```

3. Get the lesson's starting point, build it, run it and ask for `/health`:

```bash
bash ~/docker-course/practice/m01-users.sh
cd ~/docker-practice/users
cat Dockerfile
docker build --label course=docker -t dockercourse/notes-api:users .
docker run -d --label course=docker --name notes-users -p 127.0.0.1:4421:8080 dockercourse/notes-api:users
curl -i http://127.0.0.1:4421/health
docker logs notes-users
docker rm -f notes-users
```

4. Open `Dockerfile` in your editor. Before the `USER 10001` line, add the `RUN` from section 1 that creates the group, the user and `/data`. Build again:

```bash
docker build --label course=docker -t dockercourse/notes-api:users .
```

5. Check the user and the folder, then run the service with a named volume and add a note:

```bash
docker run --rm --label course=docker dockercourse/notes-api:users id
docker run --rm --label course=docker dockercourse/notes-api:users ls -ld /data /srv
docker volume create --label course=docker notes-users-data
docker run -d --label course=docker --name notes-users -p 127.0.0.1:4421:8080 -v notes-users-data:/data dockercourse/notes-api:users
curl http://127.0.0.1:4421/health
curl -X POST -d '{"text": "owned by app"}' http://127.0.0.1:4421/notes
docker exec notes-users ls -l /data
docker rm -f notes-users
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 1.4`. It builds your folder, checks the image's user, runs `id` and a test write to `/data` in one-off containers, and starts the service once to ask for `/health`. The Check it card in this lesson checks a Dockerfile you type.

**What you should see:** (1) `uid=0(root) gid=0(root) groups=0(root)`; four folders, all owned by `root root`, with `/root` as `drwx------` and `/tmp` as `drwxrwxrwt`; the first three lines of `/etc/passwd`, starting `root:x:0:0:root:/root:/bin/bash`. (2) `uid=10001 gid=0(root) groups=0(root)`, with no name; then `mkdir: cannot create directory '/data': Permission denied`. (3) A Dockerfile with `USER 10001`; the build works; `curl` prints `curl: (52) Empty reply from server`; the log ends with a Python error, `PermissionError: [Errno 13] Permission denied: '/data'`. (4) The build reuses the cached steps and runs only the new `RUN`. (5) `uid=10001(app) gid=10001(app) groups=10001(app)`; `/data` owned by `app app` and `/srv` by `root root`; `{"status": "ok"}`; `{"id": 1, "text": "owned by app"}`; and `notes.db` in `/data`, owned by `app app`. You can delete the practice volume afterwards with `docker volume rm notes-users-data`.

## 4 · At work

Find out who your service runs as. Reading changes nothing.

- With a Dockerfile: look for a `USER` line near the end. None means root. `docker inspect --format '{{.Config.User}}' <image>` prints it for a built image; an empty line means root.
- On servers without containers: which account starts the service today, and which folders does it write? `ps -o user= -p <pid>` and `ls -ld <folder>` answer both.
- Switching an existing image to a non-root user changes who owns its files and volumes. Agree with your team first, and try it on a copy of the data.

Questions to bring to the team:

- Which user does our service run as today, and does it need root for anything?
- Which folders must it write to, and who should own them?

## 5 · Check yourself

1. What does `uid=0(root)` tell you? **The process runs as root, the user that may do anything.**
2. In `drwxr-x---`, what may the group do? **Read the folder's list and enter it, but not create or delete files in it.**
3. Why does `--user 10001` alone often break a service that writes files? **No folder belongs to that UID, so every write outside `/tmp` is denied.**
4. Why give the app user a fixed UID such as 10001? **Files on volumes and servers are owned by numbers, so the same UID in every build means the same owner everywhere.**
5. Why do `chown` and `mkdir /data` come before `USER 10001` in the Dockerfile? **After `USER`, the build steps run as that user, which may not change owners.**

## 6 · Container note

In section 1 of your service container record, write which user your service runs as today and every folder it must write to. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Linux manual pages: `id(1)`, `chmod(1)`, `chown(1)`, `useradd(8)` and `groupadd(8)`.
- Docker documentation: Dockerfile reference, `USER`; and `docker container run --user`.
- Docker documentation: "Volumes", on how an empty volume is filled from the image.
- roadmap.sh, "Docker": topic name "Users / Group Permissions" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Picture an office building with key cards. Each person has a numbered card. Teams share door groups. Every door says who may open it. And one card, the caretaker's, opens everything. You would not hand that card to a visitor because it was the easiest one to find.

Linux works the same way. Every process runs as a user, and belongs to one or more groups. To the system, users and groups are just numbers. One user, root, is number zero, and may do anything.

Ask a container who it is, and it says: user zero, root. Unless an image says otherwise, your service runs with the caretaker's card.

Files carry permissions. A long listing starts each line with ten characters. The first says whether it is a file or a folder. Then come three groups of three: what the owner may do, what the group may do, and what everyone else may do. Read, write, execute.

So let's not be root. We start a container as user ten thousand and one. It has no name, and it falls back to the root group. It tries to make a data folder: permission denied. This user owns nothing.

The practice service hits exactly that. Its Dockerfile switches to user ten thousand and one. The image builds, the container starts, and the first request gets an empty reply. The log says why: permission denied on the data folder. The service keeps its notes there, and may not create it.

The fix is one extra step in the Dockerfile, before the line that switches user. Create a group and a user, both with the fixed number ten thousand and one. Make the data folder. Give it to that user. Build again, and the user has a name, app, and its own group. The data folder belongs to app. The code still belongs to root, so the service can read its code but not change it.

Now mount a named volume on the data folder and add a note. The database file is owned by app, because Docker copied the folder's owner from the image into the empty volume.

Why a fixed number? Because volumes and servers store owners as numbers. The same number in every build means the same owner everywhere.

Your turn: find out which user your service runs as today, and every folder it must write to.

</details>
