# Key points · 1.1 Shell commands you will use daily

## What this lesson covers
at: what a shell is and why you meet one in almost every container
The shell, the Linux folder tree, a dozen everyday commands, pipes, redirection and exit codes, and what to do when a slim image lacks a tool.

## A counter for the computer
at: Think of a shop counter with a bell
A shell takes one line, runs it, prints the result and waits for the next.

## Why containers need it
at: Almost every container you will meet is a small Linux system
There is no desktop inside a container. A shell is how you look around when something goes wrong.

## Command, option, argument
at: The parts of a command line
The command is the program, an option says how to run it, an argument says what to run it on. A # prompt means you are root.

## One tree from /
at: Linux has no drive letters
Every file sits under /. Settings are in /etc, programs in /usr, scratch space in /tmp, service code often in /srv or /app; /proc shows live processes.

## The daily dozen
at: print the folder you are in
pwd, ls and cd to move around; cat and head to read; grep and find to search; env, echo and which for settings and programs; mkdir to make folders.

## Pipes and redirection
at: Pipes and redirection join commands
A pipe sends one command's output into the next. > writes it to a file, replacing it; >> adds to the end.

## Exit codes
at: Every command ends with an exit code
0 means it worked, anything else means it failed; $? holds the last one. 127 means "command not found". Docker reads the same number.

## Slim images leave tools out
at: Slim images leave tools out
ps, curl, less or an editor are often missing on purpose. ls /proc still shows the processes.

## A throwaway shell
at: A shell inside a container
docker run --rm -it with an image and bash opens a shell; -i and -t connect your keyboard, --rm deletes the container on exit. Use sh where there is no bash.

## Why it matters
at: Containers are debugged from a shell
Debugging, reading every RUN line of a Dockerfile, and knowing that "command not found" is normal all start with these commands.

## On your service
at: Take the same commands to your service's repository
grep the code for the way your language reads environment variables, find the start command, and ask before opening a shell in a shared container.
