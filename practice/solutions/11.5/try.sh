#!/usr/bin/env bash
# Lesson 11.5 Try it, as the tests run it: time the tests on the host and in a container, then decide.
set -eu
cd devloop
# A per-run project and image name: a learner's own dk-m11-devloop project, volume and image are never touched.
export COMPOSE_PROJECT_NAME="dk-m11-test-$$"
img="dk-m11-test-$$-api:dev"
sed "s|dk-m11-devloop-api:dev|$img|" "$COURSE/practice/solutions/11.3/compose.override.yaml" > compose.override.yaml
cleanup() { docker compose --profile test down -v --remove-orphans --rmi all >/dev/null 2>&1 || true; docker image rm "$img" "$COMPOSE_PROJECT_NAME-api" "$COMPOSE_PROJECT_NAME-test" >/dev/null 2>&1 || true; }
trap cleanup EXIT
python3 stopwatch.py run host-tests python3 -m unittest discover -s tests > loop.txt
python3 stopwatch.py run container-tests docker compose run --rm --build --quiet-build test >> loop.txt
echo "decision: mixed - unit tests on the host for speed, the full stack in containers for parity with production" >> loop.txt
