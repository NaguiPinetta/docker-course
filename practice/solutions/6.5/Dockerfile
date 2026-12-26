# Stage 1: build the search index. Its tools and seed data stay here.
FROM python:3.15-slim-trixie AS build
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py

# Stage 2: the image that runs. It takes the finished index and the code, nothing else.
FROM python:3.15-slim-trixie
WORKDIR /srv
COPY --from=build /srv/index/ index/
COPY app/ app/
EXPOSE 8080
CMD ["python", "app/server.py"]
