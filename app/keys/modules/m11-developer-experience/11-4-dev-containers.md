# Key points · 11.4 Dev containers

## What this lesson covers
at: what a dev container is (your editor works inside a container
A dev container is a container your editor works inside, defined by one file in the repository. Each key maps to a docker option.

## The second kitchen
at: A new cook starts at a restaurant
A dev container is a station set up for you: same tools, same system, for everyone who opens the folder.

## Mounted folder, attached editor
at: It is an ordinary container, started from an image
Your source folder is mounted in, and your editor's terminal, tools and debugger run inside.

## One small file
at: The recipe is one small file
`.devcontainer/devcontainer.json` lives in the repository and follows an open specification that editors and a command-line tool implement.

## Each key is a docker option
at: Each key is a docker option in disguise.
`build` is a docker build, the workspace keys are `-v` and `-w`, `runArgs` go to `docker run`, and `remoteUser` is the non-root user. The tool keeps the container alive; you start the service.

## What it costs
at: **What it costs.** The first open builds an image.
An image build, slower shared files on Docker Desktop, and ownership problems on Linux. I read these keys in the specification; I did not run an editor for the course.

## Why it matters
at: **Day one in minutes.**
Quick start, one reviewed definition, the same environment as the tests, and one more file to maintain.

## On your service
at: Read what your team has and change nothing.
Read any `.devcontainer/` folder key by key, see whether Compose already defines the environment, and ask a new teammate how long setup took.
