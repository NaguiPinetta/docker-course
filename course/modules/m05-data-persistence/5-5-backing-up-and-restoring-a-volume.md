# Lesson 5.5 · Backing up and restoring a volume

**Covers:** backing up a volume with a throwaway container that packs it into a `tar` file in a folder of your computer; restoring that file into a new volume and checking it; keeping owners and permissions; stopping writers first; why a database is better backed up with its own dump tool; what makes a backup real (a tested restore, a copy somewhere else). **Does not cover:** dump tools of a particular database, running a database image (Lesson [4.3](../m04-using-third-party-images/4-3-running-databases.md)), volumes in Compose (Lesson [10.3](../m10-docker-compose/10-3-volumes-and-networks-in-compose.md)), cleaning up old volumes (Lesson [8.3](../m08-docker-cli-and-housekeeping/8-3-working-with-volumes.md)), or backups on a hosting platform (Module 15).

## 1 · The idea

A careful shop owner photocopies the order book every evening and keeps the copy in another building. The copy is only worth something if, one day, someone has actually tried to run the shop from it.

A volume needs the same care. It lives in Docker's own storage area, and Docker itself has no backup command for it. The usual way is a small trick with pieces you already know:

1. Start a **throwaway container** (`--rm`, removed when it ends) from a small image that has `tar`.
2. Mount the volume into it, read-only.
3. Bind-mount a folder of your computer into it (Lesson 5.3).
4. Run `tar` to pack the volume's files into one archive in that folder.

**`tar`** packs a folder into one archive file and keeps names, owners, permissions and times. `tar cf FILE -C FOLDER .` means: create (`c`) the file (`f`) `FILE` from everything (`.`) in `FOLDER`. `tar tvf FILE` lists an archive, and `tar xf FILE -C FOLDER` unpacks it into `FOLDER`.

Put together, the backup of the practice volume is one command:

```
docker run --rm -v m05-notes-data:/from:ro -v "$PWD/backup":/backup alpine:3.22 tar cf /backup/notes-data.tar -C /from .
```

**Restoring** is the same in reverse: create a new, empty volume, mount it with the backup folder, and run `tar xf`. Because `tar` runs as root in the throwaway container, the files come back with their original owners: `notes.db` still belongs to UID 10001, so the service, running as `app`, can write to it. Restore into a new volume rather than over the old one, check it, and only then switch the service over.

**Stop the writers first.** A file copied while a program writes to it can be half old and half new. Stop the containers that use the volume (`docker ps -a --filter volume=<name>` finds them), back up, then start them again. For a database, prefer its own dump tool, such as `pg_dump` for PostgreSQL: it makes a consistent copy while the database keeps running.

**Check the name.** A typo in the volume name does not fail: Docker creates a new, empty volume and you back up nothing (Lesson 5.2). Always list the archive after a backup.

**A backup is real when:**

- a restore has been tested, recently, into a fresh volume;
- a copy lives somewhere other than the machine that holds the volume, because a backup on the same disk dies with that disk;
- it runs on a schedule, and someone notices when it fails;
- it is protected like the data itself, because it is the data.

The same two commands also move a volume to another machine: back up here, copy the file, restore there. As of December 2026, Docker Desktop also offers export and import of volumes in its Volumes area; the method in this lesson works on any Docker, including servers without a desktop.

## 2 · Why it matters

- **Volumes outlive containers, not disks.** A volume survives every update, but a broken disk, a wrong `docker volume rm` or a bad migration still takes it.
- **An untested backup is a hope.** The restore is where missing files, wrong owners and empty archives show up. Better to find out on a quiet afternoon.
- **One pattern, many uses.** The throwaway-container trick also copies volumes between machines and seeds test data.

## 3 · Try it

About fifteen minutes. You back up the volume `m05-notes-data` from Lessons 5.2 and 5.4, restore it into a new volume, and read the notes back. If you no longer have that volume, do steps 1 to 3 of Lesson 5.2 first.

1. Go to the practice folder and check that no container is using the volume:

```bash
cd ~/docker-practice/persist
docker ps -a --filter volume=m05-notes-data
```

2. Make a folder for backups and back the volume up with a throwaway container:

```bash
mkdir backup
docker run --rm --label course=docker -v m05-notes-data:/from:ro -v "$PWD/backup":/backup alpine:3.22 tar cf /backup/notes-data.tar -C /from .
ls -l backup
```

3. List what is in the archive, and save the list:

```bash
docker run --rm --label course=docker -v "$PWD/backup":/backup:ro alpine:3.22 tar tvf /backup/notes-data.tar | tee backup-list.txt
```

4. Create a new volume and restore the archive into it:

```bash
docker volume create --label course=docker m05-restored
docker run --rm --label course=docker -v m05-restored:/to -v "$PWD/backup":/backup:ro alpine:3.22 tar xf /backup/notes-data.tar -C /to
```

