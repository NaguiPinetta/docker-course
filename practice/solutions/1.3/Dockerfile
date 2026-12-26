FROM python:3.15-slim-trixie
# One RUN: fresh package lists, only the package asked for, and the lists removed before the layer is saved.
RUN apt-get update \
 && apt-get install -y --no-install-recommends sqlite3 \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py
COPY app/ app/
EXPOSE 8080
CMD ["python", "app/server.py"]
