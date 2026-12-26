# Key points · 11.5 When not to containerise the dev loop

## What this lesson covers
at: what the "dev loop" is (edit, run, look, repeat)
The dev loop is edit, run, look, repeat. Containers can run it, but each layer costs something; decide with a measurement.

## Road and stand
at: A cyclist can train on the road
Neither the road nor the stand is right. Ask whether the container makes this loop better for this service and team.

## What containers give and cost
at: **What containers give the loop.**
They give production's system, easy services and a clean start. On Docker Desktop they cost a virtual machine, slower shared files and an extra step.

## Measure it
at: On the practice service the numbers are small
Tests took about 0.6 s on the Mac and 1.4 s in a container. A code change took 0.8 s to arrive; an image rebuild about 16 s.

## Four situations for the host
at: 1. **The code is easy to run natively
Portable code, tools a container cannot have, tight memory, and a fast cycle that matters more than parity.

## The mixed setup
at: **The mixed setup.**
Your code on the host, its database in a container on `127.0.0.1`. Keep one check that builds and runs the real image on every change.

## Why it matters
at: **A slower loop is a hidden tax.**
Seconds add up. A tool nobody wants gets bypassed. Decide with a number, not a habit.

## On your service
at: Do the same with your service.
Time a full loop both ways, ask what the container gives your service, and check that the real image is built on every change.
