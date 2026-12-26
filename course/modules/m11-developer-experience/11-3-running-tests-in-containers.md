# Lesson 11.3 · Running tests in containers

**Covers:** why tests run in a container (same system as production, nothing to install on each laptop); a `test` stage in the Dockerfile and a `test` service in the override file; `docker compose run --rm` and its exit code; why tests run against an image, so a code change needs `--build`; keeping the tests out of the image you ship. **Does not cover:** writing good tests, test databases and other services in a test run (Lesson [10.4](../m10-docker-compose/10-4-start-order-with-health-checks.md) covers start order), running the tests in CI (Module 14), or Compose profiles in full (Lesson [10.5](../m10-docker-compose/10-5-profiles-and-override-files.md)).

## 1 · The idea

A driving test is taken in a standard car on a standard route, so that everyone is measured the same way. "It passed on my own car" counts for less. Tests are the same. "It passes on my laptop" depends on your Python version, your system libraries and what happens to be installed.

Running tests in a container gives every developer, and the CI server, the same car. The test run uses the image you will ship (plus the tests), starts from a clean file system every time and needs nothing installed on the laptop except Docker.

There are three parts.

**A `test` stage in the Dockerfile.** It starts from the shared `base` stage and adds what only tests need:

```
FROM base AS test
COPY tests/ tests/
USER 10001
CMD ["python", "-m", "unittest", "discover", "-s", "tests", "-v"]
```

The `runtime` stage, the one a plain `docker build .` ends with, never copies `tests/`. The shipped image carries no test code.

**A `test` service in the override file.** It builds that stage, and a **profile** keeps it out of a plain `docker compose up`:

```yaml
  test:
    build:
      context: .
      target: test
      labels:
        course: docker
    profiles: ["test"]
    labels:
      course: docker
```

**One command to run it:**

```
docker compose run --rm --build test
```

`run` starts a new container for one job (unlike `exec`, which enters one that is already running), prints its output, and `--rm` removes it afterwards. Naming a service that has a profile turns the profile on for that command. Most important, **`run` returns the container's exit code**: 0 when every test passed, non-zero when something failed. That is how scripts, hooks and CI know. Check it with `echo $?` straight after.

**Tests run against the image, not your folder.** The test image holds a copy of `app/` from the last build. If you change the code and run `docker compose run --rm test` without `--build`, the tests run against the old code and pass. `--build` rebuilds first. When only the code changed, every layer before `COPY app/` comes from the cache (Lesson [6.4](../m06-building-images/6-4-efficient-layer-caching.md)), so it costs about a second. The alternative is to bind-mount or watch the code into the test container; then the tests see your edits at once, but they no longer test the image.

## 2 · Why it matters

- **"Works on my machine" shrinks.** The same Python, the same system packages and the same user (UID 10001) run the tests everywhere.
- **The exit code is the contract.** A pipeline only needs "did the command fail?" to stop a bad change.
- **Nothing to install.** A new teammate runs one command on day one instead of building a local environment first.
- **Tests stay out of production.** A separate stage keeps test code, and its extra tools, out of the image you ship.

## 3 · Try it

About fifteen minutes. This continues in `~/docker-practice/devloop` (Lessons 11.1 and 11.2). The folder already has `tests/test_api.py` and the `test` stage in the Dockerfile. Nothing is published on a port in this lesson.

1. Look at the tests, then add the `test` service from section 1 to `compose.override.yaml`, under `services:` at the same level as `api:`. Save what Compose understood (the profile has to be named for the service to show up):

```bash
cat tests/test_api.py
docker compose --profile test config --format json > config.json
```

2. Run the tests, then read the exit code:

```bash
docker compose run --rm --build --quiet-build test > tests-pass.txt 2>&1; echo "exit code $?" >> tests-pass.txt
tail -6 tests-pass.txt
```

3. Break the code on purpose. In `app/server.py`, in the line `return self.send(201, {"id": cur.lastrowid, "text": text})`, change `201` to `200` (in your editor, or with `perl -pi -e 's/send\(201,/send(200,/' app/server.py`). Run the tests again:

```bash
docker compose run --rm --build --quiet-build test > tests-fail.txt 2>&1; echo "exit code $?" >> tests-fail.txt
tail -12 tests-fail.txt
```

4. Put the `201` back. Then see what each image holds. `-f compose.yaml` skips the override file, so this is the image you ship:

```bash
docker compose run --rm --quiet-build test ls /srv > srv-test.txt
docker compose -f compose.yaml run --rm --quiet-build --no-deps api ls /srv > srv-runtime.txt
cat srv-test.txt srv-runtime.txt
```

5. Remove what you started (`run --rm` removes its container, but not the network). `--profile test` includes the test image, and the last line removes the `runtime` image that step 4 built from `compose.yaml` alone:

```bash
docker compose --profile test down -v --rmi all
docker image rm dk-m11-devloop-api:latest
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 11.3`. It reads `config.json` and the four result files and checks the `test` service, both exit codes and the contents of the two images. Use the Check it card after this one too.

**What you should see:** (1) The tests start a throwaway copy of the server on a random port and call it; there are four. `config.json` has a `test` service with `target` `test` and `profiles` `["test"]`. (2) `tests-pass.txt` ends with `Ran 4 tests in 0.5s`, `OK` and `exit code 0`. The whole command took about 1.4 seconds here. (3) `tests-fail.txt` shows `FAIL: test_add_and_list_a_note`, `AssertionError: 200 != 201`, `FAILED (failures=1)` and `exit code 1`. (4) `srv-test.txt` lists `app index seed tests tools`; `srv-runtime.txt` lists `app index seed tools`, with no `tests`. (5) Compose removes the network, volume and the `dev` and test images; the last command prints the name of the `runtime` image it removes.

## 4 · At work

Open your service's test setup and read it; changing nothing.

- How do people run the tests today? If the answer is "install these things first", that is the gap this lesson closes.
- Find out what the tests need: only code, or a database, a queue, other services? Those belong in the `test` run too (Module 10).
- Check the exit code: run the test command in your CI configuration's terms and make sure a failing test fails the job.

Changing the Dockerfile and shared Compose file for everybody, and the CI job, is a team decision: agree before you do.

Questions to bring to the team:

- Do the tests that run in CI run the same way on a laptop?
- Do our tests run against the image that ships, or against source files on someone's machine?

## 5 · Check yourself

1. What does `docker compose run --rm` do? **It starts a new container for one service, prints its output, returns its exit code and removes the container.**
2. How do scripts and CI know the tests failed? **The command's exit code: 0 for success, non-zero for failure.**
3. You changed `app/server.py`, but the tests still pass. What did you forget? **`--build`: the test image still holds the old code.**
4. Why does the `test` service have `profiles: ["test"]`? **So a plain `docker compose up` does not start it; it runs only when named.**
5. Why is `tests/` copied only in the `test` stage? **So the image you ship carries no test code.**

## 6 · Container note

In section 11 of your service container record, write the one command that runs your service's tests in a container, which stage or service it uses, and whether CI runs the same command. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: `docker compose run` reference, Compose "profiles", and "Multi-stage builds" in docs.docker.com.
- Python documentation: `unittest`, test discovery.
- roadmap.sh, "Docker": topic name "Developer Experience" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

A driving test is taken in a standard car, on a standard route, so everyone is measured the same way. Tests should be the same. "It passes on my laptop" depends on your Python version, your libraries, what you happened to install last week.

So run the tests in a container. Every developer, and the CI server, gets the same car. Nothing to install except Docker.

It takes three pieces. First, a test stage in the Dockerfile. It starts from the same base as your service and adds only the tests. The runtime stage, the one you ship, never copies them.

Second, a test service in the override file, with a profile, so a normal docker compose up does not start it.

Third, one command: docker compose run, with the name of the test service, and two options, one to build first and one to clean up after. It starts a fresh container, so nothing is left over from the last run. It prints the results, removes the container, and, most important, returns the exit code. Zero means every test passed. Anything else means a failure. That is how a script or a pipeline knows.

We tried it. Four tests, half a second, exit code zero. Then we broke the code on purpose, by changing one status code. The run reported one failure, and the exit code was one.

Why build first? Because the tests run against the image, and the image holds a copy of the code from the last build. Change the code, forget to build, and the tests pass against the old code. When only code changed, the build takes about a second, because everything before it comes from the cache.

Finally, we looked inside both images. The test image lists a tests folder. The runtime image does not. So the tests run on the same base you ship, and the test code itself stays at home.

Your turn: find how your team runs tests today, and check that a failing test really fails the job. If the first step is "install these things", you have found the gap.

</details>
