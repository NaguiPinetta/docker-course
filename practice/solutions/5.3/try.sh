#!/usr/bin/env bash
# Lesson 5.3 Try it, as the tests run it: the service writes its database into a folder of the practice
# directory, and the code folder is shared read-only. Run from the practice root. Containers are labelled
# dk-m05-test-* and removed at the end; the files they wrote stay in the practice folder.
# With "no-ro" as the first argument, the code folder is shared without :ro (the typical mistake).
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
img=dk-m05-test:persist; b="dk-m05-test-bind-$$"; d="dk-m05-test-dev-$$"
ro=":ro"; [ "${1:-}" = no-ro ] && ro=""
trap 'docker rm -f "$b" "$d" >/dev/null 2>&1 || true' EXIT
docker build -q --label course=docker -t "$img" . >/dev/null
mkdir host-data
docker run -d --label course=docker --name "$b" -v "$PWD/host-data":/data "$img" >/dev/null
api "$b" POST /notes '{"text": "written through a bind mount"}' >/dev/null
ls -l host-data > host-ls.txt
docker run -d --label course=docker --name "$d" -v "$PWD/app":/srv/app$ro "$img" >/dev/null
echo 'print("hello from the host")' > app/hello.py
docker exec "$d" python app/hello.py > hello.txt
docker exec -u 0 "$d" touch /srv/app/new.py > ro-error.txt 2>&1 || true
docker inspect --format '{{json .Mounts}}' "$d" > dev-mounts.json
