# Lesson 11.1 · Hot reloading with Compose watch

**Covers:** why editing code on your computer does not change a running container; what Compose watch is and its three actions (`sync`, `sync+restart`, `rebuild`); choosing the action by what the container does with the file; running `docker compose up --watch`; a first look at what must never be synced. **Does not cover:** the Compose file itself and merging an override file (Lessons [10.1](../m10-docker-compose/10-1-the-compose-file.md) and [10.5](../m10-docker-compose/10-5-profiles-and-override-files.md)), attaching a debugger (Lesson [11.2](11-2-debuggers-in-a-container.md)), running tests (Lesson [11.3](11-3-running-tests-in-containers.md)), or bind mounts as such (Lesson [5.3](../m05-data-persistence/5-3-bind-mounts.md)).

## 1 · The idea

Imagine a workshop in another building. You draw a change on paper at your desk, but the people over there are working from the old drawing. Someone has to carry the new page across. Then it depends on the job: for some work they simply read the new page, for others they must stop and start again, and for a few changes they have to build the whole thing from the beginning.

A running container works from a **copy** of your code that was made when the image was built (Lesson [2.4](../m02-under-the-hood/2-4-union-filesystems-and-layers.md)). Edit `app/server.py` on your computer and the container does not notice. The slow way to carry the page across is `docker compose up --build` after every save. **Compose watch** does the carrying for you. You describe, in the Compose file, which folders to watch and what to do when something in them changes, and `docker compose up --watch` keeps doing it while you work.

There are three **actions**, and you choose by asking what the container does with that file.

- **`sync`**: copy the changed file into the running container. Use it when the program reads files fresh each time or reloads itself (a dev server with its own reloader, templates, static files).
- **`sync+restart`**: copy the file in, then restart the container. Use it when the code is read once at start-up. `notes-api` is like this: Python reads `server.py` when it starts and has no reloader.
- **`rebuild`**: build the image again and replace the container. Use it when the image *used* the file to make something, such as installing dependencies or, in `notes-api`, building the search index from `seed/` and `tools/`. Copying such a file in changes nothing, because the thing made from it is already baked into a layer.

Here is the watch block you will write. It goes in `compose.override.yaml`, the development file from Lesson 10.5:

```yaml
    develop:
      watch:
        - action: sync+restart
          path: ./app
          target: /srv/app
        - action: rebuild
          path: ./seed
        - action: rebuild
          path: ./tools
```

`path` is on your computer, relative to the Compose file. `target` is the folder inside the container. A `rebuild` rule needs no target.

**Not a shared folder.** Files are copied one way, from your computer into the container. A bind mount (Lesson 5.3) is the other way to get live code in; watch adds rules for restarts and rebuilds.

**Never sync what the image installed.** If a Node project's `node_modules` or a Python project's virtual environment on your Mac were copied into a Linux container, they hold programs built for macOS. Dependencies belong to the image: put the dependency file (`package.json`, `requirements.txt`) under a `rebuild` rule, and keep the installed folders out of watch with an `ignore` list.

## 2 · Why it matters

- **A save becomes a result in about a second.** Without watch, each change costs a rebuild and a restart by hand; people stop testing in the container and test something else.
- **The rule documents the build.** It tells a new teammate which files the image only runs and which it builds from.
- **A wrong action fails quietly.** Syncing a file the image already built from looks like it worked, but the container serves the old result.

## 3 · Try it

About twenty minutes. You need two terminals. The practice folder is `devloop`; the same one is used by all of Module 11. The first build installs a debugger package with `pip`, so it needs the network once (Lesson [11.2](11-2-debuggers-in-a-container.md)). Ports 4520 to 4529 on 127.0.0.1 belong to this module.

1. Get the starting point and look at the two Compose files:

```bash
bash ~/docker-course/practice/m11-devloop.sh
cd ~/docker-practice/devloop
cat compose.override.yaml
```

2. Open `compose.override.yaml` in your editor and add the `develop` block from section 1 under `api:`, after `image:`. Then save what Compose understood:

```bash
docker compose config --format json > config.json
```

3. In terminal 1, start the service and keep it watching. This command runs in the foreground until you press Ctrl+C:

```bash
docker compose up --watch 2>&1 | tee watch.log
```

4. In terminal 2 (same folder), read the service, change one line of code, and time how long the change takes to arrive. Change `BUILD = "1"` to `BUILD = "2"` in `app/server.py` in your editor, or use `perl`, and ask for the new value straight away:

```bash
curl -s http://127.0.0.1:4520/health > health-before.txt
perl -pi -e 's/BUILD = "1"/BUILD = "2"/' app/server.py && python3 stopwatch.py wait sync http://127.0.0.1:4520/health build 2 > sync-time.txt
curl -s http://127.0.0.1:4520/health > health-after.txt
```

5. Now change something the image builds from. First ask for a word that is not in the seed:

