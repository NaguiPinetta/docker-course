# Key points · 12.2 Other registries

## What this lesson covers
at: why teams use a registry other than Docker Hub
The first part of a name chooses the registry. You start a small registry on your own computer, push to it, look inside and pull back.

## Post boxes
at: Think of post boxes
The letter is the same wherever you post it. The address on the box decides who collects it, and Docker Hub is only the default one.

## The host is the first part of the name
at: The first part of the name is the address
Text before the first slash with a dot or a colon (or localhost) is a registry host. A name with no host means Docker Hub.

## Why not only Docker Hub
at: Why not only Docker Hub?
Teams choose by sign-in, data location, private repositories and what sits next to the registry. All of them speak one protocol, so the commands match.

## What differs
at: Every one of them speaks the same protocol
Only the sign-in and the settings around it differ, for example ECR's setting that refuses a second push to a tag.

## A registry is a container
at: The registry itself is an ordinary container
registry:3.1.5 listens on 5000, keeps data in /var/lib/registry and has no sign-in, so publish it on 127.0.0.1 only and keep its data in a labelled volume.

## No sign-in, no network
at: A registry reachable from the network with no sign-in
Anyone could replace the image your servers pull. Docker allows plain HTTP only for loopback addresses; other hosts need TLS.

## Two commands
at: Pushing is two commands
docker tag gives the image the registry's name; docker push sends that name. The host must be in the name.

## Looking inside
at: The registry also has a small HTTP API
/v2/_catalog lists repositories and /v2/<repo>/tags/list lists the tags of one.

## Why it matters
at: The team that runs the registry controls who may push
Where an image lives decides who can change it; a local registry is a safe place to practise; a missing host sends a push to Docker Hub.

## On your service
at: Find out what registry your team uses
Find the host, the repository, its tags, and who may push and pull.
