FROM python:3.15-slim-trixie
WORKDIR /srv
COPY . .
RUN python tools/build_index.py
RUN head -c 50000000 /dev/urandom > /tmp/download.bin && rm /tmp/download.bin
EXPOSE 8080
CMD ["python", "app/server.py"]
