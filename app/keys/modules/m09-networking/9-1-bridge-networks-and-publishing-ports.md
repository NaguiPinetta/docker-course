# Key points · 9.1 Bridge networks and publishing ports

## What this lesson covers
at: the default bridge network that every container joins
How a container gets a private address, why nothing outside can use it, and how publishing a port opens a door on purpose.

## The front desk
at: Think of an office building with a front desk
Rooms have extensions; outsiders cannot dial them. A forwarding rule at the front desk is what publishing a port is.

## The default bridge
at: When you run a container and say nothing about networks
Docker plugs the container into a virtual switch called bridge and gives it a private address. Containers on it reach each other by address and reach the internet through NAT.

## Nothing comes in by itself
at: The private address is not a way in
On Docker Desktop the bridge is inside a virtual machine, so a call from your computer times out. On Linux it answers, but the address changes with every new container.

## Publishing listens on an address
at: tells Docker to listen on port 4500 of your computer's address
Docker listens on the host address and port you name and forwards to the container port.

## The address in front of the port
at: Always name the host address in front of the ports
127.0.0.1 means this computer only. No address means 0.0.0.0, every network the computer is on.

## EXPOSE and -P
at: only documents the port
EXPOSE is a note. A capital -P publishes every exposed port on a random host port on every address: avoid it.

## Linux firewall
at: According to the Docker documentation (not tried here)
On Linux, Docker's own firewall rules for published ports can let traffic in even when yours say no.

## One host port, one container
at: A host port can serve only one container
A second container on a taken port is refused, "port is already allocated", and stays created until you remove it.

## Why it matters
at: The address in front of the port is a security setting
Publishing decides who can reach the service, private addresses are not stable, and refused versus timed out point at different faults.

## On your service
at: Read-only commands first.
List what your containers publish with docker ps and docker port, and look for ports with no address in front.
