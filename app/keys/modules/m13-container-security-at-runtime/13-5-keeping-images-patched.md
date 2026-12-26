# Key points · 13.5 Keeping images patched

## What this lesson covers
at: why an image that was safe on the day you built it is not safe a month later
Images age. Check whether the base moved, label the build date, rebuild on a schedule, scan and test.

## Bread goes stale
at: Think of a loaf of bread from the baker
You built the image once; new weaknesses are found in what was already inside.

## Two parts age
at: The base.
The base tag moves when maintainers ship fixes, and your own packages are as old as the build.

## Pinning makes it your job
at: Lesson 7.4 taught you to pin the base by digest
A pin repeats builds exactly, so someone must move it on purpose.

## Did the base move
at: Your computer remembers the digest of the base
Compare the local digest with the one the registry reports; docker buildx imagetools inspect only reads.

## Age labels
at: A running container shows its image name
Two OCI labels, created and base.name, make the age readable with docker image inspect.

## Rebuild on purpose
at: A patch rebuild means: move the pin
Move the pin, then build with --pull and --no-cache so apt and pip steps run again.

## Scan, test, deploy
at: A scan (Lesson 7.5) of the new image says what is left
Act on findings with a fix. On the practice image, 56 HIGH findings and 3 with a fix.

## A routine
at: Decide how often to rebuild
Choose how often, who owns it and the gate, and write it down.

## Why it matters
at: Old, unpatched software is the common way in
Known weaknesses are the common way in; a pin needs a rhythm; age is a fact you can read.

## On your service
at: List your service's images and their age
List images by age, check the pin and date label, and ask who built the deployed image.
