# Lesson 8.3 · Working with volumes

**Covers:** the `docker volume` commands: `create`, `ls`, `inspect`, `rm`, `prune`; labelling a volume; finding volumes nobody uses with `--filter dangling=true`; why Docker refuses to remove a volume in use; anonymous volumes (what they are, why they carry no label of yours, how `docker container rm -v` removes them); what `docker volume prune` and `docker volume prune -a` remove. **Does not cover:** what a volume is and how to mount one (Lesson [5.2](../m05-data-persistence/5-2-volumes.md)), backing a volume up (Lesson [5.5](../m05-data-persistence/5-5-backing-up-and-restoring-a-volume.md)), or Compose volumes (Lesson [10.3](../m10-docker-compose/10-3-volumes-and-networks-in-compose.md)).

## 1 · The idea

A volume is a locker in the building's storage room. Your belongings in it have value, the locker itself costs almost nothing, and the caretaker will only clear a locker when it is empty of tenants and you say so. The risk is the opposite of an image: deleting a volume deletes **data** that may exist nowhere else.

That is why the volume commands are the ones to slow down on. The listing commands are free; the removing ones are not.

**The commands.** `docker volume create NAME` makes a volume (add `--label course=docker` so you can find it later); `docker volume ls` lists them; `docker volume inspect NAME` shows its driver, its labels and where Docker keeps it; `docker volume rm NAME` removes it.

**Labels are yours to add.** A label is a key and a value attached when the volume is created. It cannot be changed afterwards, so label at creation. Filters then work as for images: `docker volume ls --filter label=course=docker`.

**Unused volumes.** `docker volume ls --filter dangling=true` lists volumes that no container, running or stopped, uses. That is the preview for a cleanup.

**In use means protected.** `docker volume rm` of a volume a container uses is refused with `volume is in use`, even when that container is stopped. Remove the container first, and think about the data first.

**Two kinds of volume, and the trap between them.** A **named volume** is one you made on purpose (`-v dk-m08-keep:/data`). An **anonymous volume** is created when a container mounts a path with no name (`-v /data`, or an image with a `VOLUME` line): Docker gives it a 64-character name. Your `--label` on `docker run` goes on the *container*, not on its anonymous volume, so a filter `label=course=docker` never finds it. Its only label is Docker's own `com.docker.volume.anonymous`.

**What `docker volume prune` removes.** Which volumes does a prune remove? Measured on Docker 29.8 (2026-12-18), with a label filter in both cases:

- `docker volume prune`: only **anonymous** volumes that no container uses. A named volume nobody uses is kept.
- `docker volume prune -a` (or `--all`): every unused volume, named ones too, among those that match the filter.
- A volume that a container uses is kept either way.

Because an anonymous volume has no label of yours, a filtered `docker volume prune` can never remove it (and while its container runs, no prune would). Remove it with its container: `docker container rm -v NAME` (or `-fv` for a running one). Older Docker versions pruned named volumes too; check `docker volume prune --help` on the machine you are on.

The safe routine is the same as before: list with the filters, read, then prune with the same filters. A volume prune without a filter removes **every** unused anonymous volume on the computer, and with `-a` every unused volume of anyone. Unlike an image, none of it can be rebuilt.

## 2 · Why it matters

- **Data loss is the cost of a mistake here.** An image can be rebuilt; a volume's content usually cannot.
- **Labels make cleanup possible.** Without them, "which volumes are ours?" can only be answered by guessing from names.
- **Anonymous volumes are invisible leftovers.** They pile up under random names unless containers are removed with `-v`.

## 3 · Try it

About fifteen minutes. If you already did Lesson 8.2, the image `dk-m08-notes:2` exists; if not, build it first (step 1).

1. Make sure the image exists, then create two labelled volumes:

```bash
cd ~/docker-practice/cli
docker build --label course=docker --label practice=m08 -t dk-m08-notes:2 .
docker volume create --label course=docker --label practice=m08 dk-m08-keep
docker volume create --label course=docker --label practice=m08 dk-m08-spare
```

2. Start a container that uses one of them:

```bash
docker run -d --label course=docker --label practice=m08 --name dk-m08-db -v dk-m08-keep:/data dk-m08-notes:2
```

3. List your volumes and save the list:

```bash
docker volume ls --filter label=course=docker --filter label=practice=m08 | tee volumes.txt
```

4. List only the ones nobody uses:

```bash
docker volume ls --filter dangling=true --filter label=course=docker --filter label=practice=m08 | tee unused.txt
```

5. Try to remove the volume that is in use, and save the error:

```bash
docker volume rm dk-m08-keep 2>&1 | tee volume-rm.txt
```

6. Start a container with an anonymous volume, find the volume's name, and look at its labels:

```bash
docker run -d --label course=docker --label practice=m08 --name dk-m08-anon -v /data dk-m08-notes:2
docker container inspect --format '{{range .Mounts}}{{.Name}}{{end}}' dk-m08-anon | tee anon-name.txt
docker volume inspect --format '{{json .Labels}}' "$(cat anon-name.txt)" | tee anon-labels.txt
```

