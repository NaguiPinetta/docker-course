# Key points · 1.2 Shell scripts for entrypoints

## What this lesson covers
at: what a shell script is; the shebang line
Shell scripts, the shebang, entrypoint scripts, set -e to stop on the first failure, and exec "$@" so the service gets the stop signal.

## A checklist before take-off
at: Think of the checklist a pilot reads before take-off
Short, in order, and nothing leaves if one item fails. Then the flight takes over.

## The entrypoint script
at: is that checklist for a container
A small script Docker runs first at every start: it prepares what the service needs, then starts the service.

## Commands in a file
at: A script is commands in a file
The first line, the shebang, names the reader: use #!/bin/sh, which every Linux image with a shell has. chmod +x makes the file executable.

## How Docker passes the command
at: How Docker uses it
ENTRYPOINT names the script and CMD names the service. The CMD words arrive as arguments, and "$@" stands for all of them, each kept whole.

## set -e
at: By default a script ignores a failed command
With set -e the script, and the container, stop at the first failing command instead of starting a broken service. set -u makes unset variables an error.

## exec "$@"
at: hand over and step aside
Without exec the shell stays PID 1 and does not pass on the stop signal, so docker stop ends in a kill. exec replaces the shell with the service.

## Keep it small
at: Keep the script small
No preparation needed means no script needed. Slow work such as installs belongs in the image build.

## Why it matters
at: A failed start should fail loudly
Failed starts stop at once with the error in the log, clean stops protect data, and you will read many such scripts in official images.

## On your service
at: Look at how your service starts today
Read ENTRYPOINT and CMD, check for set -e and exec, list what must happen before start, and time docker stop.
