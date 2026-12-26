# Key points · 2.4 Union filesystems and layers

## What this lesson covers
at: why a file deleted in a later layer still makes the image bigger
What a layer is, how overlayfs stacks layers into one folder tree, copy-on-write and deletion markers, shared layers, and reading the stack with docker history and docker image inspect.

## Transparent sheets
at: Think of an overhead projector with a stack of transparent sheets
From the top you see one picture. To remove a road you add a sheet with a white patch; the road stays in the stack.

## An image is a stack of layers
at: Each layer is a set of file changes
COPY and RUN each make a layer of added, changed or deleted files. ENV, CMD and EXPOSE make none, only a history line.

## overlayfs merges the stack
at: A union filesystem shows the stack as one folder tree
Read-only image layers below, the container's writable layer on top, one merged folder tree as the container's root. The upper file wins.

## Copy-on-write
at: When a container changes a file that lives in a lower layer
The whole file is copied up into the writable layer and changed there. The image's copy never changes.

## Deleting only hides
at: A lower layer can never change, so deleting one of its files
A whiteout marker hides the file; its bytes stay below. Create and remove temporary files in the same RUN, or the image keeps them.

## Layers are shared
at: Each layer is identified by a digest, a fingerprint of its content
Images on the same base list the same base layers and store them once; a new version pulls only the changed layers.

## Reading the stack
at: lists one row per instruction, newest first, with the size each one added
docker history shows instructions and sizes; docker image inspect shows layer digests under RootFS.Layers, oldest first.

## Why it matters
at: Deleting a file "later" never shrinks an image
Size is decided layer by layer, shared layers make updates cheap, and a secret deleted in a later step is still in the image.

## On your service
at: Read your service's image layer by layer. These commands only read.
Find the three biggest rows of docker history, look for downloads removed in a later step, and compare base layer digests.
