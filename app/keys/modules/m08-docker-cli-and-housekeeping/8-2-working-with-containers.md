# Key points · 8.2 Working with containers

## What this lesson covers
at: commands as a set: creating, starting, stopping and removing
The container commands, how to find containers and read their exit codes, and how to prune safely.

## The coat check
at: Picture the coat check at a theatre
A coat stays on its hook after the owner leaves. A stopped container stays too, until someone removes it.

## Stopped is not gone
at: A container is the coat
Its name, files, log and exit code stay after the process ends. Useful for finding out why it failed, and how a computer fills up.

## One command family
at: is two steps in one
docker run is create plus start. Then stop, restart, kill and rm. docker ps and docker rm are the short forms.

## Finding containers
at: shows running ones only. Add
Add -a to see all containers, then narrow with --filter and choose columns with --format.

## Filters that help
at: keeps containers with that label. A container also gets
A container also gets the labels of its image. status=exited and exited=3 find stopped ones and a given exit code.

## Reading the status
at: chooses the columns. The
Up means running. Exited (0) ended normally. Any other code means an error.

## Removing
at: removes a stopped container. A running one
A running container is refused unless you add -f. Add -v to remove its anonymous volumes. Give names, not patterns.

## An image in use
at: A stopped container still refers to its image
docker image rm is refused with a conflict until the containers that use the image are removed.

## Copy and look
at: copies out of a container, running or not
cp copies files in or out. stats shows CPU and memory once with --no-stream. top lists the processes and their users.

## Prune takes every stopped container
at: It removes every stopped container
That includes created ones. Docker's warning says all stopped containers even with a filter, so preview with the same filters, and read the log first.

## Why it matters
at: Exited (0) and Exited (137) are very different stories
Exit codes answer what happened, old containers hold images, and pruning without a filter is guessing.

## On your service
at: Read-only first.
Count your stopped containers, look for codes other than 0 and save a crash log before removing. Agree with your team before pruning shared machines.
