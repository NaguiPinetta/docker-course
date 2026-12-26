# Key points · 6.2 The Dockerfile instructions

## What this lesson covers
at: what each everyday instruction does and when to use it
ARG, ENV, LABEL, COPY against ADD, RUN, USER, EXPOSE and VOLUME: what each one does, and what the image keeps.

## Luggage tag, packing list, locked box
at: Think of a luggage tag, a packing list and a locked box
Some instructions store facts in the image, some copy files, some run commands, and some exist only while the build runs.

## ENV stays in the image
at: sets an environment variable that stays in the image
Every container sees it, and docker run -e can still change it. Use it for settings the service reads at run time.

## ARG is for the build only
at: sets a build argument: a value you can change with
A running container does not see an ARG. It is not private: the value is stored in the image history, so never use it for a password.

## LABEL records where an image came from
at: stores key and value pairs in the image
Labels change nothing at run time. They help people and tools find out who made an image and from what.

## COPY or ADD
at: copies files from the build context into the image and does nothing else
ADD also unpacks a local tar file and can download a URL, so it is less obvious. Prefer COPY.

## RUN, USER, EXPOSE and VOLUME
at: has two forms. Plain text
Chain related steps with && in one RUN. USER picks who runs the service; without it, root. EXPOSE documents the port and VOLUME marks a place for state.

## Putting it together
at: Put together, notes-api's
A Dockerfile can say who it is, how it is set and who runs it. A backslash continues a line.

## Why it matters
at: Each instruction has one job
Knowing the job tells you where a setting belongs. ARG, ADD and a missing USER are traps, and labels answer "where did this come from" later.

## On your service
at: Open your service's Dockerfile. Reading it changes nothing.
List every ENV and ARG and look for secrets, look for ADD and USER, and read your image's labels.
