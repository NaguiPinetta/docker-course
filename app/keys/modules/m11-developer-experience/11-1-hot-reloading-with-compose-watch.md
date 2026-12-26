# Key points · 11.1 Hot reloading with Compose watch

## What this lesson covers
at: why editing code on your computer does not change a running container
Why a running container ignores your edit, and how Compose watch copies, restarts or rebuilds for you. You choose one of three actions for each folder.

## A copy made at build time
at: A running container works from a
A container runs a copy of your code made when the image was built. Edit a file on your computer and it does not notice. Compose watch carries the change across while you work.

## Three actions
at: There are three
`sync` copies the file. `sync+restart` copies it, then restarts. `rebuild` builds the image again. You choose by what the container does with that file.

## Pick by what the container does
at: - **`sync`**: copy the changed file into the running container
Use `sync` for files read fresh each time, `sync+restart` for code read once at start-up, and `rebuild` for anything the image builds from, such as dependencies or the search index.

## The watch block
at: `path` is on your computer, relative to the Compose file
`path` is a folder on your computer, `target` the folder in the container. A `rebuild` rule needs no target.

## Never sync what the image installed
at: If a Node project's
Packages built on your Mac are wrong for a Linux container. Put the dependency file under `rebuild` and keep installed folders out of watch.

## Why it matters
at: A save becomes a result in about a second
A fast loop keeps people testing in the container. A wrong action fails quietly: the container serves the old result.

## On your service
at: Open your service's Compose file and read
For each folder you edit, ask what the container does with it. That is the action. Put the watch rules in the override file.
