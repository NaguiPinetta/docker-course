FROM python:3.15-slim-trixie
# A build argument: set it with --build-arg, gone when the container runs.
ARG APP_VERSION=dev
LABEL org.opencontainers.image.title="notes-api" \
      org.opencontainers.image.source="https://example.com/your-team/notes-api" \
      org.opencontainers.image.version="$APP_VERSION"
# Settings the service reads when it runs; docker run -e can still change them.
ENV PORT=8080 DATA_DIR=/data
WORKDIR /srv
# A user that is not root, with a data folder it owns.
RUN groupadd --gid 10001 app \
 && useradd --uid 10001 --gid app --no-create-home --shell /usr/sbin/nologin app \
 && mkdir /data \
 && chown app:app /data
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py
COPY app/ app/
USER 10001
EXPOSE 8080
CMD ["python", "app/server.py"]
