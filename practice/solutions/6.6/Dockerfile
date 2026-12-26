FROM python:3.15-slim-trixie
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py
COPY app/ app/
EXPOSE 8080
# ENTRYPOINT is the program; CMD is its default arguments. Both in exec form, so docker stop reaches python.
ENTRYPOINT ["python"]
CMD ["app/server.py"]
