# Running notes-api in a container

The one documented way to run this service locally. Change it here first, then everywhere else.

## Start

From the repository root, with the image built (`docker build -t dockercourse/notes-api:run .`):

```bash
docker run -d --name notes-web --label course=docker \
  --restart unless-stopped \
  --memory 128m --cpus 0.5 --pids-limit 64 \
  --env-file notes.env \
  -p 127.0.0.1:4440:9090 \
  dockercourse/notes-api:run
```

| Option | Why |
|---|---|
| `-d` | Runs in the background; read the output with `docker logs`. |
| `--name notes-web` | A fixed name for every later command. Only one container can have it: remove the old one first. |
| `--label course=docker` | Marks it as ours, so we can list and clean up only our containers. |
| `--restart unless-stopped` | Comes back after a crash or a reboot of Docker; stays down when we stop it ourselves. |
| `--memory 128m` | Hard limit. Measured peak about 27 MiB under 600 requests; about four times that leaves room. |
| `--cpus 0.5` | Half a CPU. The service is mostly idle; a busy loop cannot slow down the rest of the machine. |
| `--pids-limit 64` | The service runs one process; the limit stops runaway thread creation. |
| `--env-file notes.env` | Settings: `PORT=9090` (the port it listens on), `DATA_DIR=/data/notes`. No secrets in this file. |
| `-p 127.0.0.1:4440:9090` | Reachable on this computer only, at port 4440; 9090 must match `PORT`. |

## Check

```bash
curl http://127.0.0.1:4440/health
docker stats --no-stream notes-web
```

`/health` answers `{"status": "ok"}`.

## Watch, look inside, stop

```bash
docker logs -f --tail 50 notes-web
docker exec -it notes-web sh
docker stop notes-web
docker rm notes-web
```

`docker stop` takes well under a second: the service handles `SIGTERM`. Do not use `docker attach`: Ctrl+C there
stops the service.

## Owner

Decided by: _name_, on _date_. Open questions: _list, each with a name_.