7. Prune with the filters, first without `-a`, then with it. Each asks you to confirm; read the question and answer `y`:

```bash
docker volume prune --filter label=course=docker --filter label=practice=m08 | tee prune-default.txt
docker volume prune -a --filter label=course=docker --filter label=practice=m08 | tee prune-all.txt
```

8. Remove the anonymous container with `-v`, count its volume (it should be 0), then clean up the rest by name:

```bash
docker container rm -fv dk-m08-anon
docker volume ls --quiet --filter "name=$(cat anon-name.txt)" | wc -l | tr -d ' ' | tee anon-gone.txt
docker container rm -f dk-m08-db
docker volume rm dk-m08-keep
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 8.3`. It reads the seven files you saved and checks which volumes were listed, why the removal was refused, which volumes each prune removed and that the anonymous volume left with its container.

**What you should see:** (1) A build log (cached), then the two volume names. (2) A container ID. (3) A table with `dk-m08-keep` and `dk-m08-spare`, driver `local`. (4) The same table with only `dk-m08-spare`. (5) `Error response from daemon: remove dk-m08-keep: volume is in use - [3f2a…]` (the container ID differs). (6) A container ID, the 64-character volume name, then `{"com.docker.volume.anonymous":""}`: no `course` label. (7) The question `WARNING! This will remove anonymous local volumes not used by at least one container.` and then only `Total reclaimed space: 0B`; the second prune asks `WARNING! This will remove all local volumes not used by at least one container.` and lists `Deleted Volumes:` with `dk-m08-spare` and not `dk-m08-keep`. (8) `dk-m08-anon`, then `0`, then `dk-m08-db`, then `dk-m08-keep`.

## 4 · At work

Look, do not remove.

- `docker volume ls`. Which volumes does your service use? Match them to the paths of the [data plan](../../kit/data-plan.md).
- `docker volume ls --filter dangling=true`. Which of these are anonymous (64-character names)? Which are named and unused, and who made them?
- For every volume you think of removing, ask who owns the data and when it was last backed up (Lesson 5.5).

Removing volumes on a shared machine, or anywhere your team's data lives, is an agree-first decision, with a backup first.

Questions to bring to the team:

- Which of our volumes would we regret losing, and where is each one backed up?
- Do our tools label the volumes they create, so a cleanup can tell ours from a colleague's?

## 5 · Check yourself

1. Why is removing a volume riskier than removing an image? **A volume holds data that often exists nowhere else; an image can be built again.**
2. How do you list the volumes no container uses? **`docker volume ls --filter dangling=true`, with a label filter to narrow it.**
3. What does a plain `docker volume prune --filter label=course=docker` remove? **Only unused anonymous volumes that match the filter; named volumes are kept, and anonymous ones carry no course label, so effectively nothing.**
4. How do you remove an anonymous volume safely? **Remove its container with `docker container rm -v`, so the volume goes with it.**
5. Docker says `volume is in use` for a stopped container's volume. What now? **Decide whether the data matters, back it up if it does, remove the container, then the volume.**

## 6 · Container note

In section 8 of your service container record, write how your team lists and removes the volumes of your service: the label they carry (or "none yet"), who may run a volume prune, and where the backup is first. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: `docker volume create`, `docker volume ls`, `docker volume rm` and `docker volume prune`, in the CLI reference on docs.docker.com.
- Docker documentation: "Prune unused Docker objects" and "Volumes".
- roadmap.sh, "Docker": topic names "Docker CLI" and "Volume Mounts" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

A volume is a locker in the storage room. The locker costs almost nothing. What is inside might be worth a lot. So, with volumes, we slow down.

The commands are simple. Docker volume create makes one. Add a label when you create it, because you cannot add one later. Docker volume ls lists them. Docker volume inspect shows the labels and where Docker keeps the data. And docker volume rm removes one.

To find volumes nobody uses, filter the list for dangling ones. That is your preview.

Docker will not remove a volume a container uses, even a stopped container. It says "volume is in use". Good. That is a safety net.

Now the trap. A named volume is one you made. An anonymous volume appears when a container mounts a path without a name. Docker gives it a long random name, and your label goes on the container, not on that volume. So a filter on your label never finds it.

What does prune remove? Plain docker volume prune removes only anonymous volumes nobody uses. Named ones stay. Add the option that means all, and unused named volumes go too. Volumes in use always stay. We measured this on Docker twenty-nine point eight.

To clean an anonymous volume, remove its container, with the option that takes its volumes along.

And here is the rule that matters. Without a filter, a volume prune can remove other people's data, and nothing brings it back. List first. Read. Back up. Then prune, with the filter.

Let us try it. We create two labelled volumes and start a container on one of them. Filter on dangling, and only the unused one is listed. Try to remove the one in use, and Docker refuses.

Then we start a container with an anonymous volume. Its name is sixty-four random characters, and its labels hold only Docker's own mark. Run a plain prune with our label filter, and nothing is removed. Run it again for all volumes, with the same filter, and the unused named volume goes, while the one in use stays. Finally, remove that second container together with its volumes, and the volume leaves with it.

Your turn: list the unused volumes on your computer, and find out which are anonymous.

</details>
