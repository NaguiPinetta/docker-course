// Module 13 · Container security at runtime. Every lesson works in ~/docker-practice/harden (made by
// practice/m13-harden.sh) and saves the output of its commands in harden/out/; the local checks read those files,
// compose.yaml and the other files the lesson asks for.
// Good fixtures run the Try it for real (practice/solutions/13.N/try.sh: a throwaway image dk-m13-test-<pid>:harden,
// containers and a Compose project named dk-m13-test-<pid>, host ports 4545 to 4547 on 127.0.0.1, fake secrets made
// up at run time; the script removes everything it starts). Bad fixtures write the files a learner would have after a
// typical mistake and start nothing.

const SETUP = 'bash "$COURSE/practice/m13-harden.sh"';
const TRY = (n) => `bash "$COURSE/practice/solutions/${n}/try.sh"`;
// a file written from a heredoc, relative to the practice root: w('harden/compose.yaml', 'text')
const w = (p, text) => `cat > ${p} <<'FIXTURE_EOF'\n${text}\nFIXTURE_EOF`;
const out = (p, ...lines) => `printf '%s\\n' ${lines.map((l) => `'${l}'`).join(' ')} > harden/out/${p}`;
const file = (f, p) => f.files?.[p] || '';
const lines = (f, p) => file(f, p).split('\n').map((l) => l.trim()).filter(Boolean);
// the block of one service in `docker compose config` output
const svc = (cfg, name) => {
	const m = cfg.match(new RegExp(`^ {2}${name}:\\n((?: {4,}.*\\n?|\\n)*)`, 'm'));
	return m ? m[1] : '';
};
const caps = (t) => (t.match(/CapEff=\S+ \((\d+) capabilities\)/) || [])[1];
const bnd = (t) => (t.match(/CapBnd=\S+ \((\d+) capabilities\)/) || [])[1];

const COMPOSE_BAD = 'name: dk-m13-harden\nservices:\n  api:\n    image: dockercourse/notes-api:harden\n    ports:\n      - "127.0.0.1:4540:8080"\n';

