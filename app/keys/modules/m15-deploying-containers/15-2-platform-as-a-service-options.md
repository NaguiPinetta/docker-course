# Key points · 15.2 Platform as a service options

## What this lesson covers
at: what a platform as a service (PaaS) for containers does for you
What a PaaS does, what stays yours, and the contract a container must keep.

## A stall in a market hall
at: Think of renting a food stall in a market hall
The hall gives building, power and cleaning. You bring the recipe and the food, and follow the hall's rules.

## What a PaaS does
at: A platform as a service, or
You hand over an image and settings. It finds a machine, starts the container, adds HTTPS, restarts it, collects logs and runs more copies.

## What you still own (1)
at: The platform runs your container; it does not make it good.
The image and its patches, the settings and secrets, the health path, and your data.

## The contract: port and health
at: Listen on the port you are given.
Many platforms hand the port over in an environment variable, usually PORT. Answer a health path so the platform knows when to send traffic.

## The contract: logs, state, stop
at: Write logs to standard output and standard error
Keep no state inside the container, because copies do not share a disk. Stop quickly on SIGTERM.

## Reading a provider's page
at: Names such as Google Cloud Run
The names are examples, not recommendations. Ask the same questions of each provider's documentation, and trust no price you did not read that day.

## What you give up
at: A PaaS is a trade.
You get speed and no servers to patch. You give up fine control and depend on one provider's rules and prices.

## Why it matters
at: For a small service, a team that never patches a server
Less to run is less to break, the contract helps anywhere, hidden state is the usual surprise, and lock-in is a choice.

## On your service
at: Does your service read its port from an environment variable
Check the port, local files that must survive, logs on standard output and the stop time. Ask who owns any company container service.

## The image and the settings
at: what is inside it, which base, how often it is patched
The image and its patches, the settings and secrets, and the health path stay yours. Data must not live in the container.
