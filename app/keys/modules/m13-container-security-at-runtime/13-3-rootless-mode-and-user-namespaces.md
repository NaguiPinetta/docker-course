# Key points · 13.3 Rootless mode and user namespaces

## What this lesson covers
at: the question "who is root, as the host sees it?"
Three ways to limit root: USER, user-namespace remapping and rootless mode. This lesson only reads what your Docker reports.

## Same card, different power
at: Think of a hotel guest with a master key card
The name on the card is root either way. What it means on the host differs.

## Root is root by default
at: By default the Docker daemon runs as root on the host
uid_map 0 0 4294967295 is an identity mapping: container root is host root, held back by other limits.

## The USER instruction
at: The process runs as an ordinary user, 10001
The cheapest first step. It does not touch the daemon or the mapping.

## Remapping
at: The daemon still runs as root, but containers get a mapping
With userns-remap, root in the container is an unprivileged host ID, with limits on host networking and volumes.

## Rootless mode
at: The daemon itself, and the containers it starts
The daemon runs as a normal user. It needs newuidmap and subordinate IDs, and changes ports and networking.

## Which one do you have
at: lists its security options
docker info shows name=rootless or name=userns; plain Docker shows neither.

## Nested namespaces blocked
at: Docker's default seccomp profile
The default profile blocks unshare, so a container cannot build namespaces of its own.

## Why it matters
at: The same word means very different risks
Each step protects against something different, and remapping or rootless is a team decision.

## On your service
at: On every Docker host that runs your service
Run docker info on each host and ask the people who run servers what their daemon does.
