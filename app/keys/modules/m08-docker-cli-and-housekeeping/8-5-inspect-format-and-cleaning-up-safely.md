# Key points · 8.5 inspect, --format and cleaning up safely

## What this lesson covers
at: reading everything Docker knows about an object with
Reading a fact with inspect and --format, seeing disk use, and a cleanup routine that previews first and always filters.

## The shipping label
at: Imagine a shipping crate label
inspect is the full label. --format is your finger on the one line you need.

## docker inspect
at: prints everything Docker knows about a container, image
It works for containers, images, volumes and networks. Use the container, image or other subcommand when names overlap.

## The format template
at: The text in braces is a Go template
Four pieces cover most work: field, index, json and range.

## Fields and index
at: A field is a path from the top
A field is a path such as .State.Status. A wrong path is an error. index reads a map key, such as a label.

## json and range
at: prints a whole part as JSON
json prints a whole part, and jq can read it. range loops over a list or map.

## Disk use
at: prints four rows
docker system df only reads. Reclaimable means what an unfiltered prune could remove, which is more than yours.

## Four moves
at: The routine this module teaches
Label, preview, remove with the same filters, look again. The question Docker asks is not a preview.

## Filters only narrow
at: Two filters of the same kind must both match
A second filter narrows the cleanup. A container inherits its image's labels, so it matches. An unlabelled container is untouched.

## Unfiltered prunes
at: This part is from
From the docs and --help: each prune removes everything of its kind, and system prune does several at once. The course never runs them unfiltered.

## Build cache
at: Build cache has no label
Build cache cannot be filtered by owner. Leave it to a team decision.

## Where unfiltered is fine
at: The unfiltered forms are fine on a computer that is entirely yours
On a shared machine they remove other people's containers, logs and volumes.

## The kit script
at: does the four moves for containers, dangling images
cleanup.sh previews by default. Volumes go only with --volumes, and the default filter also matches Module 5 volumes.

## Why it matters
at: A --format line goes into a script
One fact beats a page of JSON, a preview makes a risky command boring, and a routine can be agreed.

## On your service
at: Read-only first, as always.
Read disk use, inspect your service's container, read the cleanup script, and agree on the label and who may run it.
