# Key points · 3.4 Logs, exec and attach

## What this lesson covers
at: where a container's log comes from
docker logs and its options, how long a log lasts, docker exec for extra commands and shells, and why attach can stop a service.

## Logbook, boarding, radio
at: The captain writes every event in the logbook
Three ways into a running container: read its log, go aboard with exec, or take the radio with attach.

## The log is what the program prints
at: Docker collects everything the main program writes
docker logs shows standard output and standard error. A program that logs to a file inside leaves it empty.

## Options and how long logs last
at: shows only the last 20 lines
--tail, -f (Ctrl+C ends only the logs command), -t and --since. The log survives stop and restart, and goes with docker rm.

## exec and attach
at: runs one more program inside the running container
exec runs extra tools that exist in the image, or a shell. attach connects to the main program: Ctrl+C there stops the service.

## Why it matters
at: Most "the container stopped" questions are answered by
The log is the first place to look, exec checks without changing the image, and attach plus Ctrl+C can stop production.

## On your service
at: Use the safe commands on your service. They only read.
Read the last 50 log lines, note if the log is empty, and see the user and files with docker exec.
