FROM python:3.15-slim-trixie
WORKDIR /srv
# Rarely changes: the index builder and its seed data. Copied alone, so its layers stay cached.
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py
# Changes often: the service code. Copied last, so a code change rebuilds only from here.
COPY app/ app/
EXPOSE 8080
CMD ["python", "app/server.py"]
