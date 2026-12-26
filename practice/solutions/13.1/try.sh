#!/usr/bin/env bash
# Lesson 13.1 Try it, as the tests run it. Run from the practice root (the folder that holds harden/).
# Uses a throwaway image dk-m13-test-<pid>:harden, containers named dk-m13-test-<pid>-*, a Compose project
# dk-m13-test-<pid>, host port 4545 on 127.0.0.1 only. Removes everything it starts (down -v, then the image).
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
cd harden
tag="dk-m13-test-$$"; img="$tag:harden"; L="--label course=docker"
dc() { docker compose --progress plain -p "$tag" "$@"; }
trap 'dc down -v >/dev/null 2>&1 || true; docker rm -f "$tag-root" "$tag-user" >/dev/null 2>&1 || true; docker image rm "$img" >/dev/null 2>&1 || true' EXIT
ready() { for _ in $(seq 1 60); do curl -fs "http://127.0.0.1:$1/health" >/dev/null 2>&1 && return 0; sleep 0.5; done; return 1; }
mkdir -p out
docker build -q $L -t "$img" . >/dev/null
docker run --rm $L --user 0 "$img" python tools/caps.py > out/1-caps-root.txt
docker run --rm $L "$img" python tools/caps.py > out/1-caps-user.txt
docker run --rm $L --user 0 --cap-drop ALL "$img" python tools/caps.py > out/1-caps-none.txt
docker run --rm $L --user 0 --cap-drop ALL "$img" chown 1234 /data > out/1-chown-denied.txt 2>&1 || true
docker run --rm $L --user 0 --cap-drop ALL --cap-add CHOWN "$img" sh -c 'chown 1234 /data && echo chown worked' > out/1-chown-added.txt 2>&1 || true
docker run -d --name "$tag-root" $L --user 0 --cap-drop ALL -p 127.0.0.1:4545:8080 "$img" >/dev/null
sleep 2; curl -s http://127.0.0.1:4545/health > out/1-root-health.txt || true
docker rm -f "$tag-root" >/dev/null
docker run -d --name "$tag-user" $L --user 10001 --cap-drop ALL -p 127.0.0.1:4545:8080 "$img" >/dev/null
ready 4545 || true; curl -s http://127.0.0.1:4545/health > out/1-user-health.txt || true
docker rm -f "$tag-user" >/dev/null
docker run --rm $L --user 10001 "$img" /opt/suid-python -c "import os; print('effective user', os.geteuid())" > out/1-suid-default.txt
docker run --rm $L --user 10001 --security-opt no-new-privileges "$img" /opt/suid-python -c "import os; print('effective user', os.geteuid())" > out/1-suid-nnp.txt
docker run --rm $L --user 10001 --cap-drop ALL "$img" /opt/suid-python tools/caps.py > out/1-suid-dropped.txt
cp db.env.example db.env
# the compose file with the keys (the lesson's step 6), on port 4545 and with this run's image name
sed "s|4540|4545|; s|dockercourse/notes-api:harden|$img|" "$here/compose.yaml" > compose.yaml
dc config --quiet
dc config > out/1-config.txt
dc up -d --wait api >/dev/null 2>&1
curl -s http://127.0.0.1:4545/health > out/1-health.txt
docker inspect --format '{{.HostConfig.CapDrop}} {{.HostConfig.SecurityOpt}}' "$tag-api-1" > out/1-inspect.txt
docker compose -p "$tag" exec -T api python tools/caps.py > out/1-caps-compose.txt
