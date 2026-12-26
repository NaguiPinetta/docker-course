# Lesson 5.4 · tmpfs mounts

**Covers:** what a tmpfs mount is (a folder that lives only in memory); `--tmpfs` and `--mount type=tmpfs` with a size limit; what tmpfs is good for and what it costs; the owner of a new tmpfs; a read-only root filesystem with `--read-only`, and how volumes and tmpfs mounts make it workable. **Does not cover:** the full hardening of a container (Lesson [13.2](../m13-container-security-at-runtime/13-2-read-only-root-filesystem.md) and Module 13), passing secrets at run time (Lesson [13.4](../m13-container-security-at-runtime/13-4-secrets-at-runtime.md)), or memory limits in depth (Lesson [2.3](../m02-under-the-hood/2-3-control-groups-what-a-container-can-use.md)).

## 1 · The idea

During a phone call you jot a number on a sticky note. You need it for a minute, nobody else needs it ever, and it goes in the bin when you hang up.

A **tmpfs mount** is that sticky note. It is a folder inside the container whose files live only in memory (RAM), never on disk. It is fast, it leaves no trace, and its content is gone as soon as the container stops, even if you start the same container again. On Docker Desktop the memory is that of Docker's Linux virtual machine.

**Two forms, with a size.** Both lines give the container a 16 MB tmpfs at `/tmp`:

```
--tmpfs /tmp:size=16m
--mount type=tmpfs,destination=/tmp,tmpfs-size=16m
```

Always set a size. The files use memory, and they count toward the container's memory limit (Lesson 2.3). A program that fills an unlimited tmpfs is eating RAM. With a size, it gets `No space left on device` instead.

**What it is good for:**

- **Scratch space.** Temporary files, unpacked uploads, a cache that is cheap to rebuild.
- **Data that should never touch a disk.** Short-lived tokens or decrypted files. Lesson 13.4 covers secrets properly.
- **The writable bits of a read-only container**, as below.

It is the wrong place for anything you need after a restart.

**Who owns a new tmpfs.** It belongs to root. At `/tmp` that is fine, because it gets the open mode of the image's `/tmp` (`drwxrwxrwt`, anyone may write). At a folder like `/data`, the practice service running as `app` could not write. Add `uid=10001,gid=10001` (or `mode=1777`) to the options when a non-root program needs it, for example `--tmpfs /data:size=16m,uid=10001,gid=10001`.

**A read-only root filesystem.** `docker run --read-only` makes the whole container filesystem read-only: the program cannot change its own code, drop a file in `/usr/bin`, or fill the writable layer. Only mounts stay writable. That is where the three kinds fit together:

- a **volume** for the data you keep (`/data`),
- a **tmpfs** for scratch files (`/tmp`),
- and nothing else writable.

`docker diff` of such a container stays empty, which proves the container holds no state of its own. Many programs need a writable `/tmp`, so `--read-only` without a tmpfs often breaks them in ways that are hard to read. Lesson 13.2 treats read-only containers as a security control.

## 2 · Why it matters

- **Speed and no trace.** Memory is fast, and nothing is left on disk when the container goes.
- **Stateless by proof.** A read-only container with explicit mounts shows, in one `docker inspect`, every place it can write.
- **Limits protect the machine.** A sized tmpfs turns a runaway program into an error message instead of a memory problem for everyone on the host.

## 3 · Try it

About fifteen minutes. You measure a tmpfs, fill it, lock the container's filesystem, and run the service read-only with only its volume and a tmpfs writable. You need the volume `m05-notes-data` from Lesson 5.2.

1. Look at `/tmp` with and without a 16 MB tmpfs:

```bash
cd ~/docker-practice/persist
docker run --rm --label course=docker --tmpfs /tmp:size=16m dockercourse/notes-api:persist df -h /tmp | tee tmpfs-df.txt
docker run --rm --label course=docker dockercourse/notes-api:persist df -h /tmp
```

2. Try to write 20 MB into the 16 MB tmpfs:

```bash
docker run --rm --label course=docker --tmpfs /tmp:size=16m dockercourse/notes-api:persist sh -c 'head -c 20000000 /dev/zero > /tmp/big; ls -l /tmp/big'
```

3. Make the root filesystem read-only and try to write to `/tmp`:

```bash
docker run --rm --label course=docker --read-only dockercourse/notes-api:persist touch /tmp/x 2>&1 | tee readonly-error.txt
```

4. Start the service read-only with nothing writable, and ask for its health:

```bash
docker run -d --label course=docker --name m05-ro -p 127.0.0.1:4463:8080 --read-only dockercourse/notes-api:persist
curl http://127.0.0.1:4463/health
docker rm -f m05-ro
```

5. Start it again read-only, now with the volume for `/data` and a tmpfs for `/tmp`. Add a note and save the list:

