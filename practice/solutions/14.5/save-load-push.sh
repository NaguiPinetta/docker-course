#!/usr/bin/env bash
# The publish half of the workflow, run on this computer: the build job saves the image by tag, the publish job
# loads that file and pushes the same tags. Proves the image ID does not change on the way. Nothing is rebuilt,
# nothing leaves the computer: the registry is registry:3.1.5 on 127.0.0.1.
#   PREFIX  name prefix of everything it creates (default dk-m14), PORT  registry port (default 4550)
set -eu
PREFIX="${PREFIX:-dk-m14}"; PORT="${PORT:-4550}"
img="127.0.0.1:$PORT/$PREFIX-img-$$"; reg="$PREFIX-reg-$$"; dir="$(mktemp -d)"
cleanup() {
  docker rm -fv "$reg" >/dev/null 2>&1 || true
  docker image rm "$img:sha-1234567" "$img:0.1.0" >/dev/null 2>&1 || true
  rm -rf "$dir"
}
trap cleanup EXIT
id() { docker image inspect "$1" --format '{{.Id}}'; }

# ---- build job: build, then save BY TAG (a name, not an image ID) ----
printf 'FROM python:3.15-alpine\nCMD ["python", "-c", "print(1)"]\n' > "$dir/Dockerfile"
TAGS="$img:sha-1234567
$img:0.1.0"
docker buildx build --load --label course=docker $(printf '%s\n' $TAGS | sed 's/^/-t /') "$dir" >/dev/null 2>&1
before="$(id "$img:0.1.0")"
echo "built   : $before"
docker save $TAGS -o "$dir/image.tar"          # the same line as the workflow: $TAGS holds one tag per line

# ---- publish job: a fresh machine has only the file ----
docker image rm $TAGS >/dev/null
docker run -d --name "$reg" --label course=docker -p "127.0.0.1:$PORT:5000" registry:3.1.5 >/dev/null
for _ in $(seq 1 40); do curl -fs "http://127.0.0.1:$PORT/v2/" >/dev/null 2>&1 && break; sleep 0.5; done
docker load -i "$dir/image.tar" >/dev/null
after="$(id "$img:0.1.0")"
echo "loaded  : $after"
for t in $TAGS; do docker push "$t" >/dev/null; done
echo "tags    : $(curl -s "http://127.0.0.1:$PORT/v2/${img#127.0.0.1:$PORT/}/tags/list")"
[ "$before" = "$after" ] && echo "same image ID before the save and after the load" || { echo "DIFFERENT"; exit 1; }
