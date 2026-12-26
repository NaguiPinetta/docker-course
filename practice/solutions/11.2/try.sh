#!/usr/bin/env bash
# Lesson 11.2 Try it, as the tests run it. The debug port is published on 127.0.0.1 only. The wrong version
# (no address) is only looked at with "docker compose config"; it is never started.
set -eu
cd devloop
# A per-run project and image name: a learner's own dk-m11-devloop project, volume and image are never touched.
export COMPOSE_PROJECT_NAME="dk-m11-test-$$"
img="dk-m11-test-$$-api:dev"
sed "s|dk-m11-devloop-api:dev|$img|" "$COURSE/practice/solutions/11.2/compose.override.yaml" > compose.override.yaml
cleanup() { docker compose --profile test down -v --remove-orphans --rmi all >/dev/null 2>&1 || true; docker image rm "$img" "$COMPOSE_PROJECT_NAME-api" "$COMPOSE_PROJECT_NAME-test" >/dev/null 2>&1 || true; }
trap cleanup EXIT
docker compose config --format json > config.json
docker compose up -d --build >/dev/null 2>&1
python3 stopwatch.py wait up http://127.0.0.1:4520/health status ok > /dev/null
docker compose port api 5678 > debug-port.txt
python3 dap_break.py 4521 4520 > dap.txt
perl -pi -e 's/"127\.0\.0\.1:4521:5678"/"4521:5678"/' compose.override.yaml
docker compose config | grep -B3 -A2 'published: "4521"' > all-interfaces.txt || true
perl -pi -e 's/"4521:5678"/"127.0.0.1:4521:5678"/' compose.override.yaml
docker compose -f compose.yaml run --rm --quiet-build --no-deps api python -c "import debugpy" > runtime-no-debugpy.txt 2>&1 || true
