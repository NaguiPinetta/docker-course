# Key points · 3.6 Resource limits

## What this lesson covers
at: measuring what it uses with
Measure with docker stats, set memory, CPU and process limits with room to spare, handle swap, and change limits with docker update.

## House rules
at: Think of a shared flat
Good limits leave a service what it uses, plus room, and stop one bad day from hurting everyone else.

## Without limits
at: By default a container may use all the memory and CPU
One container can take the whole Docker machine, so a leak or busy loop starves everything else.

## Memory, CPU and processes
at: is a hard ceiling
Over the memory limit, the kernel stops the container (137). A CPU limit only slows it. A process limit stops runaway threads.

## Measure, then add room
at: shows each container's CPU, memory in use against its limit
Measure the peak under real use and set limits clearly above it, often twice for memory. --memory-swap equal to --memory turns swap off.

## Change limits on a running container
at: changes a running container's limits at once
docker update changes limits at once; raise --memory-swap with --memory. Put new values in the run command too.

## Why it matters
at: Limits turn "the whole machine froze" into
Limits contain failures, document what a service needs, and wrong limits fail quietly as slowness or restarts.

## On your service
at: Measure before you limit. Reading changes nothing.
Watch docker stats under real use, read today's limits with docker inspect, and agree new limits with your team.
