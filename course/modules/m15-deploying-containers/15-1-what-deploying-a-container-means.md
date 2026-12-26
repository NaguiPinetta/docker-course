# Lesson 15.1 · What deploying a container means

**Covers:** what a deploy is (put one exact image, with its settings, where users can reach it, check that it works, and keep a way back); deploying by digest; the health check and restart policy a deploy needs; replacing a running version without guessing; rolling back. **Does not cover:** pulling by digest from a registry (Lesson [12.5](../m12-container-registries/12-5-pulling-by-digest-in-production.md)), health checks in detail (Lesson [6.7](../m06-building-images/6-7-health-checks.md)), restart policies in detail (Lesson [3.5](../m03-running-containers/3-5-lifecycle-and-restart-policies.md)), or choosing a platform (Lessons [15.2](15-2-platform-as-a-service-options.md) to [15.5](15-5-choosing-for-your-service.md)).

## 1 · The idea

Think of a restaurant that changes its menu. The kitchen tests a new dish, and on the day it goes on the menu somebody tastes it once more before the first guest. If it is wrong, the old dish comes back at once. Nobody serves an untested dish to a full room.

**Deploying** a container is the same routine. You take an image built and tested elsewhere (Modules 6 to 14) and make it run where real users can reach it. Four things make that a deploy and not just a `docker run`:

- **One exact artifact.** The thing you run is named so that it cannot change under you. A tag such as `1.0.0` is a label that someone can move to another image. A **digest** (`sha256:` and 64 hex characters, Lesson [4.2](../m04-using-third-party-images/4-2-tags-and-digests.md)) is the fingerprint of the content: the same digest is always the same bytes.
- **Settings from outside.** The image is the same everywhere; ports, addresses and secrets come in at start (Lessons [3.2](../m03-running-containers/3-2-ports-environment-variables-and-names.md) and [13.4](../m13-container-security-at-runtime/13-4-secrets-at-runtime.md)).
- **A way to know it works.** The container reports itself with a health check, and something waits for `healthy` before the deploy counts as done. A restart policy brings it back if it dies.
- **A way back.** The digest of the previous version is written down, so going back is the same deploy with an older digest.

**Replacing a version.** On one host with plain Docker, a container name and a host port can be used by one container at a time. The careful order: start the new version next to the old one on a spare port, wait until it is healthy, and only then stop the old one and start the new digest on the real port. There is still a gap of a second or two while the port changes hands. Closing that gap needs a proxy in front that moves traffic from old to new, or a platform that does it for you (Lessons 15.2 to 15.4). Be honest about the gap: for many internal services it is fine, for some it is not.

**What you run, not what you built.** Here is the command that starts the practice service the way a deploy should (step 2 below): the image is a digest, with a restart policy, a memory limit, settings from a file, and the port on `127.0.0.1` (this is a laptop) (on a server a proxy or platform decides who can reach it).

**Docker Desktop and Linux differ here.** On this Mac (Docker Desktop with the containerd image store) an image you built has a digest at once, under `RepoDigests` in `docker image inspect`. On a Linux server with the older image store, a locally built image has no digest until it is pushed. So real deploys take the digest from the registry (Lesson 12.5).

## 2 · Why it matters

- **Tags move; digests do not.** "We deployed 1.4" can mean two images on two days. A digest answers "exactly what is running?".
- **A deploy that only starts is not done.** A container can be up and broken. Waiting for `healthy` turns "I ran it" into "it works".
- **Going back must be boring.** With the old digest written down, a bad release costs minutes.
- **The gap is a decision.** Knowing a plain replace has a gap lets the team choose a proxy or a platform for a reason.

## 3 · Try it

About twenty minutes. Ports 4560 and 4561 on `127.0.0.1`; step 6 removes all.

1. Get the starting point, build version 1.0.0, write its digest down:

```bash
bash ~/docker-course/practice/m15-deploy.sh
cd ~/docker-practice/deploy
docker build --label course=docker -t dk-m15-notes-api:1.0.0 .
docker image inspect dk-m15-notes-api:1.0.0 --format '{{index .RepoDigests 0}}' > out/1-digest.txt
cat out/1-digest.txt
```

2. Deploy it by digest, with a restart policy, limits and a port on `127.0.0.1`. Wait for healthy, save the facts:

```bash
docker run -d --name dk-m15-live --label course=docker --restart unless-stopped --memory 128m --cpus 0.5 --env-file notes.env -p 127.0.0.1:4560:8080 "$(cat out/1-digest.txt)"
until [ "$(docker inspect -f '{{.State.Health.Status}}' dk-m15-live)" = healthy ]; do sleep 1; done
docker inspect -f '{{.Config.Image}}' dk-m15-live > out/1-image.txt
docker ps --filter name=dk-m15-live --format '{{.Status}}' > out/1-ps.txt
curl -s http://127.0.0.1:4560/health > out/1-health.txt
docker inspect -f '{{.HostConfig.RestartPolicy.Name}} {{.HostConfig.Memory}} {{json .HostConfig.PortBindings}}' dk-m15-live > out/1-config.txt
```

3. Release 1.0.1. Change the code, build it, write its digest down, start it beside the old one on port 4561. Steps 3 to 5 start containers again, so wrap the start of step 2 in a function (it lasts while this terminal stays open): name, port, digest file.

