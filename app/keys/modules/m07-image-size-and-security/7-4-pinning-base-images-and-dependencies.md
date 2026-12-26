# Key points · 7.4 Pinning base images and dependencies

## What this lesson covers
at: what can change under an unchanged Dockerfile
The base tag and the packages can change under the same Dockerfile. Pin both, and own the updates.

## A recipe that says "a bag of flour"
at: Think of a recipe that says "a bag of flour"
The words did not change but the result did. That is what loose Dockerfiles do.

## Two bags
at: A Dockerfile has two such bags.
The FROM tag can move to a new build, and a loose dependency means whatever is newest today. Two builds a week apart can differ.

## Pin the base
at: Pin the base: tag and digest.
A digest is a content fingerprint that never moves. Write the tag and the digest together; Docker uses the digest and the tag tells people the version.

## Pin the packages
at: Pin the packages.
Use name==version, including packages your packages need. Make the list with pip freeze, or use your language's lock file.

## The price
at: The price of pinning.
A pinned image gets no security fixes by itself. Move pins forward on purpose, in a pull request, and agree on who does it.

## Why it matters
at: Same line, same image.
Repeatable builds, no Friday surprises, and a digest you can match to your SBOM. A pin nobody updates ages.

## On your service
at: Read your service's Dockerfile and dependency files.
Check FROM, the dependency file and lock file, package-manager lines, and who gets the update pull requests.

## Questions for the team
at: What do we pin today, and what do we leave loose on purpose?
Agree what is pinned, who moves the pins and how you learn about a missing security fix.
