# Key points · 3.2 Ports, environment variables and names

## What this lesson covers
at: what each of its three parts means
Publishing ports, the address part, EXPOSE, settings with -e and --env-file, and unique container names.

## The front desk
at: Each room has its own phone, numbered from inside the room
A container has its own network. Publishing a port adds a line to the front desk's list: outside port to inside port.

## Three parts of -p
at: reads left to right
Address on your computer (127.0.0.1 is this computer only), a free host port, and the port the service really listens on inside.

## Leave out the address and it is open
at: publishes on every address your computer has
Without the address, anyone on your network can reach the service. For local work, always write 127.0.0.1.

## EXPOSE and environment variables
at: line in a Dockerfile is documentation
EXPOSE only documents a port. Settings travel as environment variables: -e KEY=value, or an env file with --env-file, whose values are taken literally.

## The setting and the mapping drift apart
at: and the mapping must change with it
Change the port the service listens on and the inside port of -p must follow, or requests reach a port where nothing listens.

## Not secret, and unique names
at: Anyone who can run
Every variable can be read back with docker inspect, so no passwords there. Container names are unique per Docker host.

## Why it matters
at: An open port is an open door
127.0.0.1 keeps services private, one image runs anywhere with different settings, and clash messages are quick to read.

## On your service
at: Look at how your service gets its port and settings
List the settings it gets, check every -p has an address, and read what a container really got with docker inspect.
