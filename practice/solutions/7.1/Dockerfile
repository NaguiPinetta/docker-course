FROM python:3.15-slim-trixie
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
# One RUN: the download is used and deleted in the same layer, so it never reaches the image.
RUN head -c 40000000 /dev/urandom > /tmp/toolbox.bin \
 && python tools/build_index.py \
 && rm /tmp/toolbox.bin
COPY app/ app/
EXPOSE 8080
CMD ["python", "app/server.py"]
