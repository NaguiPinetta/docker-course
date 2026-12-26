#!/usr/bin/env bash
# Module 3: notes-api in ~/docker-practice/run, ready to build and run. Every lesson of the module works in this
# folder and saves its commands and answers here. run.sh starts as the plainest possible command; the lessons
# grow it, flag by flag, into the service's documented run command.
. "$(dirname "$0")/lib.sh"
new_practice_dir run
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
*.sh
*.env
*.txt
IGNORE
cat > run.sh <<'RUN'
# The one command that runs notes-api. Module 3 grows it flag by flag.
docker run dockercourse/notes-api:run
RUN
done_msg
