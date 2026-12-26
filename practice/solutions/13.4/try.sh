#!/usr/bin/env bash
# Lesson 13.4 Try it, as the tests run it. Run from the practice root (the folder that holds harden/).
# Throwaway image dk-m13-test-<pid>:harden, Compose project dk-m13-test-<pid>, host port 4547 on 127.0.0.1 only.
# The secrets are fake values made up at run time. Removes everything it starts (down -v, image).
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
cd harden
tag="dk-m13-test-$$"; img="$tag:harden"; L="--label course=docker"
dc() { docker compose --progress plain -p "$tag" "$@"; }
trap 'dc --profile tools down -v >/dev/null 2>&1 || true; docker image rm "$img" >/dev/null 2>&1 || true' EXIT
count() { grep -c "$1" || true; }
mkdir -p out
cp db.env.example db.env
docker build -q $L -t "$img" . >/dev/null
sed "s|4540|4547|; s|dockercourse/notes-api:harden|$img|" compose.yaml > base.yaml
# 1. the password in an environment file: where it shows up
docker compose -f base.yaml -p "$tag" up -d --wait db >/dev/null 2>&1
{ echo "inspect: $(docker inspect --format '{{json .Config.Env}}' "$tag-db-1" | count 'POSTGRES_PASSWORD=')"
  echo "exec: $(docker compose -f base.yaml -p "$tag" exec -T db env | count 'POSTGRES_PASSWORD=')"
  echo "config: $(docker compose -f base.yaml -p "$tag" config | count 'POSTGRES_PASSWORD:')"; } > out/4-before.txt
docker compose -f base.yaml -p "$tag" down -v >/dev/null 2>&1
# 2. file secrets, made up now; the password leaves db.env
mkdir -p secrets
printf 'example-not-a-secret-%s' "$RANDOM" > secrets/db_password.txt
printf 'example-not-a-secret-%s' "$RANDOM" > secrets/api_token.txt
grep -v POSTGRES_PASSWORD db.env.example > db.env
sed "s|4540|4547|; s|dockercourse/notes-api:harden|$img|" "$here/compose.yaml" > compose.yaml
dc config --quiet
dc config > out/4-config.txt
dc up -d --wait api db >/dev/null 2>&1
# 3. where the secret is, inside the container
dc exec -T db ls -l /run/secrets > out/4-ls.txt
dc exec -T db grep secrets /proc/mounts > out/4-mount.txt
{ echo "inspect: $(docker inspect --format '{{json .Config.Env}}' "$tag-db-1" | count 'POSTGRES_PASSWORD=')"
  echo "exec: $(dc exec -T db env | count 'POSTGRES_PASSWORD=')"
  echo "config: $(dc config | count 'POSTGRES_PASSWORD:')"; } > out/4-after.txt
docker inspect --format '{{range .Mounts}}{{.Type}} {{.Destination}} {{.RW}}{{"\n"}}{{end}}' "$tag-db-1" | grep secrets > out/4-inspect-mounts.txt
dc exec -T api head -c 20 /run/secrets/api_token > out/4-api-secret.txt
dc --profile tools run --rm -T dbclient > out/4-client.txt
