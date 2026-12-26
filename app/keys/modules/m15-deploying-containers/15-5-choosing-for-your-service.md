# Key points · 15.5 Choosing for your service

## What this lesson covers
at: how to choose where a service runs with three questions
The options in order of weight, and a decision record with reasons that others can challenge.

## Getting to work
at: Think of getting to work.
A walk, a bicycle, a car, a bus line you run yourself. The right choice depends on the trip.

## One host, or a PaaS
at: One host with Compose.
Cheap and simple, but you patch the host and a host failure is an outage. A PaaS means no servers to patch and less control.

## Swarm, Nomad, Kubernetes
at: Swarm or Nomad.
A small cluster you run, or the biggest ecosystem for many services and teams, if someone runs it well.

## Question one and two
at: How many services and copies?
Count today's services and next year's. Then ask who runs the platform and who is called at night. If nobody owns it, it is not Kubernetes.

## Question three
at: What do we give up by choosing something simpler
Say it in numbers, such as a deploy gap of two seconds. If you can live with it, take the simpler option.

## Reasons are the point
at: Everyone uses Kubernetes
A reason names a fact about your service. A choice with a reason can be reviewed and changed.

## Write it down, with the exit
at: A decision record is a short page
What we chose, why, what we gave up, how we deploy and roll back, and what would make us choose again.

## The basics stay
at: Whatever you choose, the same work applies
Image by digest, health check, limits, non-root user, outside settings, a written way back.

## Why it matters
at: Each step up adds people, time and things that can break.
Heavier is not better. A recorded reason ends repeated arguments, and the container moves between all options.

## On your service
at: Do the same on paper for your real service
Count services and teams, ask who is on call, and draft the kit's decision record before anything is bought or installed.
