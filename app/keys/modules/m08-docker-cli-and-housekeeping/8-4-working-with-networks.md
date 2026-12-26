# Key points · 8.4 Working with networks

## What this lesson covers
at: commands: create, ls, inspect, connect, disconnect
The network commands, starting a container on a network, listing who is on it, and why a used network cannot be removed.

## A meeting room with a badge reader
at: Think of a meeting room with a badge reader
Containers are people and the network is the room. Inside, you can call each other by name.

## Only the commands here
at: This lesson is only the commands
How a bridge network works is Module 9.

## Three built-in networks
at: always lists three networks
bridge, host and none are built in and cannot be removed. Others come from tools or Compose projects.

## Your own network
at: makes a user-defined bridge network
Label it when you create it, then filter on the label to see yours alone.

## Joining and leaving
at: Start a container on it with
--network goes before the image name. connect and disconnect add or remove a container later. A container can be on several networks.

## Who is on it
at: prints the names of the containers on the network
network inspect with a range template lists the container names.

## Reach by name
at: Put a container on a network when you start it with
On a network you created, containers reach each other by container name. On the default bridge that lookup fails.

## Removing
at: is refused while a running container is on the network
Docker refuses and lists the running containers on the network. A stopped container does not block removal, but it cannot start afterwards.

## Pruning networks
at: removes the networks no container uses
Preview with the same filters. Unfiltered, it removes the networks of every stopped project, and they fail to start next time.

## Why it matters
at: A container's IP address changes at every start
Names beat addresses, separate networks isolate, and leftover networks block a clean start.

## On your service
at: Read-only commands first.
List the networks, see who uses each, and agree with your team before changing networks that other services use.
