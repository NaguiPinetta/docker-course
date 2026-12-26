# Lesson 11.2 · Debuggers in a container

**Covers:** why a debugger needs a network door into the container; how a Python debugger (`debugpy`) listens and an editor attaches; the path mapping between your files and the container's; publishing the debug port on `127.0.0.1` only; keeping the debugger out of the image you ship. **Does not cover:** watch and restarts (Lesson [11.1](11-1-hot-reloading-with-compose-watch.md)), reading logs and `docker exec` (Lesson [3.4](../m03-running-containers/3-4-logs-exec-and-attach.md)), debuggers for other languages in detail (the idea is the same), or hardening a running container (Module 13).

## 1 · The idea

A debugger is like a doctor who can pause a patient mid-sentence, look inside, and let them carry on. For that, the doctor needs a door into the patient's room. A program inside a container is in a closed room, and the debugger on your computer is outside.

The usual design has two halves. A small **debug server** runs *inside* the container, beside your program. It listens on a TCP port. Your editor is the **client**: it connects to that port and talks the **Debug Adapter Protocol**, a standard language for "set a breakpoint here", "show me the variables", "continue". For Python the server is `debugpy`; Node, Java and Go have their own, and the shape is the same.

```
python -m debugpy --listen 0.0.0.0:5678 app/server.py
```

This starts `app/server.py` as usual and also opens port 5678. Two details matter.

**Two addresses, two meanings.** Inside the container `0.0.0.0` means "any address of this container". It has to be that, or the published port cannot reach it. Then you decide who can reach the container's port from outside: `127.0.0.1:4521:5678` means "this computer only"; `4521:5678` means every network interface your computer has (Lesson [9.1](../m09-networking/9-1-bridge-networks-and-publishing-ports.md)). The debug port has **no password**. Whoever connects can run any code inside your container, with its files and its environment. On a laptop on office or café Wi-Fi, that is the difference between safe and not. Always put `127.0.0.1` in front.

**Path mapping.** The container sees your code at `/srv/app/server.py`; your editor has it at `~/docker-practice/devloop/app/server.py`. A breakpoint set on one file must find the other. Your editor's launch settings carry a mapping: local folder `app` to remote folder `/srv/app`. A wrong mapping is the most common reason for "my breakpoint is grey and never stops".

**Keep the debugger out of the image you ship.** The debug server is extra code with a door in it. The practice Dockerfile installs `debugpy` only in its `dev` stage (Lesson [6.5](../m06-building-images/6-5-multi-stage-builds.md)); the `runtime` stage, which `docker build .` ends with, does not have it. The override file picks the `dev` stage; the base `compose.yaml` and your CI do not.

**Restarts drop the session.** With `sync+restart` (Lesson 11.1) a code change restarts the container, so the debug server restarts and your editor must attach again. Most editors can re-attach with one click.

## 2 · Why it matters

- **Breakpoints beat print statements** when you need to see the whole state at once: who called this, what is in each variable.
- **An open debug port is a remote shell** for anyone who can reach it. This is the one development setting that can hurt other people's machines on a shared network.
- **The same image as production, plus one stage.** Debugging in a container finds the bug in the environment that has it (the Linux libraries, the data folder, the user ID), not on a Mac that is different.

## 3 · Try it

About twenty minutes. This continues in `~/docker-practice/devloop` from Lesson 11.1, so your override file already has its `develop` block. If the folder does not exist yet, run `bash ~/docker-course/practice/m11-devloop.sh` first. You do not need an editor: a small script plays the editor's part. Everything is published on 127.0.0.1 only.

1. Add the debugger to the `api` service in `compose.override.yaml`. These lines go under `api:`, at the same level as `build:`:

```yaml
    command: ["python", "-m", "debugpy", "--listen", "0.0.0.0:5678", "app/server.py"]
    ports:
      - "127.0.0.1:4521:5678"
```

   Then save what Compose understood and start the service:

```bash
docker compose config --format json > config.json
docker compose up -d --build
```

2. Ask Compose where the debug port landed on your computer:

```bash
docker compose port api 5678 > debug-port.txt
cat debug-port.txt
```

3. Attach the stand-in editor. It connects to port 4521, sets a breakpoint on the line of `app/server.py` that answers `/health`, makes the service answer `/health`, and reports where it stopped:

```bash
python3 dap_break.py 4521 4520 | tee dap.txt
```

4. Look at the mistake without making it. Change the port line to `"4521:5678"` (no address), and ask Compose to print the result. Do not start it:

```bash
docker compose config | grep -B3 -A2 'published: "4521"' > all-interfaces.txt
cat all-interfaces.txt
```

   Put `127.0.0.1:` back in front of `4521`.

5. Check that the image you ship has no debugger. `-f compose.yaml` skips the override file:

```bash
docker compose -f compose.yaml run --rm --quiet-build --no-deps api python -c "import debugpy" > runtime-no-debugpy.txt 2>&1
tail -2 runtime-no-debugpy.txt
```

