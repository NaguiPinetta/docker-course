# Key points · 14.2 Build cache in CI

## What this lesson covers
at: why a CI runner starts every build with an empty cache
Exporting and importing the build cache, the GitHub Actions backend, what GitHub keeps, and trying the same thing with a local folder.

## The food truck
at: Think of a food truck that cooks in a borrowed kitchen every day
Pack yesterday's sauce in a cooler and the day starts ready. Without it, the sauce is cooked again every day.

## The runner has no cache
at: A CI runner is a
A new machine every run means the cache is gone. Export the cache after a build, store it where it outlives the machine, import it at the next start.

## cache-to and cache-from
at: says where to write the cache after the build
cache-to writes the cache to a backend after the build; cache-from reads it before. The backend is the part after type=.

## The GitHub Actions backend
at: It stores the cache in GitHub's own cache service
type=gha needs no registry and no password. With the build action it is two lines: cache-from type=gha and cache-to type=gha,mode=max.

## min or max
at: The default, `min`, exports only the layers
min exports only the final image's layers; max also exports stages that are not in the image. Use max for multi-stage Dockerfiles.

## What GitHub keeps
at: GitHub's cache documentation (read 2026-12-22)
10 GB per repository by default; unused entries go after 7 days; least recently used first. A pull request can restore from its base branch.

## Stale caches
at: A cached `RUN apt-get update` keeps old packages
A fresh runner already re-checks the base tag. Build with --no-cache now and then, for example weekly, so the packages a cached RUN installed are refreshed. Agree it with the team.

## Other backends
at: `type=registry` keeps the cache in an image repository
Registry, local folder and inline each cost something different: push rights, a folder to carry, or only the final layers.

## Why it matters
at: With the cache, a code-only change rebuilds in seconds
Two lines save minutes of waiting. A wrong cache can hide problems, and the cache has a size and an expiry.

## On your service
at: Look; do not change.
Check the build step for cache lines, the time of a code-only build, and the repository's cache usage.
