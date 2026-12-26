# Key points · 0.6 Meet the case: your service and notes-api

## What this lesson covers
at: the two services that run through this course
Your real service and the practice service notes-api, the container record, the course and practice folders, the one base image, and a first build and run.

## Your service
at: Pilots train in a simulator before they fly the real plane
Every At work step and milestone acts on a real service your team runs, read-only until the team agrees. The course never invents facts about it; you keep answers in the container record, marked decided, guess (?) or open.

## The simulator and the folders
at: is the simulator. It is a tiny notes API in Python
notes-api answers on 8080 with /health, /notes and /search, and has a slow index step on purpose. The course lives in ~/docker-course, practice in ~/docker-practice; setup scripts never delete or overwrite.

## One base image, one first Dockerfile
at: Every image you build starts from
python:3.15-slim-trixie is downloaded once; then almost every build works offline. The first Dockerfile starts from it, labels the image, copies the service, builds the index and says how to start it.

## Running it and checking it
at: You start the service with
-d runs it in the background, --name names it, and -p 127.0.0.1:8080:8080 publishes the port only on your computer. check.mjs builds, runs and asks /health for you; it needs Node 18 or later.

## Why it matters
at: notes-api is yours to break; your team's service is not
Practise where mistakes are free, write decisions down as you go, and start every later lesson from a working setup.

## On your service
at: Choose the one service you will follow through this course
Pick one service, find its repository and owner, list its container files, and put a copy of the container record where the team can review it.
