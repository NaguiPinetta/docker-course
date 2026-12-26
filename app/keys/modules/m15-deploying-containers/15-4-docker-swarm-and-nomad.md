# Key points · 15.4 Docker Swarm and Nomad

## What this lesson covers
at: two smaller orchestrators, Docker Swarm mode and HashiCorp Nomad
What each is, how a service is described to it, how it updates and rolls back, and what it costs. You read and check the files; nothing is run.

## A shared timetable
at: Think of three ways to run a small bus company
Between one bus and a big city control room sits a simple shared timetable. Swarm and Nomad are that.

## Swarm mode
at: Docker Swarm mode is built into Docker Engine.
Managers keep the plan and workers run containers. A stack file is a Compose file with a deploy section, read in the older v3 format: docker compose config does not prove a swarm accepts it. Swarm mode is not the classic Swarm, which is no longer actively developed.

## The deploy section
at: Here is the part of a stack file that matters for a deploy
Start-first starts the new copy before the old one stops. Rollback on failure goes back by itself. The health check says whether a copy works.

## Nomad
at: Nomad is a scheduler from HashiCorp
One program that runs containers and other work. A job has groups and tasks, a service block registers a check, and an update block drives rolling updates.

## Nomad defaults
at: Nomad often goes with Consul
Companion programs add more to learn and run. Auto revert is off unless you turn it on. Add provider = nomad, or the service goes to Consul.

## What they share
at: All three expect the same things of your container
Settings from the environment, a health path, logs on standard output, no state inside, a clean stop, and an image that does not move.

## What each costs
at: Swarm needs managers that stay up
Managers or servers must stay up and hosts must be patched. The ecosystem is smaller than Kubernetes, which can be good or bad. Check release notes and licence first.

## Why it matters
at: Between "one host" and "Kubernetes" there is a middle.
You already know half of it, files can be reviewed, and you may inherit one.

## On your service
at: Ask whether your company runs Swarm or Nomad anywhere.
Read one real file, list what a stack file would add to your Compose file, and check the project's own page for state and licence.
