# Key points · 14.1 Building images in CI

## What this lesson covers
at: what a CI build is and how it differs from a build on your laptop
How a workflow file builds an image on a fresh machine, why actions are pinned to a commit SHA, and building on every pull request without pushing.

## A clean kitchen
at: Think of a bakery that tests every new recipe in a clean kitchen
If the recipe works where nothing is left over from yesterday, it works anywhere.

## CI is that kitchen for code
at: is that clean kitchen for your code
On every pull request or push, a fresh machine gets your code and runs your steps. For a container service the main step is to build the image.

## The workflow file
at: On GitHub this service is
GitHub Actions runs the steps in a workflow file under .github/workflows: what starts it, the jobs, and the steps of each job.

## A new machine every job
at: Each job gets a new virtual machine.
The runner remembers nothing, so a CI build is the honest test of your Dockerfile, and a slow one until the cache of Lesson 14.2.

## Actions are someone else's code
at: runs someone else's code with your repository's token
Checkout, Buildx and the build action are small programs published on GitHub, and they run with your repository's token.

## Pin to a commit SHA
at: says to pin references to a commit SHA
A tag like v4 can be moved by its owner; a full commit SHA cannot. Write the version in a comment so people can read it.

## Build, but do not push
at: Building is safe for any pull request
push: false on a pull request. load: true keeps the image on the runner for the scan.

## Small permissions
at: Every run gets a token called
Listing permissions: contents: read gives the build what it needs; everything not listed becomes none. Never write-all.

## Why it matters
at: A clean machine tells the truth
Clean builds, early problems, pinned actions that cannot change under you, and a token that limits the damage.

## On your service
at: Read first, change nothing.
Look at the existing workflows: which steps build the image, how actions are pinned, what permissions say, and how long a clean build takes.
