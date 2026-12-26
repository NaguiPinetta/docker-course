# Key points · 9.3 Host and none networks

## What this lesson covers
at: the `none` network and when a container should have no network at all
What none and host give and take away, and why host differs on Docker Desktop and Linux.

## Two extremes
at: Think of two extremes
A room with no door, or no room at all. None and host are the extremes; bridge networks sit between.

## The none network
at: gives the container its own network namespace
Only the loopback interface. The service runs, but nothing goes out or comes in. Use it for work that needs no network.

## Publishing on none
at: There is no address for Docker to forward to
Docker accepts -p on none without a warning and publishes nothing. Leave it off.

## The host network
at: skips the network namespace
The container uses the network of the machine Docker runs on: its port is the machine's port, with no forwarding.

## What host costs
at: **What `host` costs.**
Look at the three costs below: no isolation, -p ignored, port clashes.

## No isolation
at: The container sees every interface and every port of the machine
The service is open on every address unless it binds to 127.0.0.1 itself. -p prints a warning and is discarded. Ports can clash.

## Docker Desktop is different
at: On a Mac or Windows PC, "the host" for a container
The host is Docker's virtual machine, so your own 127.0.0.1 has nothing on it. On Linux the same command answers.

## Why it matters
at: A job that cannot reach the network cannot leak data
None is a cheap safety measure, host removes the walls, and a tutorial for one system often fails on the other.

## On your service
at: Read-only commands first.
Find containers on host or none, jobs that need no network, and which machine runs each one.
