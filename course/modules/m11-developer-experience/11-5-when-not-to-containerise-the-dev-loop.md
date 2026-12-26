# Lesson 11.5 · When not to containerise the dev loop

**Covers:** what the "dev loop" is (edit, run, look, repeat); what a container gives it and what it costs; four situations where running on the host is the better choice; the mixed setup (your code on the host, its dependencies in containers); measuring your own loop before deciding. **Does not cover:** the tools themselves (Lessons [11.1](11-1-hot-reloading-with-compose-watch.md) to [11.4](11-4-dev-containers.md)), reaching the host from a container (Lesson [9.4](../m09-networking/9-4-reaching-the-host-and-other-services.md)), or what runs in production (Module 15).

## 1 · The idea

A cyclist can train on the road or on a stand in the garage. The stand is the same every day and never rains on you. The road is where the race is. Neither is "right"; a good coach uses each for what it does well.

The **dev loop** is the cycle you repeat all day: change code, run it, look at the result, change again. Containers can run that loop, but they are not free. They add a layer between you and your code, and every layer costs something. The honest question is not "can we put it in a container?" (almost always yes) but "does the container make this loop better for this service and this team?"

**What containers give the loop.** The same operating system and libraries as production (a Linux library your Mac does not have is the classic reason). Services that are painful to install, such as a database or a message queue, started with one command (Lesson [4.3](../m04-using-third-party-images/4-3-running-databases.md)). A clean environment every time. A short setup for new people.

**What they cost.** On Docker Desktop, containers run in a Linux virtual machine. That VM takes memory and some battery whether you use it or not. Files shared between your computer and the VM are slower than native disk, which hurts folders with tens of thousands of small files. An extra step sits between your editor and your program, and each extra step is another place where things break and where a person has to learn a new command. And a syncing or restarting loop is slower than the same program run directly.

On the practice service the numbers are small, and still worth seeing. Running the four tests directly on the Mac took about 0.6 seconds. Running them with `docker compose run --rm --build test` took about 1.4 seconds. Lesson 11.1's code change took 0.8 seconds to reach the running container. A change to something the image builds from took about 16 seconds. A bigger service may show a wider gap; measure yours.

**Four situations where the host is the better choice:**

1. **The code is easy to run natively and its dependencies are portable.** A pure-Python or pure-JavaScript service with no system libraries runs the same on a Mac, on Linux and in the container. The container adds delay and nothing else.
2. **The tool needs something the container cannot easily have.** A graphical app, a phone simulator, a USB device, a GPU on a Mac, or a very large source tree on a slow shared folder.
3. **The machine is tight on memory or battery,** and the whole stack in containers would starve the editor.
4. **A tight edit-and-run cycle matters more than parity.** Running the unit tests on the host takes under a second; you will run them far more often if they are fast. The same tests can run in the container once, before a push.

**The mixed setup.** Many teams keep their own code on the host and run only the dependencies, a database or a queue, in containers: `docker compose up -d db`, with the database port published on `127.0.0.1` (Lesson 9.1) and the program on the host pointed at it. The final check, the full stack, runs in containers and in CI. You get the fast loop, the real database, and the parity check where it counts.

**Always keep one honest check in a container.** Whatever your daily loop, something must build and run the image that ships. If that only happens in CI, the first person to find that the image does not start is the one waiting for a pipeline.

## 2 · Why it matters

- **A slower loop is a hidden tax.** Seconds lost on every save add up across a day and a team.
- **A tool nobody wants gets bypassed.** If the container loop is painful, people run the code on the host anyway, and then the parity you wanted is gone with no record of it.
- **Choosing on purpose is better than copying.** "Everyone uses dev containers" or "we never use them" is not a reason. A measured number is.

## 3 · Try it

About fifteen minutes. This continues in `~/docker-practice/devloop`, with the `test` service from Lesson 11.3 in `compose.override.yaml`. You need Python 3.12 or later on your computer. `stopwatch.py` prints one timing line for each command.

1. Run the tests directly on your computer and time them. The first line of the file is the number:

```bash
python3 stopwatch.py run host-tests python3 -m unittest discover -s tests > loop.txt
cat loop.txt
```

2. Run the same tests in a container and add the time to the same file:

```bash
python3 stopwatch.py run container-tests docker compose run --rm --build --quiet-build test >> loop.txt
cat loop.txt
```

