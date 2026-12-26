#!/usr/bin/env bash
# Module 10: notes-api in ~/docker-practice/compose, ready for the Compose lessons. The folder holds the
# Dockerfile (non-root, no HEALTHCHECK: Lesson 10.4 puts the health check in the Compose file), a .dockerignore,
# notes.env (settings, no secrets), db.env.example (a fake database password: copy it to db.env in Lesson 10.2),
# a .gitignore that keeps db.env out of Git, and run.sh, the docker run command of Module 3 that Lesson 10.1
# turns into a Compose file. out/ is where the lessons save command output.
. "$(dirname "$0")/lib.sh"
new_practice_dir compose
cat > Dockerfile <<'DOCKERFILE'
FROM python:3.15-slim-trixie
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py
COPY app/ app/
# A user that is not root, with a data folder it owns (Lesson 1.4).
RUN groupadd --gid 10001 app \
 && useradd --uid 10001 --gid app --no-create-home --shell /usr/sbin/nologin app \
 && mkdir /data \
 && chown app:app /data
USER 10001
EXPOSE 8080
CMD ["python", "app/server.py"]
DOCKERFILE
cat > .dockerignore <<'IGNORE'
.git
**/__pycache__
index/
data/
out/
*.sh
*.env
*.env.example
*.txt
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
printf 'db.env\nout/\n' > .gitignore
cat > run.sh <<'RUN'
# The run command of Module 3. Lesson 10.1 turns it into compose.yaml (the volume comes in Lesson 10.3).
docker build --label course=docker -t dockercourse/notes-api:compose .
docker run -d --name notes-web --label course=docker \
  --restart unless-stopped \
  --memory 128m --cpus 0.5 \
  --env-file notes.env \
  -p 127.0.0.1:4510:8080 \
  dockercourse/notes-api:compose
RUN
mkdir out
done_msg
