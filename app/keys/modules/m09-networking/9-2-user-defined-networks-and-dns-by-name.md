# Key points · 9.2 User-defined networks and DNS by name

## What this lesson covers
at: why a network you create gives containers names that work
Names on your own network, the name server behind them, aliases, separate networks and a container on two.

## The phone book
at: Think of a phone book
You look up the name, not the number. A network you create comes with a phone book; the default bridge does not.

## DNS inside a container
at: turns a name into an address
Docker runs a small DNS server on each user-defined network. Inside, the resolver is 127.0.0.11, and a restart changes the address but not the name.

## The default bridge has no phone book
at: A container on `bridge` uses your computer's DNS server instead
Your computer's DNS has never heard of the containers, so the lookup fails with "bad address". Use a network of your own.

## Container name and alias
at: Give a service an alias when the name other containers use
A container answers to its name and to a network alias. Use an alias so the name does not depend on what the container is called. Compose does the same with service names.

## Two networks, two worlds
at: A container sees only the containers on networks it has joined
No shared network, no lookup. That keeps a database away from containers that should not reach it.

## On more than one network
at: A container can join several networks
Start it on one, add another with docker network connect. It has an address and a name on each.

## Inside only
at: Your own computer's DNS does not know these names
From your terminal the names mean nothing. From outside you need a published port.

## Why it matters
at: Addresses change; names do not
Names survive restarts, make settings readable and make a network a cheap wall.

## On your service
at: Read-only commands first.
Look at the networks, who is on them, and any bare IP or container ID in your service's settings.