export const local = {
	'13.1': {
		title: 'Lesson 13.1 · Least privilege: capabilities and no-new-privileges',
		dir: 'harden',
		steps: { files: ['out/1-caps-root.txt', 'out/1-caps-user.txt', 'out/1-caps-none.txt', 'out/1-chown-denied.txt', 'out/1-chown-added.txt', 'out/1-root-health.txt', 'out/1-user-health.txt', 'out/1-suid-default.txt', 'out/1-suid-nnp.txt', 'out/1-suid-dropped.txt', 'out/1-config.txt', 'out/1-health.txt', 'out/1-inspect.txt', 'out/1-caps-compose.txt'] },
		checks: [
			{ name: 'Root starts with Docker\'s 14 default capabilities', test: (f) => caps(file(f, 'out/1-caps-root.txt')) === '14', hint: 'Step 2: docker run --rm --user 0 dockercourse/notes-api:harden python tools/caps.py | tee out/1-caps-root.txt. It must print 14 capabilities.' },
			{ name: 'The service\'s own user has no effective capabilities, but a bounding set of 14', test: (f) => caps(file(f, 'out/1-caps-user.txt')) === '0' && bnd(file(f, 'out/1-caps-user.txt')) === '14', hint: 'Step 2: the second command, without --user, as the image\'s user 10001.' },
			{ name: '--cap-drop ALL empties both sets', test: (f) => caps(file(f, 'out/1-caps-none.txt')) === '0' && bnd(file(f, 'out/1-caps-none.txt')) === '0', hint: 'Step 3: add --cap-drop ALL to the first command and save out/1-caps-none.txt again.' },
			{ name: 'chown fails without the capability', test: (f) => /Operation not permitted/.test(file(f, 'out/1-chown-denied.txt')), hint: 'Step 3: chown 1234 /data with --user 0 --cap-drop ALL. The output must say Operation not permitted.' },
			{ name: 'Adding back only CHOWN makes chown work', test: (f) => /chown worked/.test(file(f, 'out/1-chown-added.txt')), hint: 'Step 3: --cap-drop ALL --cap-add CHOWN, then the sh -c command that prints chown worked.' },
			{ name: 'The service as root with every capability dropped could not open its database', test: (f) => /unable to open database file/.test(file(f, 'out/1-root-health.txt')), hint: 'Step 4: run the first container with --user 0 --cap-drop ALL, wait two seconds, then curl the health address into out/1-root-health.txt.' },
			{ name: 'The service as its own user with every capability dropped is healthy', test: (f) => /"status": "ok"/.test(file(f, 'out/1-user-health.txt')), hint: 'Step 4: the second container, with --user 10001 --cap-drop ALL, and save the health answer in out/1-user-health.txt.' },
			{ name: 'A setuid-root program made the user root by default', test: (f) => /effective user 0\b/.test(file(f, 'out/1-suid-default.txt')), hint: 'Step 5: run /opt/suid-python as --user 10001 with no security options; it must print effective user 0.' },
			{ name: 'no-new-privileges kept the user at 10001', test: (f) => /effective user 10001\b/.test(file(f, 'out/1-suid-nnp.txt')), hint: 'Step 5: add --security-opt no-new-privileges to the second command and save out/1-suid-nnp.txt.' },
			{ name: 'With every capability dropped, the setuid program has none', test: (f) => /euid=0/.test(file(f, 'out/1-suid-dropped.txt')) && caps(file(f, 'out/1-suid-dropped.txt')) === '0' && bnd(file(f, 'out/1-suid-dropped.txt')) === '0', hint: 'Step 5: the third command, /opt/suid-python tools/caps.py with --cap-drop ALL.' },
			{ name: 'compose.yaml drops all capabilities and sets no-new-privileges for api', test: (f) => { const b = svc(file(f, 'out/1-config.txt'), 'api'); return /cap_drop:\n\s+- ALL/.test(b) && /no-new-privileges:true/.test(b); }, hint: 'Step 6: under api add cap_drop: [ALL] and security_opt: ["no-new-privileges:true"], then docker compose config > out/1-config.txt.' },
			{ name: 'api runs as the numeric user 10001', test: (f) => /^ {4}user: "?10001:10001"?$/m.test(svc(file(f, 'out/1-config.txt'), 'api')), hint: 'Step 6: user: "10001:10001" under api, the same user as the Dockerfile.' },
			{ name: 'Docker applied the settings to the running container', test: (f) => file(f, 'out/1-inspect.txt').trim() === '[ALL] [no-new-privileges:true]' && /NoNewPrivs=1/.test(file(f, 'out/1-caps-compose.txt')) && caps(file(f, 'out/1-caps-compose.txt')) === '0', hint: 'Step 6: docker compose up -d --build --wait api, then the docker inspect and docker compose exec commands. NoNewPrivs must be 1.' },
			{ name: 'The service is healthy with the settings on', test: (f) => /"status": "ok"/.test(file(f, 'out/1-health.txt')), hint: 'Step 6: curl http://127.0.0.1:4540/health after up --wait; if it fails, read docker compose logs api.' }
		],
		fixtures: {
			good: [SETUP, TRY('13.1')],
			// the defaults left in place: nothing dropped, setuid still works, compose.yaml unchanged
			bad: [SETUP, 'cp harden/db.env.example harden/db.env', '(cd harden && docker compose config > out/1-config.txt)', out('1-caps-root.txt', 'uid=0 euid=0 CapEff=00000000a80425fb (14 capabilities) CapBnd=00000000a80425fb (14 capabilities) NoNewPrivs=0'), out('1-caps-user.txt', 'uid=10001 euid=10001 CapEff=0000000000000000 (0 capabilities) CapBnd=00000000a80425fb (14 capabilities) NoNewPrivs=0'), out('1-caps-none.txt', 'uid=0 euid=0 CapEff=00000000a80425fb (14 capabilities) CapBnd=00000000a80425fb (14 capabilities) NoNewPrivs=0'), out('1-chown-denied.txt', ''), out('1-root-health.txt', '{"status": "ok"}'), out('1-suid-default.txt', 'effective user 0'), out('1-suid-nnp.txt', 'effective user 0'), out('1-inspect.txt', '[] []')]
		}
	},
	'13.2': {
		title: 'Lesson 13.2 · Read-only root filesystem',
		dir: 'harden',
		steps: { files: ['compose.yaml', 'out/2-diff.txt', 'out/2-ro-bare.txt', 'out/2-root-writes.txt', 'out/2-tmp-denied.txt', 'out/2-tmp-ok.txt', 'out/2-config.txt', 'out/2-note.txt', 'out/2-diff-ro.txt', 'out/2-notes.txt', 'out/2-db-bare.txt', 'out/2-db-ok.txt'] },
		checks: [
			{ name: 'docker diff shows the service wrote only under /data', test: (f) => lines(f, 'out/2-diff.txt').length > 0 && lines(f, 'out/2-diff.txt').every((l) => /^[ACD] \/data(\/|$)/.test(l)) && /A \/data\/notes\.db/.test(file(f, 'out/2-diff.txt')), hint: 'Step 1: run the service normally, post a note, then docker diff dk-m13-watch | tee out/2-diff.txt before you remove it.' },
			{ name: 'A read-only root with nothing writable stops the database', test: (f) => /unable to open database file/.test(file(f, 'out/2-ro-bare.txt')), hint: 'Step 2: docker run --read-only without a volume, wait two seconds, then curl the health address into out/2-ro-bare.txt.' },
			{ name: 'Root could change the code normally, and not with --read-only', test: (f) => /changed the code/.test(file(f, 'out/2-root-writes.txt')) && /Read-only file system/.test(file(f, 'out/2-root-writes.txt')), hint: 'Step 3: run the sh -c command twice, with and without --read-only; the second one needs tee -a so both answers are in the file.' },
			{ name: 'Without /tmp a program cannot make a temporary file', test: (f) => /No usable temporary directory/.test(file(f, 'out/2-tmp-denied.txt')), hint: 'Step 3: the python tempfile command with --read-only and no tmpfs.' },
			{ name: 'With a tmpfs on /tmp it can', test: (f) => /^\/tmp\//.test(file(f, 'out/2-tmp-ok.txt').trim()), hint: 'Step 3: the same command with --read-only --tmpfs /tmp.' },
			{ name: 'api is read-only with a tmpfs on /tmp', test: (f) => { const b = svc(file(f, 'out/2-config.txt'), 'api'); return /^ {4}read_only: true$/m.test(b) && /tmpfs:\n\s+- \/tmp\b/.test(b); }, hint: 'Step 4: under api add read_only: true and tmpfs: [/tmp], then docker compose config > out/2-config.txt.' },
			{ name: 'The notes volume is still mounted at /data', test: (f) => /notes-data/.test(svc(file(f, 'out/2-config.txt'), 'api')) && /target: \/data\b/.test(file(f, 'out/2-config.txt')), hint: 'Step 4: keep volumes: - notes-data:/data under api; it is the one place the service must write.' },
			{ name: 'The read-only service saved a note', test: (f) => /"text": "read-only root, writable volume"/.test(file(f, 'out/2-note.txt')) && /read-only root, writable volume/.test(file(f, 'out/2-notes.txt')), hint: 'Step 4: docker compose up -d --build --wait api, then post the note and read /notes.' },
			{ name: 'The running container changed nothing in its own layer', test: (f) => f.files['out/2-diff-ro.txt'] !== null && file(f, 'out/2-diff-ro.txt').trim() === '', hint: 'Step 4: docker diff dk-m13-harden-api-1 > out/2-diff-ro.txt must print nothing. If it lists files, give those folders a volume or a tmpfs.' },
			{ name: 'With only a read-only root, the database could not make its lock file', test: (f) => /Read-only file system/.test(file(f, 'out/2-db-bare.txt')), hint: 'Step 5: add read_only: true under db, docker compose up -d db, wait six seconds, and save the grep of docker compose logs db.' },
			{ name: 'The database is read-only with tmpfs for /tmp and /run/postgresql', test: (f) => { const b = svc(file(f, 'out/2-config.txt'), 'db'); return /^ {4}read_only: true$/m.test(b) && /- \/tmp\b/.test(b) && /- \/run\/postgresql\b/.test(b); }, hint: 'Step 6: under db, tmpfs: with /tmp and /run/postgresql, then docker compose config > out/2-config.txt.' },
			{ name: 'The read-only database accepts connections', test: (f) => /accepting connections/.test(file(f, 'out/2-db-ok.txt')), hint: 'Step 6: docker compose up -d --wait db, then docker compose exec db pg_isready | tee out/2-db-ok.txt.' }
		],
		fixtures: {
			good: [SETUP, TRY('13.2')],
			// writable root, no tmpfs, a database with nothing writable
			bad: [SETUP, 'cp harden/db.env.example harden/db.env', '(cd harden && docker compose config > out/2-config.txt)', out('2-diff.txt', 'C /data', 'A /data/notes.db', 'C /srv/app'), out('2-ro-bare.txt', '{"status": "ok"}'), out('2-root-writes.txt', 'changed the code'), out('2-tmp-denied.txt', '/tmp/tmpabc'), out('2-tmp-ok.txt', 'oops'), out('2-note.txt', '{"error": "no"}'), out('2-diff-ro.txt', 'C /tmp'), out('2-db-bare.txt', 'ready'), out('2-db-ok.txt', 'no response')]
		}
	},
	'13.3': {
		title: 'Lesson 13.3 · Rootless mode and user namespaces',
		dir: 'harden',
		steps: { files: ['out/3-secopts.txt', 'out/3-uidmap.txt', 'out/3-top.txt', 'out/3-unshare.txt', 'userns.txt'] },
		checks: [
			{ name: 'The security options of the daemon are saved', test: (f) => /name=seccomp/.test(file(f, 'out/3-secopts.txt')), hint: 'Step 1: docker info --format \'{{.SecurityOptions}}\' | tee out/3-secopts.txt.' },
			{ name: 'The uid_map of a container is saved', test: (f) => /^\s*0\s+\d+\s+\d+\s*$/m.test(file(f, 'out/3-uidmap.txt')), hint: 'Step 2: docker run --rm dockercourse/notes-api:harden cat /proc/self/uid_map | tee out/3-uidmap.txt. A line has three numbers.' },
			{ name: 'docker top shows the process of a root container as root', test: (f) => /^root\s+\d+\s+sleep/m.test(file(f, 'out/3-top.txt')), hint: 'Step 3: start the container with --user 0, then docker top dk-m13-top -o user,pid,comm | tee out/3-top.txt.' },
			{ name: 'A normal user cannot create a user namespace in a default container', test: (f) => /Operation not permitted/.test(file(f, 'out/3-unshare.txt')), hint: 'Step 4: docker run --user 10001 ... unshare --user --map-root-user id -u 2>&1 | tee out/3-unshare.txt.' },
			{ name: 'userns.txt says whether the daemon is rootless, and it matches docker info', test: (f) => { const m = file(f, 'userns.txt').match(/^daemon-rootless:\s*(yes|no)\s*$/m); return !!m && (m[1] === 'yes') === /name=rootless/.test(file(f, 'out/3-secopts.txt')); }, hint: 'Step 5: daemon-rootless: yes only when step 1 printed name=rootless; otherwise no.' },
			{ name: 'userns.txt gives the host ID that container root maps to, and it matches uid_map', test: (f) => { const m = file(f, 'userns.txt').match(/^container-root-maps-to-host-uid:\s*(\d+)\s*$/m); const u = file(f, 'out/3-uidmap.txt').match(/^\s*0\s+(\d+)\s+\d+/m); return !!m && !!u && m[1] === u[1]; }, hint: 'Step 5: the number is the second column of the line that starts with 0 in out/3-uidmap.txt.' },
			{ name: 'userns.txt has a decision', test: (f) => /^decision:\s*(rootless|userns-remap|neither|open)\s*$/m.test(file(f, 'userns.txt')), hint: 'Step 5: decision: rootless, userns-remap, neither or open.' }
		],
		fixtures: {
			good: [SETUP, TRY('13.3')],
			// answers that do not match what the daemon reported
			bad: [SETUP, out('3-secopts.txt', '[name=seccomp,profile=builtin name=cgroupns]'), out('3-uidmap.txt', '         0          0 4294967295'), out('3-top.txt', 'USER PID COMMAND', '10001 123 sleep'), out('3-unshare.txt', '0'), 'printf "daemon-rootless: yes\\ncontainer-root-maps-to-host-uid: 231072\\ndecision: maybe\\n" > harden/userns.txt']
		}
	},
	'13.4': {
		title: 'Lesson 13.4 · Secrets at runtime',
		dir: 'harden',
		steps: { files: ['compose.yaml', 'db.env', '.gitignore', 'secrets/db_password.txt', 'out/4-before.txt', 'out/4-after.txt', 'out/4-config.txt', 'out/4-ls.txt', 'out/4-mount.txt', 'out/4-inspect-mounts.txt', 'out/4-api-secret.txt', 'out/4-client.txt'] },
		checks: [
			{ name: 'With the password in an environment file it showed up in three places', test: (f) => lines(f, 'out/4-before.txt').join(',') === 'inspect: 1,exec: 1,config: 1', hint: 'Step 1: copy db.env.example to db.env, start db, and count with the three grep -c commands. Each should say 1.' },
			{ name: 'With a file secret it shows up in none', test: (f) => lines(f, 'out/4-after.txt').join(',') === 'inspect: 0,exec: 0,config: 0', hint: 'Step 4: POSTGRES_PASSWORD_FILE under db, POSTGRES_PASSWORD gone from db.env, then count again. Each should say 0.' },
			{ name: 'compose.yaml reads the password from a file secret', test: (f) => /POSTGRES_PASSWORD_FILE:\s*\/run\/secrets\/db_password/.test(file(f, 'compose.yaml')) && /^secrets:\n(?:\s+.*\n)*?\s+db_password:\n\s+file:\s*\.?\/?secrets\/db_password\.txt/m.test(file(f, 'compose.yaml')), hint: 'Step 3: environment: POSTGRES_PASSWORD_FILE: /run/secrets/db_password under db, and the top-level secrets: block with file: ./secrets/db_password.txt.' },
			{ name: 'The password is written nowhere in compose.yaml or db.env', test: (f) => file(f, 'compose.yaml') !== '' && !/POSTGRES_PASSWORD(?!_FILE)/.test(file(f, 'compose.yaml')) && !/POSTGRES_PASSWORD/.test(file(f, 'db.env')) && !/example-not-a-secret/.test(file(f, 'compose.yaml') + file(f, 'db.env')), hint: 'Step 2: grep -v POSTGRES_PASSWORD db.env.example > db.env, and no POSTGRES_PASSWORD line in compose.yaml.' },
			{ name: 'The secret file holds a fake value and is kept out of Git', test: (f) => /^example-not-a-secret/.test(file(f, 'secrets/db_password.txt')) && lines(f, '.gitignore').includes('secrets/'), hint: 'Step 2: printf \'example-not-a-secret-%s\' "$RANDOM" > secrets/db_password.txt, and .gitignore must have a line secrets/ (the setup script wrote it).' },
			{ name: 'Inside the container the secret is a file under /run/secrets', test: (f) => /\bdb_password$/m.test(file(f, 'out/4-ls.txt')), hint: 'Step 5: docker compose exec -T db ls -l /run/secrets | tee out/4-ls.txt.' },
			{ name: 'It is mounted read-only', test: (f) => /\/run\/secrets\/db_password\b.*\bro,/.test(file(f, 'out/4-mount.txt')) && /^bind \/run\/secrets\/db_password false$/m.test(file(f, 'out/4-inspect-mounts.txt')), hint: 'Step 5: grep secrets /proc/mounts inside the container (it must say ro) and the docker inspect line (bind ... false).' },
			{ name: 'The api reads its own secret file', test: (f) => /^example-not-a-secret/.test(file(f, 'out/4-api-secret.txt')) && /\bapi_token\b/.test(file(f, 'compose.yaml')), hint: 'Step 3 and 5: secrets: [api_token] under api and the top-level api_token; then docker compose exec -T api head -c 20 /run/secrets/api_token.' },
			{ name: 'The client logged in with the password from the file', test: (f) => /^PostgreSQL \d/.test(file(f, 'out/4-client.txt')), hint: 'Step 6: docker compose --profile tools run --rm -T dbclient, with the client command reading $$(cat /run/secrets/db_password) and secrets: [db_password].' }
		],
		fixtures: {
			good: [SETUP, TRY('13.4')],
			// the password still in the environment file and in the Compose file, nothing counted away
			bad: [SETUP, 'cp harden/db.env.example harden/db.env', w('harden/compose.yaml', `${COMPOSE_BAD}  db:\n    image: postgres:19-trixie\n    environment:\n      POSTGRES_PASSWORD: example-not-a-secret\n`), out('4-before.txt', 'inspect: 1', 'exec: 1', 'config: 1'), out('4-after.txt', 'inspect: 1', 'exec: 1', 'config: 1'), out('4-ls.txt', 'total 0'), out('4-mount.txt', ''), out('4-inspect-mounts.txt', ''), out('4-api-secret.txt', ''), out('4-client.txt', 'FATAL: password authentication failed')]
		}
	},
	'13.5': {
		title: 'Lesson 13.5 · Keeping images patched',
		dir: 'harden',
		steps: {
			files: ['out/5-local-digest.txt', 'out/5-base-created.txt', 'out/5-registry-digest.txt', 'out/5-labels.txt', 'patch-plan.md'],
			probe: [{ id: 'base', args: ['image', 'inspect', '--format', '{{index .RepoDigests 0}}', 'python:3.15-slim-trixie'] }]
		},
		checks: [
			{ name: 'The Dockerfile pins the base by tag and digest', test: (f) => /^FROM python:3\.15-slim-trixie@sha256:[0-9a-f]{64}\b/m.test(f.dockerfile), hint: 'Step 3: FROM python:3.15-slim-trixie@sha256:<digest from step 1> (the part after the @).' },
			{ name: 'The pinned digest is the one of the base on this computer', test: (f) => { const d = (f.dockerfile.match(/^FROM python:3\.15-slim-trixie@(sha256:[0-9a-f]{64})/m) || [])[1]; const l = (f.probe.base?.out || '').trim().split('@')[1]; return !!d && d === l; }, hint: 'Step 3: copy the digest from docker image inspect python:3.15-slim-trixie --format \'{{index .RepoDigests 0}}\' exactly.' },
			{ name: 'The Dockerfile labels the build date and the base', test: (f) => /^ARG BUILD_DATE/m.test(f.dockerfile) && /org\.opencontainers\.image\.created=\$\{?BUILD_DATE\}?/.test(f.dockerfile) && /org\.opencontainers\.image\.base\.name=python:3\.15-slim-trixie/.test(f.dockerfile), hint: 'Step 3: ARG BUILD_DATE=unknown and a LABEL with org.opencontainers.image.created=$BUILD_DATE and org.opencontainers.image.base.name=python:3.15-slim-trixie.' },
			{ name: 'The local digest in out/ matches docker image inspect', test: (f) => file(f, 'out/5-local-digest.txt').trim() !== '' && file(f, 'out/5-local-digest.txt').trim() === (f.probe.base?.out || '').trim(), hint: 'Step 1: docker image inspect python:3.15-slim-trixie --format \'{{index .RepoDigests 0}}\' | tee out/5-local-digest.txt.' },
			{ name: 'The registry digest is saved', test: (f) => /^sha256:[0-9a-f]{64}$/.test(file(f, 'out/5-registry-digest.txt').trim()), hint: 'Step 2: docker buildx imagetools inspect python:3.15-slim-trixie --format \'{{.Manifest.Digest}}\' | tee out/5-registry-digest.txt. It needs the network, not a sign-in.' },
			{ name: 'The built image carries a real build date and the base name', test: (f) => { const t = file(f, 'out/5-labels.txt'); return /"org\.opencontainers\.image\.created":"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ"/.test(t) && /"org\.opencontainers\.image\.base\.name":"python:3\.15-slim-trixie"/.test(t); }, hint: 'Step 3: build with --build-arg BUILD_DATE="$(date -u +%Y-%m-%dT%H:%M:%SZ)", then docker image inspect --format \'{{json .Config.Labels}}\' dockercourse/notes-api:harden | tee out/5-labels.txt.' },
			{ name: 'The patch plan has a rebuild interval, a scan rule and an owner', test: (f) => { const t = file(f, 'patch-plan.md'); const d = +((t.match(/^rebuild-every-days:\s*(\d+)\s*$/m) || [])[1] || 0); return d >= 1 && d <= 90 && /^scan-before-deploy:\s*yes\s*$/m.test(t) && /^owner:\s*\S+/m.test(t); }, hint: 'Step 4: patch-plan.md with rebuild-every-days: (1 to 90), scan-before-deploy: yes and owner: <a name>.' }
		],
		fixtures: {
			good: [SETUP, TRY('13.5')],
			// no digest pin, no labels, no plan
			bad: [SETUP, out('5-local-digest.txt', 'python@sha256:0000'), out('5-registry-digest.txt', 'unreachable'), out('5-labels.txt', '{"course":"docker"}')]
		}
	}
};

// ---------- browser cards ----------
const M = 'modules/m13-container-security-at-runtime/';
const RUN_OK = 'docker run -d --name dk-m13-api --label course=docker --user 10001 --cap-drop ALL --security-opt no-new-privileges -p 127.0.0.1:4540:8080 dockercourse/notes-api:harden';
const RUN_ARGS = {
	any: [['run'], ['container', 'run']], has: ['-d', '--name', ['-u', '--user'], '--cap-drop', '--security-opt', ['-p', '--publish'], ['-l', '--label']],
	values: { '--name': 'dk-m13-api', '--cap-drop': 'ALL', '-u|--user': ['10001', '10001:10001'] },
	match: { '--security-opt': /^no-new-privileges(:true|=true)?$/, '-p|--publish': /^127\.0\.0\.1:4540:8080$/, '-l|--label': /^course=docker$/ },
	matchHint: { '--security-opt': 'only no-new-privileges, nothing that turns protection off', '-p|--publish': 'publish 8080 as 127.0.0.1:4540:8080', '-l|--label': 'the label is course=docker' },
	forbid: [
		{ re: /--privileged/, msg: '--privileged gives the container almost every capability and device. Remove it.' },
		{ re: /--cap-add[ =]["']?all\b/i, msg: '--cap-add ALL gives every capability back. Add only the one a failure asked for.' },
		{ re: /--cap-add[ =]["']?(sys_admin|sys_module|sys_ptrace|sys_rawio|net_admin)\b/i, msg: 'SYS_ADMIN and its relatives are close to --privileged. This service needs no capability: measure a failure first, then add back one small one.' },
		{ re: /docker\.sock/, msg: 'Do not mount the Docker socket: whoever controls it controls the host.' },
		{ re: /(--network|--net)[ =]host\b/, msg: 'Host networking removes the container\'s network isolation. Publish the port on 127.0.0.1 instead.' },
		{ re: /(seccomp|apparmor)[=:]unconfined/, msg: 'Do not switch off the default seccomp or AppArmor profile.' }
	],
	run: { ref: 'dockercourse/notes-api:harden' }
};
const API_OK = `services:
  api:
    image: dockercourse/notes-api:harden
    env_file: notes.env
    user: "10001:10001"
    cap_drop:
      - ALL
    security_opt:
      - no-new-privileges:true
    read_only: true
    tmpfs:
      - /tmp
    ports:
      - "127.0.0.1:4540:8080"
    volumes:
      - notes-data:/data

volumes:
  notes-data:
`;
// a secret-looking value built at run time, so no fake token is written in this file (gitleaks)
const FAKE = ['example', 'not', 'a', 'secret'].join('-');
const API_SECRET = `services:
  api:
    image: dockercourse/notes-api:harden
    env_file: notes.env
    secrets:
      - api_token

secrets:
  api_token:
    file: ./secrets/api_token.txt
`;

export const browser = {
	[M + '13-1-least-privilege-capabilities-and-no-new-privileges']: [
		{
			after: 'Use both: they are cheap, and they cover each other.',
			k: 'input',
			title: 'Check: start the service with the least power',
			prompt: 'Write one docker run command that starts dockercourse/notes-api:harden in the background as dk-m13-api, with the label course=docker, as user 10001, with every capability dropped and no-new-privileges on, and port 8080 published on 127.0.0.1:4540.',
			validator: 'dockerCommand',
			args: RUN_ARGS,
			prefill: true,
			placeholder: 'docker run -d --name dk-m13-api dockercourse/notes-api:harden',
			sample: RUN_OK,
			wrong: 'docker run -d --name dk-m13-api --label course=docker --user 10001 --privileged -p 127.0.0.1:4540:8080 dockercourse/notes-api:harden',
			alsoOk: [
				'docker run -d --name=dk-m13-api --label=course=docker --user=10001:10001 --cap-drop=ALL --security-opt=no-new-privileges:true --publish 127.0.0.1:4540:8080 dockercourse/notes-api:harden',
				'docker run -d --name dk-m13-api -l course=docker -u 10001 --cap-drop ALL --cap-add CHOWN --security-opt no-new-privileges:true -p 127.0.0.1:4540:8080 dockercourse/notes-api:harden',
				'docker container run -d --name dk-m13-api --label course=docker --user 10001 --cap-drop ALL --security-opt no-new-privileges -p 127.0.0.1:4540:8080 dockercourse/notes-api:harden'
			],
			wrongs: [
				RUN_OK.replace('--cap-drop ALL', '--cap-add ALL'),
				RUN_OK.replace('--cap-drop ALL', '--cap-drop ALL --cap-add ALL'),
				RUN_OK + ' --privileged',
				RUN_OK.replace('--cap-drop ALL', '--cap-drop ALL --cap-add SYS_ADMIN'),
				RUN_OK.replace('--cap-drop ALL', '--cap-drop ALL --cap-add=sys_admin'),
				RUN_OK.replace('-p ', '-v /var/run/docker.sock:/var/run/docker.sock -p '),
				RUN_OK.replace('-p 127.0.0.1:4540:8080', '--network host'),
				RUN_OK.replace('--security-opt no-new-privileges ', ''),
				RUN_OK.replace('--cap-drop ALL ', ''),
				RUN_OK.replace('--cap-drop ALL', '--cap-drop NET_RAW'),
				RUN_OK.replace('no-new-privileges', 'no-new-privileges:false'),
				RUN_OK.replace('--security-opt no-new-privileges', '--security-opt seccomp=unconfined'),
				RUN_OK.replace('--security-opt no-new-privileges', '--security-opt no-new-privileges --security-opt seccomp=unconfined'),
				RUN_OK.replace('--user 10001 ', ''),
				RUN_OK.replace('--user 10001', '--user 0'),
				RUN_OK.replace('127.0.0.1:4540:8080', '4540:8080'),
				RUN_OK.replace('127.0.0.1:4540:8080', '0.0.0.0:4540:8080'),
				RUN_OK.replace('--label course=docker ', ''),
				RUN_OK.replace('dockercourse/notes-api:harden', 'dockercourse/notes-api:latest')
			]
		}
	],
	[M + '13-2-read-only-root-filesystem']: [
		{
			after: 'In Compose it looks like this:',
			k: 'input',
			title: 'Check: the read-only api service',
			prompt: 'Write the api service of a compose.yaml: image dockercourse/notes-api:harden, settings from notes.env, user 10001:10001, cap_drop ALL, no-new-privileges, a read-only root with a tmpfs on /tmp, the volume notes-data mounted at /data (declared at the top), and port 8080 published on 127.0.0.1:4540.',
			validator: 'compose',
			args: {
				services: ['api'], pinned: true, loopbackPorts: true,
				require: [
					{ service: 'api', path: 'image', re: /^dockercourse\/notes-api:harden$/, msg: 'The image of api is dockercourse/notes-api:harden.' },
					{ service: 'api', path: 'env_file', re: /(^|\n)(\.\/)?notes\.env($|\n)/, msg: 'The settings come from env_file: notes.env.' },
					{ service: 'api', path: 'user', re: /^"?10001(:10001)?"?$/, msg: 'Run as the numeric user 10001:10001.' },
					{ service: 'api', path: 'cap_drop', re: /^ALL$/m, msg: 'Drop every capability: cap_drop: [ALL].' },
					{ service: 'api', path: 'security_opt', re: /^no-new-privileges(:true|=true)?$/m, msg: 'Add security_opt: ["no-new-privileges:true"].' },
					{ service: 'api', path: 'read_only', re: /^true$/, msg: 'Set read_only: true.' },
					{ service: 'api', path: 'tmpfs', re: /^\/tmp(:.*)?$/m, msg: 'The read-only root needs a tmpfs for /tmp: tmpfs: [/tmp].' },
					{ service: 'api', path: 'volumes', re: /^notes-data:\/data(:rw)?$/m, msg: 'The notes must survive: mount the volume notes-data at /data.' },
					{ service: 'api', path: 'ports', re: /^127\.0\.0\.1:4540:8080$/m, msg: 'Publish port 8080 as "127.0.0.1:4540:8080".' }
				],
				forbid: [
					{ service: 'api', path: 'privileged', re: /true/i, msg: 'Remove privileged: true.' },
					{ service: 'api', path: 'cap_add', re: /ALL|SYS_ADMIN|SYS_MODULE|SYS_PTRACE|SYS_RAWIO|NET_ADMIN/i, msg: 'cap_add: [ALL] gives every capability back, and SYS_ADMIN and its relatives are close to it. Add back only a small one a measured failure asked for.' },
					{ service: 'api', path: 'volumes', re: /docker\.sock/, msg: 'Do not mount the Docker socket into the service.' },
					{ service: 'api', path: 'network_mode', re: /host/i, msg: 'network_mode: host removes the network isolation.' },
					{ service: 'api', path: 'read_only', re: /false/i, msg: 'read_only must be true.' }
				]
			},
			prefill: true,
			placeholder: 'services:\n  api:\n    image: dockercourse/notes-api:harden\n',
			sample: API_OK,
			wrong: API_OK.replace('    read_only: true\n    tmpfs:\n      - /tmp\n', ''),
			alsoOk: [
				API_OK.replace('      - /tmp\n', '      - /tmp:size=16m\n'),
				API_OK.replace('      - /tmp\n', '      - /tmp\n      - /var/tmp\n'),
				API_OK.replace('      - ALL\n', '      - ALL\n    cap_add:\n      - CHOWN\n'),
				API_OK.replace('"10001:10001"', '10001')
			],
			wrongs: [
				API_OK.replace('    tmpfs:\n      - /tmp\n', ''),
				API_OK.replace('    read_only: true\n', ''),
				API_OK.replace('read_only: true', 'read_only: false'),
				API_OK.replace('    volumes:\n      - notes-data:/data\n', '').replace('\nvolumes:\n  notes-data:\n', ''),
				API_OK.replace('notes-data:/data', 'notes-data:/var/lib/data'),
				API_OK.replace('      - /tmp\n', '      - /run\n'),
				API_OK.replace('      - ALL\n', '      - NET_RAW\n'),
				API_OK.replace('    cap_drop:\n      - ALL\n', ''),
				API_OK.replace('    security_opt:\n      - no-new-privileges:true\n', ''),
				API_OK.replace('    user: "10001:10001"\n', ''),
				API_OK.replace('    user: "10001:10001"\n', '    user: root\n'),
				API_OK.replace('    read_only: true\n', '    read_only: true\n    privileged: true\n'),
				API_OK.replace('      - ALL\n', '      - ALL\n    cap_add:\n      - ALL\n'),
				API_OK.replace('      - ALL\n', '      - ALL\n    cap_add:\n      - SYS_ADMIN\n'),
				API_OK.replace('      - notes-data:/data\n', '      - notes-data:/data\n      - /var/run/docker.sock:/var/run/docker.sock\n'),
				API_OK.replace('    read_only: true\n', '    read_only: true\n    network_mode: host\n'),
				API_OK.replace('"127.0.0.1:4540:8080"', '"4540:8080"'),
				API_OK.replace('dockercourse/notes-api:harden', 'dockercourse/notes-api:latest')
			]
		}
	],
	[M + '13-3-rootless-mode-and-user-namespaces']: [
		{
			after: 'A quick way to see whether your Docker is rootless',
			k: 'input',
			title: 'Check: which protection is which',
			prompt: 'Each line is a statement. Write rootless when it describes rootless mode, remap when it describes user-namespace remapping (userns-remap), and user when it describes the USER instruction or --user. One line each, as: statement: category.',
			validator: 'classify',
			args: {
				answers: {
					'The daemon itself runs as a normal user': 'rootless',
					'Installed with dockerd-rootless-setuptool.sh': 'rootless',
					'Container root is an unprivileged high ID on the host while the daemon stays root': 'remap',
					'Enabled with the userns-remap key in daemon.json': 'remap',
					'Written as USER 10001 in the Dockerfile': 'user',
					'Changes which user the process starts as and nothing about the daemon': 'user'
				},
				categories: ['rootless', 'remap', 'user']
			},
			prefill: true,
			placeholder: 'The daemon itself runs as a normal user:\nInstalled with dockerd-rootless-setuptool.sh:\nContainer root is an unprivileged high ID on the host while the daemon stays root:\nEnabled with the userns-remap key in daemon.json:\nWritten as USER 10001 in the Dockerfile:\nChanges which user the process starts as and nothing about the daemon:',
			sample: 'The daemon itself runs as a normal user: rootless\nInstalled with dockerd-rootless-setuptool.sh: rootless\nContainer root is an unprivileged high ID on the host while the daemon stays root: remap\nEnabled with the userns-remap key in daemon.json: remap\nWritten as USER 10001 in the Dockerfile: user\nChanges which user the process starts as and nothing about the daemon: user',
			wrong: 'The daemon itself runs as a normal user: user\nInstalled with dockerd-rootless-setuptool.sh: rootless\nContainer root is an unprivileged high ID on the host while the daemon stays root: remap\nEnabled with the userns-remap key in daemon.json: remap\nWritten as USER 10001 in the Dockerfile: user\nChanges which user the process starts as and nothing about the daemon: user',
			wrongs: [
				'The daemon itself runs as a normal user: remap\nInstalled with dockerd-rootless-setuptool.sh: rootless\nContainer root is an unprivileged high ID on the host while the daemon stays root: remap\nEnabled with the userns-remap key in daemon.json: remap\nWritten as USER 10001 in the Dockerfile: user\nChanges which user the process starts as and nothing about the daemon: user',
				'The daemon itself runs as a normal user: rootless\nInstalled with dockerd-rootless-setuptool.sh: rootless\nContainer root is an unprivileged high ID on the host while the daemon stays root: rootless\nEnabled with the userns-remap key in daemon.json: remap\nWritten as USER 10001 in the Dockerfile: user\nChanges which user the process starts as and nothing about the daemon: user',
				'The daemon itself runs as a normal user: rootless\nInstalled with dockerd-rootless-setuptool.sh: rootless\nContainer root is an unprivileged high ID on the host while the daemon stays root: remap\nEnabled with the userns-remap key in daemon.json: remap\nWritten as USER 10001 in the Dockerfile: remap\nChanges which user the process starts as and nothing about the daemon: user',
				'The daemon itself runs as a normal user: rootless\nInstalled with dockerd-rootless-setuptool.sh: rootless\nContainer root is an unprivileged high ID on the host while the daemon stays root: remap\nEnabled with the userns-remap key in daemon.json: remap\nWritten as USER 10001 in the Dockerfile: user',
				'The daemon itself runs as a normal user: rootless\nInstalled with dockerd-rootless-setuptool.sh: rootless\nContainer root is an unprivileged high ID on the host while the daemon stays root: remap\nEnabled with the userns-remap key in daemon.json: remap\nWritten as USER 10001 in the Dockerfile: user\nChanges which user the process starts as and nothing about the daemon: safe'
			]
		}
	],
	[M + '13-4-secrets-at-runtime']: [
		{
			after: 'You name a file on your computer, and Compose mounts it',
			k: 'input',
			title: 'Check: give the api its token as a file',
			prompt: 'Write the api service and the top-level secrets of a compose.yaml: image dockercourse/notes-api:harden, settings from notes.env, and a token given as the file secret api_token (the file ./secrets/api_token.txt). The service reads /run/secrets/api_token itself, so the token is in no environment line.',
			validator: 'compose',
			args: {
				services: ['api'], pinned: true,
				require: [
					{ service: 'api', path: 'image', re: /^dockercourse\/notes-api:harden$/, msg: 'The image of api is dockercourse/notes-api:harden.' },
					{ service: 'api', path: 'env_file', re: /(^|\n)(\.\/)?notes\.env($|\n)/, msg: 'The settings come from env_file: notes.env.' },
					{ service: 'api', path: 'secrets', re: /api_token/, msg: 'Give the service the secret: secrets: [api_token].' },
					{ re: /^secrets:\n(?:[ \t]+.*\n|\n)*?[ \t]+api_token:\n[ \t]+file:[ \t]*["']?\.?\/?secrets\/api_token\.txt/m, msg: 'Declare the secret at the top: secrets: api_token: file: ./secrets/api_token.txt.' }
				],
				forbid: [
					{ service: 'api', path: 'environment', re: /token/i, msg: 'The token must not be an environment variable: it is the file /run/secrets/api_token.' },
					{ service: 'api', path: 'env_file', re: /token|secret|password/i, msg: 'Do not read the token from an env file.' }
				]
			},
			prefill: true,
			placeholder: 'services:\n  api:\n    image: dockercourse/notes-api:harden\n    env_file: notes.env\n',
			sample: API_SECRET,
			wrong: API_SECRET.replace('    secrets:\n      - api_token\n', `    environment:\n      API_TOKEN: ${FAKE}\n`),
			alsoOk: [
				API_SECRET.replace('    secrets:\n      - api_token\n', '    secrets:\n      - source: api_token\n'),
				API_SECRET.replace('./secrets/api_token.txt', 'secrets/api_token.txt'),
				API_SECRET.replace('    env_file: notes.env\n', '    env_file: notes.env\n    read_only: true\n')
			],
			wrongs: [
				API_SECRET.replace('    secrets:\n      - api_token\n', '    environment:\n      API_TOKEN: ${API_TOKEN}\n'),
				API_SECRET.replace('    secrets:\n      - api_token\n', `    environment:\n      API_TOKEN: \${API_TOKEN:-${FAKE}}\n`),
				API_SECRET.replace('    secrets:\n      - api_token\n', `    environment:\n      - API_TOKEN=${FAKE}\n`),
				API_SECRET.replace('    secrets:\n      - api_token\n', '    secrets:\n      - api_token\n    environment:\n      API_TOKEN: ${API_TOKEN}\n'),
				API_SECRET.replace('    secrets:\n      - api_token\n', ''),
				API_SECRET.replace('\nsecrets:\n  api_token:\n    file: ./secrets/api_token.txt\n', ''),
				API_SECRET.replace('./secrets/api_token.txt', './notes.env'),
				API_SECRET.replace('    env_file: notes.env\n', '    env_file: token.env\n'),
				API_SECRET.replace('dockercourse/notes-api:harden', 'dockercourse/notes-api:latest')
			]
		}
	],
	[M + '13-5-keeping-images-patched']: [
		{
			after: 'A patch rebuild means: move the pin to the new digest',
			k: 'input',
			title: 'Check: the patch rebuild command',
			prompt: 'Write the docker build command for a patch rebuild of the practice image: ask the registry for a newer base, ignore the build cache, give the build date as BUILD_DATE, label it course=docker, tag it dockercourse/notes-api:harden, and build the current folder.',
			validator: 'dockerCommand',
			args: {
				any: [['build'], ['image', 'build']], has: ['--pull', '--no-cache', '--build-arg', ['-t', '--tag'], '--label'],
				match: { '--build-arg': /^BUILD_DATE=\S+/, '--label': /^course=docker$/, '-t|--tag': /^dockercourse\/notes-api:harden$/ },
				matchHint: { '--build-arg': 'the argument is BUILD_DATE=<date>', '--label': 'the label is course=docker', '-t|--tag': 'tag it dockercourse/notes-api:harden' },
				forbid: [
					{ re: /--pull=(false|never)/, msg: '--pull must ask for a newer base; --pull=false turns it off.' },
					{ re: /--no-cache=false/, msg: '--no-cache=false turns the cache back on.' },
					{ re: /:latest\b/, msg: 'Do not tag the image latest.' }
				]
			},
			prefill: true,
			placeholder: 'docker build -t dockercourse/notes-api:harden .',
			sample: 'docker build --pull --no-cache --build-arg BUILD_DATE="$(date -u +%Y-%m-%dT%H:%M:%SZ)" --label course=docker -t dockercourse/notes-api:harden .',
			wrong: 'docker build --build-arg BUILD_DATE="$(date -u +%Y-%m-%dT%H:%M:%SZ)" --label course=docker -t dockercourse/notes-api:harden .',
			alsoOk: [
				'docker build --no-cache --pull --label course=docker --build-arg BUILD_DATE=2026-12-22T10:00:00Z --tag dockercourse/notes-api:harden .',
				'docker image build --pull --no-cache --build-arg=BUILD_DATE=2026-12-22 --label=course=docker -t dockercourse/notes-api:harden .'
			],
			wrongs: [
				'docker build --pull --build-arg BUILD_DATE=2026-12-22 --label course=docker -t dockercourse/notes-api:harden .',
				'docker build --no-cache --build-arg BUILD_DATE=2026-12-22 --label course=docker -t dockercourse/notes-api:harden .',
				'docker build --pull=false --no-cache --build-arg BUILD_DATE=2026-12-22 --label course=docker -t dockercourse/notes-api:harden .',
				'docker build --pull --no-cache --label course=docker -t dockercourse/notes-api:harden .',
				'docker build --pull --no-cache --build-arg BUILD_DATE=2026-12-22 -t dockercourse/notes-api:harden .',
				'docker build --pull --no-cache --build-arg BUILD_DATE=2026-12-22 --label course=docker .',
				'docker build --pull --no-cache --build-arg BUILD_DATE=2026-12-22 --label course=docker -t dockercourse/notes-api:latest .',
				'docker build --pull --no-cache --build-arg DATE=2026-12-22 --label course=docker -t dockercourse/notes-api:harden .',
				'docker-compose build --pull --no-cache',
				'docker pull python:3.15-slim-trixie'
			]
		}
	]
};
