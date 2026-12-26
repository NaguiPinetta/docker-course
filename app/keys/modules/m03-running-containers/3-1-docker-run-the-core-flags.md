# Key points · 3.1 docker run: the core flags

## What this lesson covers
at: the options you will type every day
The shape of docker run, the everyday options, replacing the default command, finding and removing containers, and keeping the run command in a file.

## An order slip
at: Think of an order slip in a restaurant
The image is the dish; the options say how you want it this time.

## Options, image, command
at: Docker reads the line in a fixed order
Options first, then the image, then an optional command. Options after the image are read as the command, and the start fails.

## The everyday options
at: starts the container in the background and prints its ID
-d runs it in the background, --name gives a known name, --rm removes it on exit, -p publishes a port, --label tags it for later.

## Replacing the default command
at: The command after the image replaces the default
Anything after the image name runs instead of the image's CMD: a quick way to look inside an image or run a one-off task.

## Stopped containers stay
at: Unless you used
A stopped container keeps its name, log and files. docker ps -a lists it; docker rm -f stops and removes in one step.

## Write the command down
at: Once a run command has five or six options
Keep the exact run command in the repository. This module grows run.sh into notes-api's documented run command.

## Why it matters
at: Most "it does not work" moments are a misplaced option
Knowing the order fixes most mistakes, names save time, and a written command means everyone starts the service the same way.

## On your service
at: Find out how your service is started today
Find the run command and where it is written down, explain each option, and list names, images and ports with docker ps.