```bash
curl -s 'http://127.0.0.1:4520/search?q=dragonfruit' > search-before.txt
```

   Add one more entry to the `objects` list in `seed/notes.json` (for example `"the dragonfruit order"`) and save. Right after saving, time the rebuild, then save the new answer:

```bash
python3 stopwatch.py waitnot rebuild 'http://127.0.0.1:4520/search?q=dragonfruit' count 0 > rebuild-time.txt
curl -s 'http://127.0.0.1:4520/search?q=dragonfruit' > search-after.txt
```

6. In terminal 1 press Ctrl+C, then remove what you started:

```bash
docker compose down -v --rmi all
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 11.1`. It reads the files you saved and checks the watch rules, the published port and what changed in the running service. Use the Check it cards after this one too.

**What you should see:** (1) The override file has `build: target: dev` and an `image:` name. (2) `config.json` lists three `watch` rules with absolute paths on your computer. (3) Compose builds the image (about ten seconds the first time, because of the `pip` step), starts the container and prints `Watch enabled`. (4) `health-before.txt` shows `{"status": "ok", "build": "1"}`, `sync-time.txt` shows about `sync: 0.8 s`, `health-after.txt` shows `"build": "2"`. Terminal 1 printed `Syncing service "api" after 2 changes were detected`, then `Restarting`, and the service stopped and started again; no image was built. (5) `search-before.txt` has `"count": 0`. After the seed change terminal 1 printed `Rebuilding service(s) ["api"] after changes were detected...` and a build log; `rebuild-time.txt` shows about `rebuild: 16 s`, and `search-after.txt` has a `count` above 0 (it was 1,840 here; yours may differ). (6) Compose stops and removes the container, network, volume and image. Timings are from Docker Desktop on Apple silicon; yours differ.

## 4 · At work

Open your service's Compose file and read, without changing anything.

- For each folder you edit all day, ask: does the program read it once at start-up, reload by itself, or did the image use it to build something? That answer is the action.
- Find the dependency file and the install step in your Dockerfile. It needs a `rebuild` rule. Also list the folders your host creates (`node_modules`, `.venv`, `__pycache__`, build output): they need an `ignore` entry or must not be under a watched path.

Adding a `develop` block to a shared `compose.yaml` changes everyone's day: agree with your team first, and put it in the override file so production never sees it.

Questions to bring to the team:

- Which of our files are read at start-up, which reload by themselves, and which are used to build the image?
- Do we use watch, a bind mount, or `up --build` today, and what does one change cost?

## 5 · Check yourself

1. Why does a running container not see your edit? **It runs from a copy of the code made when the image was built; nothing carries your change in.**
2. Which action fits a Python service that reads its code once at start-up? **`sync+restart`: copy the file in, then restart the container.**
3. Why is `seed/` a `rebuild` path in the practice service? **The image builds the search index from it; copying the file in would leave the old index.**
4. Which folders must you keep out of a sync? **Installed dependencies and build output made on your computer, such as `node_modules` or `.venv`; they are built for another system.**
5. Where do the watch rules belong, and why? **In the override file for development, so production and CI never carry them.**

## 6 · Container note

In section 11 of your service container record, write which of your service's folders get `sync`, `sync+restart` or `rebuild`, and how many seconds a one-line code change takes to show up today. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Use Compose Watch" and the Compose file reference for `develop`, in docs.docker.com.
- Lesson 11.1's timings come from a run on Docker Desktop 29.8 and Compose 5.5 on Apple silicon (December 2026).
- roadmap.sh, "Docker": topic name "Developer Experience" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Picture a workshop in another building. You change a drawing at your desk, but the people over there still work from the old page. Someone has to carry the new one across.

A running container is that workshop. We will use our notes service as the example. It works from a copy of your code, made when the image was built. Edit a file on your computer, and the container does not notice.

You could rebuild after every save. Or you could let Compose watch do the carrying. In your development override file you list the folders to watch, and what to do when a file in them changes. Then you start the service with the watch option, and leave it running.

There are three actions. Sync copies the file into the container. Use it when the program reads files fresh, or reloads itself. Sync and restart copies the file and restarts the container. Use it when the code is read once at start-up, like our Python service. Rebuild builds the image again. Use it when the image used the file to make something.

Our service builds a search index from its seed file when the image is built. Watch that file with sync, and search still gives the old results, because the index is already baked in. Watch it with rebuild, and the new word shows up in search about sixteen seconds later.

The code change is much faster. On the Mac we tested, a save took under a second to reach the running service. The terminal says it is syncing, then restarting, and no image is built.

One warning. Never sync what the image installed. Packages installed on a Mac are not built for a Linux container. Put the dependency file under rebuild, and keep the installed folders out of the watch. And keep these rules in the development file, so production never carries them.

Your turn: open your service's Compose file, and for each folder you edit, ask what the container does with it. That answer is the action. And time your own loop, from save to result, so you know what watch saves you.

</details>
