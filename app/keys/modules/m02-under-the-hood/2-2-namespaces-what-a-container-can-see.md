# Key points · 2.2 Namespaces: what a container can see

## What this lesson covers
at: the namespaces Docker gives every container
What a namespace is, which ones every container gets, the same process seen from inside and outside, turning one off with --pid=host, and where the host is with Docker Desktop.

## Partitions in an open-plan office
at: Picture an open-plan office where some desks get tall partitions
Same building, same power, but you only see your own desk. A container is an ordinary program with partitions around what it can see.

## Namespaces
at: The partitions are a Linux kernel feature called namespaces
A namespace gives a group of processes a private view of one kind of thing. The kernel stays one and the same; only the view differs.

## The namespaces of a container
at: the container sees only its own processes, and its first program gets the number 1
Processes, network (own address and ports), mounts (the image as root folder), host name (the short container ID) and shared memory, each private to the container.

## One process, two numbers
at: Inside the container, the main program is process 1
Outside, the same process has an ordinary number. The kernel keeps both; the namespace decides which one you see.

## Root inside is still root
at: Namespaces hide things; they do not by default turn that root into a harmless user
Container root is root on the kernel unless user namespaces map it to an unprivileged user, which is not on by default.

## Sharing a namespace on purpose
at: Options such as --pid=host or --network host skip one partition
Debugging tools use this. It removes part of the isolation, so use it only for a reason you can name.

## The host on Docker Desktop
at: Docker Desktop runs a small Linux virtual machine
Containers run inside that machine, so a Mac's own ps never lists them. On a Linux server the host is the server itself.

## Why it matters
at: Inside a container, localhost is the container itself, not your laptop
A database on the host is not at localhost. Debug from the right side of the partition, and remember namespaces alone are not a security boundary for root.

## On your service
at: Find out where your service's containers run and practise looking from both sides.
Know where the host is, compare inside and outside views of one container, and look for localhost in the service's settings.
