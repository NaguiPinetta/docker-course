#!/usr/bin/env bash
# Module 13: notes-api in ~/docker-practice/harden, ready for the runtime-security lessons. The folder holds a
# Dockerfile (non-root user 10001, plus /opt/suid-python, a setuid-root stand-in for programs like su), a small
# tools/caps.py that prints the capabilities of the process, notes.env (settings, no secrets), db.env.example
# (a fake database password), a compose.yaml with api and db that Lessons 13.1, 13.2 and 13.4 harden, and out/,
# where the lessons save command output. Nothing is deleted and Docker is not run.
. "$(dirname "$0")/lib.sh"
new_practice_dir harden
cat > Dockerfile <<'DOCKERFILE'
FROM python:3.15-slim-trixie
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py
COPY app/ app/
# A user that is not root, with a data folder it owns (Lesson 7.2). /opt/suid-python is a copy of the Python
# interpreter that is setuid root: a stand-in for any setuid program (su, passwd), used in Lesson 13.1.
RUN groupadd --gid 10001 app \
 && useradd --uid 10001 --gid app --no-create-home --shell /usr/sbin/nologin app \
 && mkdir /data \
 && chown app:app /data \
 && cp /usr/local/bin/python3.15 /opt/suid-python \
 && chmod u+s /opt/suid-python
USER 10001
EXPOSE 8080
CMD ["python", "app/server.py"]
DOCKERFILE
cat > tools/caps.py <<'PY'
"""Print the capabilities of this process: effective, bounding, and the no-new-privileges flag."""
import os

status = dict(line.split(":\t", 1) for line in open("/proc/self/status").read().splitlines() if ":\t" in line)


def show(name):
    value = status[name].strip()
    return f"{name}={value} ({bin(int(value, 16)).count('1')} capabilities)"


print(f"uid={os.getuid()} euid={os.geteuid()}", show("CapEff"), show("CapBnd"), f"NoNewPrivs={status['NoNewPrivs'].strip()}")
PY
cat > .dockerignore <<'IGNORE'
.git
**/__pycache__
index/
data/
out/
secrets/
*.sh
*.env
*.env.example
compose*.yaml
IGNORE
cat > notes.env <<'ENV'
PORT=8080
DATA_DIR=/data
ENV
cat > db.env.example <<'ENV'
# Fake example values. Copy this file to db.env and never put a real password in Git.
POSTGRES_USER=notes
POSTGRES_PASSWORD=example-not-a-secret
POSTGRES_DB=notes
ENV
cat > compose.yaml <<'COMPOSE'
name: dk-m13-harden

services:
  api:
    build:
      context: .
      labels:
        course: docker
    image: dockercourse/notes-api:harden
    labels:
      course: docker
    env_file: notes.env
    ports:
      - "127.0.0.1:4540:8080"
    volumes:
      - notes-data:/data
    networks:
      - backend
    healthcheck:
      test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/health', timeout=2)"]
      interval: 3s
      timeout: 3s
      start_period: 3s
      retries: 5

  db:
    image: postgres:19-trixie
    labels:
      course: docker
    env_file: db.env
    volumes:
      - db-data:/var/lib/postgresql
    networks:
      - backend
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U $${POSTGRES_USER} -d $${POSTGRES_DB}"]
      interval: 2s
      timeout: 3s
      start_period: 5s
      retries: 10

  dbclient:
    image: postgres:19-trixie
    profiles: [tools]
    labels:
      course: docker
    env_file: db.env
    networks:
      - backend
    command: ["sh", "-c", "PGPASSWORD=$$POSTGRES_PASSWORD psql -h db -U $$POSTGRES_USER -d $$POSTGRES_DB -At -c 'SELECT version()'"]
    depends_on:
      db:
        condition: service_healthy

volumes:
  notes-data:
    labels:
      course: docker
  db-data:
    labels:
      course: docker

networks:
  backend:
    labels:
      course: docker
COMPOSE
printf 'db.env\nsecrets/\nout/\n' > .gitignore
mkdir out
done_msg
