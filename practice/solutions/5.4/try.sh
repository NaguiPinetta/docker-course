#!/usr/bin/env bash
# Lesson 5.4 Try it, as the tests run it: a size-limited tmpfs, a read-only root filesystem, and the service
# running read-only with a volume for its data. Run from the practice root. Containers and the volume are
# labelled dk-m05-test-* and removed at the end.
# With "no-tmpfs" as the first argument, /tmp is not given a tmpfs (the typical mistake).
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
img=dk-m05-test:persist; c="dk-m05-test-ro-$$"; v="dk-m05-test-rodata-$$"
tmp="--tmpfs /tmp:size=16m"; [ "${1:-}" = no-tmpfs ] && tmp=""
trap 'docker rm -f "$c" >/dev/null 2>&1 || true; docker volume rm "$v" >/dev/null 2>&1 || true' EXIT
docker build -q --label course=docker -t "$img" . >/dev/null
docker run --rm --label course=docker $tmp "$img" df -h /tmp > tmpfs-df.txt
docker run --rm --label course=docker --read-only "$img" touch /tmp/x > readonly-error.txt 2>&1 || true
docker volume create --label course=docker "$v" >/dev/null
docker run -d --label course=docker --name "$c" --read-only $tmp -v "$v":/data "$img" >/dev/null
api "$c" POST /notes '{"text": "read-only root, writable volume"}' >/dev/null
api "$c" GET /notes > ro-notes.txt
docker diff "$c" > ro-diff.txt
