# Key points · 10.5 Profiles and override files

## What this lesson covers
at: which keep optional services
Profiles for optional services, several Compose files merged on top of each other, and the rules of the merge.

## A drawer and a sheet of notes
at: Think of a toolbox in a van
Everyday tools sit on top, rare ones in a drawer, and special wishes go on a sheet applied over the standard plan. Compose has both.

## Profiles
at: Profiles are the drawer.
With `profiles: [tools]` a plain `docker compose up` ignores the service. Switch it on with `--profile tools` or `COMPOSE_PROFILES`; naming the service in `run` also works.

## Override files
at: Override files are the sheet of notes.
`compose.override.yaml` is merged automatically, with no flag, which is convenient and a trap. With `-f` you name every file and nothing is hidden.

## The merge rules
at: How the merge works.
A single value is replaced by the later file; a mapping such as labels or environment is merged key by key; ports and volumes are added to; a command is replaced.

## Two ports, not one
at: Merged with the base file
The override's port is added to the base port, so the service has two. `!override` replaces the whole list, `!reset null` removes a key, and `restart: "no"` needs its quotes.

## Keep the base honest
at: Keep the base file honest.
Put in `compose.yaml` what is true everywhere and in an override only what differs. Look at the result with `docker compose config`.

## Why it matters
at: Optional things stop being noise.
Seed jobs and admin tools stay in the file without running all the time, laptop and CI differ in a few lines, and merge surprises have a ten-second answer.

## On your service
at: Look at how your repository uses more than one Compose file.
List the Compose files, look for an automatic override, a `-f` in scripts, and any profiles, and compare `docker compose config` with and without a second file.
