# Key points · 10.4 Start order with health checks

## What this lesson covers
at: why depends_on alone only orders the start
Why a plain `depends_on` is not enough, how to write health checks in the Compose file, and how to make a service wait until another is healthy.

## Started is not ready
at: Think of a restaurant kitchen
The oven being switched on is one fact; the oven being hot is another. A good kitchen waits for the second.

## What depends_on does
at: depends_on is the first kind of order.
A plain `depends_on` starts the database first and the api right after. It does not wait until the database accepts connections, so the api can fail its first try.

## A health check says when it is ready
at: A health check tells Compose when a service is ready
Write `healthcheck:` for any service. `test` runs inside the container and exit code 0 means healthy; `interval`, `timeout`, `start_period` and `retries` work as in Lesson 6.7.

## Check commands and dollar signs
at: test is the command Docker runs inside the container
`CMD-SHELL` runs the text in the container's shell; `CMD` takes a list. Write `$$` for a dollar sign the container's shell should read, or Compose fills the variable in from your computer.

## Keep the check in one place
at: A check in the Compose file replaces the one in the image.
Use the tool the image already has, for example Python for the api. Keep each check in only one place.

## The order becomes a condition
at: Now the order becomes a condition.
Write `depends_on` as a mapping with `condition: service_healthy`. Compose starts `db`, waits until it is healthy, and only then starts `api`. The other conditions are `service_started` and `service_completed_successfully`.

## Make up wait
at: --wait makes up wait too.
`docker compose up -d --wait` returns only when every service is running and, where it has a check, healthy. Scripts and CI use it instead of a guessed delay.

## When it never gets healthy
at: When the dependency never gets healthy,
`up` stops with an error that names the dependency, and the waiting service is not started: a clear failure at the start.

## The practice database
at: A note about notes-api
notes-api uses SQLite, not PostgreSQL. The database is in the file so you practise the pattern; the waiting is real.

## Why it matters
at: No more guessed delays.
A health check is as long as it needs to be, failures are loud and early, and the same pattern works for any dependency.

## On your service
at: Read how your service finds out that its dependencies are ready.
Look at each `depends_on`, find the `sleep` calls that a health check could replace, and see what your service does when the database is down.
