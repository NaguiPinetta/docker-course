#!/usr/bin/env bash
# Lesson 15.1 Try it, as the tests run it. Run from the practice root (the folder that holds deploy/).
# Image dk-m15-test-<pid>, containers dk-m15-test-live-<pid> and -new-<pid>, ports 4560 and 4561 on 127.0.0.1;
# removes everything it starts.
set -eu
cd deploy
img="dk-m15-test-$$"; live="dk-m15-test-live-$$"; new="dk-m15-test-new-$$"
cleanup() { docker rm -f "$live" "$new" >/dev/null 2>&1 || true; docker image rm "$img:1.0.0" "$img:1.0.1" >/dev/null 2>&1 || true; }
trap cleanup EXIT
healthy() { for _ in $(seq 1 60); do [ "$(docker inspect -f '{{.State.Health.Status}}' "$1")" = healthy ] && return 0; sleep 1; done; echo "$1 never became healthy" >&2; return 1; }
run() { # run <name> <port> <image-by-digest>
  docker run -d --name "$1" --label course=docker --restart unless-stopped --memory 128m --cpus 0.5 \
    --env-file notes.env -p "127.0.0.1:$2:8080" "$3" >/dev/null
}
mkdir -p out
# 1. build 1.0.0, record its digest, deploy it by digest
docker build -q --label course=docker -t "$img:1.0.0" . >/dev/null
docker image inspect "$img:1.0.0" --format '{{index .RepoDigests 0}}' > out/1-digest.txt
run "$live" 4560 "$(cat out/1-digest.txt)"
healthy "$live"
docker inspect -f '{{.Config.Image}}' "$live" > out/1-image.txt
docker ps --filter "name=$live" --format '{{.Status}}' > out/1-ps.txt
curl -s http://127.0.0.1:4560/health > out/1-health.txt
docker inspect -f '{{.HostConfig.RestartPolicy.Name}} {{.HostConfig.Memory}} {{json .HostConfig.PortBindings}}' "$live" > out/1-config.txt
# 2. a new version: build, start beside the old one on a spare port, wait until healthy
echo "# release 1.0.1" >> app/server.py
docker build -q --label course=docker -t "$img:1.0.1" . >/dev/null
docker image inspect "$img:1.0.1" --format '{{index .RepoDigests 0}}' > out/2-digest.txt
run "$new" 4561 "$(cat out/2-digest.txt)"
healthy "$new"
curl -s http://127.0.0.1:4561/health > out/2-candidate.txt
curl -s http://127.0.0.1:4560/health > out/2-live-during.txt
# 3. replace: stop the old one and the spare, start the new digest on the live port
docker stop "$live" "$new" >/dev/null; docker rm "$live" "$new" >/dev/null   # both: a running container cannot be removed
run "$live" 4560 "$(cat out/2-digest.txt)"
healthy "$live"
docker inspect -f '{{.Config.Image}}' "$live" > out/3-image.txt
curl -s http://127.0.0.1:4560/health > out/3-health.txt
# 4. roll back: the old digest is still written down
docker stop "$live" >/dev/null; docker rm "$live" >/dev/null
run "$live" 4560 "$(cat out/1-digest.txt)"
healthy "$live"
docker inspect -f '{{.Config.Image}}' "$live" > out/4-image.txt
curl -s http://127.0.0.1:4560/health > out/4-health.txt
# 5. clean up
docker rm -f "$live" >/dev/null
docker ps -a -q --filter "name=$live" --filter "name=$new" | wc -l | tr -d ' ' > out/5-left.txt
