# Lesson 7.2 · Running as a non-root user

**Covers:** what "root in a container" means and why it is a risk; the `USER` instruction with a fixed numeric ID; giving the service one folder it can write and leaving its code read-only; what changes for ports and for volumes; how to see which user a container runs as. **Does not cover:** how users and file permissions work on Linux (Lesson [1.4](../m01-linux-and-app-basics-for-containers/1-4-users-groups-and-file-permissions.md)), mounts and who may write to them (Lessons [5.2](../m05-data-persistence/5-2-volumes.md) and [5.3](../m05-data-persistence/5-3-bind-mounts.md)), dropping capabilities and read-only containers at run time (Lessons [13.1](../m13-container-security-at-runtime/13-1-least-privilege-capabilities-and-no-new-privileges.md) and [13.2](../m13-container-security-at-runtime/13-2-read-only-root-filesystem.md)), or rootless Docker (Lesson [13.3](../m13-container-security-at-runtime/13-3-rootless-mode-and-user-namespaces.md)).

## 1 · The idea

Think of a hotel. The cleaner has a key to the rooms on one floor. The manager has a master key to every door, the safe and the boiler room. If a stranger steals the cleaner's key, one floor is at risk. If they steal the master key, the whole hotel is.

In a Linux system the master key is the user called **root**, with user ID (UID) 0. If your Dockerfile never says otherwise, the process in your container runs as root. Root inside a container is limited by the container's walls (Lesson [2.2](../m02-under-the-hood/2-2-namespaces-what-a-container-can-see.md)), but it is still root: it can change every file in the image, install packages, and write anywhere a mount lets it. If a flaw in your service lets an attacker run commands, they start as root. If they also find a flaw in the container's walls, they arrive at the host as root.

**The fix is two lines.** Create a user, then switch to it with `USER`. Here is the practice service's Dockerfile with the fix:

```
FROM python:3.15-slim-trixie
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py
COPY app/ app/
RUN groupadd --gid 10001 app \
 && useradd --uid 10001 --gid app --no-create-home --shell /usr/sbin/nologin app \
 && mkdir /data \
 && chown app:app /data
USER 10001
EXPOSE 8080
CMD ["python", "app/server.py"]
```

**Use a number, and make it fixed.** `USER 10001` names the user by ID. Tools that check images can read a number and tell it is not 0; a name needs the image's user list to be looked up. Kubernetes, for example, can refuse a container (`runAsNonRoot`) when the image's user is a name it cannot check. The ID is chosen by you and is the same in every build, so a volume written by one version of the image is still writable by the next. Pick a number above 1000, away from the low IDs that system users use. `USER` applies to every instruction after it and to the running container, so it comes after the steps that need root (installing packages, creating folders) and before `CMD`.

**Own one folder, not the code.** The service must write its data. Create `/data` and hand it to the user. Leave the code owned by root: `COPY` makes files owned by root by default, so the service can read its code but not change it. Then an attacker who gets into the process cannot rewrite the program.

**What changes.**

- **Ports.** A normal user may not listen on ports below 1024 on a plain Linux machine. Docker lets containers do it (the Try it shows port 80 working), but a service that listens on 8080 does not depend on it either way.
- **Volumes.** A mount must be writable by UID 10001. Lessons 5.2 and 5.3 explain how a volume gets its owner and why a bind mount from a Linux host is the case that bites.
- **Different base images, different commands.** The Alpine images have no `groupadd` or `useradd`. There the same two lines are `addgroup -g 10001 app` and `adduser -u 10001 -G app -D -H -s /sbin/nologin app`.

**Docker can override the image.** `docker run --user 0 ...` runs the same image as root. Whoever starts the container decides, so the image's `USER` is the safe default, not a lock.

## 2 · Why it matters

- **A smaller blast radius.** A flaw in the service gives the attacker an unprivileged user that cannot rewrite the code or the system.
- **Scanners and platforms expect it.** Many registries, scanners and cluster policies flag or refuse images that run as root.
- **Files stay yours.** A root process writes root-owned files to every mount it gets, which you then cannot edit or delete without `sudo`.
- **It costs almost nothing.** Two lines in the Dockerfile, once.

## 3 · Try it

About fifteen minutes.

1. Get the starting point. This Dockerfile has no `USER`:

```bash
bash ~/docker-course/practice/m07-nonroot.sh
cd ~/docker-practice/nonroot
cat Dockerfile
```

2. Build it and ask the container who it is and what it may change:

```bash
docker build --label course=docker -t dockercourse/notes-api:nonroot .
docker run --rm --label course=docker dockercourse/notes-api:nonroot id
docker run --rm --label course=docker dockercourse/notes-api:nonroot sh -c 'touch /srv/app/x && echo wrote'
docker image inspect --format '{{json .Config.User}}' dockercourse/notes-api:nonroot
```

3. Open `Dockerfile` and replace `RUN mkdir /data` by the user, the folder and the `USER` line from the example above. `USER 10001` goes just before `EXPOSE`. Build and ask again:

