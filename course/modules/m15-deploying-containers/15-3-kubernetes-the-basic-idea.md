# Lesson 15.3 · Kubernetes: the basic idea

**Covers:** what Kubernetes is (a system that keeps your declared containers running across many machines); the objects a small service needs (Pod, Deployment, Service); desired state and the control loop; readiness and liveness probes; resource requests and limits; the mistakes that make a manifest unsafe or unreliable; what it costs a team to run. **Does not cover:** installing or running a cluster (this course never does; reading is enough), Kubernetes networking and storage in depth, or choosing a platform (Lesson [15.5](15-5-choosing-for-your-service.md)). Platform as a service is Lesson [15.2](15-2-platform-as-a-service-options.md); Swarm and Nomad are Lesson [15.4](15-4-docker-swarm-and-nomad.md).

## 1 · The idea

Think of an airport's ground crew. Nobody tells each worker "now carry this bag". The board says what must be true: this plane loaded by 10:15, two fuel trucks on stand 4. Crews watch the board and the apron, and keep fixing the difference until the apron matches the board.

**Kubernetes** (often written K8s) works like that for containers. A **cluster** is a group of machines called **nodes**, plus a control part that stores what you want and keeps comparing it with what exists. You do not say "start this container on that machine". You write down the **desired state** ("two copies of this image, ready, at most 128 MB each") and Kubernetes keeps working until the real state matches it. If a node dies, copies are started on another node. This repeating compare-and-fix is the **control loop**.

You write the desired state in YAML files, called **manifests**, and send them with the `kubectl` command (`kubectl apply -f file.yaml`). Three objects cover a small service:

- A **Pod** is the smallest unit: one or more containers that run together on one node. You rarely create Pods yourself.
- A **Deployment** says "keep N copies of this Pod running" and manages updates. When you change the image, it starts new Pods and stops old ones in steps. By default it may start up to a quarter more and allow up to a quarter fewer than wanted during the update (documented defaults, checked December 2026). If the new Pods never become ready, the rollout stalls instead of replacing everything, and `kubectl rollout undo` goes back to the previous revision.
- A **Service** gives a set of Pods one stable address inside the cluster and spreads requests across the ones that are ready. Reaching it from outside (an Ingress or a load balancer) is a further step.

Here is the shape of a Deployment for the practice service. Read the labelled parts:

```
apiVersion: apps/v1
kind: Deployment
metadata:
  name: notes-api
spec:
  replicas: 2
  selector:
    matchLabels: { app: notes-api }
  template:
    metadata:
      labels: { app: notes-api }
    spec:
      containers:
        - name: notes-api
          image: registry.example.com/notes-api@sha256:0123…cdef
          readinessProbe:
            httpGet: { path: /health, port: 8080 }
          resources:
            requests: { cpu: 100m, memory: 64Mi }
            limits: { memory: 128Mi }
          securityContext:
            runAsNonRoot: true
            allowPrivilegeEscalation: false
```

**Probes.** A **readiness probe** asks "may traffic come to this copy?". While it fails, the Pod is left out of the Service, and a rollout waits. A **liveness probe** asks "is this copy stuck?"; when it keeps failing, Kubernetes restarts the container. They are the health check of Lesson [6.7](../m06-building-images/6-7-health-checks.md), now with two jobs. Without a readiness probe, Kubernetes sends traffic to a copy the moment its process starts.

**Requests and limits.** A **request** is what the scheduler reserves when it picks a node for the Pod. A **limit** is the most the container may use; going over a memory limit ends the container (Lesson [3.6](../m03-running-containers/3-6-resource-limits.md)). With neither, one busy Pod can starve its neighbours and the scheduler cannot place Pods sensibly.

**The same mistakes as before, in new words.** `:latest` or no tag means the image can change under you (Lesson [4.2](../m04-using-third-party-images/4-2-tags-and-digests.md)); use a version or, better, a digest (Lesson [12.5](../m12-container-registries/12-5-pulling-by-digest-in-production.md)). `privileged: true` turns off most of the isolation of Lesson [2.2](../m02-under-the-hood/2-2-namespaces-what-a-container-can-see.md). With one replica, a node failure or a crash is an outage, and an update has no spare copy if something goes wrong. (The default rolling update rounds extra Pods up and unavailable Pods down, so even one replica gets a second Pod before the first stops.)

**The cost.** Kubernetes is powerful and large. Someone must run the cluster (or pay a provider to), upgrade it, secure it and be on call for it, and every developer learns its words. Many teams use a managed cluster from a cloud provider, which removes the machines but not the learning. This course does not install one: reading and checking manifests is enough.

## 2 · Why it matters

- **Most readers will meet it.** Even if your service never runs there, colleagues, jobs and vendors speak Kubernetes.
- **A manifest is a review target.** Five lines decide whether a deploy is safe: the image reference, the probe, the requests and limits, the replicas and the security context.
- **Self-healing and rollouts are real.** Replacing failed copies and stopping a bad rollout are what you pay for.
- **The cost is also real.** It is the right tool for many services and many teams, and more than a single small service needs (Lesson 15.5).

## 3 · Try it

