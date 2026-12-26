# Lesson 13.1 · Least privilege: capabilities and no-new-privileges

**Covers:** what a Linux capability is and why "root" is really a bundle of them; the 14 capabilities Docker gives a container by default; dropping all of them with `--cap-drop ALL` (`cap_drop` in Compose) and adding back only what a measured failure asks for; what a setuid program is and what `no-new-privileges` stops; why `--privileged` and `--cap-add ALL` undo all of it. **Does not cover:** running as a non-root user (Lesson [7.2](../m07-image-size-and-security/7-2-running-as-a-non-root-user.md)), how the kernel isolates containers (Lesson [2.2](../m02-under-the-hood/2-2-namespaces-what-a-container-can-see.md)), a read-only root filesystem (Lesson [13.2](13-2-read-only-root-filesystem.md)), or secrets (Lesson [13.4](13-4-secrets-at-runtime.md)).

## 1 · The idea

Think of a building with one master key that opens every door. A cleaner only needs the supply room. A better building has many small keys, one per door, and hands out only the ones a job needs.

Linux used to work like the master key: **root** (user ID 0) could do anything. Today the kernel splits that power into about forty small keys called **capabilities**. One lets a process change the owner of a file (`CHOWN`), one lets it use raw network packets (`NET_RAW`), one lets it load kernel modules (`SYS_MODULE`), and so on. Without the key, the kernel says "Operation not permitted", even to root.

**Docker starts every container with 14 of the keys**, a trimmed set. You can count them from inside. The practice folder has a small script, `tools/caps.py`, that prints the process's capabilities:

```
uid=0 euid=0 CapEff=00000000a80425fb (14 capabilities) CapBnd=00000000a80425fb (14 capabilities) NoNewPrivs=0
```

`CapEff` is what the process can use now; `CapBnd` is the **bounding set**, the most it could ever have (hexadecimal bit masks; the script counts the bits). `NET_RAW` lets a process forge network packets; `SETUID` and `SETGID` let it become another user. A notes service needs none of them.

**Drop them all, then add back one at a time.** The option `--cap-drop ALL` (in Compose, `cap_drop: [ALL]`) removes every capability from the bounding set. Then you run the service and read what fails. If a step fails with "Operation not permitted", add back the one capability that step needs with `--cap-add` (`cap_add`). This is **least privilege**: each process gets the smallest set of powers that lets it do its job.

**A user who is not root already has no effective capabilities**, as the second line of the Try it shows, but its bounding set still holds the 14. That matters because of **setuid** programs: a setuid file runs with the rights of its owner, whoever starts it (`su` and `passwd` are examples). If the owner is root, the program gets root's power and the bounding set's capabilities. An attacker who finds a setuid-root file in the image can climb back up.

Two settings close this door. `--cap-drop ALL` empties the bounding set, so even a setuid-root program gets no capabilities. And `--security-opt no-new-privileges` (Compose: `security_opt: ["no-new-privileges:true"]`) sets a kernel flag: the process and its children can never gain rights through a setuid file. Use both: they are cheap, and they cover each other.

**Two options to avoid.** `--privileged` gives the container almost every capability, access to the host's devices and no default restrictions. `--cap-add ALL` gives back every capability. Either one undoes everything above. `--cap-add SYS_ADMIN` is nearly the same, and so is mounting the Docker socket (`/var/run/docker.sock`) into a container, because whoever controls the socket controls the host. If a tool "only works with `--privileged`", find the one capability it needs.

## 2 · Why it matters

- **A bug does less harm.** Most break-ins start with a flaw in the service. With no capabilities, the attacker is stuck in a small room.
- **It costs almost nothing.** The two settings are one line each, and the practice service runs the same with them.
- **It finds hidden needs.** A container that needs `SYS_ADMIN` or `--privileged` is a finding for the team, not a detail.

## 3 · Try it

About twenty minutes. Nothing is downloaded; port 4540 is on this computer only.

1. Get the starting point, copy the fake database settings, and build the image:

```bash
bash ~/docker-course/practice/m13-harden.sh
cd ~/docker-practice/harden
cp db.env.example db.env
docker build --label course=docker -t dockercourse/notes-api:harden .
```

