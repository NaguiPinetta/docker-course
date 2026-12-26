# Lesson 8.5 · inspect, --format and cleaning up safely

**Covers:** reading everything Docker knows about an object with `docker inspect`; picking one fact out with `--format` and its small template language (fields, `index`, `json`, `range`); seeing what uses disk with `docker system df`; a cleanup routine that always previews first and always filters; what unfiltered prunes remove; the kit's `cleanup.sh`. **Does not cover:** what each field of an image or container means (Modules [2](../m02-under-the-hood/README.md), [3](../m03-running-containers/README.md) and [6](../m06-building-images/README.md)), cleaning the build cache of CI runners (Lesson [14.2](../m14-continuous-integration/14-2-build-cache-in-ci.md)), or cleaning a production server (Module [15](../m15-deploying-containers/README.md)).

## 1 · The idea

Imagine a shipping crate label with dozens of lines of small print. To know "does it say fragile?", you read one line. `docker inspect` is the full label; `--format` is your finger on the line you need.

**`docker inspect NAME`** prints everything Docker knows about a container, image, volume or network, as a long block of JSON.

**`--format` picks parts of it.** The text in braces is a Go template; for most work four pieces are enough:

- A **field** is a path from the top: `{{.State.Status}}` prints `running`. Names are case-sensitive, and a path that does not exist is an error, not an empty line.
- **`index`** reads a key of a map, needed when a key has dots or dashes: `{{index .Config.Labels "practice"}}`.
- **`json`** prints a whole part as JSON: `{{json .NetworkSettings.Ports}}`.
- **`range`** loops over a list or map: `{{range .Mounts}}{{.Name}} {{end}}` prints each mount's name.

**What uses my disk?** `docker system df` prints four rows (images, containers, local volumes, build cache) with total, active, size and "reclaimable". It only reads. Reclaimable means "an unfiltered prune could remove it", which is more than your own objects.

**Cleanup in four moves.** The routine this module teaches, for every kind of object:

1. **Label** what you create (`--label course=docker`, plus a narrower label such as `practice=m08` for one project or module).
2. **Preview** with the listing command and the same filters you will use to remove. A prune has no dry run, so the listing is the dry run.
3. **Remove** with the matching prune and the same filters. Docker's own question (`Are you sure?`) is not a preview: with a filter it still prints the text for the unfiltered command.
4. **Look again** with the same listing: it should now be empty.

Preview first, then remove with the same filters. Two filters of the same kind must both match, so adding one makes the cleanup narrower, never wider. Measured on 2026-12-18: a container created from a labelled image carries the image's labels too, so it matches `label=course=docker` even if you started it without `--label`; a container of `alpine:3.22` with no label does not match, and survived the routine below.

**What an unfiltered prune removes.** This part is from `docker system prune --help` and the Docker documentation as of 2026-12-18; it was not run here, since the course never prunes unfiltered.

- `docker container prune`: every stopped container. `docker network prune`: every unused network.
- `docker image prune`: every dangling image; with `-a`, every image no container uses.
- `docker volume prune`: every unused anonymous volume; with `-a`, every unused volume.
- `docker system prune`: all of the above except volumes, plus unused build cache; `-a` and `--volumes` widen it.
- Build cache has no label. `docker builder prune` can filter by age, but not by owner; leave it to a team decision.

The unfiltered forms are fine on a computer that is entirely yours. On a shared laptop or a build server they remove other people's containers and volumes.

**The kit's routine.** `course/kit/files/cleanup.sh` does the four moves for containers, dangling images, networks and (only with `--volumes`) volumes. Without options it only previews. Its default filter also matches the volumes you labelled in Module 5, so read the volume list before you add `--volumes`.

## 2 · Why it matters

- **One fact beats a page of JSON.** A `--format` line goes into a script or a chat message.
- **A preview makes a risky command boring.** The same filters in the listing and the prune mean no surprises.
- **A routine is what a team can agree on.** "Preview first, with these labels" is easier to review than "be careful".

## 3 · Try it

About twenty minutes. You read facts from a running container, make four leftovers next to a container that is not the course's, and run the cleanup routine. Step 5 uses `alpine:3.22`; if you do not have it, run `docker pull alpine:3.22` first (about 13 MB).

1. Build the image and start the service with a restart policy, a label and a port on `127.0.0.1` only:

```bash
cd ~/docker-practice/cli
docker build --label course=docker --label practice=m08 -t dk-m08-notes:2 .
docker run -d --label course=docker --label practice=m08 --name dk-m08-web --restart unless-stopped -p 127.0.0.1:4490:8080 dk-m08-notes:2
```

2. Read three facts on one line and save it:

```bash
docker inspect --format '{{.State.Status}} {{.HostConfig.RestartPolicy.Name}} {{index .Config.Labels "practice"}}' dk-m08-web | tee facts.txt
```

3. Read the published ports as JSON:

```bash
docker inspect --format '{{json .NetworkSettings.Ports}}' dk-m08-web | tee ports.txt
```

4. See what uses disk. It only reads:

```bash
docker system df | tee df.txt
```

5. Make the leftovers: a finished container, an image with no name, an unused volume, an unused network, and someone else's container (no label):

```bash
docker run --label course=docker --label practice=m08 --name dk-m08-old dk-m08-notes:2 python -c 'print("done")'
echo "# version 4" >> app/server.py
docker build --label course=docker --label practice=m08 .
docker volume create --label course=docker --label practice=m08 dk-m08-old-data
docker network create --label course=docker --label practice=m08 dk-m08-old-net
docker create --name dk-m08-bystander alpine:3.22 true
```

