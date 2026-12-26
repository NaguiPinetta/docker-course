#!/usr/bin/env bash
# Lesson 3.4 Try it, as the tests run it: a detached notes-api, a few requests, then logs and exec saved to files.
# Requests are made from inside the container (docker exec), so the test needs no host port.
set -eu
cd run
c="dk-m03-test-logs-$$"
trap 'docker rm -f "$c" >/dev/null 2>&1 || true' EXIT
docker build -q --label course=docker -t dk-m03-notes-api:test . >/dev/null
docker run -d --label course=docker --name "$c" dk-m03-notes-api:test >/dev/null
for i in $(seq 1 40); do docker logs "$c" 2>&1 | grep -q listening && break; sleep 0.25; done
req() { docker exec "$c" python -c "import sys, urllib.request as u; u.urlopen(u.Request('http://127.0.0.1:8080' + sys.argv[1], data=(sys.argv[2].encode() if len(sys.argv) > 2 else None))).read()" "$@"; }
req /health
req /notes '{"text": "buy milk"}'
req /notes '{"text": "call the plumber"}'
req /notes
docker logs "$c" > logs.txt 2>&1
docker exec "$c" ls /data > data.txt
docker exec "$c" python -c "import sqlite3; print(sqlite3.connect('/data/notes.db').execute('SELECT count(*) FROM notes').fetchone()[0])" > count.txt
