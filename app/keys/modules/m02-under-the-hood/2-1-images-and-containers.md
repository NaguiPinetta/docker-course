# Key points · 2.1 Images and containers

## What this lesson covers
at: why many containers can start from one image without copying it
What an image is, what a container is, how docker diff shows a container's own changes, and why removing a container loses them but keeps the image.

## A master and its copies
at: Think of a printed form and the copies people fill in
The master stays clean; each person writes on their own copy, and throwing a copy away leaves the master for the next person.

## An image is read-only
at: An image is the master. It is a read-only package of files
Files plus settings such as which program to start. Nothing changes an image once it exists; a new version is a new image.

## A container adds a writable layer
at: A container is one running copy. When Docker starts a container
Docker copies nothing. It lays a thin writable layer on top of the image: reads come from the image, writes and deletes land in the container's own layer.

## Many containers, one image
at: Ten containers from the same image share the image's files on disk
Each container has only its own writable layer, so a second one starts in about a second and costs almost no disk.

## Containers have a life
at: A container is created, runs, stops and is removed
A container has a name, a state and an exit code. An image just sits in the image store until you delete it.

## docker diff shows the changes
at: It lists every path the container changed, one per line
A means added, C changed, D deleted. A file deleted in a container is only hidden there; the image and other containers still have it.

## Removing a container loses its writes
at: Whatever the program wrote there is gone
The image is untouched, so the next container starts clean. Data you want to keep does not belong in the writable layer.

## Why it matters
at: If someone fixed a problem by editing files inside a running container
A hand-made fix lives only in that container. Restarting keeps the writable layer, removing does not, and growing writable layers use real disk.

## On your service
at: Look at how your team runs the service today. These commands only read.
List the containers and their images, run docker diff on one, and look for changes the next container would not have.
