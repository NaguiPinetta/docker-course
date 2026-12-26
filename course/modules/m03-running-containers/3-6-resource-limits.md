# Lesson 3.6 · Resource limits

**Covers:** choosing limits for a service: measuring what it uses with `docker stats`, then setting `--memory`, `--cpus` and `--pids-limit` with room to spare; what happens at each limit; `--memory-swap`; changing limits on a running container with `docker update`; writing the limits into the run command. **Does not cover:** how the kernel enforces limits with control groups (Lesson [2.3](../m02-under-the-hood/2-3-control-groups-what-a-container-can-use.md)), limits in Compose (Lesson [10.1](../m10-docker-compose/10-1-the-compose-file.md)), or the resources Docker Desktop's own Linux machine gets (Lesson [0.4](../m00-orientation-and-setup/0-4-installing-docker-desktop.md)).

## 1 · The idea

Think of a shared flat. Without house rules, one person's laundry can fill every rack and one long shower can empty the hot water tank. Good rules are not tight: they leave each person what they really use, plus some room, and stop one bad day from ruining everyone else's.

Lesson 2.3 showed the mechanism: Docker asks the Linux kernel to hold a container to a limit. This lesson is about the house rules: which limits to set for a service, and how big.

**Without limits, one container can take everything.** By default a container may use all the memory and CPU of the machine Docker runs on. On a Mac that is Docker Desktop's Linux machine; `docker stats` on the writer's Mac showed a limit of `7.745GiB`, the whole of it. A leak or a busy loop in one container then slows down, or starves, every other container and Docker itself.

**Three limits cover most services.**

- `--memory 128m` is a hard ceiling. A container that needs more is stopped by the kernel: exit code 137 and `OOMKilled` true. Set it too low and the service dies at start or under load.
- `--cpus 0.5` allows half a CPU's worth of time. A busy container is slowed down, never stopped. Set it too low and requests get slow.
- `--pids-limit 64` caps the number of processes and threads. A runaway program that keeps starting threads fails to start the next one instead of filling the machine.

**Measure, then add room.** `docker stats --no-stream` shows each container's CPU, memory in use against its limit, and number of processes. Run the service the way it is really used (a load test, or a busy hour on a test machine), note the highest memory and CPU you see, and set the limit clearly above it: a common rule of thumb is about twice the peak for memory. notes-api used about 25 MiB idle and about 27 MiB after 600 requests on the writer's Mac, so 128 MB leaves plenty of room; 16 MB kills it at start.

**Memory and swap.** `--memory-swap` is the total of memory plus swap, the disk space used as slow extra memory. If you set only `--memory`, Docker allows the same amount again as swap. Setting `--memory-swap` equal to `--memory` turns swap off for the container, which makes its behaviour easier to predict.

**Change limits without a restart.** `docker update --cpus 1 notes-web` changes a running container's limits at once. For memory, Docker refuses a value above the current swap total, so change both together: `docker update --memory 256m --memory-swap 256m notes-web`. An update lasts as long as the container; to keep it, change the run command too.

## 2 · Why it matters

- **One service should not take down the rest.** Limits turn "the whole machine froze" into "one container restarted, and its log says why".
- **Limits are a forecast.** Writing down the memory and CPU a service needs makes it possible to plan machines and spot a leak when usage creeps up.
- **Wrong limits fail quietly.** A CPU limit that is too tight only makes requests slow, and too little memory shows up as random restarts with exit code 137.

## 3 · Try it

About twenty minutes, with the image, `run.sh` and `notes.env` from the earlier lessons of this module.

1. Start the service from `run.sh` and look at it without limits:

```bash
cd ~/docker-practice/run
bash run.sh
docker stats --no-stream notes-web
```

2. Give it some work, 300 searches and 300 new notes, and look again:

```bash
for i in $(seq 1 300); do curl -s -o /dev/null "http://127.0.0.1:4440/search?q=report"; curl -s -o /dev/null -X POST -d "{\"text\": \"note $i\"}" http://127.0.0.1:4440/notes; done
docker stats --no-stream --format 'table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.PIDs}}' notes-web
```

3. Start a second copy with far too little memory, wait about five seconds, and look at it:

```bash
docker run -d --name notes-tight --label course=docker --memory 16m --memory-swap 16m dockercourse/notes-api:run
docker inspect --format '{{.State.Status}} {{.State.OOMKilled}} {{.State.ExitCode}}' notes-tight
docker rm notes-tight
```

4. Watch a CPU limit at work on a busy loop, then raise it while it runs:

```bash
docker run -d --name notes-busy --label course=docker --cpus 0.5 dockercourse/notes-api:run python -c "while True: pass"
docker stats --no-stream --format 'table {{.Name}}\t{{.CPUPerc}}' notes-busy
docker update --cpus 1 notes-busy
docker stats --no-stream --format 'table {{.Name}}\t{{.CPUPerc}}' notes-busy
docker rm -f notes-busy
```

5. Watch a process limit stop a program that keeps starting threads:

```bash
docker run --rm --label course=docker --pids-limit 20 dockercourse/notes-api:run python -c "
import threading, time
n = 0
try:
    while True:
        threading.Thread(target=time.sleep, args=(5,), daemon=True).start(); n += 1
except RuntimeError as e:
    print('stopped after', n, 'threads:', e)
"
```

