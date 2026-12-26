#!/usr/bin/env bash
# Lesson 5.5 Try it, as the tests run it: back up a volume to a tar file in the practice folder with a throwaway
# container, restore it into a new volume and read the notes back. Run from the practice root. Containers and
# volumes are labelled dk-m05-test-* and removed at the end; the backup file stays in the practice folder.
# With "typo" as the first argument, the backup names a volume that does not exist, so Docker quietly creates an
# empty one and the backup holds nothing (the typical mistake).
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
img=dk-m05-test:persist; c="dk-m05-test-src-$$"; r="dk-m05-test-check-$$"
v="dk-m05-test-data-$$"; v2="dk-m05-test-restored-$$"; from="$v"
[ "${1:-}" = typo ] && from="dk-m05-test-typo-$$"
trap 'docker rm -f "$c" "$r" >/dev/null 2>&1 || true; docker volume rm "$v" "$v2" "dk-m05-test-typo-$$" >/dev/null 2>&1 || true' EXIT
docker build -q --label course=docker -t "$img" . >/dev/null
docker volume create --label course=docker "$v" >/dev/null
docker run -d --label course=docker --name "$c" -v "$v":/data "$img" >/dev/null
api "$c" POST /notes '{"text": "kept in a volume"}' >/dev/null
docker stop "$c" >/dev/null
mkdir backup
docker run --rm --label course=docker -v "$from":/from:ro -v "$PWD/backup":/backup alpine:3.22 tar cf /backup/notes-data.tar -C /from .
docker run --rm --label course=docker -v "$PWD/backup":/backup:ro alpine:3.22 tar tvf /backup/notes-data.tar > backup-list.txt
docker volume create --label course=docker "$v2" >/dev/null
docker run --rm --label course=docker -v "$v2":/to -v "$PWD/backup":/backup:ro alpine:3.22 tar xf /backup/notes-data.tar -C /to
docker run -d --label course=docker --name "$r" -v "$v2":/data "$img" >/dev/null
api "$r" GET /notes > notes-restored.txt