3. Compare with the two numbers from Lesson 11.1 (`sync-time.txt` and `rebuild-time.txt`, if you still have them). Then decide for the practice service, in one line. Write `host`, `container` or `mixed`, a dash, and a reason of at least four words, which names something you measured or something about the service:

```bash
echo "decision: mixed - unit tests on the host for speed, the full stack in containers for parity" >> loop.txt
```

   Write your own reason; this one is only an example.

4. Remove what you started (`--profile test` includes the test image):

```bash
docker compose --profile test down -v --rmi all
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 11.5`. It reads `loop.txt` and checks that both timings are there as real numbers, that both runs passed, and that your decision line names `host`, `container` or `mixed` with a reason. Use the Check it card after this one too.

**What you should see:** (1) `loop.txt` begins `host-tests: 0.6 s` (the number is yours; the run prints no test output when it passes). If the tests failed, the line reads `host-tests: failed (exit code 1) after ...`: fix the code first. (2) A second line `container-tests: 1.4 s`, longer than the first, because Docker has to start a container. On this Mac (Docker Desktop, Apple silicon) the gap was under a second. (3) Your decision line. (4) Compose removes the network and images.

## 4 · At work

Do the same with your service. Read-only, apart from timing.

- Time one full loop the way you do it today: save, run, see the result. Then time it the other way. Write both numbers down.
- Ask what the container gives *your* service: a system library, a database, parity, onboarding? If the answer is "nothing in particular", the host may be the better loop.
- Check that something, somewhere, builds and runs the real image on every change: CI at least.

Changing how the whole team develops is a team decision: agree first, and try it with two volunteers for a week before you ask everybody.

Questions to bring to the team:

- Which part of our loop would we not want to give up on the host, and which part of our service would we never want to test without a container?
- When did the image last fail to start, and who found out first?

## 5 · Check yourself

1. Name one thing a container gives the dev loop and one thing it costs. **It gives the same system as production (or an easy database); it costs speed, memory or an extra step, especially on Docker Desktop.**
2. When is running on the host the better choice? **When the code runs natively, its dependencies are portable, and a fast edit-run cycle matters more than parity.**
3. What is the mixed setup? **Your code runs on the host; its dependencies, such as a database, run in containers.**
4. Why keep one check in a container whatever your daily loop? **So the image that ships is built and started on every change, not first found broken in production.**
5. How should a team decide? **By measuring its own loop, not by habit or fashion.**

## 6 · Container note

In section 11 of your service container record, write which parts of your service's dev loop run in containers and which on the host, one measured number behind the choice, and what checks the real image on every change. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: Docker Desktop, "Settings: Resources" and file sharing (the cost of shared files differs by setup and version).
- The numbers in this lesson were measured on one Mac (Docker Desktop, Apple silicon) in December 2026.
- roadmap.sh, "Docker": topic name "Developer Experience" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

A cyclist can train on the road or on a stand in the garage. The stand is the same every day and never rains. The road is where the race is. Neither is right. A good coach uses each for what it does well.

The dev loop is the cycle you repeat all day: change code, run it, look at the result, change again. Containers can run that loop, but they are not free. They add a layer, and every layer costs something.

What do they give you? The same operating system and libraries as production. A database with one command. A clean start every time. A short setup for new people.

What do they cost? On Docker Desktop, a virtual machine that uses memory and battery. Shared files that are slower than native disk. And an extra step between your editor and your program.

We measured it. The four tests ran on the Mac in about six tenths of a second. In a container, about one point four seconds. A code change reached the running container in under a second. A change to something the image builds from took about sixteen seconds. Our service is small. A bigger one may show a wider gap.

So when is the host better? When the code runs natively and its dependencies are portable. When a tool needs something a container cannot easily have, like a graphical app or a phone simulator. When the machine is short of memory. And when a fast cycle matters more than parity.

Many teams mix the two. Their own code runs on the host, and the database runs in a container. That keeps the fast loop and still gives you a real database. And one honest check, in CI at least, builds and runs the real image on every change.

Your turn: time one full loop of your own service, both ways, and write the two numbers down. Then decide with a number, not a habit. Ask whoever joined most recently how long their first day took. That is the other number worth having. Bring both numbers to the team, and decide together, for this service.

</details>
