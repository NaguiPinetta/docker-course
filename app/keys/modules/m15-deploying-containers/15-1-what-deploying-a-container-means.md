# Key points · 15.1 What deploying a container means

## What this lesson covers
at: what a deploy is
A deploy puts one exact image, with its settings, where users can reach it, checks that it works and keeps a way back.

## A menu change
at: Think of a restaurant that changes its menu
Test the new dish, taste it before the first guest, and keep the old recipe. A deploy is the same routine.

## Four things make a deploy
at: Four things make that a deploy and not just a
An exact artifact, settings from outside, a way to know it works, and a way back.

## One exact artifact
at: The thing you run is named so that it cannot change under you
A tag can be moved to another image. A digest is the fingerprint of the content: the same digest is always the same bytes.

## Know it works, and a way back
at: The container reports itself with a health check
The deploy waits for healthy, and a restart policy brings a dead process back. The previous digest is written down so going back is the same deploy with an older digest.

## Replacing a version
at: On one host with plain Docker, a container name and a host port
Start the new version on a spare port, wait until healthy, then stop the old one and start the new digest on the real port.

## The gap
at: There is still a gap of a second or two
A proxy or a platform closes the gap. Be honest that it exists: for many internal services it is fine.

## What you run
at: Here is the command that starts the practice service the way a deploy should
Image by digest, restart policy, limits, and the port on 127.0.0.1 because this is a laptop.

## Desktop and Linux
at: On this Mac (Docker Desktop with the containerd image store) an image you built has a digest at once
On an older Linux image store a local image has no digest until it is pushed, so real deploys take the digest from the registry.

## Why it matters
at: We deployed 1.4
Tags move, a deploy that only starts is not done, and going back must be boring. The gap is a decision.

## On your service
at: Read first; change nothing shared.
Write today's deploy steps, see whether production uses a tag or a digest, find the health check and restart policy, and ask how the last release was undone.
