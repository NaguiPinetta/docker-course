#!/usr/bin/env bash
# Lesson 5.2 Try it, as the tests run it: a note kept in a named volume survives a new container.
# Run from the practice root. Container and volume are labelled dk-m05-test-* and removed at the end.
# With "no-volume" as the first argument, the second container starts without the volume (the typical mistake).
set -eu
cd persist
# api <container> <GET|POST> <path> [json]: talk to notes-api from inside its container (no published port),
# retrying for about ten seconds while it starts.
api() {
  docker exec "$1" python -c '
import sys, time, urllib.request as u
m, p = sys.argv[1], sys.argv[2]
d = sys.argv[3].encode() if len(sys.argv) > 3 else None
for _ in range(50):
    try:
        print(u.urlopen(u.Request("http://127.0.0.1:8080" + p, data=d, method=m), timeout=2).read().decode())
        break
    except Exception:
        time.sleep(0.2)
else:
    sys.exit(1)' "$2" "$3" ${4+"$4"}
}
img=dk-m05-test:persist; c="dk-m05-test-vol-$$"; v="dk-m05-test-data-$$"
trap 'docker rm -f "$c" >/dev/null 2>&1 || true; docker volume rm "$v" >/dev/null 2>&1 || true' EXIT
docker build -q --label course=docker -t "$img" . >/dev/null
docker volume create --label course=docker "$v" >/dev/null
docker run -d --label course=docker --name "$c" -v "$v":/data "$img" >/dev/null
api "$c" POST /notes '{"text": "kept in a volume"}' >/dev/null
docker rm -f "$c" >/dev/null
if [ "${1:-}" = no-volume ]; then
  docker run -d --label course=docker --name "$c" "$img" >/dev/null
else
  docker run -d --label course=docker --name "$c" --mount type=volume,source="$v",target=/data "$img" >/dev/null
fi
api "$c" GET /notes > notes-after.txt
docker inspect --format '{{json .Mounts}}' "$c" > volume-mounts.json
docker volume inspect "$v" > volume.json
