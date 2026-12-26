# Key points · 12.5 Pulling by digest in production

## What this lesson covers
at: why a production file should name the exact image and not only a tag
Reading a digest from the registry, writing host/repository:tag@digest, what a digest does and does not promise, and how a team records it.

## Two ways to ask a courier
at: Think of two ways to ask a courier for a parcel
A tag is "the parcel marked FRAGILE", whatever is on the shelf today. A digest is a sealed parcel number: exactly that one, or nothing.

## Read the digest
at: Read the digest from the registry.
The push prints it on its last line, and docker buildx imagetools inspect shows it later without downloading. For several platforms it is the digest of the index.

## The digest in the production file
at: The production file carries the digest.
image: host/repo:tag@sha256:... Docker uses the digest and ignores the tag. A missing digest fails with manifest unknown, never with another image.

## What a digest does not promise
at: What a digest promises, and what it does not.
The bytes are the ones you tested, not that they are good. A pinned image gets no fixes by itself and says nothing about who built it.

## Record it
at: Who records it, and where.
Take the digest at release time, write it in the deploy record and the production file by pull request, promote the same digest to production, roll back by putting the old one back. Keep a tag on the image.

## Which lines are safe
at: Some lines in a production file are safe, and some only look it.
latest, no tag, 0.1 and even 0.1.1 can end up as another image because a tag can be moved. Only a digest cannot.

## docker ps hides the digest
at: One more fact from the Try it
docker ps shows only the tag. docker inspect --format with .Config.Image shows what the container was started from.

## Why it matters
at: The image in production is the one that passed your checks
Exactly what you tested, a swapped tag cannot reach production, rollback is exact. The price: someone moves the digest forward on purpose.

## On your service
at: Find out what your production environment really runs
Inspect a running container, compare the deployment file with what runs, find where digests would be recorded.