2. Count the capabilities of root and of the service's own user:

```bash
docker run --rm --label course=docker --user 0 dockercourse/notes-api:harden python tools/caps.py | tee out/1-caps-root.txt
docker run --rm --label course=docker dockercourse/notes-api:harden python tools/caps.py | tee out/1-caps-user.txt
```

3. Drop them all and try something root needs a capability for: changing the owner of `/data`. Then add back just that one:

```bash
docker run --rm --label course=docker --user 0 --cap-drop ALL dockercourse/notes-api:harden python tools/caps.py | tee out/1-caps-none.txt
docker run --rm --label course=docker --user 0 --cap-drop ALL dockercourse/notes-api:harden chown 1234 /data 2>&1 | tee out/1-chown-denied.txt
docker run --rm --label course=docker --user 0 --cap-drop ALL --cap-add CHOWN dockercourse/notes-api:harden sh -c 'chown 1234 /data && echo chown worked' | tee out/1-chown-added.txt
```

4. Start the service as root with every capability dropped, then as its own user with every capability dropped, and ask each for its health:

```bash
docker run -d --name dk-m13-root --label course=docker --user 0 --cap-drop ALL -p 127.0.0.1:4540:8080 dockercourse/notes-api:harden
sleep 2
curl -s http://127.0.0.1:4540/health | tee out/1-root-health.txt
docker rm -f dk-m13-root
docker run -d --name dk-m13-user --label course=docker --user 10001 --cap-drop ALL -p 127.0.0.1:4540:8080 dockercourse/notes-api:harden
sleep 2
curl -s http://127.0.0.1:4540/health | tee out/1-user-health.txt
docker rm -f dk-m13-user
```

5. Use the image's setuid-root program, `/opt/suid-python` (a copy of Python marked setuid, standing in for `su` or `passwd`). Run it as the service's user three ways:

```bash
docker run --rm --label course=docker --user 10001 dockercourse/notes-api:harden /opt/suid-python -c "import os; print('effective user', os.geteuid())" | tee out/1-suid-default.txt
docker run --rm --label course=docker --user 10001 --security-opt no-new-privileges dockercourse/notes-api:harden /opt/suid-python -c "import os; print('effective user', os.geteuid())" | tee out/1-suid-nnp.txt
docker run --rm --label course=docker --user 10001 --cap-drop ALL dockercourse/notes-api:harden /opt/suid-python tools/caps.py | tee out/1-suid-dropped.txt
```

6. Put both settings in `compose.yaml`. Under `api:`, after the `image:` line, add:

```yaml
    user: "10001:10001"
    cap_drop:
      - ALL
    security_opt:
      - no-new-privileges:true
```

Start only the api, then read back what Docker applied:

```bash
docker compose up -d --build --wait api
docker compose config > out/1-config.txt
curl -s http://127.0.0.1:4540/health | tee out/1-health.txt
docker inspect --format '{{.HostConfig.CapDrop}} {{.HostConfig.SecurityOpt}}' dk-m13-harden-api-1 | tee out/1-inspect.txt
docker compose exec api python tools/caps.py | tee out/1-caps-compose.txt
docker compose down
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 13.1`. It reads the files in `out/` and checks the counts, the error messages, the setuid result, the Compose settings and what Docker applied to the running container. Use the Check it card after this one for the `docker run` command.

**What you should see:** (2) Root: `CapEff=00000000a80425fb (14 capabilities)`. The service's user: `CapEff=0000000000000000 (0 capabilities)` but `CapBnd=00000000a80425fb (14 capabilities)`. (3) With `--cap-drop ALL`: `CapEff` and `CapBnd` both zero. `chown: changing ownership of '/data': Operation not permitted`. With `--cap-add CHOWN`: `chown worked`. (4) As root with nothing: `{"status": "error", "detail": "unable to open database file"}`. Root without `DAC_OVERRIDE` cannot write into a folder owned by user 10001; as the owner it answers `{"status": "ok"}`. (5) Default: `effective user 0`: the setuid file turned a normal user into root. With `no-new-privileges`: `effective user 10001`. With `--cap-drop ALL`: `uid=10001 euid=0` with zero capabilities everywhere: root in name only. (6) Docker prints `Healthy`, then `{"status": "ok"}`; `[ALL] [no-new-privileges:true]`; and `uid=10001 euid=10001 CapEff=0000000000000000 (0 capabilities) CapBnd=0000000000000000 (0 capabilities) NoNewPrivs=1`. I measured these on Docker Desktop 29.8.2, Apple silicon; the numbers are the same on any Docker with the default set.

