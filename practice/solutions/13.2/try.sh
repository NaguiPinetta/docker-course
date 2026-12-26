#!/usr/bin/env bash
# Lesson 13.2 Try it, as the tests run it. Run from the practice root (the folder that holds harden/).
# Throwaway image dk-m13-test-<pid>:harden, containers dk-m13-test-<pid>-*, Compose project dk-m13-test-<pid>,
# host port 4546 on 127.0.0.1 only, a fake database password. Removes everything it starts (down -v, image).
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
cd harden
tag="dk-m13-test-$$"; img="$tag:harden"; L="--label course=docker"
dc() { docker compose --progress plain -p "$tag" "$@"; }
trap 'dc down -v >/dev/null 2>&1 || true; docker rm -f "$tag-watch" "$tag-ro" >/dev/null 2>&1 || true; docker image rm "$img" >/dev/null 2>&1 || true' EXIT
ready() { for _ in $(seq 1 60); do curl -fs "http://127.0.0.1:$1/health" >/dev/null 2>&1 && return 0; sleep 0.5; done; return 1; }
put() { sed "s|4540|4546|; s|dockercourse/notes-api:harden|$img|" "$1" > compose.yaml; }
mkdir -p out
cp db.env.example db.env
docker build -q $L -t "$img" . >/dev/null
docker run -d --name "$tag-watch" $L -p 127.0.0.1:4546:8080 "$img" >/dev/null
ready 4546
curl -s -X POST -d '{"text": "watch me"}' http://127.0.0.1:4546/notes >/dev/null
curl -s "http://127.0.0.1:4546/search?q=report" >/dev/null
docker diff "$tag-watch" > out/2-diff.txt
docker rm -f "$tag-watch" >/dev/null
docker run -d --name "$tag-ro" $L --read-only -p 127.0.0.1:4546:8080 "$img" >/dev/null
sleep 2; curl -s http://127.0.0.1:4546/health > out/2-ro-bare.txt || true
docker rm -f "$tag-ro" >/dev/null
{ docker run --rm $L --user 0 "$img" sh -c 'echo "# x" >> /srv/app/server.py && echo changed the code' 2>&1 || true
  docker run --rm $L --user 0 --read-only "$img" sh -c 'echo "# x" >> /srv/app/server.py && echo changed the code' 2>&1 || true; } > out/2-root-writes.txt
docker run --rm $L --read-only "$img" python -c "import tempfile; print(tempfile.mkstemp()[1])" 2>&1 | tail -1 > out/2-tmp-denied.txt || true
docker run --rm $L --read-only --tmpfs /tmp "$img" python -c "import tempfile; print(tempfile.mkstemp()[1])" > out/2-tmp-ok.txt
# the api, read-only with the notes volume and a tmpfs /tmp
put "$here/compose.yaml"
dc config > out/2-config.txt
dc up -d --wait api >/dev/null 2>&1
curl -s -X POST -d '{"text": "read-only root, writable volume"}' http://127.0.0.1:4546/notes > out/2-note.txt
docker diff "$tag-api-1" > out/2-diff-ro.txt
curl -s http://127.0.0.1:4546/notes > out/2-notes.txt
dc down >/dev/null 2>&1
# the database: read-only with nothing writable, then with the folders it needs
put "$here/dbbare.yaml"
dc up -d db >/dev/null 2>&1 || true
sleep 6
dc logs db 2>&1 | grep -iE "read-only|could not|FATAL" | head -3 > out/2-db-bare.txt || true
dc down -v >/dev/null 2>&1
put "$here/compose.yaml"
dc up -d --wait db >/dev/null 2>&1
dc exec -T db pg_isready > out/2-db-ok.txt
