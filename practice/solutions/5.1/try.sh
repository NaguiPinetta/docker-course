#!/usr/bin/env bash
# Lesson 5.1 Try it, as the tests run it: a note written into the container's writable layer is gone once the
# container is replaced. Run from the practice root (the folder that holds persist/). Talks to the service with
# docker exec, so no port is published; the container is labelled and removed at the end.
# With "restart" as the first argument it makes the typical mistake: stop and start instead of a new container.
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
img=dk-m05-test:persist; c="dk-m05-test-eph-$$"
trap 'docker rm -f "$c" >/dev/null 2>&1 || true' EXIT
docker build -q --label course=docker -t "$img" . >/dev/null
docker run -d --label course=docker --name "$c" "$img" >/dev/null
api "$c" POST /notes '{"text": "remember the milk"}' >/dev/null
api "$c" GET /notes > notes-before.txt
docker diff "$c" > diff.txt
if [ "${1:-}" = restart ]; then
  docker stop "$c" >/dev/null; docker start "$c" >/dev/null
else
  docker rm -f "$c" >/dev/null
  docker run -d --label course=docker --name "$c" "$img" >/dev/null
fi
api "$c" GET /notes > notes-after.txt