5. Check the files and their owner in the new volume:

```bash
docker run --rm --label course=docker -v m05-restored:/to:ro alpine:3.22 ls -ln /to
```

6. Start the service on the restored volume and save its notes:

```bash
docker run -d --label course=docker --name m05-restore-test -p 127.0.0.1:4464:8080 -v m05-restored:/data dockercourse/notes-api:persist
curl -s http://127.0.0.1:4464/notes | tee notes-restored.txt
```

7. Clean up. This removes the container and both volumes, which deletes the practice notes inside Docker. The archive `backup/notes-data.tar` stays in your practice folder.

```bash
docker rm -f m05-restore-test
docker volume rm m05-restored m05-notes-data
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 5.5`. It reads `backup/notes-data.tar`, `backup-list.txt` and `notes-restored.txt` and checks that the archive holds `notes.db`, that its owner was kept, and that the restored service lists your notes.

**What you should see:** (1) Only the header line: no container uses the volume. (2) One file, `notes-data.tar`, of about 10 kB, owned by you. (3) Two lines: `drwxr-xr-x 10001/10001 0 ... ./` and `-rw-r--r-- 10001/10001 8192 ... ./notes.db`; your dates differ. (4) `m05-restored`, then nothing. (5) `-rw-r--r-- 1 10001 10001 8192 ... notes.db`: the owner came back with the file. (6) A container ID, then the notes you wrote in Lessons 5.2 and 5.4, for example `[{"id": 2, "text": "read-only root, writable volume"}, {"id": 1, "text": "kept in a volume"}]`. (7) `m05-restore-test`, then `m05-restored` and `m05-notes-data`.

## 4 · At work

Find out how your service's data is backed up today. These steps only read.

- From Lessons 5.1 to 5.3 you know which volumes and folders hold its data. For each, ask: is there a backup, where does the copy live, and when was a restore last tested?
- If the data is a database, find out which dump or backup tool the team uses and where its output goes.
- Do not run a backup or restore against a shared or production volume on your own: stopping writers and restoring data change shared state. Agree a time with your team first, and test on a copy.

Questions to bring to the team:

- When did we last restore our service's data from a backup, and how long did it take?
- Where does the backup copy live, and who would notice if last night's backup failed?

## 5 · Check yourself

1. Docker has no backup command for volumes. How do you back one up? **Run a throwaway container that mounts the volume and a folder of your computer, and pack the volume into a `tar` file in that folder.**
2. Why mount the volume with `:ro` for the backup? **The backup only reads, so a read-only mount makes sure it cannot change the data by mistake.**
3. Why stop the service before copying its files? **A file copied while it is being written can be inconsistent; with a database, use its own dump tool instead.**
4. How do you know the backup is good? **Restore it into a new volume and check that the service works with it.**
5. The archive lists only `./`. What probably went wrong? **The volume name had a typo, so Docker created a new, empty volume and backed that up.**

## 6 · Container note

In section 5 of your service container record, write how each volume of your service is backed up, where the copy lives, and when a restore was last tested. Mark each decided, guess (?) or open, and put a name next to every open item.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Volumes", section "Back up, restore, or migrate data volumes", in the Engine storage section of docs.docker.com.
- GNU tar and BusyBox `tar` manuals: create, list and extract.
- roadmap.sh, "Docker": topic names "Data Persistence" and "Volume Mounts" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

A careful shop owner photocopies the order book every evening and keeps the copy in another building. But the copy only counts once someone has tried to run the shop from it.

A volume deserves the same care. It survives every container, but not a broken disk or a wrong delete. And Docker has no backup command for volumes. So we use a small trick with things you already know.

We start a throwaway container from a tiny image that has tar. We mount the volume into it, read-only. We bind-mount a backup folder from our computer. And we run tar, which packs the volume's files into one archive in that folder. One command, and the container removes itself when it is done.

Let's list the archive. Two entries: the folder, and the database file in it, both owned by user ten thousand and one. Tar keeps owners and permissions, and that matters in a moment.

Now the part that makes it a real backup: the restore. I create a new, empty volume, mount it with the backup folder, and unpack the archive into it. The database is back, still owned by ten thousand and one. So when I start the service on the new volume, its app user can write to it. I list the notes. They are all there. Only now do we know the backup works: the files, the owners and the service all came back.

Three warnings. First, stop every container that writes to the volume before you copy it. A file copied in the middle of a write can be broken. For a real database, use its own dump tool, which makes a consistent copy while it runs.

Second, check the archive after every backup. A typo in the volume name does not fail. Docker quietly creates a new, empty volume, and you back up nothing.

Third, keep a copy on another machine, because a backup on the same disk dies with that disk, test the restore regularly, and make sure someone notices when a backup fails.

Your turn: find out how your service's data is backed up today, and when someone last tried to restore it.

</details>
