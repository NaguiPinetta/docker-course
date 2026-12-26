#!/usr/bin/env bash
# Lesson 7.3: notes-api that leaks a (fake) token three ways: an ARG default, an ENV, and a .env file copied by
# COPY . . The value is made up when the script runs, so no secret-looking text is stored in this repository.
. "$(dirname "$0")/lib.sh"
new_practice_dir secrets
FAKE="example-not-a-secret-$$"
printf 'API_TOKEN=%s\nDEBUG=0\n' "$FAKE" > .env
cat > Dockerfile <<'DOCKERFILE'
FROM python:3.15-slim-trixie
WORKDIR /srv
ARG API_TOKEN=@FAKE@
ENV API_TOKEN=$API_TOKEN
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py
# Stands in for a build step that needs a token, such as downloading a private package.
RUN if [ -n "$API_TOKEN" ]; then echo "token present: would download private files"; fi
COPY . .
EXPOSE 8080
CMD ["python", "app/server.py"]
DOCKERFILE
sed -i.bak "s/@FAKE@/$FAKE/" Dockerfile && rm Dockerfile.bak
cat > .dockerignore <<'IGNORE'
.git
**/__pycache__
index/
data/
IGNORE
done_msg
echo "The fake token for this exercise is in .env: it only says \"example-not-a-secret\"."
