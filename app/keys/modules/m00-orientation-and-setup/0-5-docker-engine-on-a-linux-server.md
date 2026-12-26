# Key points · 0.5 Docker Engine on a Linux server

## What this lesson covers
at: how Docker runs on a Linux server without Docker Desktop
Installing Docker Engine on Debian or Ubuntu from Docker's apt repository, running it as a service, and why the docker group is as powerful as root.

## No adapter needed
at: A laptop needs a travel adapter abroad; a device built for the local socket does not
A Linux server already has the kernel containers need, so there is no VM. Docker Engine is the same engine and CLI as in Docker Desktop, packaged as system packages, with no subscription.

## Docker's own repository
at: Debian and Ubuntu have their own Docker packages, often older
Docker's guide adds its own apt repository for current packages. The release codename and the processor architecture decide which packages apt fetches. Copy the current steps from Docker's install page.

## The install steps
at: install the tools to fetch a key
Fetch Docker's signing key, add the repository, install docker-ce, the CLI, containerd, BuildKit and Compose. systemctl status docker shows the service; sudo docker run hello-world proves it works.

## The docker group is root
at: The engine listens on a
Only root and the docker group may use the engine's socket. Anyone who can talk to the engine can start a root container with the server's disk inside, so give the group only to people who would get root anyway.

## Rootless mode
at: is the safer option. The engine itself runs as your normal user
The engine runs as a normal user, so a breakout gets only that user's rights. It costs some setup and features, such as low ports.

## Why it matters
at: Even if your laptop runs Docker Desktop, the servers are where your service lives
Production runs on Linux hosts, the docker group is a root key, and the same commands work on laptop and server.

## On your servers
at: If your team runs servers with Docker, look at them
Read docker version and systemctl status docker, list the docker group with getent group docker, and find how new servers get Docker.