```bash
docker build --label course=docker -t dockercourse/notes-api:nonroot .
docker run --rm --label course=docker dockercourse/notes-api:nonroot id
docker run --rm --label course=docker dockercourse/notes-api:nonroot sh -c 'touch /srv/app/x && echo wrote'
docker run --rm --label course=docker dockercourse/notes-api:nonroot sh -c 'touch /data/x && echo wrote'
docker image inspect --format '{{json .Config.User}}' dockercourse/notes-api:nonroot
```

4. Run the service on port 80 inside the container, as the non-root user, and read its answer:

```bash
docker run -d --label course=docker --name dk-m07-nonroot -e PORT=80 -p 127.0.0.1:4482:80 dockercourse/notes-api:nonroot
curl http://127.0.0.1:4482/health
docker logs dk-m07-nonroot
docker top dk-m07-nonroot -o user,pid,comm
docker rm -f dk-m07-nonroot
```

5. Override the image's user once, to see that you can:

```bash
docker run --rm --label course=docker --user 0 dockercourse/notes-api:nonroot id -u
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 7.2`. It builds your folder, asks a container for its user ID, tries to write to `/data` and to the code, and asks for `/health`.

**What you should see:** (2) `uid=0(root) gid=0(root) groups=0(root)`, then `wrote` (root can change the code), then `""`: the image sets no user. (3) `uid=10001(app) gid=10001(app) groups=10001(app)`; the write to `/srv/app` fails with `touch: cannot touch '/srv/app/x': Permission denied`; the write to `/data` prints `wrote`; the last line is `"10001"`. (4) `{"status": "ok"}`; the log starts `notes-api listening on port 80, data in /data`; `docker top` lists the user as `10001` (the host knows no name for it) and the command as `python`. This worked on Docker Desktop; on other systems the rule for low ports can differ. (5) `0`.

## 4 · At work

Look at the image your service runs today. These commands change nothing.

- `docker image inspect --format '{{json .Config.User}}' yourservice:tag`: an empty `""` means root.
- `docker run --rm --entrypoint id yourservice:tag`: who does the process run as? (`--entrypoint` skips your service's start script, so nothing else starts.)
- Read the Dockerfile for `USER`, and for `chown` or `chmod -R 777`. A recursive `chown` of the whole app folder gives the service the right to change its own code.
- List what your service writes (the data plan from Module 5). Each path needs to be writable by the chosen UID, and nothing else does.

Changing the user of a shared image can break volumes that already hold root-owned files. Agree with your team before you change it, and try it on a copy of the data first.

Questions to bring to the team:

- Which UID do we run as, and is it written down in one place that Compose and the platform also use?
- Does anything in our service write outside its data folder, and does it still work once it can't?

## 5 · Check yourself

1. Which user does a container run as when the Dockerfile has no `USER`? **Root, UID 0.**
2. Why write `USER 10001` and not `USER app`? **A number can be checked without looking up the image's user list, and a fixed ID keeps volume ownership the same across builds.**
3. Where does `USER` go in the Dockerfile? **After the steps that need root and before `CMD`.**
4. Which folder should the service own, and which should it not? **It owns its data folder (`/data`); the code stays owned by root so the service cannot rewrite it.**
5. Does `USER` stop someone running the image as root? **No. `docker run --user 0` overrides it; `USER` is the safe default, not a lock.**

## 6 · Container note

In section 7 of your service container record, write whether your image runs as root today, the UID you chose (or "none yet"), and the folders that UID must be able to write. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: Dockerfile reference, `USER`; and "Building best practices", section on `USER`.
- Docker documentation: `docker run`, option `--user`.
- Linux manual pages: `useradd(8)`, `groupadd(8)`, and for Alpine, the BusyBox `adduser` and `addgroup` applets.
- roadmap.sh, "Docker": topic name "Image Size and Security" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of a hotel. The cleaner has a key to one floor. The manager has a master key to every door, the safe, the boiler room. If a stranger steals the cleaner's key, one floor is at risk. If they steal the master key, the whole hotel is.

In Linux, the master key is a user called root, user ID zero. And unless your Dockerfile says otherwise, the process in your container runs as root. Inside a container it is fenced in, but it is still root. It can rewrite every file in the image. If an attacker finds a flaw in your service and runs commands, they start as root. If they also find a flaw in the walls, they arrive on the host as root.

The fix is two lines. Create a user. Then switch to it with USER.

Use a number: USER ten thousand and one. A number can be checked without looking at the image's user list, and a fixed number means a volume written by one build is still writable by the next. Put USER after the steps that need root, and before CMD.

Give the service one folder it can write, its data folder. Leave the code owned by root. The service can read its program but not change it, so an attacker in the process cannot rewrite it.

In the Try it, you ask the container who it is. Before: root, and it can write into the code. After: user ten thousand and one. Writing to the code says permission denied. Writing to the data folder works. And the service still answers on port eighty, even without root, on Docker Desktop.

One honest limit. USER is a default. Whoever runs the container can override it and start it as root. The image sets the safe default; later modules lock it down further.

A last practical point. The service has to keep working as the new user, so check every place it writes. If it fails with permission denied, the fix is to give that one folder to the user, never to go back to root. Module five covers volumes, and module thirteen goes further, with read-only containers and dropped capabilities.

Your turn: run docker image inspect on your own image and look at the user. Empty means root.

</details>
