# Key points · 1.5 Programming languages and their runtimes

## What this lesson covers
at: what a language runtime is; the three families
Runtimes, the three families and what each puts in an image, libraries above and below the runtime, and why its version and CPU type matter.

## Sheet music and recordings
at: Think of sheet music
Some code needs a reader where it runs; some ships as a ready recording.

## The runtime
at: is the reader: the program that runs your code
A runtime is the program that runs your code plus its standard library. The image holds what the code needs, nothing more.

## Three families
at: The lines blur at the edges
Interpreted languages need the interpreter and the source; JVM and .NET need a virtual machine and the package; Go and Rust ship a binary, sometimes needing only the C library.

## Third-party libraries
at: Third-party libraries come from the language's own package manager
pip, npm, Maven, Cargo: listed in a file with a lock file, installed at build time, never at start.

## System libraries underneath
at: Under the runtime there are system libraries
Python's sqlite3 uses Debian's SQLite library. Compiled libraries may need a different build on Alpine.

## The version is part of the contract
at: Code written for one runtime version may not run on another
The image tag pins the runtime version and the system under it, ending "works on my laptop" arguments.

## So does the CPU
at: A runtime or a binary is compiled for one kind of processor
arm64 or amd64: Docker pulls the matching variant. Interpreted code rarely cares; interpreters and compiled libraries do.

## The simplest case
at: The practice service is the simplest case
notes-api needs only Python and its code. Your service will need more.

## Why it matters
at: The language decides the shape of the image
The language family decides what goes in, pinned versions prevent quiet bugs, and hidden system libraries break slimmer builds.

## On your service
at: Find out what your service's language needs
Find the runtime version, the library list and its lock file, and any libraries with compiled code.
