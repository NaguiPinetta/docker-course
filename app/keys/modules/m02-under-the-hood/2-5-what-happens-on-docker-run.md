# Key points · 2.5 What happens on docker run

## What this lesson covers
at: the parts involved when you type
The parts behind docker run, the steps it takes, doing them one by one with docker create and docker start, and watching them with docker events.

## One order, many steps
at: Ordering at a restaurant looks like one step
Behind the kitchen door several people do several steps. Knowing them tells you whom to ask when the soup is late.

## Client, daemon, containerd, runc
at: you type is only a client
The client sends requests to the daemon, which hands work to containerd; runc asks the kernel for namespaces and cgroups and starts the program. Docker Desktop runs all but the client in its Linux VM.

## The steps
at: If it is not in the local image store, pull it from the registry first
Find or pull the image, create the container and its writable layer, connect it to a network, start the program as process 1, attach to its output.

## Exited and removed
at: When the program ends, the container's state becomes
Exited keeps the writable layer until the container is removed; --rm removes it at once.

## Doing the steps yourself
at: does steps 1 and 2 and stops
docker create prepares, docker start runs, and starting again reuses the same writable layer. docker run is both in one command.

## The daemon's diary
at: Every step it takes is an event
docker events lists create, attach, start, die and destroy, in order.

## Why it matters
at: Errors make sense when you know the step
Each error belongs to a step; a restart is not a fresh start; "cannot connect to the Docker daemon" is a client-to-daemon problem.

## On your service
at: Use the daemon's diary on a machine where your service runs.
Read a container's events for restarts, its state and exit code, and where the daemon runs on that machine.