6. Remove what you started. The `--profile test` includes the test image, and the last line removes the `runtime` image that step 5 built from `compose.yaml` alone:

```bash
docker compose --profile test down -v --rmi all
docker image rm dk-m11-devloop-api:latest
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 11.2`. It reads `config.json` and the four text files and checks the command, the port address, the breakpoint and the missing debugger in the runtime image. Use the Check it card after this one too.

**What you should see:** (1) Compose builds the `dev` stage (about 301 MB, against 258 MB for the `runtime` stage; `debugpy` is a download of about 3 MB, so the first build needs the network) and starts the container. (2) `debug-port.txt` contains `127.0.0.1:4521`. (3) `dap.txt` has two lines: `stopped: breakpoint at /srv/app/server.py:56 in do_GET()` (your line number may differ) and a line starting `local variable url = ParseResult(scheme='', netloc='', path='/health'`. That is a real breakpoint in the running container, with its path as the container sees it. (4) The `ports` entry for 4521 has no `host_ip:` line. That is what "every interface" looks like. (5) The last line of `runtime-no-debugpy.txt` is `ModuleNotFoundError: No module named 'debugpy'`. (6) Compose removes the container, volume, network and the `dev` image; the last command prints the name of the `runtime` image it removes. The no-address version was not started on this Mac; that it opens the port to the network comes from the Docker documentation on publishing ports (read December 2026).

## 4 · At work

Read your Compose files and Dockerfile. Nothing changes.

- Find every published port. For each one, is `127.0.0.1` in front? Pay most attention to debug and admin ports.
- Find where the debugger is installed. If it is in the main `requirements.txt` or the final stage, a copy of it ships to production.
- Look at your editor's launch settings: is there a path mapping from your folder to the folder in the container?

To open a debug port on a shared machine, a cloud workspace or a remote server, ask the person who runs it first: the safe choice there is an SSH tunnel or the editor's own remote feature, not a published port.

Questions to bring to the team:

- Do we debug in the container today, or only on the host? What do we miss by not debugging where the bug lives?
- Where is the debugger installed, and who checks that it is not in the shipped image?

## 5 · Check yourself

1. Why does the debugger listen on `0.0.0.0` inside the container? **A published port can only reach an address the container listens on; `0.0.0.0` means any of its addresses.**
2. What does `127.0.0.1:4521:5678` do that `4521:5678` does not? **It publishes the port on this computer only, not on every network interface.**
3. Why is an open debug port dangerous? **It has no password; anyone who connects can run code inside the container.**
4. What does path mapping do? **It tells the editor which folder in the container matches which folder on your computer, so breakpoints find their file.**
5. Where is the debugger installed in the practice Dockerfile? **Only in the `dev` stage, so the `runtime` image has none.**

## 6 · Container note

In section 11 of your service container record, write how your team debugs the service in a container (which tool, which port, bound to `127.0.0.1` or not), and in which image or stage the debugger lives. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- debugpy documentation and the Debug Adapter Protocol specification (microsoft.github.io/debug-adapter-protocol).
- Docker documentation: "Publishing and exposing ports", on binding to a host address.
- debugpy 1.8.23 was the version installed in this lesson's run (December 2026). Editor launch settings are not run in this course; the stand-in script speaks the same protocol.
- roadmap.sh, "Docker": topic name "Developer Experience" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

A debugger is like a doctor who can pause a patient mid-sentence, look inside, and let them carry on. But for that, the doctor needs a door into the room. A program in a container is in a closed room.

The usual design has two halves. A small debug server runs inside the container, next to your program, and listens on a port. Your editor is the client. It connects to that port and speaks a standard language: set a breakpoint here, show me the variables, carry on. For Python the server is called debugpy.

Two addresses matter. Inside the container, the server listens on any address, written as four zeros. It has to, or the published port cannot reach it. Then you choose who can reach the port from outside. Put the loopback address in front of the port, and it means this computer only. Leave it off, and every network your computer is on can reach it.

And the debug port has no password. Whoever connects can run any code inside your container. On café Wi-Fi, that is a real risk. Always put that address in front.

The second thing is the path. Your editor sees the code in your folder. The container sees it in a folder of its own. The editor needs a mapping between the two, or your breakpoint stays grey and the program never stops there.

In our run, a small script played the editor. It attached to the port, set a breakpoint on the health line, made one request, and it reported: stopped at a breakpoint, with the file and line as the container sees them. A real breakpoint, in a running container.

Last, keep the debugger out of the image you ship. We install it only in the dev stage. In the runtime image, importing it fails, which is exactly what we want. One small thing to expect: when a code change restarts the container, the debug session drops, and your editor has to attach again.

Your turn: look at every published port in your Compose files. Is the loopback address in front of the debug and admin ports? If not, fix that before anything else.

</details>
