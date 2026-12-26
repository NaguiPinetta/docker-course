# Lesson 5.3 · Bind mounts

**Covers:** what a bind mount is (a folder or file of your computer shared into a container); the `-v` and `--mount` forms; read-only mounts with `:ro`; the everyday uses (code during development, configuration files, results you want on your computer); who owns the files on Linux and on Docker Desktop; why bind mounts are slower on Docker Desktop; why they are a poor home for production data. **Does not cover:** named volumes (Lesson [5.2](5-2-volumes.md)), memory-only mounts (Lesson [5.4](5-4-tmpfs-mounts.md)), automatic reload while you edit (Lesson [11.1](../m11-developer-experience/11-1-hot-reloading-with-compose-watch.md)), or dev containers (Lesson [11.4](../m11-developer-experience/11-4-dev-containers.md)).

## 1 · The idea

A volume is a storage unit that Docker runs for you. A **bind mount** is different: it is a folder on your own desk that you let the container reach into. You both see the same papers at the same moment. Change a page and the other side sees it at once.

In Docker words: a bind mount makes a folder (or a single file) of the **host**, the computer Docker runs on, appear at a path inside the container. Nothing is copied. Docker does not manage it either: it is not in `docker volume ls`, and whatever the image had at that path is hidden while the mount is there.

**Two forms.** The source is a path on your computer. `"$PWD/host-data"` is the full path of the folder `host-data` in the current folder. Current Docker also accepts `./host-data`, but never just `host-data`: with `-v`, a bare name means a volume.

```
-v "$PWD/host-data":/data
--mount type=bind,source="$PWD/host-data",target=/data
```

They differ on a missing source. `-v` creates the folder for you; `--mount` stops with `bind source path does not exist`. The second is safer, because a typo fails loudly.

**Read-only with `:ro`.** Add `:ro` to the `-v` form (or `readonly` to `--mount`) and nothing inside the container can change the files, not even root. Use it for anything the container should only read.

**What bind mounts are good for:**

- **Code during development.** Mount the source folder over the code in the image. Edit on your computer, and the container runs the new file without a rebuild. A running program may still need a restart to load it; Lesson 11.1 automates that.
- **Configuration files.** Mount one file read-only, for example `-v "$PWD/settings.toml":/etc/myapp/settings.toml:ro`.
- **Results you want to keep on your computer.** Test reports, exports, and the backups of Lesson 5.5.

**Who owns the files.** Inside the container, a process reaches host files with its own numeric user ID (Lesson 1.4). On a Linux host that is taken literally: the practice service, running as UID 10001, cannot write to a folder owned by your user, and anything it creates there belongs to 10001, so you may need `sudo` to delete it. Common fixes are running the container with `--user "$(id -u):$(id -g)"` or preparing the folder's owner. Docker Desktop's file sharing hides most of this: files the container writes show up as yours on the Mac or Windows side. A bind mount that works on your laptop can therefore fail on a Linux server or in CI.

**Speed on Docker Desktop.** There, the files cross from your Mac or Windows disk into Docker's Linux virtual machine through a file-sharing layer. That costs time for every file. On the Mac this lesson was written on, writing and reading 3,000 small files took about 1.8 seconds in a bind mount and about 0.3 seconds in a volume. Folders with many small files, such as `node_modules`, are often kept in a volume for that reason. On a Linux host, a bind mount is as fast as the disk.

**Why not for production data.** A bind mount ties the container to one path on one machine. The data depends on that machine's folder layout and owners, anyone cleaning up the folder can delete it, and Docker cannot list, label or move it. A named volume is the safer default for data. Some teams do bind-mount a disk that their platform manages on a server; then that path, its owner and its backup belong in the data plan.

## 2 · Why it matters

- **Fast feedback while coding.** Changing code without rebuilding the image saves minutes on every small change.
- **Config without rebuilding.** One image, different settings files per environment, mounted read-only.
- **"Works on my Mac" bugs.** Ownership and speed differ between Docker Desktop and Linux. Knowing why saves hours when a teammate or CI sees `Permission denied`.

## 3 · Try it

About fifteen minutes. You let the service write into a folder you can see, then share the code folder read-only and run a file you just wrote.

1. In the practice folder, make a folder for the data and start the service with it mounted at `/data`:

```bash
cd ~/docker-practice/persist
mkdir host-data
docker run -d --label course=docker --name m05-bind -p 127.0.0.1:4461:8080 -v "$PWD/host-data":/data dockercourse/notes-api:persist
```

2. Add a note, then look at the folder from both sides:

```bash
curl -X POST -d '{"text": "written through a bind mount"}' http://127.0.0.1:4461/notes
ls -l host-data | tee host-ls.txt
docker exec m05-bind ls -ln /data
```

3. Start a second container with the code folder `app` mounted read-only over the code in the image:

