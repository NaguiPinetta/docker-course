# Key points · 9.4 Reaching the host and other services

## What this lesson covers
at: what `localhost` means inside a container
localhost, reaching your own computer, reaching another container, and keeping addresses in settings.

## My desk
at: Think of a person who says "call me at my desk"
Localhost means whoever is speaking, so what it points at depends on where you are.

## localhost is the container
at: Inside a container, `localhost` and `127.0.0.1` mean
Only the container itself. A service calling localhost for its database finds nothing there: "connection refused".

## Your own computer
at: A container often needs a program that runs outside Docker
Docker Desktop gives every container the name host.docker.internal for your computer, even for a program listening only on 127.0.0.1.

## Linux needs it added
at: A plain Docker Engine on Linux does not define
Add --add-host host.docker.internal:host-gateway. On Linux the host program may also need to listen beyond 127.0.0.1 (docs, not tried).

## Another container
at: Put both on one network and use the name or alias
No detour through the host and a published port.

## Addresses are settings
at: The same service needs three different addresses for the same database
Read the address from an environment variable and let the run command supply it. The program stays the same.

## Why it matters
at: One look at what `localhost` means saves an hour
Settings make one build run everywhere. A container that can call your computer can call whatever listens there.

## On your service
at: Read-only first.
Search settings and code for localhost and bare IPs, and list who expects containers to call a laptop.
