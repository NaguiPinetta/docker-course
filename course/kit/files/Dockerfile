# Team Dockerfile template (Docker course, Module 6). Python service shown; the rules apply to any language.
# 1. Pin the base image: a version and variant, never "latest". In production, add the digest (Lesson 12.5).
FROM python:3.15-slim-trixie

# 2. Labels say what the image is and where it came from.
LABEL org.opencontainers.image.title="notes-api" \
      org.opencontainers.image.source="https://example.com/your-team/your-service"

# 3. A non-root user with a fixed ID (Lesson 7.2).
RUN groupadd --system --gid 10001 app \
 && useradd --system --uid 10001 --gid app --no-create-home app

WORKDIR /srv

# 4. Least-changing first: what the slow step needs, then the slow step (Lesson 6.4).
#    For a real service this is the dependency list and the install, for example:
#    COPY requirements.txt ./
#    RUN pip install --no-cache-dir -r requirements.txt
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py

# 5. The code last. It stays owned by root, so the app user can read it but not change it.
COPY app/ app/

# 6. State lives in a volume that the app user can write (Module 5).
RUN mkdir /data && chown app:app /data
VOLUME ["/data"]

# 7. Settings come from the environment at run time. Never put secrets here (Lesson 7.3).
ENV PORT=8080 DATA_DIR=/data PYTHONUNBUFFERED=1

USER app
EXPOSE 8080

# 8. A health check with a tool the image already has (slim images have no curl).
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
  CMD ["python", "-c", "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://127.0.0.1:8080/health', timeout=2).status == 200 else 1)"]

# 9. Exec form, so the service gets SIGTERM from docker stop (Lesson 6.6).
CMD ["python", "app/server.py"]
