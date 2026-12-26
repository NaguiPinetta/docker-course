#!/usr/bin/env bash
# Lesson 11.1 Try it, as the tests run it. Run from the practice root. Compose watch runs in the background
# (it is a foreground command), is stopped at the end, and everything it started is removed.
set -eu
cd devloop
# A per-run project and image name: a learner's own dk-m11-devloop project, volume and image are never touched.
export COMPOSE_PROJECT_NAME="dk-m11-test-$$"
img="dk-m11-test-$$-api:dev"
sed "s|dk-m11-devloop-api:dev|$img|" "$COURSE/practice/solutions/11.1/compose.override.yaml" > compose.override.yaml
pid=""
cleanup() { [ -n "$pid" ] && kill "$pid" 2>/dev/null || true; docker compose --profile test down -v --remove-orphans --rmi all >/dev/null 2>&1 || true; docker image rm "$img" "$COMPOSE_PROJECT_NAME-api" "$COMPOSE_PROJECT_NAME-test" >/dev/null 2>&1 || true; }
trap cleanup EXIT
docker compose config --format json > config.json
perl -e 'alarm 240; exec @ARGV' docker compose up --watch > watch.log 2>&1 &
pid=$!
python3 stopwatch.py wait up http://127.0.0.1:4520/health status ok > /dev/null
curl -s http://127.0.0.1:4520/health > health-before.txt
perl -pi -e 's/BUILD = "1"/BUILD = "2"/' app/server.py
python3 stopwatch.py wait sync http://127.0.0.1:4520/health build 2 > sync-time.txt
curl -s http://127.0.0.1:4520/health > health-after.txt
curl -s 'http://127.0.0.1:4520/search?q=dragonfruit' > search-before.txt
python3 - <<'PY'
import json
d = json.load(open("seed/notes.json")); d["objects"].append("the dragonfruit order")
json.dump(d, open("seed/notes.json", "w"), indent=1)
PY
python3 stopwatch.py waitnot rebuild 'http://127.0.0.1:4520/search?q=dragonfruit' count 0 > rebuild-time.txt
curl -s 'http://127.0.0.1:4520/search?q=dragonfruit' > search-after.txt