## 4 · At work

Reading these changes nothing.

- Search your repository for `privileged`, `cap_add`, `--cap-add`, `SYS_ADMIN` and `network_mode: host`. Each hit is a question: was it measured?
- `docker inspect --format '{{.HostConfig.Privileged}} {{.HostConfig.CapAdd}} {{.HostConfig.CapDrop}}' <name>` shows what a running container has.
- Look for setuid files in your image: `docker run --rm --user 0 yourimage find / -xdev -perm -4000 2>/dev/null`. Each line is a program an attacker could use.

Changing a shared Compose file or a deployed service is something to agree with your team first.

Questions to bring to the team:

- Which of our services run with `privileged: true` or `cap_add`, and who measured that they need it?
- Do we want `cap_drop: [ALL]` and `no-new-privileges` in every Compose file, with exceptions written down?

## 5 · Check yourself

1. What is a capability? **One small piece of root's power, such as changing a file's owner; the kernel checks for it before it allows the action.**
2. How many capabilities does Docker give a container by default? **Fourteen.**
3. A service fails after `--cap-drop ALL` with "Operation not permitted". What do you do? **Find the step that needs it and add back that single capability with `--cap-add`.**
4. What does `no-new-privileges` stop? **A process gaining rights through a setuid program or a file capability.**
5. Why are `--privileged` and `--cap-add ALL` not fixes? **They give back nearly every capability.**

## 6 · Container note

In section 13 of your service container record, write which capabilities your service needs after `cap_drop: [ALL]` (none, or the list and the failure that showed each), and whether `no-new-privileges` is on. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Linux manual page `capabilities(7)` and `execve(2)` (the `no_new_privs` flag), man7.org.
- Docker documentation: "Runtime privilege and Linux capabilities", in the `docker run` reference, and "Compose file reference: cap_add, cap_drop, security_opt" on docs.docker.com (read 2026-12-22).
- roadmap.sh, "Docker": topic list only.

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Picture a building with one master key. Whoever holds it opens every door. You would not hand it to a cleaner who only needs the supply room.

Linux used to work like that. Root could do anything. Today the kernel splits root's power into about forty small keys called capabilities. One changes the owner of a file. One uses raw network packets. One loads kernel modules. Without the key, even root hears operation not permitted.

Docker starts every container with fourteen of these keys. You can count them from inside: a little script in the image reads the process status and prints fourteen. That is a trimmed set, but a notes service needs none of them.

So drop them all. The run command has an option that drops every capability, and Compose has the same setting under the service. Then start the service and read what breaks. Say a step fails with operation not permitted. You add back the single capability that step needs, and no more. That is least privilege.

Here is something to watch. We start the service as root with every capability dropped, and it fails: root without the capability to override file permissions cannot write into a folder owned by someone else. Start it as the user who owns the folder and it works. Root was never the answer.

Now the second door. A setuid program runs with its owner's rights. If the owner is root, any user who starts it becomes root. We have a setuid copy of Python in the image, standing in for programs like su or passwd. Run it as a normal user and the effective user is root. Switch on the no new privileges setting and it stays the normal user. Drop all capabilities instead, and the user is root in name only, with nothing in its hands.

Use both settings together. They cost one line each, and they cover each other.

Two options to avoid: privileged mode, and adding back every capability. They hand the keys back. A close relative is the capability that administers the whole system, which is nearly the same thing. If a tool only works with privileged, do not accept that as an answer. Find the single capability or device it needs, or run that tool somewhere else. And never mount the Docker socket into a service, because whoever controls it controls the host. Write the reason for every capability you add back, so the next reader knows it was measured and not guessed.

Your turn: search your repository for privileged and for added capabilities, and ask who measured that each one is needed.

</details>
