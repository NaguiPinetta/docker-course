# Key points · 0.3 Docker and the OCI standards

## What this lesson covers
at: the Open Container Initiative (OCI) and its three standards
The three OCI standards, what an image is made of, the programs behind the docker command, and the tools that share the same images.

## One standard, many tools
at: Docker made containers popular. As more tools appeared
Like the shipping box, images work everywhere because they follow agreed rules. The Open Container Initiative keeps three specifications: image, runtime and distribution.

## What an image is made of
at: archives of files. Each one holds the changes made by one build step
Layers of files, a config with the settings, a manifest naming config and layers by digest, and an index with one manifest per platform. The runtime specification says how to start a container; runc does it.

## Registries and Docker's parts
at: says how registries talk: an HTTP interface for pushing and pulling
All registries speak the distribution interface. The docker CLI is a client; Docker Engine does the work through containerd, which calls runc; BuildKit builds images.

## Not standards, and other tools
at: The Dockerfile is Docker's own recipe format
The Dockerfile and the Compose file are not OCI standards. Podman, Kubernetes and other builders use the same images and registries, so Docker does not lock you in.

## Why it matters
at: The image your team builds with Docker can run on Kubernetes
Images move between tools, digests name exact content, and the index lets one name work on Apple silicon and Intel.

## On your service
at: Find out which tools touch your service's images
Find out which tool builds the image, which registry stores it and what runs the containers in production.
