# Key points · 8.1 Working with images

## What this lesson covers
at: commands you use every day: listing, naming
The everyday image commands, what a tag really is, what a dangling image is, and how to narrow and shape every listing.

## Sealed boxes with labels
at: Think of a shelf of sealed boxes in a storeroom
Taking a label off does not throw the box away. Only when the last label is gone and nobody uses the box can you bin it.

## ID and tag
at: Its image ID is the serial number
The image ID is a hash of the content. A tag is a name that points at an ID, and one image can have several.

## One family of commands
at: The short names you will meet in other people's notes still work
Everything lives under docker image. The old short forms docker images and docker rmi still work.

## Filter and format
at: keeps only some rows
--filter keeps some rows: by label, by dangling, by name. --format chooses the columns with a template; with table it prints a header.

## The same options everywhere
at: The same two options work on
Containers, volumes and networks take the same --filter and --format, so one habit covers all four.

## A second name costs nothing
at: adds a second name to an image
docker image tag adds a name. Nothing is copied: both names show the same ID.

## Untagged or deleted
at: removes that name. If it was the image's last name
Removing a name prints Untagged and keeps the image if other names remain. The last name deletes the image. An image used by a container cannot be removed.

## Dangling images
at: has no name. In listings it appears as
A dangling image has no name. A build without -t leaves one. Whether a rebuild under the same tag does depends on the image store.

## Preview, then prune
at: removes dangling images. With
Prune has no dry run, so list with the same filters first. Avoid -a on a shared computer: it removes every unused image.

## Only your labels count
at: puts the label on the image
A label set at build time is on the image. A pulled image has none of yours, so a filtered prune leaves it alone.

## Why it matters
at: A listing with the same filters shows exactly what
Read before you delete, add tags freely, and clear the dangling images that every untagged build leaves.

## On your service
at: Everything here only reads.
List your images, count the dangling ones, read the labels of your service's image. Removing on shared machines is an agree-first decision.
