#!/usr/bin/env bash
# Module 9 (Lesson 9.5): notes-api in ~/docker-practice/debug with one fault built in. A teammate changed the server
# to listen on 127.0.0.1 instead of 0.0.0.0 ("so it is not open to everyone"). Inside the container the service
# looks fine; from outside, a published port cannot reach it. The lesson finds that fault step by step.
. "$(dirname "$0")/lib.sh"
new_practice_dir debug
sed 's/("0.0.0.0", PORT)/("127.0.0.1", PORT)/' app/server.py > app/server.py.new && mv app/server.py.new app/server.py
grep -q '"127.0.0.1", PORT' app/server.py || { echo "could not apply the fault to app/server.py" >&2; exit 1; }
cat > Dockerfile <<'DOCKERFILE'
FROM python:3.15-slim-trixie
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py
COPY app/ app/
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
*.txt
*.json
*.sh
*.bak
IGNORE
done_msg
