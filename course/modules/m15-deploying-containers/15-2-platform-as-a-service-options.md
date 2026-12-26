# Lesson 15.2 · Platform as a service options

**Covers:** what a platform as a service (PaaS) for containers does for you and what it still leaves to you; the contract a container must keep to run well on one (the port it is given, a health path, logs on standard output, no state inside, a quick clean stop); how to read a provider's page without being sold to. **Does not cover:** one provider's setup steps (they change; read the provider's own documentation), Kubernetes (Lesson [15.3](15-3-kubernetes-the-basic-idea.md)), Swarm and Nomad (Lesson [15.4](15-4-docker-swarm-and-nomad.md)), or deciding between them (Lesson [15.5](15-5-choosing-for-your-service.md)).

## 1 · The idea

Think of renting a food stall in a market hall. The hall provides the building, the power, the water, the cleaning and the opening hours. You bring the recipe and the food. You cannot move the walls, and you follow the hall's rules, but you never fix the roof.

A **platform as a service**, or **PaaS**, is that hall for software. You hand it your container image and some settings. It finds a machine, starts the container, gives it an address, adds HTTPS, restarts it when it dies, collects its logs and can run more copies when you ask. You do not manage servers.

**What you still own.** The platform runs your container; it does not make it good.

- **The image:** what is inside it, which base, how often it is patched (Modules 7 and 13).
- **The settings and secrets** you give it, and which version you tell it to run.
- **The health path:** the address the platform asks to learn that your service works.
- **Your data.** A copy can be stopped, moved or replaced at any time, so anything it needs to keep belongs in a database or storage service, not inside the container.

**The contract.** Platforms differ, but most ask the same five things of a container. The practice service already keeps most of them:

1. **Listen on the port you are given.** Many platforms put the port in an environment variable, usually called `PORT`, and some let you declare it in their settings. Listen on all addresses inside the container (`0.0.0.0`), not only on localhost.
2. **Answer a health path** with a success status when the service works, so the platform knows when to send traffic and when to replace the copy.
3. **Write logs to standard output and standard error**, not to files. The platform collects what the process prints (Lesson [3.4](../m03-running-containers/3-4-logs-exec-and-attach.md)).
4. **Keep no state inside the container.** Two copies do not share a disk. A note written to one copy is invisible to the other, and it disappears when the copy is replaced.
5. **Stop quickly when asked.** The platform sends `SIGTERM`, as `docker stop` does (Lesson [6.6](../m06-building-images/6-6-entrypoint-cmd-and-signals.md)), and kills the process after a grace period.

**Reading a provider's page.** Names such as Google Cloud Run, Azure Container Apps, Fly.io, Render and Heroku are examples of container PaaS products as of December 2026, not recommendations; products change, merge and close. When you compare, ask the same questions of each, from its own documentation: How do I give it an image (a registry path, a digest, or does it build from source)? How is the port set? How are secrets handled? What happens at deploy time, and can I roll back? Where can it run (which countries)? How is it billed (always on, or only while handling requests)? What is the limit on memory, run time and copies? Trust no price or limit you did not read on the provider's page that day.

**What you give up.** A PaaS is a trade. You get speed and no servers to patch. You give up fine control: networking options, special hardware, unusual storage, the choice of how copies are placed. You also depend on one provider's rules and prices, which can change.

## 2 · Why it matters

- **Less to run is less to break.** For a small service, a team that never patches a server or a cluster has more time for the service.
- **The contract is useful even without a PaaS.** A container that keeps the five rules runs on Kubernetes, Swarm, Nomad or a single host just as well.
- **Hidden state is the usual surprise.** Services that wrote to a local file work on a laptop and misbehave on the second copy.
- **Lock-in is a choice.** Knowing what is specific to one provider, and what is only a container, keeps the exit open.

## 3 · Try it

About fifteen minutes. You run your image the way a platform would, on ports 4562 and 4563 on `127.0.0.1`. Nothing goes to a provider.

1. Use the folder from Lesson 15.1 (or run `bash ~/docker-course/practice/m15-deploy.sh` for a fresh one) and build the image:

```bash
cd ~/docker-practice/deploy
docker build --label course=docker -t dk-m15-notes-api:paas .
```

2. Start two copies. Each is told its own port with `PORT`, and nothing else, as a platform does:

```bash
docker run -d --name dk-m15-paas-a --label course=docker -e PORT=4562 -p 127.0.0.1:4562:4562 dk-m15-notes-api:paas
docker run -d --name dk-m15-paas-b --label course=docker -e PORT=4563 -p 127.0.0.1:4563:4563 dk-m15-notes-api:paas
```

3. Wait until both are healthy and save what each answers on `/health`:

```bash
until [ "$(docker inspect -f '{{.State.Health.Status}}' dk-m15-paas-a)" = healthy ]; do sleep 1; done
until [ "$(docker inspect -f '{{.State.Health.Status}}' dk-m15-paas-b)" = healthy ]; do sleep 1; done
curl -s http://127.0.0.1:4562/health > out/2-health-a.txt
curl -s http://127.0.0.1:4563/health > out/2-health-b.txt
```

4. Write a note on copy a, then read the notes of both copies:

```bash
curl -s -X POST -d '{"text": "only on copy a"}' http://127.0.0.1:4562/notes > out/2-post.txt
curl -s http://127.0.0.1:4562/notes > out/2-notes-a.txt
curl -s http://127.0.0.1:4563/notes > out/2-notes-b.txt
```

5. Read the log of copy a, stop it, and save its exit code:

```bash
docker logs dk-m15-paas-a > out/2-logs.txt 2>&1
docker stop dk-m15-paas-a
docker inspect -f '{{.State.ExitCode}}' dk-m15-paas-a > out/2-exit.txt
```

6. Clean up and count what is left:

```bash
docker rm -f dk-m15-paas-a dk-m15-paas-b
docker image rm dk-m15-notes-api:paas
docker ps -a -q --filter name=dk-m15-paas | wc -l | tr -d ' ' > out/2-left.txt
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 15.2`. It reads the files you saved in `out/` and checks that each copy answered on its own port, that the log shows the service listening there, that the note exists on one copy only, that the stop was clean and that nothing is left. Then use the Check it card after this one.

**What you should see:** (1) The image builds; the base is already there from earlier lessons. (2) Two container IDs. (3) `{"status": "ok"}` from both ports. The health check had to follow `PORT` too; a check fixed to port 8080 would report `unhealthy` here, which is the first thing to look for when a platform says a healthy service is failing. (4) Copy a returns `[{"id": 1, "text": "only on copy a"}]`; copy b returns `[]`. That is the state rule. (5) The log starts with `notes-api listening on port 4562` followed by one `GET` or `POST` line per request, and the exit code is `0`. (6) `0`.

## 4 · At work

Read first; change nothing shared.

- Does your service read its port from an environment variable, or is `8080` written in the code?
- Does it write anything to local files that must survive (uploads, caches that matter, a database file)? Where?
- Does it print logs to standard output? How long does it take to stop after `SIGTERM`?
- Is there already a PaaS or a "container service" in your company's cloud account? Ask who owns it, and what the rules are, before you read any product page.

Questions to bring to the team:

- Which of the five contract rules does our service break today, and what would fixing it cost?
- If we used a PaaS, which part of our setup would be specific to that provider?

## 5 · Check yourself

1. What does a PaaS run for you, and what stays yours? **It runs servers, restarts, HTTPS, scaling and logs; the image, its settings, the health path and the data stay yours.**
2. Why keep no state inside the container? **Copies do not share a disk and can be stopped or replaced at any time, so state belongs in a database or storage service.**
3. How does a platform usually tell a container which port to use? **With an environment variable, usually `PORT`; some platforms let you declare it in their settings.**
4. Why print logs to standard output? **The platform collects what the process prints; log files inside the container are lost with it.**
5. What do you give up with a PaaS? **Fine control over networking, storage and placement, and some independence from one provider's rules and prices.**

## 6 · Container note

In section 15 of your service container record, write which of the five contract rules your service already keeps and which one it breaks first. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Documentation of container PaaS products (for example Google Cloud Run's container contract, Heroku's dyno and `PORT` documentation, Fly.io's configuration reference), read December 2026 for the common rules only. Names are examples, not recommendations.
- Adam Wiggins and others, "The Twelve-Factor App" (12factor.net): configuration in the environment, logs as streams, stateless processes, disposability.
- roadmap.sh, "Docker": topic name "Platform as a Service Options" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of renting a stall in a market hall. The hall gives you the building, the power, the water and the cleaning. You bring the recipe and the food. You cannot move the walls, but you never fix the roof.

A platform as a service is that hall for software. You hand it a container image and some settings. It finds a machine, starts the container, gives it an address, adds the secure connection, restarts it when it dies and collects the logs. You do not manage servers.

But the platform runs your container. It does not make it good. The image, its settings, its health path and your data stay yours.

Most platforms ask five things of a container. Listen on the port you are given, usually through an environment variable. Answer a health path, so the platform knows when to send traffic. Write logs to standard output, because that is what the platform collects. Keep no state inside the container. And stop quickly when asked, because the platform sends the same polite stop signal that Docker does.

The no state rule deserves an example. Two copies of a container do not share a disk. In the exercise you run two copies, write a note on one, and the other has never heard of it. When a copy is replaced, its note is gone. Anything that must survive belongs in a database or storage service outside the container.

In the exercise your health check also had to follow the port setting. A check fixed to one port number would call a healthy service broken the moment the platform gave it another port.

Names such as Google Cloud Run, Azure Container Apps, Fly, Render and Heroku are examples at the time of writing, not recommendations. Products change, merge and close, so do not choose from a list you heard once. When you read a provider's page, ask the same questions every time. How do I hand over an image? How is the port set? How are secrets kept? What happens at deploy time, and can I roll back? Where does it run? How is it billed? What are the limits? And do not trust a price or a limit you did not read on the provider's page that day.

The trade is simple. You get speed, and no servers to patch. You give up fine control, such as networking options and special hardware, and you depend on one provider's rules and prices. For a small service and a team that never wants to patch a server, that can be a very good trade.

Your turn. Check whether your service reads its port from the environment, and whether it writes anything to local files that must survive a restart. If it does, that is the first thing to fix.

</details>