6. Open `run.sh` and add `--memory 128m --cpus 0.5 --pids-limit 64` before the image name. Start it again from the file:

```bash
docker rm -f notes-web
bash run.sh
docker stats --no-stream notes-web
```

7. Read the limits the kernel got, from inside the container:

```bash
docker exec notes-web cat /sys/fs/cgroup/memory.max /sys/fs/cgroup/cpu.max /sys/fs/cgroup/pids.max
```

8. Give the running service more memory and save its limits:

```bash
docker update --memory 256m --memory-swap 256m notes-web
docker inspect --format '{{.HostConfig.Memory}} {{.HostConfig.NanoCpus}} {{.HostConfig.PidsLimit}}' notes-web > limits.txt
cat limits.txt
```

9. Remove the container:

```bash
docker rm -f notes-web
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 3.6`. It reads the three limits in `run.sh` and the line in `limits.txt`, and starts your image with the same limits to ask for `/health`. The Check it card in this lesson checks a command you type.

**What you should see:** (1) An ID, then one row: about `0.02%` CPU, about `25MiB / 7.745GiB` (the second number is your Docker machine's memory), `1` process. (2) Memory a little higher, about `27MiB`, after 600 requests. (3) `exited true 137`: the kernel stopped it at start. (4) About `50%` CPU, then about `100%` after the update. (5) `stopped after 19 threads: can't start new thread`: the twentieth process was refused. (6) The memory column now reads about `25MiB / 128MiB`. (7) `134217728` (128 MB in bytes), `50000 100000` (half of each 100 ms period) and `64`. (8) `notes-web`, then `268435456 500000000 64`: 256 MB, half a CPU in billionths, 64 processes. (9) `notes-web`. Your numbers may differ slightly.

## 4 · At work

Measure before you limit. Reading changes nothing.

- On a test machine or your own computer, run your service under realistic use and watch `docker stats --no-stream <name>` a few times. Write down the highest memory, CPU and process count you see.
- On a machine where it already runs, `docker inspect --format '{{.HostConfig.Memory}} {{.HostConfig.NanoCpus}} {{.HostConfig.PidsLimit}}' <name>` shows its limits today; `0` means none.
- Suggest limits from your numbers, but agree with your team first before changing them where others depend on the service.

Questions to bring to the team:

- What memory and CPU does our service use at its busiest, and who has measured it?
- What should happen when it reaches its memory limit: restart quietly, or tell someone?

## 5 · Check yourself

1. What happens when a container reaches its `--memory` limit? **The kernel stops it: exit code 137 and `OOMKilled` true.**
2. What happens when it reaches its `--cpus` limit? **It is slowed down, never stopped.**
3. What does `--pids-limit` protect against? **A program that keeps starting processes or threads until the machine runs out.**
4. How do you choose a memory limit? **Measure the peak under realistic use with `docker stats` and set the limit clearly above it, often about twice.**
5. Docker refuses `docker update --memory 512m` on a container started with `--memory 128m`. Why? **The new limit was above the swap total; change `--memory-swap` at the same time.**

## 6 · Container note

In section 3 of your service container record, write the memory, CPU and process limits you would set for your service and the measurements they come from. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Resource constraints" in the Engine section of docs.docker.com.
- Docker documentation: `docker container run` (`--memory`, `--memory-swap`, `--cpus`, `--pids-limit`), `docker container stats` and `docker container update` references.
- Linux kernel documentation: Control Group v2, the `memory`, `cpu` and `pids` controllers.
- roadmap.sh, "Docker": topic name "Resource Limits" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

A shared flat needs house rules. Not tight ones. Rules that leave each person what they really use, plus room, and stop one bad day from ruining everyone's.

Without limits, a container may use all the memory and CPU of the machine Docker runs on. Here is the practice service in docker stats: twenty-five megabytes used, out of almost eight gigabytes. The whole machine is its limit. One leak, and every other container suffers.

Three limits cover most services. Memory is a hard ceiling: go over it and the kernel stops the container, exit code one hundred thirty-seven. The CPU limit is a speed limit: a busy container is slowed down, never stopped. And the process limit caps processes and threads, so a runaway program cannot fill the machine.

Watch each one. Sixteen megabytes of memory: the service is killed as it starts. A busy loop with half a CPU: fifty percent. Raise it to one CPU while it runs, with docker update: one hundred percent. A program that keeps starting threads, with a process limit of twenty: after nineteen threads, it cannot start another.

So how big should the limits be? Measure first. Run the service the way it is really used and watch docker stats. The practice service, after six hundred requests: about twenty-seven megabytes. Set the limit clearly above the peak; about twice is a common rule of thumb for memory. A hundred and twenty-eight megabytes leaves plenty of room here.

Limits can change on a running container with docker update. One catch for memory: raise the swap total at the same time, or Docker may refuse. And an update lives only as long as the container, so put the new values in the run command too.

And swap? Swap is disk space used as slow extra memory. Set only a memory limit, and Docker allows the same amount again as swap. Set the swap total equal to the memory limit, and the container gets no swap at all, which makes it easier to predict. In the practice, the three limits go into your run script, next to the restart policy.

Your turn: measure your service under real use, and write down the limits you would give it, and why.

</details>
