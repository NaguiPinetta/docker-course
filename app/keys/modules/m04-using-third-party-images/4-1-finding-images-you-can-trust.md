# Key points · 4.1 Finding images you can trust

## What this lesson covers
at: where third-party images come from
Who publishes an image, what the Docker Hub badges mean, images on a publisher's own registry, and the signals that an image is looked after.

## Pharmacy or market stall
at: Think of buying medicine
The same name can be on a trusted box and an unknown one. Only the label tells them apart.

## Anyone can publish an image
at: is one your team did not build
Anyone with a free account can publish on Docker Hub, so an image's name alone tells you nothing.

## The name tells you the publisher
at: belongs to Docker's own curated set
No slash: a Docker Official Image. A slash: an account's image. A host name in front: another registry.

## Three badges
at: Docker reviews them, their build files are public on GitHub
Docker Official Image, Verified Publisher and Sponsored OSS say who stands behind an image, not that it fits you or is free of holes.

## A publisher's own registry
at: That is normal. Check that the project's own website
Images on ghcr.io, Quay or a cloud registry are fine when the project itself links to that exact name.

## Signals to check
at: a public repository with the Dockerfile and the build scripts
Public source, docs on variables, ports, volumes and user, recent updates, version tags to pin, and an issue tracker that answers.

## Pull limits
at: Docker Hub limits how many images can be pulled anonymously
Anonymous pulls are limited; shared networks and CI runners can hit the limit. Docker's docs have the current rules.

## Why it matters
at: A database container gets your data and often a password
An image runs with the access you give it, unmaintained images keep old holes, and lookalike names are easy to publish.

## On your service
at: List the third-party images your service uses. These steps only read.
Collect every FROM and image: line, note the publisher, badge and last update, and mark anything doubtful.
