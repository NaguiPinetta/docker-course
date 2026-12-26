# Lesson 2.3 · Control groups: what a container can use

**Covers:** what a control group (cgroup) is; how Docker turns `--memory` and `--cpus` into kernel limits; reading those limits from inside a container in `/sys/fs/cgroup`; what happens when a container goes past its memory limit (the kernel stops it, exit code 137, `OOMKilled`); what a CPU limit does instead (it slows the program down). **Does not cover:** what a container can see (Lesson [2.2](2-2-namespaces-what-a-container-can-see.md)), choosing limits for your service and the other limit options (Lesson [3.6](../m03-running-containers/3-6-resource-limits.md)), or restart policies that start a stopped container again (Lesson [3.5](../m03-running-containers/3-5-lifecycle-and-restart-policies.md)).

## 1 · The idea

Back in the open-plan office, partitions decide what each desk can see. They do nothing about how much each desk uses. One person running a space heater all day can still trip the fuse for the whole floor. For that you need a different tool: a meter and a breaker on each desk's power line.

Linux has that tool. A **control group**, or **cgroup**, is a group of processes whose use of memory, CPU time and other resources the kernel counts and can limit. Every container Docker starts gets its own cgroup. Without options it is only counted, not limited: a container may use all the memory and CPU of the machine.

**Docker's flags become kernel settings.** When you add `--memory 64m` to `docker run`, Docker writes the number 67108864 (64 times 1024 times 1024 bytes) into the container's cgroup. The container can read its own cgroup as plain files under `/sys/fs/cgroup`:

```
memory.max   67108864        set by --memory 64m; "max" means no limit
cpu.max      50000 100000    set by --cpus 0.5: 50 ms of CPU time in every 100 ms
```

These file names belong to **cgroup v2**, the version current Linux distributions and Docker Desktop use. Older servers with cgroup v1 keep the same limits under other file names.

**Memory has a hard edge.** Memory cannot be handed out more slowly; a program either gets it or does not. When the processes in a container need more than the limit allows, the kernel's out-of-memory killer stops the one using the most memory, which is usually the main program. The container exits with code **137** (128 plus 9, the number of the kill signal), and `docker inspect` reports `OOMKilled: true`. The program gets no warning and often logs nothing.

**CPU is stretched, not cut.** A CPU limit never kills anything. A program that wants more CPU than allowed is simply paused for part of each period, so the same work takes longer. A single-threaded job that needs two seconds of CPU takes about four with `--cpus 0.5`.

**Some programs do not read the cgroup.** `/proc/meminfo` and `nproc` still report the whole machine inside a limited container. A runtime that sizes its memory or worker count from those numbers can plan for gigabytes it will never get. Many current runtimes do read the cgroup limits; check yours rather than assume.

On Docker Desktop, the cgroups live in its Linux virtual machine, and "the whole machine" means that virtual machine. Its total memory and CPU count are set in Docker Desktop's Settings, under Resources.

## 2 · Why it matters

- **One greedy container can starve the rest.** Without a limit, a memory leak in one service can push the whole host into trouble and take its neighbours down with it.
- **Exit code 137 is a clue.** A service that "just disappears" with no error in its log is often an out-of-memory kill. `docker inspect` tells you in one line.
- **Slow is sometimes a limit, not a bug.** A CPU-limited container under load gets slower, not louder. Knowing the limit exists saves hours of profiling the wrong thing.

## 3 · Try it

About fifteen minutes. Everything runs from the image you already have; each container is removed when it ends, except the one you inspect in step 4.

1. Go to your practice folder (made in Lesson 2.1) and look at the memory limit of a container started without one:

```bash
cd ~/docker-practice/hood
docker run --rm --label course=docker python:3.15-slim-trixie cat /sys/fs/cgroup/memory.max
```

2. Start one with a 64 MB limit and save what it reads:

```bash
docker run --rm --label course=docker --memory 64m python:3.15-slim-trixie cat /sys/fs/cgroup/memory.max | tee memory-max.txt
```

3. Ask the same limited container how much memory the machine has:

```bash
docker run --rm --label course=docker --memory 64m python:3.15-slim-trixie grep MemTotal /proc/meminfo
```

4. Use some memory under the limit, then far past it. The second container has a name and no `--rm`, so you can inspect it after it stops:

```bash
docker run --rm --label course=docker --memory 64m python:3.15-slim-trixie python -c "data = b'x' * 30_000_000; print('allocated', len(data))"
docker run --label course=docker --name m02-oom --memory 64m python:3.15-slim-trixie python -c "data = b'x' * 300_000_000; print('allocated', len(data))"
echo $?
docker inspect --format '{{.State.OOMKilled}} {{.State.ExitCode}}' m02-oom | tee oom.txt
docker rm m02-oom
```

