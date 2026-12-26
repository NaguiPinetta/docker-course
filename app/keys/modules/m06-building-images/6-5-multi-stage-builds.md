# Key points · 6.5 Multi-stage builds

## What this lesson covers
at: why the tools that build a service should not ship with it
Several FROM lines make stages. Name one with AS, copy files between stages with COPY --from, and stop early with --target.

## The kitchen and the dining room
at: Think of a restaurant kitchen and the dining room
Nobody carries the whole kitchen to the table. A one-stage image does: its compiler and build tools stay in the layers.

## Stages
at: A multi-stage build fixes that inside one Dockerfile
Each FROM starts a fresh stage. The last stage is the image you ship, and it takes only the finished files from the others with COPY --from.

## The two halves
at: Read it in two halves
The build stage makes the index. The final stage starts clean and copies in the index and the code. The builder and seed data stay behind.

## Cache and target
at: Each stage's steps are cached like any other
Steps that match an earlier build are reused, even from a one-stage Dockerfile. --target build stops at that stage, for example to look inside it.

## How much it saves
at: It depends on what the build stage needed
Large for a compiler or a front end with many dev packages. Small here, about 1 MB, because the build stage is a tiny script.

## Why it matters
at: Smaller images
Less to pull and store, less for an attacker to use, and one file and one build command for laptops and CI.

## On your service
at: Open your service's Dockerfile. Reading it changes nothing.
Count the FROM lines, list what the image needs to build and what it needs to run, and read docker history for big layers.
