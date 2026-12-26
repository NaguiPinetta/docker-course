# Key points · 1.6 What a service needs to run

## What this lesson covers
at: the questions that describe what any service needs to run
The questions that profile any service, how to answer them by reading code and by watching it run, and writing them down as a service profile.

## A walk-through before the move
at: Think of moving a small shop to a new building
Before packing, list what needs power, which doors are used, what stock must not be lost.

## The service profile
at: Putting a service in a container is that move
A container holds nothing you did not bring, so walk through what the service needs first and write it on one page.

## Six questions
at: Six questions describe almost any service
What runs it, how it starts, where it listens, what it is told, what it reads and writes, and who it talks to; plus health and stopping.

## The details of each
at: The runtime and its version
Runtime and packages, start command, ports, settings with defaults, secrets by name only, files that must survive, and every service it must reach.

## Read, then watch
at: Two ways to find the answers
Read the code and docs, then run it: docker logs shows what it printed, docker top its processes, docker diff the files it changed.

## The honest witness
at: is the honest witness
docker diff shows the database and also Python's .pyc caches: a service writes more places than its docs say.

## Mark what you know
at: Mark what you know and what you guess
Mark each answer decided, guess (?) or open, with a name next to every open one.

## Why it matters
at: Every later step reads the profile
Dockerfile, run command, volumes and Compose each answer a line; an unlisted written file loses data; a hidden setting breaks deployments.

## On your service
at: Start the profile of your real service
Fill the kit's service profile from the code, then from logs, top and diff after a few requests. Name secrets, never copy values.
