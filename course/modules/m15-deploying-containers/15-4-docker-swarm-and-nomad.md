# Lesson 15.4 · Docker Swarm and Nomad

**Covers:** two smaller orchestrators, Docker Swarm mode and HashiCorp Nomad: what each is, how a service is described to it (a stack file, a job file), how each does a rolling update and a rollback, and what each costs compared with a platform or Kubernetes. **Does not cover:** running either one (this course never starts a Swarm or a Nomad cluster; you read and check the files), Kubernetes (Lesson [15.3](15-3-kubernetes-the-basic-idea.md)), or the choice between them (Lesson [15.5](15-5-choosing-for-your-service.md)). Compose itself is Module [10](../m10-docker-compose/README.md).

## 1 · The idea

Think of three ways to run a small bus company. One driver with one bus needs no timetable. A big city needs a control room with dozens of dispatchers. In between, a firm with a handful of buses and a few drivers needs a simple shared timetable and one person who watches it. Swarm and Nomad are the shared timetable.

An **orchestrator** is a program that takes a description of what should run and keeps it running on one or more machines. Kubernetes is the biggest. These two are smaller.

**Docker Swarm mode** is built into Docker Engine. You turn a few machines into a **swarm** (one or more **managers** that keep the plan, and **workers** that run the containers) with `docker swarm init` and `docker swarm join`. You run a service with `docker service create`, or you describe a whole application in a **stack file** and deploy it with `docker stack deploy -c stack.yaml name`. A stack file is a Compose file with an extra `deploy:` section for the swarm: `replicas`, `update_config`, `rollback_config`, `restart_policy` and `resources`. Some Compose keys are ignored in a stack, such as `build` (a swarm runs images, so build and push first). Swarm mode is not the same as the older "classic Swarm", which Docker's documentation says is no longer actively developed (checked December 2026). A caution: `docker stack deploy` reads an older Compose format (the version 3 file format), not the current Compose Specification, so `docker compose config` accepting a file does not prove a swarm will. Its strength is that anyone who knows Compose reads a stack file at once. Its limits are a smaller ecosystem and fewer features than Kubernetes.

Here is the part of a stack file that matters for a deploy:

```
deploy:
  replicas: 2
  update_config:
    parallelism: 1
    order: start-first
    failure_action: rollback
    monitor: 20s
  resources:
    limits:
      cpus: "0.50"
      memory: 128M
```

`order: start-first` starts the new copy before the old one stops. `failure_action: rollback` goes back by itself if the new copy fails within the `monitor` time. The `healthcheck:` of the service (Lesson [10.4](../m10-docker-compose/10-4-start-order-with-health-checks.md)) is what tells the swarm that a new copy works.

**Nomad** is a scheduler from HashiCorp, shipped as one program. It runs more than containers: its **task drivers** can run a Docker container, a plain program, a virtual machine or a Java application. You describe work in a **job file** in HCL (HashiCorp Configuration Language). A job has **groups** (things that run together, with a `count`), and groups have **tasks**. A `service` block registers a health `check` (add `provider = "nomad"`: the default is Consul, which then has to run too); an `update` block controls a rolling update. Nomad's documentation lists the defaults: one copy updated at a time (`max_parallel = 1`), a copy must stay healthy for 10 seconds before it counts (`min_healthy_time`), and `auto_revert` is off unless you turn it on (checked December 2026). Nomad often goes with Consul (names and checks) and Vault (secrets), which are more programs to learn and run.

```
update {
  max_parallel     = 1
  min_healthy_time = "10s"
  healthy_deadline = "2m"
  auto_revert      = true
}
```

**What they share with Kubernetes.** All three expect the same things of your container as a PaaS does (Lesson [15.2](15-2-platform-as-a-service-options.md)): settings from the environment, a health path, logs on standard output, no state inside, a clean stop. They all expect an image reference that does not move: a version or a digest.

**What each costs.** Swarm needs managers that stay up (an odd number, usually three, so that they can agree), network ports open between machines, and someone to patch the hosts. Nomad needs servers and clients and, often, the two companions. Both need you to keep the cluster alive. Neither has the huge tool and vendor ecosystem of Kubernetes, which can be an advantage (less to learn) or a drawback (fewer ready-made tools). Check each project's current release notes and licence before you commit to one.

## 2 · Why it matters

- **Between "one host" and "Kubernetes" there is a middle.** A few services on a few machines may not need the biggest tool.
- **You already know half of it.** A stack file is Compose; the rest is the `deploy:` block.
- **Files can be reviewed.** `update_config`, `healthcheck` and `resources` decide whether an update is safe, exactly as the five lines of Lesson 15.3 do.
- **Hearing the names helps.** Teams that adopted one of them years ago still run it, and you may inherit it.

## 3 · Try it

About twenty minutes. You edit two files and check them. Nothing is deployed: do not run `docker swarm init`, which would change your Docker.

1. Look at both starting files:

```bash
cd ~/docker-practice/deploy
cat stack.yaml
cat notes.nomad.hcl
```

