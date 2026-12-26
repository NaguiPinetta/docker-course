# Key points · 11.3 Running tests in containers

## What this lesson covers
at: why tests run in a container (same system as production
Run tests in a container for the same system everywhere. Use a `test` stage and service, `docker compose run --rm`, and its exit code.

## The same car for everyone
at: A driving test is taken in a standard car
"It passes on my laptop" depends on what is installed there. A container gives every developer and CI the same car.

## A test stage
at: **A `test` stage in the Dockerfile.**
The `test` stage starts from `base` and adds the tests. The `runtime` stage never copies them, so the shipped image has no test code.

## A test service with a profile
at: **A `test` service in the override file.**
The service builds the test stage. A profile keeps it out of a plain `docker compose up`.

## The exit code is the contract
at: `run` starts a new container for one job
`run` starts a fresh container, prints the output, removes it with `--rm` and returns its exit code. 0 means every test passed; non-zero means a failure.

## Tests run against the image
at: **Tests run against the image, not your folder.**
The test image holds the code from the last build. Without `--build`, changed code is not tested. With only code changed, the rebuild takes about a second.

## Why it matters
at: **"Works on my machine" shrinks.**
Same Python and libraries everywhere, the exit code stops bad changes, and the tests stay out of the shipped image.

## On your service
at: Open your service's test setup and read it
Find how tests run today, what they need, and whether a failing test fails the CI job.
