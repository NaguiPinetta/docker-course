# Key points · 7.1 Choosing a small, maintained base image

## What this lesson covers
at: what the base image is and why it is most of your image
The base image is most of your image. Pick full, slim or Alpine knowingly, know that deleting later saves nothing, and check that the base is maintained.

## Weight is carried everywhere
at: Think of packing for a weekend away
Every pull, scan and start handles every byte, whether your service uses it or not.

## The base is most of the image
at: An image is the same. Every computer that pulls it downloads it
The base image is the FROM line: a small operating system plus the language runtime. Your code is a thin layer on top.

## Full, slim and Alpine
at: Three families of base image
Full is for building and biggest, slim is Debian without the extras, Alpine is tiny but uses musl and BusyBox. Test before you choose it.

## Alpine has a cost
at: Alpine Linux, built to be tiny
No bash and no apt-get; packages come from apk. Software built for the usual C library may not run.

## Minimal images
at: A fourth family exists
Images with no shell are the smallest and have the least to attack, but you cannot open a shell inside.

## Layers only add
at: A later layer can hide a file but never remove it.
A file deleted in a later RUN is still in the layer below. Create, use and delete it in one RUN, or keep it out.

## Is the base maintained?
at: A small image that nobody updates is worse than a larger one that is
Ask who publishes it, when the tag was last rebuilt, whether its operating system release still gets updates, and whether the language version does.

## Why it matters
at: Size is time.
Small images move faster, hold less to attack, and a maintained base gives you fixes when you rebuild.

## Four questions about the source
at: Who publishes it, and is the source public?
Who publishes it, when was the tag rebuilt, which release is it built on and until when is that supported, and does the language version still get fixes.

## On your service
at: Read what your service's image is made of;
Run docker image ls and docker history, read the FROM line, and find a RUN that deletes what an earlier RUN made.
