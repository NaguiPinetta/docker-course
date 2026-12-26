# Key points · 12.1 Docker Hub

## What this lesson covers
at: what a registry, a repository, a namespace and a tag are
How an image name is built, what Docker Hub is, why the name decides where a push goes, and what the pull limits mean.

## A library of images
at: Think of a big public library
The building is the registry, one shelf is a repository, the sticker on one copy is a tag, and the publisher's group of shelves is the namespace.

## Four parts of a name
at: A full image name has up to four parts
Registry, namespace, repository, tag: docker.io/library/python:3.15-slim-trixie.

## What Docker guesses
at: Docker lets you drop the parts it can guess
No registry means docker.io, no tag means latest, a one-word name means the namespace library. The short and long names are one image.

## Docker Hub
at: is the registry at
The default registry, run by Docker. Official images are in library; verified publishers are checked; everything else is community.

## The name decides where a push goes
at: The name decides where an image goes
acme/notes-api goes to Docker Hub, namespace acme, and needs a signed-in writer. dk-m12-notes-api alone aims at library and fails.

## This course never pushes to Hub
at: Signing in is
You give the image its Hub name with docker tag and stop there. Real pushes in this module go to a registry on your own computer.

## Pull limits
at: Hub is shared by everyone, so it limits pulls
Anonymous pulls are limited per IP address; signed-in and paid accounts get more. Trust the headers on your own network, not a remembered number.

## Why it matters: the name is an address
at: A missing registry or namespace sends your image somewhere
A wrong or missing part sends an image to a place you did not mean, or nowhere.

## Public means public
at: Anything inside an image you push to a public repository
Everything in a pushed public image is readable by the world, secrets included.

## CI and the allowance
at: A CI job that pulls the same base image
One shared address can run out of anonymous pulls and fail a build on a day nothing changed.

## On your service
at: Find out where your service's images come from
List every FROM and image: line, write its registry, and ask who owns the namespace and how CI signs in.
