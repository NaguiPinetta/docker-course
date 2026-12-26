# Key points · 4.4 Command-line tools in a container

## What this lesson covers
at: running a command-line tool from an image instead of installing it
Run a tool from a pinned image on your own folder, keep the files it writes yours with --user, and shorten the command with an alias.

## Borrow, don't buy
at: Think of a tool library
Borrow the drill for an afternoon; nothing stays in your cupboard.

## Tools ship as images
at: Many tools ship as images
Run a tool in a container that sees only the folder you give it and is removed when the tool ends.

## The pattern
at: removes the container when the tool ends
--rm cleans up, -v "$PWD":/work shows your real folder at /work, -w /work starts there, then the pinned image and the command.

## A newer bash without installing it
at: is a Docker Official Image with a recent bash
A Mac ships an old bash. The bash image runs newer scripts without touching your system.

## Who owns the files
at: Many tool images run as root, user number 0
On Linux, files the tool writes belong to root. Docker Desktop hides this; Linux colleagues and CI see it.

## Run the tool as you
at: print your user and group numbers
--user "$(id -u):$(id -g)" makes the files yours everywhere. Add -e HOME=/tmp for tools that need a home folder.

## An alias keeps it short
at: In your shell's startup file
Single quotes fill in $PWD and your user number each time the alias runs. -i passes keyboard input through.

## What it costs
at: Each run starts a container, about 0.2 seconds here
Slower in tight loops, only the mounted folder is visible, and add --network none when the tool needs no network.

## Why it matters
at: The tag in the command, or in a script in the repository
The same version everywhere, nothing to install, and a tool that sees one folder, not your whole disk.

## On your service
at: Look for tools your team installs by hand that could run from an image
Find hand-installed tools and their versions, look for a pinned image for one, and check CI docker run lines for --user.
