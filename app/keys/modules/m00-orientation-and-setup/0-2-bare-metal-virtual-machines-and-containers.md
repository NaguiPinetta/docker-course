# Key points · 0.2 Bare metal, virtual machines and containers

## What this lesson covers
at: the three ways to run a service on a computer
Bare metal, virtual machines and containers: what each costs in speed, size and isolation, and how they stack, including the Linux VM inside Docker Desktop.

## Bare metal
at: means an operating system installed straight on a physical machine
One operating system on the hardware, nothing in between. Every application shares the same installed software, and moving means setting it all up again.

## Virtual machines
at: is a pretend computer made by software
A hypervisor splits one machine into several. Each VM boots a whole operating system with its own kernel: strong walls, any OS, but heavy and slow to start.

## Containers
at: has no kernel of its own. It is a group of ordinary processes
Processes on the host's kernel, kept apart by namespaces and control groups. They start like a program and carry only the app's files, but share the kernel, so the walls are thinner.

## They stack
at: These are not rivals; most real systems combine them
Cloud containers usually run in VMs. On a Mac or Windows laptop, Docker Desktop runs one small Linux VM and the containers inside it; a Linux server needs no extra VM.

## Choosing
at: Containers are the usual way to package and run a service today
Containers for most services; a VM for another operating system or strong walls; bare metal for work that needs all the hardware.

## Why it matters
at: A slow container may be a slow VM underneath
Problems land in different layers, containers are not secure by default, and your laptop's hidden VM makes it unlike the server.

## On your service
at: Find out how your service runs today. Asking and reading change nothing.
Find out whether it runs on physical servers, VMs, containers on VMs or a managed platform, and note Docker Desktop's resource settings.