```bash
docker run -d --label course=docker --name m05-dev -p 127.0.0.1:4462:8080 -v "$PWD/app":/srv/app:ro dockercourse/notes-api:persist
```

4. Write a new file on your computer and run it in the container straight away, without a build:

```bash
echo 'print("hello from the host")' > app/hello.py
docker exec m05-dev python app/hello.py | tee hello.txt
```

5. Try to write to the read-only mount as root (`-u 0`), and save the mount details:

```bash
docker exec -u 0 m05-dev touch /srv/app/new.py 2>&1 | tee ro-error.txt
docker inspect --format '{{json .Mounts}}' m05-dev | tee dev-mounts.json
```

6. Clean up. This removes the two containers. The folder `host-data`, with the database, and `app/hello.py` stay on your computer: they are your files now, and you can delete them yourself.

```bash
docker rm -f m05-bind m05-dev
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 5.3`. It reads `host-ls.txt`, `hello.txt`, `dev-mounts.json` and `ro-error.txt` and checks that the database reached your folder, that the container ran your new file, and that the code mount was read-only.

**What you should see:** (1) A container ID; yours differs. (2) `{"id": 1, "text": "written through a bind mount"}`; on your computer `notes.db` owned by your own user name (on Docker Desktop); inside, the same file owned by `10001 10001`. On a Linux host the service may instead fail with a permission error, as described above. (3) An ID. (4) `hello from the host`. (5) `touch: cannot touch '/srv/app/new.py': Read-only file system`; then one mount with `"Type":"bind"`, your folder as `Source`, `"Destination":"/srv/app"`, `"Mode":"ro"` and `"RW":false`. (6) The two names.

## 4 · At work

Look at how your team uses bind mounts. These steps only read.

- Search the repository for `-v ` and `type=bind` in scripts, docs and Compose files. For each, note what is shared, whether it is `:ro`, and whether it is for development or for real data.
- On a machine where the service runs, `docker inspect --format '{{json .Mounts}}' <name>` shows each mount's `Type`.
- Ask a teammate on a different system (Linux, Mac, Windows) whether the same development setup works for them.

Questions to bring to the team:

- Does any production container keep data in a bind mount? Who owns that folder, and who backs it up?
- Is anything the container only reads mounted without `:ro`?

## 5 · Check yourself

1. What is the main difference between a bind mount and a volume? **A bind mount shares a path of the host that you choose and manage; a volume is storage Docker creates and manages.**
2. What does `:ro` do? **It makes the mount read-only inside the container, even for root.**
3. Why prefer `--mount` over `-v` for a bind mount in scripts? **`--mount` fails when the source path does not exist, while `-v` quietly creates an empty folder.**
4. The service runs as UID 10001 and writes to a bind-mounted folder on a Linux server. Who owns the new files on the host? **UID 10001, which may be no user there; your own user may need `sudo` to delete them.**
5. Why can a bind mount be slow on Docker Desktop? **Every file crosses from your Mac or Windows disk into Docker's Linux virtual machine through a file-sharing layer.**

## 6 · Container note

In section 5 of your service container record, list every bind mount your service uses today, what it is for (code, config, data) and whether it is read-only. Mark each decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Bind mounts" (`-v` and `--mount` differences, read-only mounts), in the Engine storage section of docs.docker.com.
- Docker Desktop documentation: file sharing settings and performance notes.
- roadmap.sh, "Docker": topic names "Data Persistence" and "Bind Mounts" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

A volume is like a storage unit that Docker runs for you. A bind mount is different. It is a folder on your own desk, and you let the container reach into it. You both see the same papers at the same moment.

In Docker words, a bind mount makes a folder or a file of the host, the computer Docker runs on, appear at a path inside the container. Nothing is copied, and Docker does not manage it.

Let's try it. I make a folder called host data and start the practice service with that folder mounted as its data folder. I add a note. Now I list the folder on the Mac: there is the database file, owned by me. Inside the container, the same file belongs to user ten thousand and one.

That difference matters. Docker Desktop's file sharing makes the files look like yours. On a Linux server, there is no such translation. The service, running as ten thousand and one, may not be allowed to write to your folder at all. So a bind mount that works on your laptop can fail on a server or in CI.

Now the most common use: code during development. I start a second container with the app folder mounted over the code in the image, and mark the mount read-only. I write a new Python file on the Mac and run it in the container straight away. Hello from the host. No build.

And read-only means read-only. Even root inside the container gets: read-only file system.

Two more things. Speed: on Docker Desktop every file crosses into Docker's Linux virtual machine. In our test on a Mac, writing and reading three thousand small files took about six times longer in a bind mount than in a volume.

And production data: a bind mount ties the container to one folder on one machine, with that machine's owners and layout. Anyone tidying that folder can delete it, and Docker cannot list or label it. For data, a named volume is the safer default. Keep bind mounts for code, config and results you want to see.

Your turn: search your repository for bind mounts, and check which ones should be read-only.

</details>
