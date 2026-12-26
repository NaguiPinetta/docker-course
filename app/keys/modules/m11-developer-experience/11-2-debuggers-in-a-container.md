# Key points · 11.2 Debuggers in a container

## What this lesson covers
at: why a debugger needs a network door into the container
How a debug server inside the container and your editor outside talk over a port, and why that port needs `127.0.0.1` in front.

## A door into the room
at: A debugger is like a doctor who can pause
A debugger needs a door into the container. A small debug server runs beside your program and listens on a port; your editor connects to it.

## Two halves, one protocol
at: The usual design has two halves
The editor is the client and speaks the Debug Adapter Protocol. For Python the server is debugpy.

## Two addresses, two meanings
at: **Two addresses, two meanings.** Inside the container
Inside, `0.0.0.0` is needed so the published port can reach it. Outside, `127.0.0.1:4521:5678` means this computer only; `4521:5678` means every interface. The port has no password.

## Path mapping
at: **Path mapping.** The container sees your code
The editor must map your folder to the container's folder, or breakpoints stay grey.

## Keep it out of the image you ship
at: **Keep the debugger out of the image you ship.**
Install the debugger only in the `dev` stage. The `runtime` stage has none. Restarts drop the session, so you attach again.

## Why it matters
at: **Breakpoints beat print statements**
Breakpoints show the whole state. An open debug port is a remote shell. Debugging in the container finds the bug where it lives.

## On your service
at: Read your Compose files and Dockerfile. Nothing changes.
Check every published port for `127.0.0.1`, find where the debugger is installed, and look for a path mapping.