About fifteen minutes. You review and fix a manifest as a file. Nothing is applied, and this exercise needs no cluster (do not enable Docker Desktop's Kubernetes for it).

1. Open the starting manifest and read it once:

```bash
cd ~/docker-practice/deploy
cat k8s/deployment.yaml
```

2. Edit `k8s/deployment.yaml` in your editor and fix what is wrong:
   - the image: a version tag or a digest, never `latest` (a digest looks like `registry.example.com/notes-api@sha256:` and 64 hex characters; any 64 will do for this exercise);
   - two replicas;
   - a `readinessProbe` with `httpGet` on path `/health`, port 8080;
   - `resources` with requests (cpu and memory) and a memory limit;
   - a `securityContext` that runs as non-root (`runAsNonRoot: true`) and sets `allowPrivilegeEscalation: false`, and no `privileged: true`.

3. See the lines that matter in one view:

```bash
grep -n -E 'image:|replicas:|readinessProbe|requests|limits|privileged|runAsNonRoot|allowPrivilegeEscalation' k8s/deployment.yaml
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 15.3`. It reads `k8s/deployment.yaml` and checks the six points above; it never contacts a cluster. Then use the Check it card after this one.

**What you should see:** (1) A short Deployment with one replica, `image: registry.example.com/notes-api:latest` and `privileged: true`, and nothing else under the container. (2) Nothing printed. (3) One line for each setting: the image with `@sha256:` or a version, `replicas: 2`, the probe, both `requests` and `limits`, `runAsNonRoot: true`, `allowPrivilegeEscalation: false`, and no `privileged` line.

## 4 · At work

Read first; applying anything to a shared cluster is for the team that owns it.

- Does your company already run Kubernetes? Ask who owns it and where its documentation is. Find out whether you may have a namespace of your own.
- If you may read manifests of an existing service, look at the five lines of this lesson: image reference, probes, requests and limits, replicas, security context.
- If `kubectl` is installed, `kubectl apply --dry-run=client -f file.yaml` checks a file's shape without sending it; ask before pointing it at a real cluster.

Questions to bring to the team:

- Who runs our cluster, who is on call for it, and what do they expect from a service team?
- Which of the five lines does our service's manifest get wrong today?

## 5 · Check yourself

1. What does it mean that Kubernetes works from "desired state"? **You declare what must be true, and a control loop keeps fixing the difference between that and what exists.**
2. What does a Deployment do? **It keeps a set number of Pod copies running and replaces them in steps when the image changes, and it can roll back.**
3. What is the job of a readiness probe? **It tells Kubernetes when a copy may receive traffic; while it fails the copy is left out and a rollout waits.**
4. Why set resource requests and limits? **Requests let the scheduler place the Pod; limits stop one container from taking everything.**
5. What is the main cost of Kubernetes for a team? **Someone has to run, upgrade, secure and be on call for the cluster, and everyone has to learn it.**

## 6 · Container note

In section 15 of your service container record, write whether your company runs Kubernetes, who owns it, and whether your service already has a manifest. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Kubernetes documentation: "Deployments", "Pods", "Services", "Configure liveness, readiness and startup probes", "Resource management for Pods and containers", read December 2026 at kubernetes.io/docs.
- Docker documentation: Docker Desktop's Kubernetes (not enabled in this course).
- roadmap.sh, "Docker": topic name "Kubernetes" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of an airport's ground crew. Nobody tells each worker to carry one bag. The board says what must be true: this plane loaded by a certain time, two fuel trucks at the stand. The crews watch the board and the apron, and keep fixing the difference until they match.

Kubernetes works like that for containers. A cluster is a group of machines, plus a control part that stores what you want and compares it with what exists. You do not say start this container on that machine. You write the desired state: two copies of this image, ready, with at most this much memory. If a machine dies, the copies start somewhere else. That repeating compare and fix is the control loop.

You write the desired state in files called manifests. Three objects cover a small service. A pod is the smallest unit, one or more containers together. A deployment keeps a number of pods running and replaces them in steps when the image changes. If the new pods never become ready, the update stalls, and one command returns to the previous revision. A service gives the pods one stable address and sends requests only to the ready ones.

Five parts of a manifest decide whether a deploy is safe. The image: a version or a digest, never latest. The readiness probe: without it, traffic arrives the moment the process starts, before the service can answer. The requests and limits: without them, one busy pod starves its neighbours, and the scheduler cannot place pods sensibly. The replicas: with only one, a crash or a failed machine is an outage, and an update has no spare copy if something goes wrong. The default update does start a second pod before it stops the first, even with a single replica, but that does not help when the machine fails. And the security context: run as non-root, and never privileged.

In the exercise you fix a manifest that gets all five wrong. You never apply it. No cluster is needed, and the course does not install one. Reading and checking a manifest teaches you the part that matters most, and the same mistakes you already know from the earlier modules show up here in new words.

Kubernetes is powerful, and it has a cost. Someone must run the cluster, upgrade it, secure it and be on call for it, and every developer learns its words. Many teams use a managed cluster from a cloud provider. That removes the machines, but not the learning, and someone still owns the manifests, the upgrades and the incidents.

Even if your service never runs there, you will meet these words in job adverts, in other teams' pages and in vendor documents. Knowing the five parts lets you read a manifest in a few minutes.

Your turn. Does your company already run Kubernetes, and who owns it? If you may read a manifest of an existing service, look at those five parts.

</details>
