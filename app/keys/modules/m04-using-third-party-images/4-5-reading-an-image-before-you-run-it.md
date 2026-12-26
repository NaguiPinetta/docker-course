# Key points · 4.5 Reading an image before you run it

## What this lesson covers
at: what an image says about itself before it runs
Read an image's user, entrypoint, command, environment, ports, volumes, labels, history and size, and its entrypoint script, before you trust it.

## The leaflet in the box
at: Think of the leaflet in a box of medicine
Read it before the first dose; it is already in your hand.

## The config is the leaflet
at: the settings the Dockerfile wrote into it
docker image inspect reads it from your disk. Nothing runs and nothing is downloaded.

## User, entrypoint and command
at: who the main process runs as. Empty means root
Empty user means root at start; many images switch user in their entrypoint script. Entrypoint plus Cmd is what docker run executes.

## Env, ports and volumes
at: variables set in the image, such as
A secret in Env is readable by anyone with the image. EXPOSE is documentation only. A declared volume with no mount becomes an anonymous volume on every run.

## Labels, stop signal and health
at: notes the publisher added, such as the source repository
Labels name source, version or licence. StopSignal and Healthcheck say how it stops and whether it reports health.

## History and size
at: tell you how it was built
Look for scripts fetched from the internet, layers you cannot explain and a size beyond the job.

## Read the entrypoint without starting it
at: prints the script and ends; nothing else runs
Use --entrypoint cat or grep with --rm to see whether it switches user, creates files or downloads anything.

## Why it matters
at: Two minutes of reading avoids surprises
Reading first avoids surprises, explains later behaviour and gives a review step a teammate can repeat.

## On your service
at: Read one third-party image your service uses. These commands only read.
Note user, entrypoint, command, ports and volumes, check whether the entrypoint switches user, and compare volumes with your mounts.
