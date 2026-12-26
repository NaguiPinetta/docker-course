# Key points · 6.4 Efficient layer caching

## What this lesson covers
at: how Docker reuses the result of a build step it has run before
When Docker reuses a build step and when it runs it again, and how to order a Dockerfile so everyday code changes rebuild in about a second.

## A careful cook
at: Think of a kitchen that preps a dish in stages
If only the herbs change, keep the sauce. Docker does the same with your build.

## Layers and the build cache
at: A Dockerfile is the same kind of recipe, and Docker is the careful cook
Each instruction makes a layer. Docker keeps old layers in its build cache and reuses one when the step and its starting point are unchanged. It prints CACHED.

## What counts as the same step
at: For most instructions it compares the instruction text and the layer it starts from
A COPY also compares the content of every copied file: one changed byte and it runs again. A RUN is judged by its text only.

## One miss rebuilds everything below
at: Each layer is built on the one before
Once a step runs again, every later step has a new starting point, so none of them can come from the cache.

## The problem with copying everything first
at: copies the whole folder. Edit one line of
Copying the whole folder before the slow step means any code change reruns that step, even when it does not depend on the code.

## Least-changing first, code last
at: Put the slow step after a
Copy only what the slow step needs, run it, and copy the application code at the end. A code change then touches only the last COPY.

## Dependencies are the usual slow step
at: In real services the slow step is installing dependencies
Copy the dependency list and its lock file, install, then copy the code. The list changes rarely; the code changes all day.

## Sometimes build without the cache
at: can keep old package versions for months
A cached RUN can hold stale packages. Build with --no-cache now and then, for example on a schedule in CI.

## Why it matters
at: If every code change costs minutes, people stop rebuilding
Fast rebuilds keep people testing what ships, save CI time, and explain most "why so slow?" and "why the old version?" questions.

## On your service
at: Open the Dockerfile of your service. Reading it changes nothing.
Find the slowest step, see what is copied before it, and time a rebuild after a one-line code change.