5. Read a CPU limit, then time the same work without and with half a CPU:

```bash
docker run --rm --label course=docker --cpus 0.5 python:3.15-slim-trixie cat /sys/fs/cgroup/cpu.max
docker run --rm --label course=docker python:3.15-slim-trixie python -c "import time; t = time.time(); sum(i * i for i in range(10_000_000)); print('took', round(time.time() - t, 1), 's')"
docker run --rm --label course=docker --cpus 0.5 python:3.15-slim-trixie python -c "import time; t = time.time(); sum(i * i for i in range(10_000_000)); print('took', round(time.time() - t, 1), 's')"
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 2.3`. It reads `memory-max.txt` and `oom.txt`, and starts one short container with `--memory 64m` to confirm your Docker sets the limit the same way.

**What you should see:** (1) `max`: no limit. (2) `67108864`, which is 64 MB in bytes. (3) `MemTotal: 8121556 kB` here, about 8 GB: the whole Linux machine, not the 64 MB limit (your number differs). (4) `allocated 30000000` for the first run. The second prints nothing at all, `echo $?` prints `137`, and `docker inspect` prints `true 137`; the last line is the name `m02-oom`. (5) `50000 100000`, then `took 0.4 s` without a limit and `took 0.8 s` with half a CPU on this machine; your times differ, but the second is about twice the first.

## 4 · At work

Find out what limits your service runs with today. These commands only read.

- For a running container of your service: `docker inspect --format '{{.HostConfig.Memory}} {{.HostConfig.NanoCpus}}' <name>`. Zero means no limit.
- Look for `OOMKilled` and exit code 137 in past incidents: `docker inspect --format '{{.State.OOMKilled}} {{.State.ExitCode}}' <name>` on a container that stopped unexpectedly.
- If the service runs on a platform (Kubernetes, a cloud container service), its limits live in the deployment settings, not in a `docker run` command. Ask who owns them.

Questions to bring to the team:

- What memory and CPU limits does the service run with in production, and who chose them?
- Has the service ever stopped with exit code 137? What did it do just before?

## 5 · Check yourself

1. What is a control group? **A group of processes whose use of memory, CPU and other resources the kernel counts and can limit.**
2. Where can a container read its own memory limit? **In /sys/fs/cgroup/memory.max (cgroup v2); "max" means no limit.**
3. A container stops with exit code 137 and nothing in its log. What is a likely cause? **It went past its memory limit and the kernel's out-of-memory killer stopped it; docker inspect shows OOMKilled true.**
4. What happens when a container wants more CPU than `--cpus` allows? **It is paused for part of each period, so it runs slower; it is not stopped.**
5. Why can `/proc/meminfo` mislead a program inside a limited container? **It shows the whole machine's memory, not the container's cgroup limit.**

## 6 · Container note

In section 2 of your service container record, write the memory and CPU limits your service runs with today (or "none"), and whether it has ever been stopped for using too much memory. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Linux kernel documentation: "Control Group v2" (the `memory.max` and `cpu.max` interface files).
- Docker documentation: "Resource constraints", in the Engine containers section.
- Docker documentation: `docker container inspect`, the `State.OOMKilled` field.
- roadmap.sh, "Docker": topic name "cgroups" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Back to the office with the partitions. Partitions decide what each desk can see. They do nothing about how much power each desk uses. One space heater can still trip the fuse for the whole floor. For that you need a meter and a breaker on every desk.

Linux has that too. It is called a control group, or cgroup: a group of processes whose memory and CPU use the kernel counts, and can limit. Every container gets one. Without options, it only counts. The container may use the whole machine.

When you start a container with a memory limit of sixty-four megabytes, Docker writes that number into the container's control group. The container can read it from the inside, as a plain file. Without a limit, the file just says "max". With the limit, it holds the number: sixty-four megabytes, written in bytes.

But look at this. We ask the same limited container how much memory the machine has, and it says about eight gigabytes. That is the whole Linux machine. A program that trusts that number may plan for memory it will never get.

Now let's break it on purpose. A small Python program asks for thirty megabytes. Fine. Another asks for three hundred. It prints nothing. It just stops, with exit code one hundred thirty-seven. When we inspect the container, Docker says it was killed for running out of memory. The kernel stopped it, with no warning and no line in the log.

CPU works differently. We give a container half a CPU and time the same sum with and without the limit. Without it, zero point four seconds. With it, zero point eight. Nothing is killed. The program is paused for part of the time, so the work takes twice as long.

So: memory has a hard edge, and crossing it ends the container. CPU stretches the work out. And if your service ever vanishes with exit code one hundred thirty-seven, now you know where to look first.

On Docker Desktop all of this happens inside its Linux virtual machine, whose size you set under Resources in the settings.

Your turn: find out what limits your service runs with today, and whether it has ever been stopped for using too much memory.

</details>
