# Module 1 · Linux and app basics for containers

Almost every container is a small Linux system running one program. This module gives you the Linux and application basics you need inside one: the everyday shell commands, entrypoint scripts, package managers, users and permissions, language runtimes, and how to write down everything a service needs to run.

| | Page | Time |
|---|---|---|
| 1.1 | [Shell commands you will use daily](1-1-shell-commands-you-will-use-daily.md) | 20 min |
| 1.2 | [Shell scripts for entrypoints](1-2-shell-scripts-for-entrypoints.md) | 20 min |
| 1.3 | [Package managers: apt, apk and dnf](1-3-package-managers-apt-apk-and-dnf.md) | 25 min |
| 1.4 | [Users, groups and file permissions](1-4-users-groups-and-file-permissions.md) | 20 min |
| 1.5 | [Programming languages and their runtimes](1-5-programming-languages-and-their-runtimes.md) | 20 min |
| 1.6 | [What a service needs to run](1-6-what-a-service-needs-to-run.md) | 25 min |

**By the end of this module** you can find your way around a container with a shell, write an entrypoint script that fails loudly and stops cleanly, install a system package the right way on Debian, Alpine or Fedora, run a service as a non-root user that can still write its data, say what a language runtime brings into an image, and write a profile of what your service needs to run.

**Adds to the work kit:** the [service profile](../../kit/service-profile.md).

## Milestone: use it at work

- **At work you can now:** describe, on one page, everything your service needs to run in a container, and say which answers are checked and which are guesses.
- **Tool:** [Service profile](../../kit/service-profile.md), filled in for your service and kept in section 1 of your service container record.
- **Record section:** 1, which now holds the runtime and system packages, the start command and port, every setting (secrets by name only), what the service reads and writes, the services it talks to, and how it reports health and stops.
- **Done when:**
  - [ ] Every line of the service profile has an answer marked decided, guess (?) or open, and every open line has a name.
  - [ ] Every setting the code reads is listed with its default, and secrets appear by name only, never by value.
  - [ ] Every place the service writes is listed, with whether it must survive a restart.
  - [ ] A teammate who did not write the profile can start the service locally from the profile's start command and settings alone.
  - [ ] Section 1 of the service container record is filled from the profile.

**Team session (optional, about an hour):** fill the service profile together with the code on a shared screen. One person reads the code for settings and ports, another runs the service locally and reports `docker logs` and `docker diff` (or the equivalent on a server), and the group marks each answer decided, guess or open and names an owner for every open one.
