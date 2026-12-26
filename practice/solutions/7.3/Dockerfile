FROM python:3.15-slim-trixie
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py
# The token is mounted for this one step only. It is not an ENV, not an ARG, and not in any layer.
RUN --mount=type=secret,id=api_token \
    if [ -s /run/secrets/api_token ]; then echo "token present: would download private files"; else echo "no token: skipping private files"; fi
COPY app/ app/
EXPOSE 8080
CMD ["python", "app/server.py"]