```bash
docker run -d --label course=docker --name m05-ro -p 127.0.0.1:4463:8080 --read-only --tmpfs /tmp:size=16m -v m05-notes-data:/data dockercourse/notes-api:persist
curl -X POST -d '{"text": "read-only root, writable volume"}' http://127.0.0.1:4463/notes
curl -s http://127.0.0.1:4463/notes | tee ro-notes.txt
```

6. See what the container changed in its own filesystem:

```bash
docker diff m05-ro | tee ro-diff.txt
```

7. Clean up. This removes the container; the tmpfs went with it. Keep the volume `m05-notes-data` for Lesson 5.5.

```bash
docker rm -f m05-ro
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 5.4`. It reads `tmpfs-df.txt`, `readonly-error.txt`, `ro-notes.txt` and `ro-diff.txt` and checks the size of the tmpfs, the read-only error, the notes from the read-only service, and that its writable layer stayed empty.

**What you should see:** (1) `tmpfs  16M  0  16M  0% /tmp`; without the tmpfs, `overlay` with the size of Docker's whole disk (yours differs) mounted on `/`. (2) `head: error writing 'standard output': No space left on device`, then the file at `16777216` bytes (16 × 1,024 × 1,024): the limit, and not a byte more. (3) `touch: cannot touch '/tmp/x': Read-only file system`. (4) A container ID, then `{"status": "error", "detail": "unable to open database file"}`: the service started but cannot write its database; then `m05-ro`. (5) An ID, `{"id": 2, "text": "read-only root, writable volume"}` (the number depends on how many notes the volume holds), and the list with the note from Lesson 5.2 too. (6) Nothing: every write went to a mount. (7) `m05-ro`.

## 4 · At work

Look at where your service writes outside its data folder. These steps only read.

- `docker diff <name>` on a running container of your service. Each path there would need a mount, most likely a tmpfs, before the service could run with `--read-only`.
- Look for temporary folders in its settings or framework documentation (upload folders, caches, `/tmp`, PID files).
- If you want to try `--read-only`, do it on your own machine with your own container, not on a shared one.

Questions to bring to the team:

- Which folders does our service write that nobody needs after a restart?
- Could our service run with a read-only root filesystem? What would have to change?

## 5 · Check yourself

1. Where does a tmpfs mount keep its files? **In memory only; they never reach a disk.**
2. You stop and start a container. What happens to its tmpfs content? **It is gone: a tmpfs lasts only while the container runs.**
3. Why give a tmpfs a size? **Its files use memory and count toward the container's memory limit; with a size, a full tmpfs gives an error instead of eating RAM.**
4. The practice service runs with `--read-only` and no mounts. Why does `/health` fail? **It cannot create or write its database in `/data`, because the whole root filesystem is read-only.**
5. Which mounts make a read-only service workable? **A volume for the data it keeps and a tmpfs for its scratch files.**

## 6 · Container note

In section 5 of your service container record, list the scratch paths your service writes (the ones nobody needs after a restart) and whether each could be a tmpfs, with a size. Mark each decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "tmpfs mounts" (options, size and mode), in the Engine storage section of docs.docker.com.
- Docker documentation: `docker run` reference, `--read-only` and `--tmpfs`.
- roadmap.sh, "Docker": topic name "Data Persistence" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

During a phone call, you jot a number on a sticky note. You need it for a minute, and it goes in the bin when you hang up.

A tmpfs mount is that sticky note. It is a folder inside the container whose files live only in memory. Fast, no trace on disk, and gone when the container stops. Even a restart of the same container starts with it empty. That makes it the right place for scratch files, and the wrong place for anything you want to keep.

Let's look. I run the practice image with a sixteen megabyte tmpfs as its temp folder, and check the size. Sixteen megabytes, in memory. Without it, the temp folder is just part of the container's normal filesystem.

Now I try to write twenty megabytes into it. No space left on device. The file stops at the sixteen megabyte limit, and not a byte more. That is why you always set a size. The files use memory, and they count toward the container's memory limit. With a size, a full tmpfs gives an error. Without one, a runaway program just keeps eating memory.

Who owns a new tmpfs? Root. For the temp folder that is fine, because anyone may write there. For a folder that a non-root service writes, give the tmpfs that user's ID in its options.

Now the bigger idea. One option makes the container's whole filesystem read-only. Watch: even creating an empty file in the temp folder fails. And the practice service starts, but its health check says it cannot open its database.

So we give it exactly the writable places it needs. A volume for the data it keeps. A tmpfs for scratch files. Nothing else. I start it again, add a note, and list the notes. It works, and the note from the volume lesson is still there.

Finally, docker diff. Nothing. The container did not change a single file of its own. Everything it wrote went to a mount you chose. That is a container you can throw away without a second thought.

Your turn: run docker diff on your service, and list the paths it writes that nobody needs after a restart.

</details>
