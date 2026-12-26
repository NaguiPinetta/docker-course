# Key points · 2.3 Control groups: what a container can use

## What this lesson covers
at: how Docker turns --memory and --cpus into kernel limits
What a cgroup is, how Docker's flags become kernel limits you can read inside the container, and what happens when a container hits a memory or a CPU limit.

## A meter and a breaker per desk
at: Back in the open-plan office, partitions decide what each desk can see
Partitions limit what a desk sees, not how much power it uses. One heater can still trip the fuse for the whole floor.

## Control groups
at: is a group of processes whose use of memory, CPU time and other resources the kernel counts
Every container gets its own cgroup. Without options it is only counted, not limited, and may use the whole machine.

## Flags become kernel settings
at: Docker writes the number 67108864 (64 times 1024 times 1024 bytes)
--memory 64m becomes memory.max, --cpus 0.5 becomes cpu.max. The container reads them as plain files under /sys/fs/cgroup.

## cgroup v2
at: These file names belong to cgroup v2
Current distributions and Docker Desktop use cgroup v2. Older servers with cgroup v1 keep the same limits under other file names.

## Memory has a hard edge
at: Memory cannot be handed out more slowly
Past the limit, the out-of-memory killer stops the biggest process. The container exits with 137, docker inspect says OOMKilled true, and the log often says nothing.

## CPU is stretched, not cut
at: A CPU limit never kills anything
A program that wants more CPU is paused for part of each period, so the same work just takes longer.

## Some programs read the wrong number
at: and nproc still report the whole machine inside a limited container
A runtime sizing itself from /proc/meminfo can plan for memory it will never get. On Docker Desktop the whole machine is its Linux virtual machine.

## Why it matters
at: Without a limit, a memory leak in one service can push the whole host into trouble
A greedy container can starve the rest; exit code 137 points to a memory kill; slow may be a CPU limit, not a bug.

## On your service
at: Find out what limits your service runs with today. These commands only read.
Read the limits with docker inspect, look for OOMKilled and 137 in past stops, and ask who owns limits set on a platform.
