# Lesson 11.4 · Dev containers

**Covers:** what a dev container is (your editor works inside a container that has your tools and your folder); the file `.devcontainer/devcontainer.json` and the keys of a small one; how each key becomes a `docker run` option; the cost on Docker Desktop and on Linux; sharing one setup with the whole team. **Does not cover:** installing an editor or the Dev Containers command-line tool (optional here, not needed for the Try it), Dev Container Features and templates, or cloud workspaces such as Codespaces. Lesson [11.5](11-5-when-not-to-containerise-the-dev-loop.md) covers when a dev container is the wrong choice.

## 1 · The idea

A new cook starts at a restaurant. In one kitchen, they bring their own knives and spend a week finding out which pans and burners the head chef expects. In another, a station is set up for them: the right knives, the right pans, the recipe open on the counter. A **dev container** is the second kitchen.

It is an ordinary container, started from an image your team defines, with two additions. Your **source folder is mounted** into it, so files you edit on your computer are the files the container sees. And your **editor attaches** to it, so its terminal, its language tools and its debugger all run inside the container, not on your Mac. Everyone on the team who opens the folder gets the same Python, the same system packages and the same test command.

The recipe is one small file, `.devcontainer/devcontainer.json`, kept in the repository. It is part of an open **specification** (containers.dev), which editors such as Visual Studio Code and a command-line tool implement. Here is the file for the practice service:

```json
{
  "name": "notes-api dev",
  "build": { "dockerfile": "../Dockerfile", "context": "..", "target": "dev" },
  "workspaceMount": "source=${localWorkspaceFolder},target=/workspaces/devloop,type=bind",
  "workspaceFolder": "/workspaces/devloop",
  "runArgs": ["--label", "course=docker", "-p", "127.0.0.1:4524:8080", "-p", "127.0.0.1:4525:5678"],
  "containerEnv": { "DATA_DIR": "/tmp/notes-data" },
  "remoteUser": "app",
  "postCreateCommand": "python tools/build_index.py && python -m unittest discover -s tests",
  "customizations": { "vscode": { "extensions": ["ms-python.python"] } }
}
```

Each key is a docker option in disguise. **`build`** is `docker build --target dev`. **`workspaceMount`** and **`workspaceFolder`** are `-v` and `-w`: your folder appears at `/workspaces/devloop`. **`runArgs`** are passed to `docker run` as they are, so the label and the `127.0.0.1` port publishing from Lesson 11.2 go here. **`containerEnv`** is `-e`. **`remoteUser`** is the user the editor's terminal and tools run as: the non-root `app` (UID 10001) from Lesson 7.2, not root. The `dev` stage of the practice Dockerfile gives `app` a home folder, `/home/app`, because an editor's helper program normally installs itself in the user's home (as the documentation describes it; no editor was tried for this course). **`postCreateCommand`** runs once inside the container after it is created: install steps and a first test run. **`customizations`** are settings for one editor, here the Python extension.

By default the tool replaces the image's start command with one that just keeps the container alive, so the container waits for you instead of running the service. You start the service yourself from the editor's terminal, with the debugger on if you want it.

**What it costs.** The first open builds an image. Your files are shared between your computer and a Linux virtual machine, which is slower than native disk on Docker Desktop for folders with many small files. On Linux, a container user's numeric ID may not match yours, so files it writes can be owned by the wrong person; the specification has `updateRemoteUserUID`, on by default on Linux, for that. These keys were read in the specification at containers.dev in December 2026; no editor or command-line tool was run for the course. Section 3 runs the same steps by hand.

## 2 · Why it matters

- **Day one in minutes.** Open the folder, wait for the build, start working. No setup document that is out of date.
- **One definition, many people.** The file lives in Git beside the code. A change to the toolchain is a change to the repository, reviewed like any other.
- **Same environment as the tests.** The dev container builds the same `dev` stage that Compose uses, so "works in my editor" and "works in the container" are the same statement.
- **A new thing to maintain.** It is one more file that can go stale, and one more image to build. Lesson 11.5 asks when that is worth it.

## 3 · Try it

About twenty minutes. This continues in `~/docker-practice/devloop`. You need no editor and no extra tool: you write the file, check it, and then do by hand what a tool would do with it. If you have an editor with Dev Containers support, you can open the folder in a container afterwards; this course does not require it. The ports are 4524 (the service) and 4525 (the debugger), both on 127.0.0.1.

1. Create the folder and the file, with the JSON from section 1 (you can leave out `customizations` if you do not use that editor), then check that it is valid JSON:

```bash
mkdir -p .devcontainer
python3 -m json.tool .devcontainer/devcontainer.json > /dev/null && echo "valid JSON"
```

2. Do what `build` and `runArgs` say. Build the `dev` stage and start a container from it that just waits, with your folder mounted at the workspace path:

```bash
docker build -q --target dev --label course=docker -t dk-m11-devc:dev .
docker run -d --label course=docker --name dk-m11-devc -u app -v "$PWD":/workspaces/devloop -w /workspaces/devloop -e DATA_DIR=/tmp/notes-data -p 127.0.0.1:4524:8080 -p 127.0.0.1:4525:5678 dk-m11-devc:dev sleep infinity
```

