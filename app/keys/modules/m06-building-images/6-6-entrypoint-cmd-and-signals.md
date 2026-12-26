# Key points · 6.6 ENTRYPOINT, CMD and signals

## What this lesson covers
at: what `ENTRYPOINT` and `CMD` each set and how they combine
ENTRYPOINT and CMD, their shell and exec forms, and why the form decides whether docker stop works.

## A shop assistant told to close
at: Think of a shop assistant who is told
If the message reaches the person in charge, they lock the till. If it goes to a doorman who passes it on to nobody, they keep working until someone pulls the plug.

## ENTRYPOINT is the program, CMD its arguments
at: say what a container runs when it starts
docker run image args replaces CMD, and docker run --entrypoint replaces the program. One image can serve, run a one-off script or open a diagnostic.

## Two forms
at: The square-bracket list
The list form (exec form) starts the program directly. Plain text (shell form) starts /bin/sh -c, and the shell starts your program.

## What docker stop sends
at: A signal is a short message the operating system sends
docker stop sends SIGTERM to process 1. After the grace period it sends SIGKILL, which ends the process with no clean-up. The grace period is a setting.

## Why the form matters
at: In the shell form, process 1 is the shell
The shell does not pass SIGTERM on, so Docker waits and kills the service: exit code 137. In the exec form the service exits at once with code 0.

## Other ways round it
at: Two other ways round it exist
A script entrypoint should end with exec. docker run --init passes signals on, but you have to know to add it, so the exec form is the better default.

## Why it matters
at: Deploys stop waiting
A service that handles SIGTERM stops in a fraction of a second, finishes its writes, and one image can be used in many ways.

## On your service
at: Open your service's Dockerfile and, if you have one, its Compose file
Check the form of CMD and ENTRYPOINT, read the script's last line, and see what process 1 is.
