# Key points · 0.1 What containers are and why we need them

## What this lesson covers
at: what a container image and a container are, in plain terms
What images and containers are, the "works on my machine" problem they solve, and what travels inside an image and what does not.

## Pack it once
at: Think of how goods were shipped before the steel shipping container
A standard box let every port handle any cargo the same way. Software differs from laptop to laptop to server: "it works on my machine".

## Image and container
at: is a package that holds everything an application needs to run
An image is a read-only package: code, runtime, libraries and operating-system files, named like python:3.15-slim-trixie. A container is a program running from it, fenced off by the host's kernel.

## Three places
at: the code, the language runtime, the libraries, the operating-system files, and anything produced
In the image: code, runtime, libraries, system files. From the host: kernel, CPU, memory, disk, network. From outside at start: settings, secrets and data that must survive.

## notes-api and Docker
at: This course uses a tiny service called notes-api
The practice service needs Python and its code, builds a search index at build time and writes notes to /data. Docker builds images, stores them, moves them to and from registries and starts containers.

## The costs
at: They are not free. You learn new tools
New tools, images to keep updated, thinner walls than a virtual machine, and a container runs your bugs too.

## Why it matters
at: The image you tested is, byte for byte, the image that runs in production
The same thing runs everywhere, new people start in minutes, services stop clashing, and most real problems are about what lives outside the image.

## On your service
at: Think of one service your team runs. Nothing here changes anything
Count the setup steps for a new person, look for a Dockerfile or compose.yaml, and list what the service needs from outside.
