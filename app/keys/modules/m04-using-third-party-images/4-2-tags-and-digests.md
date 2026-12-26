# Key points · 4.2 Tags and digests

## What this lesson covers
at: what a tag is and why it can move
Tags as names that move, digests as fingerprints that never do, why latest is not a version, and how to find, pull and run an image by digest.

## A contact name
at: Think of the contacts on your phone
The name stays the same; the number it points to can change.

## A tag can move
at: the part after the colon in
The publisher can point a tag at a new image by pushing again. Nothing stops them and nothing tells you.

## A digest is a fingerprint
at: It is sha256: followed by 64 hexadecimal characters
Computed from the image's content, so it always means the same image, everywhere.

## Tags move at different speeds
at: whatever the publisher marked as latest
latest follows new majors and is not a version; 19 follows minor releases; even 19-trixie is rebuilt for security fixes. Only a digest stays.

## Same image, many tags
at: all point to the same image, and
Today latest, 19, 19.0 and 19-trixie share one digest. Next year they will not.

## One digest for every platform
at: A multi-platform image is an
An index lists one image per processor type. Pin the index digest and the same reference works on every platform.

## Tag plus digest, and the cost
at: You can write
Docker uses the digest and ignores the tag. A pinned digest never gets fixes, so someone must move it forward on purpose.

## Why it matters
at: Two machines that pulled
A moved tag explains many surprises, databases need planned major upgrades, and a digest makes builds and bug reports exact.

## On your service
at: Find out how your service names its images. These steps only read.
Mark every image as latest, major tag, full version or digest, and compare what two machines really run.
