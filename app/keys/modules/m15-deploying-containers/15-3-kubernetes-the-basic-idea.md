# Key points · 15.3 Kubernetes: the basic idea

## What this lesson covers
at: what Kubernetes is
A system that keeps your declared containers running across many machines, and the five lines of a manifest that decide whether a deploy is safe.

## The ground crew
at: Think of an airport's ground crew
The board says what must be true and the crews keep fixing the difference.

## Desired state
at: Kubernetes (often written K8s) works like that for containers
You declare the desired state and a control loop keeps comparing it with what exists. If a node dies, copies start elsewhere.

## Pod, Deployment, Service
at: A Pod is the smallest unit
A Deployment keeps N copies running and replaces them in steps. If new copies never get ready, the rollout stalls, and rollout undo goes back. A Service gives Pods one stable address.

## A Deployment manifest
at: Here is the shape of a Deployment for the practice service
Image by digest, two replicas, a readiness probe, requests and limits, and a security context.

## Probes
at: A readiness probe asks
Readiness decides whether traffic may come; liveness restarts a stuck container. Without readiness, traffic arrives as the process starts.

## Requests and limits
at: A request is what the scheduler reserves
A request places the Pod, a limit caps the container. With neither, one busy Pod starves its neighbours.

## Old mistakes in new words
at: means the image can change under you
Latest or no tag, privileged: true, and one replica are the mistakes of earlier modules in manifest form. With one replica a crash or node failure is an outage.

## The cost
at: Kubernetes is powerful and large.
Someone must run, upgrade, secure and be on call for the cluster, and everyone learns its words. A managed cluster removes machines, not learning.

## Why it matters
at: Even if your service never runs there
You will meet it, a manifest is a review target, self-healing is real, and so is the cost.

## On your service
at: Does your company already run Kubernetes?
Find the owner and the documentation, read five lines of a real manifest, and leave applying to the team that owns the cluster.
