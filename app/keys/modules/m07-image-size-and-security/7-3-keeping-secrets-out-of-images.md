# Key points · 7.3 Keeping secrets out of images

## What this lesson covers
at: the three ways a secret ends up in an image
How secrets get into images, how to see them, and how to keep them out with .dockerignore, build secrets and run-time settings.

## A photocopied letter
at: Think of a letter in a sealed envelope that you photocopy
An image is a photocopy: whoever pulls it reads every layer, setting and history line. Deleting later does not change copies already given out.

## Three ways in
at: Three ways a secret gets in.
ENV and ARG, a copied file such as .env, and a secret used inside a RUN step. All three can be seen with docker history, docker image inspect and a shell.

## ARG is not private
at: ARG API_TOKEN=... looks private
Docker records build arguments in docker history, and a RUN line that uses one is recorded with its value.

## Fix one: keep files out
at: The fixes.
List secret files in .dockerignore and copy only what the image needs, so a new file cannot join the image by accident.

## Fix two: a build secret
at: Give a build step a secret that does not stay.
RUN --mount=type=secret gives one step the secret as a file under /run/secrets. It is in no layer and no history line.

## Fix three: at run time
at: Pass runtime secrets at run time.
Give the service its secret when it starts: an env file, -e, or the platform's feature. Anyone who can inspect the container can still read it.

## After a leak
at: Treat a secret that was ever in an image you pushed
A secret that was ever in a shared image is burned. Rotate it and disable the old one; deleting the image is not enough.

## What not to do
at: What not to do.
Base64 is not encryption, labels are not private, and a private registry is not a secret store.

## Why it matters
at: Images travel.
Images go to registries, caches and laptops, history is permanent, rotation is the only cleanup, and scanners look for secrets too.

## On your service
at: Look for secrets in the images your service has already built.
Read docker history and the image's settings, check .dockerignore, and report any real secret you find so it is rotated.

## Questions for the team
at: Which secrets does our build need
Know which secrets the build needs and how each arrives, and where run-time secrets come from for each environment.
