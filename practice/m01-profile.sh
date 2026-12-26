#!/usr/bin/env bash
# Lesson 1.6: notes-api with its Dockerfile and an empty service profile to fill in.
. "$(dirname "$0")/lib.sh"
new_practice_dir profile
cat > Dockerfile <<'DOCKERFILE'
FROM python:3.15-slim-trixie
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py
COPY app/ app/
EXPOSE 8080
CMD ["python", "app/server.py"]
DOCKERFILE
cat > profile.md <<'PROFILE'
# Service profile: notes-api

Fill in each line after the colon. Keep the labels as they are: the checker reads them.

- Runtime:
- System libraries or packages:
- Start command:
- Port:
- Settings:
- Reads:
- Writes:
- Other services:
- Health check:
- Stops on:
PROFILE
done_msg
