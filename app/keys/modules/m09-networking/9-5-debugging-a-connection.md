# Key points · 9.5 Debugging a connection

## What this lesson covers
at: a fixed order of questions for "I cannot reach my container"
The ladder, what each error text means, and testing from inside without installing anything.

## Check in order
at: Think of a call that does not connect
Each check rules out one part. A failed connection has a short list too.

## Read the error
at: The words tell you where the call stopped
Refused: nobody listens. Timed out: never arrived. Empty reply: arrived and was dropped, so the container's side is wrong. Bad address: the name was not found.

## The ladder
at: Climb it from the bottom
Running, forwarded, works from inside, listening address, shared network, something in between. Stop at the first rung that fails.

## Test from a second container
at: Testing from inside, without installing anything
Slim images lack netstat and curl. Run a throwaway container with --network container:NAME: it shares the target's network and changes nothing.

## Read netstat
at: In the Local Address column
0.0.0.0:8080 is every address, good. 127.0.0.1:8080 is inside only: the fault of this lesson.

## A mapping has two numbers
at: forwards to port 80; if the service listens on 8080
The right-hand number of docker port must be the port the service listens on.

## Why it matters
at: Climbing the ladder finds most faults in three commands
Order beats guessing, the error points at a rung, and nothing is installed.

## On your service
at: Read-only commands first. When something fails to connect
Check ps and port, run netstat from a second container if allowed, and find the setting for the listening address.
