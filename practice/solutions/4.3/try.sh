#!/usr/bin/env bash
# Lesson 4.3 Try it, as the tests run it: PostgreSQL with a named volume, a local-only port and a health check;
# replace the container and read the row back. Run from the practice root (the folder that holds images/).
# The container and the volume are named dk-m04-test-*, labelled course=docker, and removed at the end.
# Uses host port 4459 on 127.0.0.1. The password is a fake example value.
set -eu
cd images
db="dk-m04-test-db-$$"; vol="dk-m04-test-vol-$$"
trap 'docker rm -f "$db" >/dev/null 2>&1 || true; docker volume rm "$vol" >/dev/null 2>&1 || true' EXIT
start() {
  docker run -d --name "$db" --label course=docker \
    -e POSTGRES_USER=notes -e POSTGRES_PASSWORD=example-not-a-secret -e POSTGRES_DB=notes \
    -v "$vol":/var/lib/postgresql -p 127.0.0.1:4459:5432 \
    --health-cmd "pg_isready -U notes -d notes" --health-interval 1s --health-start-period 5s \
    postgres:19-trixie >/dev/null
  for _ in $(seq 1 120); do
    [ "$(docker inspect --format '{{.State.Health.Status}}' "$db")" = healthy ] && return 0
    perl -e 'select(undef, undef, undef, 0.5)'
  done
  echo "database did not become healthy" >&2; return 1
}
docker volume create --label course=docker "$vol" >/dev/null
start
docker inspect --format '{{.State.Health.Status}}' "$db" > health.txt
docker exec "$db" psql -U notes -d notes -c "CREATE TABLE notes (id serial PRIMARY KEY, text text NOT NULL)" >/dev/null
docker exec "$db" psql -U notes -d notes -c "INSERT INTO notes (text) VALUES ('the team checks the weekly report')" >/dev/null
docker port "$db" > port.txt
docker inspect --format '{{range .Mounts}}{{.Type}} {{.Name}} {{.Destination}}{{println}}{{end}}' "$db" > mounts.txt
docker rm -f "$db" >/dev/null
start
docker exec "$db" psql -U notes -d notes -c "SELECT * FROM notes" > survived.txt
