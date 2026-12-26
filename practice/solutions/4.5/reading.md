# Reading an image (Lesson 4.5)
# Fill in each line after the colon with what docker image inspect says. Write "root" for an empty user.

image: postgres:19-trixie
user: root
entrypoint: docker-entrypoint.sh
cmd: postgres
ports: 5432/tcp
volumes: /var/lib/postgresql
stop signal: SIGINT
PGDATA: /var/lib/postgresql/19/docker
