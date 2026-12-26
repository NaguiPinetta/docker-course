#!/usr/bin/env bash
# Lesson 11.3 Try it, as the tests run it: tests pass, a broken line makes them fail with a non-zero exit code,
# and the test files exist in the test image but not in the runtime image.
set -eu
cd devloop
# A per-run project and image name: a learner's own dk-m11-devloop project, volume and image are never touched.
export COMPOSE_PROJECT_NAME="dk-m11-test-$$"
img="dk-m11-test-$$-api:dev"
sed "s|dk-m11-devloop-api:dev|$img|" "$COURSE/practice/solutions/11.3/compose.override.yaml" > compose.override.yaml
cleanup() { docker compose --profile test down -v --remove-orphans --rmi all >/dev/null 2>&1 || true; docker image rm "$img" "$COMPOSE_PROJECT_NAME-api" "$COMPOSE_PROJECT_NAME-test" >/dev/null 2>&1 || true; }
trap cleanup EXIT
docker compose --profile test config --format json > config.json
set +e
docker compose run --rm --build --quiet-build test > tests-pass.txt 2>&1; echo "exit code $?" >> tests-pass.txt
perl -pi -e 's/send\(201,/send(200,/' app/server.py
docker compose run --rm --build --quiet-build test > tests-fail.txt 2>&1; echo "exit code $?" >> tests-fail.txt
perl -pi -e 's/send\(200, \{"id"/send(201, {"id"/' app/server.py
set -e
docker compose run --rm --quiet-build test ls /srv > srv-test.txt
docker compose -f compose.yaml run --rm --quiet-build --no-deps api ls /srv > srv-runtime.txt
