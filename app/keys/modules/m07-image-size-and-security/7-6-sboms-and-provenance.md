# Key points · 7.6 SBOMs and provenance

## What this lesson covers
at: what a software bill of materials (SBOM) is and what it is for
An SBOM lists what is inside an image; provenance records how it was built. Make both with docker buildx build, read them, and know their limits.

## Ingredients and batch records
at: Think of the label on a packet of biscuits.
The ingredient list tells you which products contain a recalled flour; the batch record tells you which packets came from the bad batch.

## SBOM and provenance
at: For images these are two documents.
An SBOM lists packages and versions in SPDX or CycloneDX, so "do we contain it?" becomes a file search. Provenance records the Dockerfile, builder, time and base digests.

## Attestations
at: Both can travel with the image.
BuildKit makes both during the build with --sbom=true and --provenance=mode=max. Here they are written to a local folder.

## Defaults
at: Defaults.
A plain docker build on Docker Desktop attached a small provenance record and no SBOM. Other setups may differ.

## min and max
at: `min` and `max`.
Max records build arguments and steps. A secret passed as a build argument would be written into the file, so review before you publish.

## A tool's best list
at: An SBOM is a tool's best list, not the truth.
BuildKit found 116 packages and the interpreter; Trivy found 108 components and no interpreter. Name the tool and version.

## Scanning an SBOM
at: Scanning an SBOM.
A scanner can check the listed versions against its database without the image, with the same result as scanning the image.

## Unsigned is not proof
at: What unsigned records prove.
An unsigned attestation is the builder's own statement. A signature shows who made it and that it was not changed; it does not help if the builder is compromised.

## Why it matters
at: A fast answer to "are we affected?"
Search SBOMs instead of images, show what you shipped, check pins, and remember that max provenance can leak.

## On your service
at: Check what already exists for your service before you make anything.
Find existing SBOMs and provenance, run the build yourself on one image, and look for build arguments that hold anything private.

## Questions for the team
at: If a flaw like the next big one is announced tomorrow
Measure how fast you could say which images contain a flaw, and decide where SBOMs and provenance are kept and for how long.
