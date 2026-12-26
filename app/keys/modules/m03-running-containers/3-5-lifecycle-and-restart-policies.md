# Key points · 3.5 Lifecycle and restart policies

## What this lesson covers
at: and the commands that move it between them
Container states, stop versus kill, the grace period, the four restart policies, and docker update.

## The states
at: A container moves through the same
Created, running, paused (frozen, answering nobody), exited (with an exit code, log and files kept) and restarting.

## Stop is polite, kill is not
at: sends the main program the terminate signal
docker stop sends SIGTERM, then kills after a grace period (exit 137). docker kill kills at once.

## Restart policies
at: start again only after a non-zero exit code
no, on-failure (optionally capped), unless-stopped, and always, which also restarts after Docker restarts. --rm and --restart never mix.

## A policy is not a fix
at: It brings a service back after a rare crash
A service that always fails just fails again; read the log. docker update changes the policy of an existing container.

## Why it matters
at: A laptop reboot or a rare crash should not need
Services come back on their own, clean stops protect data, and the wrong policy hides problems.

## On your service
at: Look at how your service is kept running today
Read its policy and restart count, time a stop, and find which setting restarts it on your platform.
