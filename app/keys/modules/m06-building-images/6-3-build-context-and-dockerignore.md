# Key points · 6.3 Build context and .dockerignore

## What this lesson covers
at: what the build context is and what
The build context is the folder Docker sends to the builder. This lesson shows how to keep private and unneeded files out of it.

## Packing a removal van
at: Think of packing a removal van
The van takes whatever is in the room you point at. Docker sends the whole folder, and COPY . . takes everything in it into the image.

## Two costs of a careless context
at: That has two costs
Size and time: a 20 MB scratch file is sent on every build. Secrets: a local .env goes into the image, and a later RUN rm does not remove it from the earlier layer.

## The .dockerignore file
at: file is the tape. It sits in the context's root
It lists the paths Docker must leave out of the context. Ignored files are never sent, so COPY cannot copy them. It looks like .gitignore.

## How the patterns match
at: This is where it differs from
Patterns match from the context root. *.pyc skips only the top folder; use **/*.pyc for every folder. A leading ! brings a path back, and the last matching line wins.

## What to leave out
at: Anything the image does not need and anything private
The .git folder, .env files and keys, local data and caches, and folders the Dockerfile builds itself. Your team will have its own list.

## Two things to know
at: The Dockerfile and .dockerignore are still read by Docker
If they are not listed, COPY . . copies them into the image. And never ignore what the build needs, such as seed/ here.

## Why it matters
at: Secrets stay out of images
The cheapest defence is that the file is never in the build. Builds start faster, and images are smaller and cleaner.

## On your service
at: Look at your service's context. Reading changes nothing.
Look for a .dockerignore, compare it to .gitignore, read the transferring context line of a build, and look inside an image.