3. Run the `postCreateCommand` inside it, and look at who you are:

```bash
docker exec dk-m11-devc sh -c 'python tools/build_index.py && python -m unittest discover -s tests' > devc-test.txt 2>&1
docker exec dk-m11-devc id -u > devc-user.txt
tail -4 devc-test.txt
```

4. Start the service from the workspace with the debugger on, and ask it for `/health` from your computer:

```bash
docker exec -d dk-m11-devc python -m debugpy --listen 0.0.0.0:5678 app/server.py
python3 stopwatch.py wait up http://127.0.0.1:4524/health status ok
curl -s http://127.0.0.1:4524/health > devc-health.txt
docker port dk-m11-devc > devc-ports.txt
cat devc-ports.txt
```

5. Prove the folder is shared: edit on your computer, read inside the container.

```bash
perl -pi -e 's/BUILD = "1"/BUILD = "4"/' app/server.py
docker exec dk-m11-devc grep -n '^BUILD' app/server.py > devc-edit.txt
cat devc-edit.txt
```

6. Remove the container and the image:

```bash
docker rm -f dk-m11-devc
docker image rm dk-m11-devc:dev
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 11.4`. It reads your `devcontainer.json` and the five files you saved: it checks the file's keys, the published ports, the user, the test run and the shared folder. Use the Check it card after this one too.

**What you should see:** (1) `valid JSON`. (2) The build prints an image ID; `docker run` prints a container ID. (3) `devc-test.txt` ends with `Ran 4 tests in 0.5s` and `OK`; the index step printed `indexed 20000 notes, 48 words in 5.4 s` first, about 5 seconds, and it wrote `index/` into your folder on your computer. `devc-user.txt` shows `10001`. (4) `devc-health.txt` shows `{"status": "ok", "build": "1"}`, and `devc-ports.txt` shows `5678/tcp -> 127.0.0.1:4525` and `8080/tcp -> 127.0.0.1:4524`, nothing on `0.0.0.0`. (5) `devc-edit.txt` shows `22:BUILD = "4"`. Your edit is visible inside at once. (6) Both removals print their names or IDs.

## 4 · At work

Read what your team has and change nothing.

- Is there a `.devcontainer/` folder in your service's repository? If so, read it key by key against the list in section 1.
- Does your `compose.yaml` define the development environment already? A dev container can use a Compose file instead of a Dockerfile (`dockerComposeFile` and `service` keys), which suits services with a database. That form is documented in the specification; it was not tried for this course.
- Ask a teammate who joined recently: how long from clone to a passing test run?

Adding `.devcontainer/` to a shared repository, or turning it on for everyone, is a team decision: agree first.

Questions to bring to the team:

- What does a new person install today before they can run the tests?
- Who owns the dev container file and keeps its image current?

## 5 · Check yourself

1. What are the two things that make a dev container more than a container? **Your source folder is mounted into it, and your editor attaches and runs its tools inside.**
2. Which `devcontainer.json` keys become `-v` and `-w`? **`workspaceMount` and `workspaceFolder`.**
3. Where does the debug port's `127.0.0.1` go in the file? **In `runArgs`, as part of `-p 127.0.0.1:4525:5678`, because those arguments go to `docker run` unchanged.**
4. Why set `remoteUser` to `app`? **So the editor's terminal and tools run as the non-root user, not as root.**
5. What does a dev container cost? **An image build, slower shared files on Docker Desktop, and one more file to keep current.**

## 6 · Container note

In section 11 of your service container record, write whether your service has a dev container file, which image or Compose service it uses, and who maintains it. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Development Containers specification and `devcontainer.json` reference, containers.dev (read December 2026). The Dev Containers command-line tool and an editor were not tried for this lesson.
- Visual Studio Code documentation: "Developing inside a Container".
- roadmap.sh, "Docker": topic name "Developer Experience" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

A new cook starts at a restaurant. In one kitchen, they bring their own knives, and spend a week finding out which pans the head chef expects. In another kitchen, a station is ready: the right knives, the right pans, the recipe open on the counter. A dev container is the second kitchen.

It is an ordinary container, built from an image your team defines, with two additions. Your source folder is mounted into it, so the files you edit on your computer are the files it sees. And your editor attaches to it, so the terminal, the language tools and the debugger all run inside the container.

The recipe is one small file in your repository, the dev container file. Read it key by key and each one is a docker option in disguise. Build is a docker build with a target. Workspace mount and workspace folder are the volume and the working directory. Run args go straight to docker run, so our label and our ports live there, open to this computer only. Remote user is the non-root user the editor works as. And post create command runs once, after the container is created: build the index, run the tests.

You do not need an editor to try the idea. For this course no editor was tested: we did the same steps by hand. We built the dev stage, started a container with our folder mounted, ran the post create command, and started the service with the debugger on. The tests passed. The ports were open to this computer only. And when we edited a file on the Mac, the container saw the change at once.

It has costs. The first open builds an image. On Docker Desktop, shared files are slower than native disk, most of all in folders with many small files. And it is one more file to keep current.

Your turn: ask a teammate who joined recently how long it took from clone to a passing test. That is the number a dev container tries to shrink. If it is already small, you may not need one.

</details>
