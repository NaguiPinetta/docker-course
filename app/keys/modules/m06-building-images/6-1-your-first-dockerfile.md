# Key points · 6.1 Your first Dockerfile

## What this lesson covers
at: what a Dockerfile is; how Docker reads it from top to bottom
A Dockerfile is a recipe for an image. Six instructions make a minimal one, and docker build turns it into an image you can run.

## A recipe card for an image
at: Think of a recipe card taped inside a cupboard
A Dockerfile is a text file kept next to the code. Each line is an instruction, and Docker builds the image from top to bottom, one layer per line.

## The practice Dockerfile
at: Here is the whole Dockerfile for the practice service, notes-api
Six lines: a base image, a folder, the files, a build step, a port note and a start command.

## FROM, WORKDIR and COPY
at: names the image to start from: the base image
FROM picks the base image and comes first. WORKDIR sets the folder for later steps. COPY brings your files into the image.

## RUN, EXPOSE and CMD
at: runs a command while the image is being built
RUN runs once at build time and saves the result. EXPOSE only records the port. CMD, in exec form, is what a container runs when it starts.

## Building with the dot
at: Building. docker build -t dockercourse/notes-api:first
docker build reads the Dockerfile in the folder you name. The dot is this folder, and its files are the build context COPY can see.

## Build time and run time
at: Build time and run time are different moments
RUN and COPY happen once, when you build. CMD happens every time a container starts. Do not put a start-up step in RUN.

## Why it matters
at: The recipe lives with the code
Anyone and CI build the same image, six lines are easy to read, and every later lesson is a change to this file.

## On your service
at: Look at how your service is built today
Find the Dockerfile, read it as sentences, and check that it builds on your computer without extra steps.
