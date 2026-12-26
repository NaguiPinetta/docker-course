# Key points · 3.3 Foreground, detached and interactive

## What this lesson covers
at: the three ways a container can be connected to your terminal
Foreground, detached and interactive runs, what -i and -t each do, Ctrl+C in each case, and detaching with Ctrl+P Ctrl+Q.

## Three ways to watch a pot
at: Think of three ways to watch a pot on the stove
Stand and watch, walk away, or stay and stir: a container's program has the same three links to your terminal.

## Foreground
at: connects the program's output to your terminal and waits
You see every line and get the exit code. Ctrl+C is passed to the program, which stops.

## Detached and interactive
at: starts the container, prints its ID and gives you the terminal back
-d runs it in the background; Ctrl+C no longer touches it. -i keeps input open, -t gives a terminal; -it opens a usable shell.

## Pipes, detaching and choosing flags
at: sends a file from your computer into a program in the container
A pipe needs -i without -t. Ctrl+P Ctrl+Q leaves a -it container running; docker attach comes back. Services -d, shells -it --rm, pipes -i.

## Why it matters
at: In the foreground it stops your service
Ctrl+C means different things per mode, scripts and CI have no keyboard for -t, and a throwaway shell shows any image in seconds.

## On your service
at: Look at how containers are started in your team's scripts and CI
Check each docker run in scripts and CI has the right flags, look for -it without a person, and open a shell in your image.
