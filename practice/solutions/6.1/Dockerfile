FROM python:3.15-slim-trixie
WORKDIR /srv
COPY . .
RUN python tools/build_index.py
EXPOSE 8080
CMD ["python", "app/server.py"]
