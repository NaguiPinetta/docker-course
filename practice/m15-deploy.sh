#!/usr/bin/env bash
# Module 15: notes-api in ~/docker-practice/deploy, ready for the deploy lessons. The folder holds the Dockerfile
# (non-root, with a HEALTHCHECK), notes.env (settings, no secrets), and the starting files of Lessons 15.3 to 15.5:
# k8s/deployment.yaml, stack.yaml and notes.nomad.hcl (each with typical mistakes for you to fix; they are checked
# as files and never applied) and deploy-decision.md (the empty decision record). out/ is where the lessons save
# command output. Ports used: 4560 to 4563 on 127.0.0.1.
. "$(dirname "$0")/lib.sh"
new_practice_dir deploy
cat > Dockerfile <<'DOCKERFILE'
FROM python:3.15-slim-trixie
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py
COPY app/ app/
# A user that is not root, with a data folder it owns (Lesson 1.4).
RUN groupadd --gid 10001 app \
 && useradd --uid 10001 --gid app --no-create-home --shell /usr/sbin/nologin app \
 && mkdir /data \
 && chown app:app /data
USER 10001
EXPOSE 8080
# The health check of Lesson 6.7: a tool the image already has. It asks the port the service was told to use.
HEALTHCHECK --interval=2s --timeout=3s --start-period=2s --retries=3 \
  CMD ["python", "-c", "import os, urllib.request; urllib.request.urlopen('http://127.0.0.1:%s/health' % os.environ.get('PORT', '8080'), timeout=2)"]
CMD ["python", "app/server.py"]
DOCKERFILE
cat > .dockerignore <<'IGNORE'
.git
**/__pycache__
index/
data/
out/
k8s/
*.sh
*.env
*.yaml
*.hcl
*.md
IGNORE
cat > notes.env <<'ENV'
PORT=8080
DATA_DIR=/data
ENV
printf 'out/\n' > .gitignore
mkdir out k8s
cat > k8s/deployment.yaml <<'YAML'
# Lesson 15.3: a Deployment for notes-api with typical mistakes. Fix them. Nothing here is applied to a cluster.
apiVersion: apps/v1
kind: Deployment
metadata:
  name: notes-api
  labels:
    app: notes-api
spec:
  replicas: 1
  selector:
    matchLabels:
      app: notes-api
  template:
    metadata:
      labels:
        app: notes-api
    spec:
      containers:
        - name: notes-api
          image: registry.example.com/notes-api:latest
          ports:
            - containerPort: 8080
          securityContext:
            privileged: true
YAML
cat > stack.yaml <<'YAML'
# Lesson 15.4: a Swarm stack file for notes-api with typical mistakes. Fix them. Nothing here is deployed.
services:
  api:
    image: registry.example.com/notes-api:latest
    ports:
      - "8080:8080"
    deploy:
      replicas: 1
YAML
cat > notes.nomad.hcl <<'HCL'
# Lesson 15.4: a Nomad job file for notes-api with typical mistakes. Fix them. Nothing here is submitted.
job "notes-api" {
  datacenters = ["dc1"]
  type        = "service"

  group "api" {
    count = 1

    network {
      port "http" {
        to = 8080
      }
    }

    task "api" {
      driver = "docker"

      config {
        image = "registry.example.com/notes-api:latest"
        ports = ["http"]
      }
    }
  }
}
HCL
cat > deploy-decision.md <<'MD'
# Deploy decision record for notes-api (Lesson 15.5)

Fill every answer, then mark it decided, guess (?) or open.

| # | Question | Our answer | Decided, guess (?) or open | Who to ask |
|---|---|---|---|---|
| 1 | What exactly do we deploy (image, how it is named, where its settings and secrets come from)? | | | |
| 2 | How many copies run, and how much memory and CPU does each get? | | | |
| 3 | Where does it run: one host with Compose, a platform as a service (PaaS), Kubernetes, Swarm or Nomad? | | | |
| 4 | Why that platform? Give the reasons: how many services and copies, who runs the platform, and what we give up by choosing something simpler. | | | |
| 5 | How do we know a deploy worked (health check, readiness, who looks)? | | | |
| 6 | Who may deploy, and how (which button, command or pipeline)? | | | |
| 7 | How do we roll back, and how long does it take? | | | |
| 8 | What would make us choose again (the signs that we outgrew this choice)? | | | |
MD
done_msg
