# Key points · 6.7 Health checks

## What this lesson covers
at: the difference between a container that is running and a service that works
The HEALTHCHECK instruction, its timing options, the three states, and what Docker does with them.

## Lights on is not shop open
at: Think of a shop. The lights are on
Docker only knows the main process has not exited. A health check is a small command that asks "does it really work?" again and again.

## The HEALTHCHECK line
at: You add one with
It goes in the Dockerfile with timing options and a command in the list form.

## The command decides
at: Docker runs the command inside the container
Exit 0 means pass, exit 1 means fail. Here Python asks the service's own /health address, which answers 200 only when it can reach its database.

## Use a tool the image has
at: The slim Python image has no
CMD curl would fail every time and the container would report unhealthy. Use the language you already ship, or add a tool on purpose.

## Four timing options
at: each with a default if you leave it out
Interval, timeout, start period and retries, plus start-interval for checks during the start period. The start period gives a slow service time before failures count.

## Three states
at: A container with a health check starts as
It begins as starting, becomes healthy after a pass, and unhealthy after enough failures in a row. Read it in docker ps or docker inspect.

## What Docker does with it
at: On its own, plain Docker only reports
An unhealthy container keeps running. Compose can wait for healthy, and orchestrators can replace the container.

## Why it matters
at: Running" is not "working".
Without a check a hung service looks fine, ordering becomes reliable, and unhealthy tells you where to look first.

## On your service
at: Open your service's Dockerfile and Compose file. Reading changes nothing.
Look for a check and a health address, test that its tool is in the image, and read docker ps.