```bash
deploy() { docker run -d --name "$1" --label course=docker --restart unless-stopped --memory 128m --cpus 0.5 --env-file notes.env -p "127.0.0.1:$2:8080" "$(cat "$3")" && until [ "$(docker inspect -f '{{.State.Health.Status}}' "$1")" = healthy ]; do sleep 1; done; }
echo "# release 1.0.1" >> app/server.py
docker build --label course=docker -t dk-m15-notes-api:1.0.1 .
docker image inspect dk-m15-notes-api:1.0.1 --format '{{index .RepoDigests 0}}' > out/2-digest.txt
deploy dk-m15-new 4561 out/2-digest.txt
curl -s http://127.0.0.1:4561/health > out/2-candidate.txt
curl -s http://127.0.0.1:4560/health > out/2-live-during.txt
```

4. Replace the old version: stop both containers (a running one cannot be removed), remove them, start the new digest on the real port:

```bash
docker stop dk-m15-live dk-m15-new
docker rm dk-m15-live dk-m15-new
deploy dk-m15-live 4560 out/2-digest.txt
docker inspect -f '{{.Config.Image}}' dk-m15-live > out/3-image.txt
curl -s http://127.0.0.1:4560/health > out/3-health.txt
```

5. Pretend 1.0.1 is bad and roll back. The old digest is in `out/1-digest.txt`:

```bash
docker stop dk-m15-live
docker rm dk-m15-live
deploy dk-m15-live 4560 out/1-digest.txt
docker inspect -f '{{.Config.Image}}' dk-m15-live > out/4-image.txt
curl -s http://127.0.0.1:4560/health > out/4-health.txt
```

6. Clean up and count what is left:

```bash
docker rm -f dk-m15-live
docker image rm dk-m15-notes-api:1.0.0 dk-m15-notes-api:1.0.1
docker ps -a -q --filter name=dk-m15- | wc -l | tr -d ' ' > out/5-left.txt
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 15.1`. It reads the files in `out/`: digests, health, restart policy and limits, the rollback, and that nothing is left. Then use the Check it card after this one.

**What you should see:** (1) A line like `dk-m15-notes-api@sha256:ac11…`: the image name, an `@`, and the digest (yours differs). (2) `Up 3 seconds (healthy)`, `{"status": "ok"}` as the health answer, and a config line such as `unless-stopped 134217728 {"8080/tcp":[{"HostIp":"127.0.0.1","HostPort":"4560"}]}`. (3) A different digest; both ports answer `{"status": "ok"}` while the versions run side by side. (4) `out/3-image.txt` holds the new digest; the replace takes about 15 seconds, mostly the health wait. (5) `out/4-image.txt` holds the first digest again. (6) `0`.

## 4 · At work

Read first; change nothing shared.

- How is your service deployed today: who starts it, from what image name, with which settings? Write the steps down.
- If you may, run `docker image inspect` on the production image: is it named by a tag or a digest?
- Find the health check and restart policy of the running service. If there is none, write that down.
- Find how the last release was undone, if ever.

A change to the shared environment (a restart policy, a health check, an image reference) is for your team to agree first.

Questions to bring to the team:

- If today's release is bad, which exact image do we go back to, and who has its name?
- How many seconds is the service unreachable during a deploy, and is that acceptable?

## 5 · Check yourself

1. Why deploy by digest and not by tag? **A tag can be moved to another image; a digest always names the same content.**
2. What does a deploy wait for before it is done? **The new version reports healthy: working, not only started.**
3. Why start the new version on a spare port first? **You see it is healthy before you touch the working version.**
4. Where is the gap in a plain replace on one host? **While the old container stops and the new one starts on the same port; a proxy or platform closes it.**
5. What makes a rollback quick? **The previous digest is written down: it is the same deploy with the older digest.**

## 6 · Container note

In section 15 of your service container record, write in one line how your service is deployed today (who, which image reference, which health check) and whether the reference is a tag or a digest. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "docker container run" (restart policies, `--memory`, `--cpus`) and the health check section of the Dockerfile reference, checked December 2026.
- Docker documentation: image digests, in the "Build" and "Registry" sections of docs.docker.com.
- roadmap.sh, "Docker": topic name "Deploying Containers" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of a restaurant changing its menu. The kitchen tests the new dish, someone tastes it once more before the first guest, and if it is wrong the old dish comes back at once. Nobody serves an untested dish to a full room.

Deploying a container is that same routine. You take an image that was built and tested elsewhere, and you make it run where real users can reach it. Four things turn a plain start of a container into a deploy.

First, one exact artifact. A version tag is only a label, and someone can move it to a different image. A digest is a fingerprint of the content. The same digest is always the same bytes. So you deploy by digest, and then the question what exactly is running has one answer.

Second, settings from outside. The image is the same everywhere. Ports, addresses and secrets arrive when it starts.

Third, a way to know it works. The container has a health check, and the deploy waits until it says healthy. A restart policy brings the container back if its process dies.

Fourth, a way back. You write down the digest of the version that ran before. Rolling back is then the same deploy with the older digest, and it should be boring.

Now replacing a version on one host. Start the new version beside the old one on a spare port. Wait until it is healthy. Then stop both containers, and start the new digest on the real port. One detail catches people: a container that is still running cannot be removed, so the spare has to be stopped as well, or it stays behind. And notice the gap. For a second or two, nothing listens on the real port. Closing the gap needs a proxy in front, or a platform that moves the traffic for you. For many internal services a short gap is fine. The point is to know that it is there, and to choose.

One more thing depends on where you work. On a laptop with Docker Desktop, an image you built has a digest straight away. On a Linux server with the older image store, a locally built image has none until it is pushed. That is why real deploys take the digest from the registry.

In the exercise you build two versions. You deploy the first by digest, start the second next to it, replace the first, and roll back. You use plain Docker on your own computer, with ports reachable from this computer only, and then you remove everything you started.

Your turn. Find out how your own service is deployed today: who starts it, from which image name, and whether that name is a tag or a digest. Then ask what happens if today's release is bad.

</details>