2. Fix `stack.yaml`: a version tag or a digest instead of `latest`; a `healthcheck` on `/health`; `replicas: 2`; an `update_config` with `order: start-first` and `failure_action: rollback`; and `resources` with a memory limit under `limits`.

3. Ask Compose to read it. This only parses the file and starts nothing. It is a syntax check, not proof that a swarm accepts the file (see the caution above):

```bash
docker compose -f stack.yaml config > out/4-config.txt
head -3 out/4-config.txt
```

4. Fix `notes.nomad.hcl`: a version tag or a digest in `image`; `count = 2`; an `update` block with `auto_revert = true`; a `service` with `provider = "nomad"` and an http `check` on `/health`; and `resources` with a `memory` figure.

**Check your work:** run `node ~/docker-course/practice/check.mjs 15.4`. It reads both files and the saved output of step 3; it does not run a swarm or Nomad. Then use the Check it card after this one, which checks the stack file.

**What you should see:** (1) A short stack file with one replica and `:latest`, and a Nomad job with `count = 1` and no `update` or `service` block. (3) The first line of the output is `name: deploy`, then `services:`; if Compose prints an error instead, the YAML of your stack file is wrong, and the message gives the line. The output shows your `deploy:` section with the memory limit turned into bytes. (4) Nothing printed; the check reads the file.

## 4 · At work

Read first; changing a shared cluster is for the people who run it.

- Ask whether your company runs Swarm or Nomad anywhere. If it does, ask who runs it and read one stack file or job file.
- If your service has a Compose file (Module 10), list what a stack file would add: `deploy:`, an image that a registry holds, and secrets that the cluster provides.
- Check the project's own page for the current state of the release you would use, and for its licence terms, before it becomes a plan.

Questions to bring to the team:

- Does anything we run today already live on a Swarm or Nomad cluster, and who looks after it?
- If we needed two or three machines for the service, would we rather learn one of these or use a platform?

## 5 · Check yourself

1. What is a Swarm stack file? **A Compose file with a `deploy:` section that tells the swarm how many copies to run and how to update them.**
2. What does `order: start-first` do in `update_config`? **The new copy starts before the old one stops, so the service keeps answering during the update.**
3. What does `auto_revert = true` do in a Nomad `update` block? **If the new version fails its checks, Nomad goes back to the last stable version by itself.**
4. Why does neither tool run a `build:` step for you? **They run images, so the image is built and pushed first, in CI.**
5. What do Swarm and Nomad have in common with a platform and with Kubernetes? **They expect the same container: settings from the environment, a health path, logs on standard output, no state inside and a clean stop.**

## 6 · Container note

In section 15 of your service container record, write whether anything your company runs uses Swarm or Nomad and who owns it, or "none known". Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Swarm mode overview", "Deploy a stack to a swarm", and the Compose file reference for `deploy`, read December 2026 at docs.docker.com.
- HashiCorp documentation: Nomad job specification, the `update`, `service`, `check` and `resources` blocks, read December 2026 at developer.hashicorp.com/nomad.
- roadmap.sh, "Docker": topic names "Docker Swarm" and "Nomad" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of a small bus company. One driver with one bus needs no timetable. A big city needs a control room with dozens of dispatchers. In between, a firm with a handful of buses needs a shared timetable and one person who watches it. Docker Swarm and Nomad are that shared timetable.

An orchestrator takes a description of what should run and keeps it running on one or more machines. Kubernetes is the biggest. These two are smaller.

Docker Swarm mode is built into Docker Engine. You join a few machines into a swarm, and you describe your application in a stack file. A stack file looks like a Compose file with an extra deploy section: how many copies, how to update, how much memory. If you know Compose, you can read it at once. One caution, though. The command that deploys a stack reads an older version of the Compose file format, not the current specification. So when the Compose tool says your file is fine, that proves the file can be read. It does not prove a swarm will accept it. Inside the deploy section, the start-first setting starts the new copy before the old one stops, and the rollback setting goes back by itself if the new copy fails. The health check tells the swarm whether a copy works.

Nomad is a scheduler from HashiCorp. It runs containers, but also plain programs and other kinds of work. You describe a job in a file with groups and tasks. A service block registers a health check, and one detail matters here: by default Nomad registers services in Consul, another program, so you tell it to use its own service registry instead, or Consul has to be running as well. An update block controls the rolling update. The automatic revert setting is off unless you turn it on, and it returns to the last good version if the new one fails.

Both expect the same things of your container as a platform does. Settings from the environment. A health path. Logs on standard output. No state inside. A clean stop. And an image that does not move, so a version or a digest.

Both have a cost. Someone keeps the managers or servers alive, and patches the machines. Neither has the huge ecosystem of Kubernetes, which can mean less to learn, or fewer ready-made tools. Check each project's own page for its current state and licence before it becomes a plan.

In the exercise you fix a stack file and a Nomad job, and let Compose read the stack file. You do not start a swarm. Starting one would change your Docker settings, and you do not need it to learn to read these files.

Your turn. Ask whether anything at your company runs on Swarm or Nomad, and who owns it. If it does, read one of its files with them.

</details>