6. Preview the cleanup, narrowed to this module. It removes nothing:

```bash
LABELS="course=docker practice=m08" bash ~/docker-course/course/kit/files/cleanup.sh | tee preview.txt
```

7. Read the preview, then remove, volumes included (yours, and empty), and preview again:

```bash
LABELS="course=docker practice=m08" bash ~/docker-course/course/kit/files/cleanup.sh --yes --volumes
LABELS="course=docker practice=m08" bash ~/docker-course/course/kit/files/cleanup.sh | tee after.txt
```

8. Check that the container that is not the course's survived, then remove it and the rest by name:

```bash
docker container ls -a --filter name=dk-m08-bystander --format '{{.Names}}' | tee bystander.txt
docker container rm -f dk-m08-bystander dk-m08-web
docker image rm dk-m08-notes:2
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 8.5`. It reads the six files you saved: the facts, the ports, the disk table, a preview listing all four leftovers, the survivor that is not the course's, and an empty second preview.

**What you should see:** (1) A build log and a container ID. (2) `running unless-stopped m08`. (3) `{"8080/tcp":[{"HostIp":"127.0.0.1","HostPort":"4490"}]}`. (4) Four rows (`Images`, `Containers`, `Local Volumes`, `Build Cache`) for your whole computer. (5) IDs and the volume and network names printed back. (6) A first line `Filters: --filter label=course=docker --filter label=practice=m08`, then four sections: containers (`dk-m08-old` exited, `dk-m08-web` up), one `<untagged>` image, `dk-m08-old-data` and `dk-m08-old-net`, ending with `Preview only. Nothing was removed.` `dk-m08-bystander` is not in it. (7) A `== removing` part with lists of deleted containers, images, networks and volumes. The running `dk-m08-web` stays; the second preview lists only it. (8) `dk-m08-bystander`, the names of the removed containers, and `Untagged:` and `Deleted:` lines for the image.

## 4 · At work

Read-only first, as always.

- `docker system df` on your own computer. How much of what is reclaimable would be yours?
- `docker inspect --format` on a running container of your service: restart policy, published ports (on `127.0.0.1` or every address?), user and labels.
- Read `cleanup.sh`. Would your team's objects match its filters?

Running a cleanup on a shared machine, a CI runner or a server is an agree-first decision.

Questions to bring to the team:

- Which label do our tools put on everything they create, so a cleanup can find ours and nothing else?
- Who may run an unfiltered prune, and where is it forbidden?

## 5 · Check yourself

1. What does `docker inspect --format '{{.State.Status}}' NAME` do? **It prints one field of the container's JSON, such as `running`.**
2. Why use `index` in `{{index .Config.Labels "practice"}}`? **`index` reads a key of a map, which is needed when the key could be mistaken for a field path.**
3. A prune has no dry run. What do you use instead? **The matching `ls` command with exactly the same filters, read before you remove.**
4. What does `docker system prune -a --volumes` remove when it is not filtered? **Stopped containers, unused networks, all unused images, unused build cache and anonymous volumes: other people's too.**
5. A container of your own started from a labelled image shows up in the preview. Why? **Containers inherit the labels of their image, so it matches the label filter.**

## 6 · Container note

In section 8 of your service container record, write the cleanup routine your team agrees on: label and filters, whether volumes are included, who may run it and where. Add the CLI card from the [kit](../../kit/cli-card.md). Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: `docker inspect`, `docker system df`, `docker system prune`, and "Format command and log output", in the CLI reference on docs.docker.com.
- Docker documentation: "Prune unused Docker objects".
- Go documentation: package `text/template` (the template language `--format` uses).
- roadmap.sh, "Docker": topic names "Docker CLI" and "Cleaning up" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Picture the label on a shipping crate, with dozens of lines of small print. When you only want to know whether it says "fragile", you read one line.

Docker inspect is the full label. It prints everything Docker knows about a container, an image, a volume or a network. The format option is your finger on one line.

The format is a small template. A field is a path from the top, for example the state, then its status. When a key has dots or dashes in it, use index. To print a whole part as JSON, use json. To loop over a list, use range. One line, a few facts, ready for a script.

Docker system df shows what uses your disk. It only reads. But careful with the word "reclaimable". It means what an unfiltered prune could remove, and that includes things that are not yours.

Now the routine. Four moves. Label what you create. Preview with a listing that has the same filters. Remove with the prune that has the same filters. Then list again, and it should be empty. The question Docker asks is not a preview. With a filter, it still prints the warning for the unfiltered command.

What does an unfiltered prune take? Every stopped container. Every dangling image, or every unused image if you ask for all. Every unused network. A volume prune takes the unused anonymous volumes, or every unused volume if you ask for all. System prune takes containers, images, networks and build cache in one go. On a computer that is entirely yours, fine. On a shared machine, never without asking.

The kit has a script that does the four moves. By default it only previews.

Let us try it. We start the service with a restart policy and a port open to this computer only, and read three facts on one line. Then we make four leftovers: a finished container, an unnamed image, an unused volume and an unused network. And next to them, a container that is not ours, with no label at all.

We run the kit script with no options. It lists the four leftovers, along with our running service, and says "preview only". We read the list. The container that is not ours is not on it. Then we run it again, telling it to remove, and to include the volumes, because ours is empty. We look again. The leftovers are gone, our service is still running, and the other container is still there. That is what the filter is for.

Your turn: read that script, and decide with your team which label it should use.

</details>
