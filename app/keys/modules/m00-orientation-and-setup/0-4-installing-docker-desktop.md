# Key points · 0.4 Installing Docker Desktop

## What this lesson covers
at: what Docker Desktop is and what it puts on your laptop
What Docker Desktop installs, what to check before installing, and how to prove it works with docker version and a first container.

## The adapter
at: When you travel abroad with a laptop, you pack an adapter
Docker Desktop brings a Linux kernel to a Mac or Windows laptop: a small Linux VM (WSL 2 on Windows), Docker Engine inside it, the docker command with Compose and BuildKit, and a settings screen.

## Check before you install
at: Docker offers separate downloads for Apple silicon and Intel Macs
Know your processor, ask whether you may install it on a work laptop, and check the licence: larger companies need a paid subscription. Read Docker's current terms; Docker Engine on Linux needs none.

## Install and prove it
at: Download Docker Desktop from Docker's documentation site
Install, start, wait for the engine. docker version must show a Client and a Server part; no Server means Docker Desktop is not running. docker --version only shows the client.

## A first container
at: The second command runs a first container from
hello-world is downloaded, run and gone in seconds. In this course, --rm removes a container when it ends and --label course=docker marks it as course work. Resources settings limit the VM.

## Why it matters
at: Proving that both the client and the server answer now
A proven install, a settled licence and known VM limits save time and surprises later.

## On your team
at: Find out how your team gets Docker. Nothing here installs
Ask which Docker colleagues use, how tools get installed at your company, and whether there is a Docker subscription.
