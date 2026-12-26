// Module 10 · Docker Compose. Every lesson works in ~/docker-practice/compose (made by practice/m10-compose.sh)
// and saves the output of its commands in compose/out/; the local checks read compose.yaml and those files.
// Good fixtures run the Try it for real (practice/solutions/10.N/try.sh: a throwaway Compose project
// dk-m10-test-<pid>, image dk-m10-test-<pid>:compose, host ports 4510 to 4513 on 127.0.0.1, a fake database
// password; the script removes everything it starts with down -v and an image rm). Bad fixtures write the files a
// learner would have after a typical mistake and call only `docker compose config`, which reads files and starts
// nothing.

const SETUP = 'bash "$COURSE/practice/m10-compose.sh"';
const TRY = (n) => `bash "$COURSE/practice/solutions/${n}/try.sh"`;
// a file written from a heredoc, relative to the practice root: w('compose/compose.yaml', 'text')
const w = (p, text) => `cat > ${p} <<'FIXTURE_EOF'\n${text}\nFIXTURE_EOF`;
const out = (p, ...lines) => `printf '%s\\n' ${lines.map((l) => `'${l}'`).join(' ')} > compose/out/${p}`;
const file = (f, p) => f.files?.[p] || '';
const lines = (f, p) => file(f, p).split('\n').map((l) => l.trim()).filter(Boolean);
// the block of one service in `docker compose config` output
const svc = (cfg, name) => {
	const m = cfg.match(new RegExp(`^ {2}${name}:\\n((?: {4,}.*\\n?|\\n)*)`, 'm'));
	return m ? m[1] : '';
};
// the published ports of a service block: [{ ip, host, target }]
const ports = (block) => [...block.split(/^ {6}- mode: /m).slice(1)].map((b) => ({ ip: (b.match(/host_ip: (\S+)/) || [])[1], host: (b.match(/published: "?(\d+)"?/) || [])[1], target: (b.match(/target: (\d+)/) || [])[1] }));
const loopbackOnly = (block) => ports(block).length > 0 && ports(block).every((p) => p.ip === '127.0.0.1');

const GOOD_API = `name: dk-m10-bad
services:
  api:
    build:
      context: .
    image: dockercourse/notes-api:compose
    restart: unless-stopped
    env_file: notes.env
    ports:
      - "4510:8080"
`;

export const local = {
	'10.1': {
		title: 'Lesson 10.1 · The Compose file',
		dir: 'compose',
		steps: { files: ['compose.yaml', 'out/1-config.txt', 'out/1-ps.txt', 'out/1-health.txt', 'out/1-labels.txt'] },
		checks: [
			{ name: 'compose.yaml is in the folder and has no version: line', test: (f) => file(f, 'compose.yaml') !== '' && !/^version:/m.test(file(f, 'compose.yaml')), hint: 'Step 2: create compose.yaml in ~/docker-practice/compose with the file from the lesson. No version: line.' },
			{ name: 'The project has a name that starts with dk-m10-', test: (f) => /^name: dk-m10-/m.test(file(f, 'out/1-config.txt')), hint: 'Step 2: put name: dk-m10-notes on the first line of compose.yaml, then save docker compose config > out/1-config.txt again.' },
			{ name: 'The api image has a tag that is not latest', test: (f) => /^ {4}image: \S+:(?!latest\s*$)\S+$/m.test(svc(file(f, 'out/1-config.txt'), 'api')), hint: 'Step 2: under api, image: dockercourse/notes-api:compose (a name with a version tag, never latest).' },
			{ name: 'Port 4510 is published on 127.0.0.1 only', test: (f) => { const b = svc(file(f, 'out/1-config.txt'), 'api'); return loopbackOnly(b) && ports(b).some((p) => p.host === '4510' && p.target === '8080'); }, hint: 'Step 2: ports: - "127.0.0.1:4510:8080" (with the quotes and the address). docker compose config must show host_ip: 127.0.0.1.' },
			{ name: 'The service carries the label course=docker', test: (f) => /^ {4}labels:\n {6}course: docker$/m.test(svc(file(f, 'out/1-config.txt'), 'api')), hint: 'Step 2: under api add labels: with course: docker (a mapping, one line below).' },
			{ name: 'The settings of notes.env arrive in the container', test: (f) => { const b = svc(file(f, 'out/1-config.txt'), 'api'); return /DATA_DIR: \/data/.test(b) && /PORT: "?8080"?/.test(b); }, hint: 'Step 2: env_file: notes.env under api. docker compose config must show DATA_DIR and PORT under environment.' },
			{ name: 'The restart policy is unless-stopped', test: (f) => /^ {4}restart: unless-stopped$/m.test(svc(file(f, 'out/1-config.txt'), 'api')), hint: 'Step 2: restart: unless-stopped under api, as in the run recipe of Module 3.' },
			{ name: 'ps shows api up on 127.0.0.1:4510', test: (f) => /\bUp\b/.test(file(f, 'out/1-ps.txt')) && /127\.0\.0\.1:4510->8080\/tcp/.test(file(f, 'out/1-ps.txt')), hint: 'Steps 3 and 4: docker compose up -d --build, then docker compose ps > out/1-ps.txt. The row must say Up and 127.0.0.1:4510->8080/tcp.' },
			{ name: 'The health address answered ok', test: (f) => /"status": "ok"/.test(file(f, 'out/1-health.txt')), hint: 'Step 4: wait three seconds after up, then curl -s http://127.0.0.1:4510/health > out/1-health.txt.' },
			{ name: 'The container has the label course=docker', test: (f) => /-api-1 docker$/m.test(file(f, 'out/1-labels.txt')), hint: 'Step 5: docker ps --filter label=com.docker.compose.project=dk-m10-notes --format ... > out/1-labels.txt. If the label is empty, add labels: to the service (not only under build).' }
		],
		fixtures: {
			good: [SETUP, TRY('10.1')],
			// no project name, no tag on the image, the port open to every address, no labels, no restart policy
			bad: [SETUP, w('compose/compose.yaml', 'services:\n  api:\n    build:\n      context: .\n    image: notes-api\n    env_file: notes.env\n    ports:\n      - "4510:8080"'), '(cd compose && docker compose config > out/1-config.txt)', out('1-ps.txt', 'NAME IMAGE STATUS PORTS', 'compose-api-1 notes-api Up 3 seconds 0.0.0.0:4510->8080/tcp'), out('1-health.txt', ''), out('1-labels.txt', 'compose-api-1')]
		}
	},
	'10.2': {
		title: 'Lesson 10.2 · Services, ports and env files',
		dir: 'compose',
		steps: { files: ['compose.yaml', '.gitignore', 'out/2-config.txt', 'out/2-port.txt', 'out/2-ps.txt', 'out/2-psql.txt'] },
		checks: [
			{ name: 'The db service uses a pinned PostgreSQL image', test: (f) => /^ {4}image: postgres:(?!latest\s*$)\S+$/m.test(svc(file(f, 'out/2-config.txt'), 'db')), hint: 'Step 2: under db, image: postgres:19-trixie (the tag of Lesson 4.3).' },
			{ name: 'The database port is published on 127.0.0.1 only', test: (f) => { const b = svc(file(f, 'out/2-config.txt'), 'db'); return loopbackOnly(b) && ports(b).some((p) => p.host === '4511' && p.target === '5432'); }, hint: 'Step 2: ports: - "127.0.0.1:4511:5432" under db. docker compose config must show host_ip: 127.0.0.1.' },
			{ name: 'The api port still uses 127.0.0.1', test: (f) => loopbackOnly(svc(file(f, 'out/2-config.txt'), 'api')), hint: 'Step 2: keep the 127.0.0.1: address when you change the port to "127.0.0.1:${NOTES_PORT:-4510}:8080".' },
			{ name: 'The api host port comes from NOTES_PORT, with 4510 as default', test: (f) => /\$\{NOTES_PORT:-4510\}/.test(file(f, 'compose.yaml')) && /published: "4512"/.test(file(f, 'out/2-port.txt')), hint: 'Step 2: "127.0.0.1:${NOTES_PORT:-4510}:8080" in compose.yaml; then NOTES_PORT=4512 docker compose config | grep published > out/2-port.txt must show 4512.' },
			{ name: 'The db settings come from db.env', test: (f) => /^\s+env_file:\s*(db\.env|\n\s+- db\.env)/m.test(file(f, 'compose.yaml')) && /POSTGRES_USER: notes/.test(svc(file(f, 'out/2-config.txt'), 'db')), hint: 'Step 2: env_file: db.env under db, after cp db.env.example db.env (step 1).' },
			{ name: 'The password is not written in compose.yaml', test: (f) => file(f, 'compose.yaml') !== '' && !/PASSWORD/i.test(file(f, 'compose.yaml')), hint: 'Remove POSTGRES_PASSWORD from compose.yaml. It belongs in db.env only (step 1), which the service reads with env_file:.' },
			{ name: 'db.env is listed in .gitignore', test: (f) => lines(f, '.gitignore').includes('db.env'), hint: 'Step 1: .gitignore must have a line db.env. The setup script already writes it; do not remove it.' },
			{ name: 'Both services are up', test: (f) => lines(f, 'out/2-ps.txt').filter((l) => /\bUp\b/.test(l) && /-(api|db)-1\b/.test(l)).length === 2, hint: 'Step 3: docker compose up -d, wait about six seconds, then docker compose ps > out/2-ps.txt. Both rows must say Up.' },
			{ name: 'The database knows the user and database from db.env', test: (f) => lines(f, 'out/2-psql.txt')[0] === 'notes|notes', hint: 'Step 4: docker compose exec -T db psql -U notes -d notes -At -c ... > out/2-psql.txt must print notes|notes.' }
		],
		fixtures: {
			good: [SETUP, TRY('10.2')],
			// the password written under environment, the db port open to the network, no variable for the api port
			bad: [SETUP, 'cp compose/db.env.example compose/db.env', w('compose/compose.yaml', `${GOOD_API}  db:\n    image: postgres:latest\n    environment:\n      POSTGRES_PASSWORD: example-not-a-secret\n      POSTGRES_USER: notes\n    ports:\n      - "4511:5432"`), '(cd compose && docker compose config > out/2-config.txt)', out('2-port.txt', 'published: "4510"'), out('2-ps.txt', 'NAME IMAGE STATUS', 'compose-api-1 notes-api Up 3 seconds'), out('2-psql.txt', 'postgres|postgres'), 'printf "out/\\n" > compose/.gitignore']
		}
	},
	'10.3': {
		title: 'Lesson 10.3 · Volumes and networks in Compose',
		dir: 'compose',
		steps: { files: ['compose.yaml', 'out/3-post.txt', 'out/3-dns.txt', 'out/3-volumes.txt', 'out/3-networks.txt', 'out/3-after-down.txt', 'out/3-after-v.txt'] },
		checks: [
			{ name: 'The notes volume is mounted at /data', test: (f) => /notes-data:\/data\b/.test(file(f, 'compose.yaml')), hint: 'Step 1: under api, volumes: - notes-data:/data.' },
			{ name: 'The database volume is mounted at /var/lib/postgresql, not .../data', test: (f) => /db-data:\/var\/lib\/postgresql["']?\s*$/m.test(file(f, 'compose.yaml')), hint: 'Step 1: under db, volumes: - db-data:/var/lib/postgresql. With the current image, a path ending in /data stops the container (Lesson 4.3).' },
			{ name: 'Both volumes exist and carry the course label', test: (f) => { const l = lines(f, 'out/3-volumes.txt'); return l.length === 2 && l.some((x) => /notes-data$/.test(x)) && l.some((x) => /db-data$/.test(x)); }, hint: 'Step 1: top-level volumes: with notes-data and db-data, each with labels: course: docker. Then step 4 lists them with the label filters.' },
			{ name: 'There is one network, backend, and no default network', test: (f) => { const l = lines(f, 'out/3-networks.txt'); return l.length === 1 && /_backend$/.test(l[0]); }, hint: 'Step 1: top-level networks: backend with the label, and networks: [backend] in both services. With no service on the default network, Compose does not create it.' },
			{ name: 'api reached the database by its service name', test: (f) => /db reachable/.test(file(f, 'out/3-dns.txt')), hint: 'Step 3: docker compose exec -T api python -c "..." with the host name db and port 5432, both services on the same network.' },
			{ name: 'The note survived docker compose down', test: (f) => /survives down/.test(file(f, 'out/3-after-down.txt')), hint: 'Steps 2 and 5: write the note, run down (without -v), up again, wait, then read /notes. The notes volume must be mounted at /data.' },
			{ name: 'down -v removed the volumes', test: (f) => f.files['out/3-after-v.txt'] !== null && file(f, 'out/3-after-v.txt').trim() === '', hint: 'Step 6: docker compose down -v, then docker volume ls -q with the project label filter > out/3-after-v.txt. The file should be empty.' }
		],
		fixtures: {
			good: [SETUP, TRY('10.3')],
			// the database volume at the old path, a network that is not declared, a down -v that was never run
			bad: [SETUP, w('compose/compose.yaml', `${GOOD_API}    volumes:\n      - notes-data:/data\n  db:\n    image: postgres:19-trixie\n    volumes:\n      - db-data:/var/lib/postgresql/data\nvolumes:\n  notes-data:\n  db-data:`), out('3-post.txt', '{"id": 1, "text": "survives down"}'), out('3-dns.txt', 'socket.gaierror: Name or service not known'), out('3-volumes.txt', 'dk-m10-notes_notes-data'), out('3-networks.txt', 'dk-m10-notes_default'), out('3-after-down.txt', '[]'), out('3-after-v.txt', 'dk-m10-notes_notes-data', 'dk-m10-notes_db-data')]
		}
	},
	'10.4': {
		title: 'Lesson 10.4 · Start order with health checks',
		dir: 'compose',
		steps: { files: ['out/4-plain.txt', 'out/4-plain-ps.txt', 'out/4-up.txt', 'out/4-ps.txt', 'out/4-config.txt'] },
		checks: [
			{ name: 'The database has a health check that asks pg_isready', test: (f) => /pg_isready/.test(svc(file(f, 'out/4-config.txt'), 'db')) && /healthcheck:/.test(svc(file(f, 'out/4-config.txt'), 'db')), hint: 'Step 1: under db, healthcheck: test: ["CMD-SHELL", "pg_isready -U $${POSTGRES_USER} -d $${POSTGRES_DB}"] with an interval of a few seconds.' },
			{ name: 'The dollar signs in the database check are escaped with $$', test: (f) => /\$\$\{POSTGRES_USER\}/.test(svc(file(f, 'out/4-config.txt'), 'db')), hint: 'Step 1: write $${POSTGRES_USER} and $${POSTGRES_DB} with two dollar signs. With one, Compose fills them in from your computer, finds nothing, and the check asks pg_isready for an empty user.' },
			{ name: 'The api has its own health check', test: (f) => /healthcheck:/.test(svc(file(f, 'out/4-config.txt'), 'api')), hint: 'Step 1: under api, a healthcheck: that asks http://127.0.0.1:8080/health with Python.' },
			{ name: 'The first run, with a plain list, started api while db was still starting', test: (f) => lines(f, 'out/4-plain-ps.txt').some((l) => /^db .*starting/.test(l)) && lines(f, 'out/4-plain-ps.txt').some((l) => /^api Up/.test(l)) && !/Waiting/.test(file(f, 'out/4-plain.txt')), hint: 'Steps 1 and 2: depends_on: - db (a plain list), docker compose up -d > out/4-plain.txt 2>&1, then ps at once. No line of out/4-plain.txt may say Waiting.' },
			{ name: 'api waits for db with condition: service_healthy', test: (f) => /depends_on:\n\s+db:\n\s+condition: service_healthy/.test(svc(file(f, 'out/4-config.txt'), 'api')), hint: 'Step 4: depends_on: db: condition: service_healthy under api (a mapping, not a list). Then step 5 saves docker compose config > out/4-config.txt again.' },
			{ name: 'Compose waited for db to be healthy before it started api', test: (f) => { const t = file(f, 'out/4-up.txt'); const a = t.search(/db-1 Healthy/); const b = t.search(/api-1 Started/); return /db-1 Waiting/.test(t) && a >= 0 && b > a; }, hint: 'Step 4: docker compose up -d --wait > out/4-up.txt 2>&1 after changing depends_on. The output must show db-1 Waiting and db-1 Healthy before api-1 Started.' },
			{ name: 'Both services end up healthy', test: (f) => lines(f, 'out/4-ps.txt').filter((l) => /\(healthy\)/.test(l)).length === 2, hint: 'Step 5: docker compose ps --format ... > out/4-ps.txt after up --wait. Both rows must say (healthy).' }
		],
		fixtures: {
			good: [SETUP, TRY('10.4')],
			// a plain depends_on list the whole time: api starts at once, nothing is waited for
			bad: [SETUP, 'sed \'s/\\$\\${/${/g\' "$COURSE/practice/solutions/10.4/plain.yaml" > compose/compose.yaml', 'cp compose/db.env.example compose/db.env', '(cd compose && docker compose config > out/4-config.txt 2>/dev/null)', out('4-plain.txt', 'Container compose-db-1 Started', 'Container compose-api-1 Started'), out('4-plain-ps.txt', 'api Up 1 second (health: starting)', 'db Up 1 second (health: starting)'), out('4-up.txt', 'Container compose-db-1 Started', 'Container compose-api-1 Started', 'Container compose-db-1 Healthy'), out('4-ps.txt', 'api Up 2 seconds (health: starting)', 'db Up 7 seconds (healthy)')]
		}
	},
	'10.5': {
		title: 'Lesson 10.5 · Profiles and override files',
		dir: 'compose',
		steps: { files: ['dev.override.yaml', 'compose.override.yaml', 'out/5-services-default.txt', 'out/5-services-tools.txt', 'out/5-client.txt', 'out/5-merged.txt', 'out/5-plain-count.txt', 'out/5-f-count.txt'] },
		checks: [
			{ name: 'Without the profile, only api and db are started', test: (f) => lines(f, 'out/5-services-default.txt').sort().join(',') === 'api,db', hint: 'Step 1: give dbclient profiles: [tools]. Then docker compose config --services > out/5-services-default.txt must list api and db only.' },
			{ name: 'With --profile tools, dbclient is there too', test: (f) => lines(f, 'out/5-services-tools.txt').sort().join(',') === 'api,db,dbclient', hint: 'Step 1: docker compose --profile tools config --services > out/5-services-tools.txt.' },
			{ name: 'The client ran once and printed the database version', test: (f) => /PostgreSQL \d/.test(file(f, 'out/5-client.txt')), hint: 'Step 2: docker compose up -d --wait, then docker compose --profile tools run --rm -T dbclient > out/5-client.txt. It needs the db service healthy.' },
			{ name: 'The merge kept both labels', test: (f) => { const b = svc(file(f, 'out/5-merged.txt'), 'api'); return /course: docker/.test(b) && /team: notes/.test(b); }, hint: 'Step 3: the override adds labels: team: notes. Labels are a mapping, so the merge keeps course: docker too. Save docker compose config > out/5-merged.txt with compose.override.yaml in place.' },
			{ name: 'The merge added the second port and kept the first', test: (f) => { const p = ports(svc(file(f, 'out/5-merged.txt'), 'api')).map((x) => x.host).sort(); return p.join(',') === '4510,4513'; }, hint: 'Step 3: the override has ports: - "127.0.0.1:4513:8080". Lists of ports are added to: api must show 4510 and 4513.' },
			{ name: 'The merge replaced the restart policy', test: (f) => { const b = svc(file(f, 'out/5-merged.txt'), 'api'); return /^ {4}restart: ['"]?no['"]?$/m.test(b); }, hint: 'Step 3: restart: "no" in the override, with quotes. A single value is replaced by the later file.' },
			{ name: 'The environment was merged, not replaced', test: (f) => { const b = svc(file(f, 'out/5-merged.txt'), 'api'); return /LOG_LEVEL: debug/.test(b) && /DATA_DIR: \/data/.test(b); }, hint: 'Step 3: the override adds environment: LOG_LEVEL: debug; the settings from notes.env stay.' },
			{ name: 'The override file was renamed, so it is no longer merged by itself', test: (f) => f.files['compose.override.yaml'] === null && f.files['dev.override.yaml'] !== null, hint: 'Step 4: mv compose.override.yaml dev.override.yaml.' },
			{ name: 'Without the override: two published ports; with -f: three', test: (f) => file(f, 'out/5-plain-count.txt').trim() === '2' && file(f, 'out/5-f-count.txt').trim() === '3', hint: 'Step 4: docker compose config | grep -c published > out/5-plain-count.txt (2), and with -f compose.yaml -f dev.override.yaml (3).' }
		],
		fixtures: {
			good: [SETUP, TRY('10.5')],
			// no profile on the client, an override that replaces instead of adding, still merged by itself
			bad: [SETUP, 'cp compose/db.env.example compose/db.env', 'cp "$COURSE/practice/solutions/10.5/compose.yaml" compose/compose.yaml', w('compose/compose.override.yaml', 'services:\n  api:\n    labels:\n      team: notes'), '(cd compose && docker compose config > out/5-merged.txt)', out('5-services-default.txt', 'db', 'api', 'dbclient'), out('5-services-tools.txt', 'db', 'api', 'dbclient'), out('5-client.txt', 'Error response from daemon: no such service'), out('5-plain-count.txt', '2'), out('5-f-count.txt', '2')]
		}
	},
	'10.6': {
		title: 'Lesson 10.6 · docker compose, day to day',
		dir: 'compose',
		steps: { files: ['out/6-ls.txt', 'out/6-logs.txt', 'out/6-exec.txt', 'out/6-rebuild.txt', 'out/6-stopped.txt', 'out/6-left.txt'] },
		checks: [
			{ name: 'docker compose ls showed the project with two running services', test: (f) => /dk-m10-\S+\s+running\(2\)/.test(file(f, 'out/6-ls.txt')), hint: 'Step 1: docker compose up -d --wait, then docker compose ls --filter name=dk-m10-notes > out/6-ls.txt. It must say running(2).' },
			{ name: 'The log of api says it is listening', test: (f) => /api-1\s+\| notes-api listening on port 8080/.test(file(f, 'out/6-logs.txt')), hint: 'Step 2: docker compose logs --tail 3 api > out/6-logs.txt.' },
			{ name: 'A command ran inside the running api container', test: (f) => /^Python 3\.\d+/.test(file(f, 'out/6-exec.txt')), hint: 'Step 2: docker compose exec -T api python --version > out/6-exec.txt.' },
			{ name: 'Only api was replaced; db kept running', test: (f) => { const t = file(f, 'out/6-rebuild.txt'); return /db-1 Running/.test(t) && /api-1 Recreate/.test(t) && !/db-1 Recreate/.test(t); }, hint: 'Step 3: change app/server.py, then docker compose up -d --build --wait api > out/6-rebuild.txt 2>&1. Name the service, so the database is left alone.' },
			{ name: 'Both services stopped cleanly, with exit code 0', test: (f) => lines(f, 'out/6-stopped.txt').filter((l) => /^(api|db) Exited \(0\)/.test(l)).length === 2, hint: 'Step 4: docker compose stop, then docker compose ps -a --format ... > out/6-stopped.txt. Exited (137) means a service was killed: start again with --wait and stop once it is healthy.' },
			{ name: 'Nothing of the project is left', test: (f) => file(f, 'out/6-left.txt').trim() === '0', hint: 'Step 5: docker compose down -v, then count with docker ps -a -q --filter label=com.docker.compose.project=dk-m10-notes | wc -l. A one-off container started with run and without --rm stays: remove it by name.' }
		],
		fixtures: {
			good: [SETUP, TRY('10.6')],
			// restart instead of up (nothing replaced), db recreated, a service killed, a leftover container
			bad: [SETUP, out('6-ls.txt', 'NAME STATUS CONFIG FILES', 'dk-m10-notes running(1) /x/compose.yaml'), out('6-logs.txt', ''), out('6-exec.txt', 'Error: No such container'), out('6-rebuild.txt', 'Container dk-m10-notes-db-1 Recreate', 'Container dk-m10-notes-api-1 Recreate'), out('6-stopped.txt', 'api Exited (137) 1 second ago', 'db Exited (0) 1 second ago'), out('6-left.txt', '1')]
		}
	}
};

const M = 'modules/m10-docker-compose/';

const API_OK = `services:
  api:
    build:
      context: .
    image: dockercourse/notes-api:compose
    labels:
      course: docker
    restart: unless-stopped
    env_file: notes.env
    ports:
      - "127.0.0.1:4510:8080"
`;

const VOL_OK = 'services:\n  api:\n    image: dockercourse/notes-api:compose\n    volumes:\n      - notes-data:/data\n  db:\n    image: postgres:19-trixie\n    volumes:\n      - db-data:/var/lib/postgresql\n\nvolumes:\n  notes-data:\n    labels:\n      course: docker\n  db-data:\n    labels:\n      course: docker\n';
const DB_OK = 'services:\n  api:\n    image: dockercourse/notes-api:compose\n    env_file: notes.env\n    ports:\n      - "127.0.0.1:4510:8080"\n  db:\n    image: postgres:19-trixie\n    env_file: db.env\n    ports:\n      - "127.0.0.1:4511:5432"\n';

export const browser = {
	[M + '10-1-the-compose-file']: [
		{
			after: 'Each line is a `docker run` option with a name you can read',
			k: 'input',
			title: 'Check: write the Compose file',
			prompt: 'Write a compose.yaml with one service, api: build from the current folder, image dockercourse/notes-api:compose, label course=docker, restart unless-stopped, settings from notes.env, and port 8080 published on 127.0.0.1:4510.',
			validator: 'compose',
			args: {
				services: ['api'], pinned: true, loopbackPorts: true, labels: 'course',
				require: [
					{ service: 'api', path: 'build', msg: 'api is built from this folder: add build: with context: .' },
					{ service: 'api', path: 'image', re: /^dockercourse\/notes-api:compose$/, msg: 'The image of api is dockercourse/notes-api:compose.' },
					{ service: 'api', path: 'restart', re: /^unless-stopped$/, msg: 'Add restart: unless-stopped.' },
					{ service: 'api', path: 'env_file', re: /(^|\n)(\.\/)?notes\.env($|\n)/, msg: 'The settings come from env_file: notes.env.' },
					{ service: 'api', path: 'ports', re: /^127\.0\.0\.1:4510:8080$/m, msg: 'Publish port 8080 as "127.0.0.1:4510:8080".' }
				]
			},
			prefill: true,
			placeholder: 'name: dk-m10-notes\n\nservices:\n  api:\n',
			sample: `name: dk-m10-notes\n\n${API_OK}`,
			wrong: 'services:\n  api:\n    image: notes-api\n    ports:\n      - "127.0.0.1:4510:8080"',
			wrongs: [
				'services:\n  api:\n    image: dockercourse/notes-api:latest\n    ports:\n      - "127.0.0.1:4510:8080"',
				'services:\n  web:\n    image: dockercourse/notes-api:compose\n    ports:\n      - "127.0.0.1:4510:8080"',
				'services:\n  api:\n    image: dockercourse/notes-api:compose\n    port:\n      - "127.0.0.1:4510:8080"',
				'services:\n  api:\n    image: dockercourse/notes-api:compose\n   ports:\n      - "127.0.0.1:4510:8080"',
				// the mistakes the lesson warns about, each on its own, in an otherwise right file
				API_OK.replace('dockercourse/notes-api:compose', 'dockercourse/notes-api:latest'),
				API_OK.replace('"127.0.0.1:4510:8080"', '"0.0.0.0:4510:8080"'),
				API_OK.replace('"127.0.0.1:4510:8080"', '"4510:8080"'),
				API_OK.replace('    labels:\n      course: docker\n', ''),
				API_OK.replace('    restart: unless-stopped\n', ''),
				API_OK.replace('    env_file: notes.env\n', ''),
				API_OK.replace('    build:\n      context: .\n', ''),
				API_OK.replace('    ports:\n      - "127.0.0.1:4510:8080"\n', '    ports:\n      - target: 8080\n        published: 4510\n')
			]
		},
		{
			after: 'One command shows what Compose understood',
			k: 'input',
			title: 'Check: build and start in the background',
			prompt: 'Write the command that builds the image and starts the project in the background, with the current docker compose (two words).',
			validator: 'dockerCommand',
			args: { want: ['compose', 'up'], has: ['-d', '--build'] },
			prefill: true,
			placeholder: 'docker compose up',
			sample: 'docker compose up -d --build',
			wrong: 'docker-compose up -d --build',
			wrongs: ['docker compose up --build', 'docker compose up -d', 'docker compose start -d --build']
		}
	],
	[M + '10-2-services-ports-and-env-files']: [
		{
			after: 'Ports.** The short form',
			k: 'input',
			title: 'Check: which port lines are safe',
			prompt: 'Each line is a port in a Compose file on a laptop. Write safe when only this computer can reach it and open when other computers on the network can too.',
			validator: 'classify',
			args: { answers: { '"127.0.0.1:4511:5432"': 'safe', '"4511:5432"': 'open', '"0.0.0.0:4511:5432"': 'open', '"5432"': 'open' }, categories: ['safe', 'open'] },
			prefill: true,
			placeholder: '"127.0.0.1:4511:5432":\n"4511:5432":\n"0.0.0.0:4511:5432":\n"5432":',
			sample: '"127.0.0.1:4511:5432": safe\n"4511:5432": open\n"0.0.0.0:4511:5432": open\n"5432": open',
			wrong: '"127.0.0.1:4511:5432": safe\n"4511:5432": safe\n"0.0.0.0:4511:5432": open\n"5432": safe',
			wrongs: ['"127.0.0.1:4511:5432": open\n"4511:5432": open\n"0.0.0.0:4511:5432": open\n"5432": open', '"127.0.0.1:4511:5432": safe\n"4511:5432": open\n"0.0.0.0:4511:5432": safe\n"5432": open']
		},
		{
			after: 'A password in the file is a password in Git',
			k: 'input',
			title: 'Check: add the database without the password in the file',
			prompt: 'Write a Compose file with two services, api (image dockercourse/notes-api:compose) and db (the PostgreSQL image, version 19-trixie). The database settings, password included, come from the env file db.env.',
			validator: 'compose',
			args: {
				services: ['api', 'db'], pinned: true, loopbackPorts: true,
				require: [
					{ service: 'db', path: 'image', re: /^postgres:19-trixie$/, msg: 'The database image is postgres:19-trixie.' },
					{ service: 'db', path: 'env_file', re: /(^|\n)(\.\/)?db\.env($|\n)/, msg: 'db takes its settings, password included, from env_file: db.env.' }
				]
			},
			prefill: true,
			placeholder: 'services:\n  api:\n    image: dockercourse/notes-api:compose\n  db:\n',
			sample: 'services:\n  api:\n    image: dockercourse/notes-api:compose\n    env_file: notes.env\n    ports:\n      - "127.0.0.1:4510:8080"\n  db:\n    image: postgres:19-trixie\n    env_file: db.env\n    ports:\n      - "127.0.0.1:4511:5432"\n',
			wrong: 'services:\n  api:\n    image: dockercourse/notes-api:compose\n  db:\n    image: postgres:19-trixie\n    environment:\n      POSTGRES_PASSWORD: example-not-a-secret\n',
			wrongs: [
				'services:\n  api:\n    image: dockercourse/notes-api:compose\n  db:\n    image: postgres:19-trixie\n    environment:\n      - POSTGRES_PASSWORD=example-not-a-secret\n',
				'services:\n  api:\n    image: dockercourse/notes-api:compose\n  db:\n    image: postgres\n    env_file: db.env\n',
				'services:\n  api:\n    image: dockercourse/notes-api:compose\n  db:\n    image: postgres:latest\n    env_file: db.env\n',
				'services:\n  api:\n    image: dockercourse/notes-api:compose\n',
				DB_OK.replace('"127.0.0.1:4511:5432"', '"0.0.0.0:4511:5432"'),
				DB_OK.replace('"127.0.0.1:4511:5432"', '"4511:5432"'),
				DB_OK.replace('    env_file: db.env\n', ''),
				DB_OK.replace('db.env', 'notes.env'),
				DB_OK.replace('postgres:19-trixie', 'postgres:18')
			]
		},
		{
			after: 'It publishes no ports, unless you ask',
			k: 'input',
			title: 'Check: a second copy on port 4512',
			prompt: 'Write the command that starts a one-off copy of the api service on host port 4512 (container port 8080), reachable from this computer only, and removes the container when it ends.',
			validator: 'dockerCommand',
			args: { has: ['--rm', ['-p', '--publish']], match: { '-p|--publish': /^127\.0\.0\.1:4512:8080$/ }, matchHint: { '-p|--publish': 'publish 4512 to 8080 on 127.0.0.1 only' }, forbid: [{ re: /^(?!docker compose .*\brun\b)/, msg: 'Use docker compose run.' }, { re: /^(?!.* api$)/, msg: 'End with the service name: api.' }] },
			prefill: true,
			placeholder: 'docker compose run api',
			sample: 'docker compose run --rm -p 127.0.0.1:4512:8080 api',
			wrong: 'docker compose run --rm -p 4512:8080 api',
			wrongs: ['docker compose run --rm -p 0.0.0.0:4512:8080 api', 'docker compose run -p 127.0.0.1:4512:8080 api', 'docker compose up -p 127.0.0.1:4512:8080 api', 'docker compose run --rm -p 127.0.0.1:4512:8080']
		}
	],
	[M + '10-3-volumes-and-networks-in-compose']: [
		{
			after: 'Compose adds the project name',
			k: 'input',
			title: 'Check: declare the volumes',
			prompt: 'Write a Compose file where api keeps its data in the volume notes-data (at /data) and db in the volume db-data (at /var/lib/postgresql), and both volumes are declared with the label course=docker.',
			validator: 'compose',
			args: {
				services: ['api', 'db'], pinned: true, labels: { key: 'course', of: ['volumes'] },
				require: [
					{ service: 'api', path: 'volumes', re: /^notes-data:\/data$/m, msg: 'api keeps its data in notes-data at /data.' },
					{ service: 'db', path: 'volumes', re: /^db-data:\/var\/lib\/postgresql$/m, msg: 'db keeps its data in db-data at /var/lib/postgresql (not .../data), as in Lesson 4.3.' }
				]
			},
			prefill: true,
			placeholder: 'services:\n  api:\n    image: dockercourse/notes-api:compose\n    volumes:\n      - notes-data:/data\n  db:\n    image: postgres:19-trixie\n    volumes:\n      - db-data:/var/lib/postgresql\n',
			sample: 'services:\n  api:\n    image: dockercourse/notes-api:compose\n    volumes:\n      - notes-data:/data\n  db:\n    image: postgres:19-trixie\n    volumes:\n      - db-data:/var/lib/postgresql\n\nvolumes:\n  notes-data:\n    labels:\n      course: docker\n  db-data:\n    labels:\n      course: docker\n',
			wrong: 'services:\n  api:\n    image: dockercourse/notes-api:compose\n    volumes:\n      - notes-data:/data\n  db:\n    image: postgres:19-trixie\n    volumes:\n      - db-data:/var/lib/postgresql\n',
			wrongs: [
				'services:\n  api:\n    image: dockercourse/notes-api:compose\n    volumes:\n      - notes-data:/data\n  db:\n    image: postgres:19-trixie\n    volumes:\n      - db-data:/var/lib/postgresql\n\nvolumes:\n  notes-data:\n',
				'services:\n  api:\n    image: dockercourse/notes-api:compose\n    volumes:\n      - notes-data:/data\n  db:\n    image: postgres:19-trixie\n    volumes:\n      - db-data:/var/lib/postgresql\n\nvolume:\n  notes-data:\n  db-data:\n',
				// declared but without the label
				VOL_OK.replace(/    labels:\n      course: docker\n/g, ''),
				VOL_OK.replace('  db-data:\n    labels:\n      course: docker\n', '  db-data:\n'),
				// the old path of the database volume, and a bind of the wrong folder
				VOL_OK.replace('db-data:/var/lib/postgresql\n', 'db-data:/var/lib/postgresql/data\n'),
				VOL_OK.replace('db-data:/var/lib/postgresql\n', './pgdata:/var/lib/postgresql\n'),
				VOL_OK.replace('notes-data:/data\n', 'notes-data:/var/lib/notes\n')
			]
		},
		{
			after: 'Down keeps your data, on purpose',
			k: 'input',
			title: 'Check: a clean slate',
			prompt: 'Write the command that removes the project\'s containers and network and also its volumes.',
			validator: 'dockerCommand',
			args: { want: ['compose', 'down'], has: [['-v', '--volumes']], forbid: [{ re: /prune/, msg: 'No prune: it can remove things that are not part of this project.' }] },
			prefill: true,
			placeholder: 'docker compose down',
			sample: 'docker compose down -v',
			wrong: 'docker compose down',
			wrongs: ['docker compose rm -v', 'docker volume prune -f', 'docker system prune --volumes']
		}
	],
	[M + '10-4-start-order-with-health-checks']: [
		{
			after: 'Write `depends_on` as a mapping',
			k: 'input',
			title: 'Check: api waits for a healthy database',
			prompt: 'Write a Compose file where db has a health check with pg_isready, and api has one too and starts only when db is healthy.',
			validator: 'compose',
			args: {
				services: ['api', 'db'], healthy: true, pinned: true,
				require: [
					{ service: 'db', path: 'healthcheck.test', re: /pg_isready/, msg: 'The health check of db asks pg_isready.' },
					{ service: 'api', path: 'healthcheck', msg: 'api has a health check too.' }
				]
			},
			prefill: true,
			placeholder: 'services:\n  db:\n    image: postgres:19-trixie\n  api:\n    image: dockercourse/notes-api:compose\n    depends_on:\n      - db\n',
			sample: 'services:\n  db:\n    image: postgres:19-trixie\n    healthcheck:\n      test: ["CMD-SHELL", "pg_isready -U $${POSTGRES_USER} -d $${POSTGRES_DB}"]\n      interval: 2s\n      timeout: 3s\n      start_period: 5s\n      retries: 10\n  api:\n    image: dockercourse/notes-api:compose\n    healthcheck:\n      test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen(\'http://127.0.0.1:8080/health\', timeout=2)"]\n      interval: 5s\n    depends_on:\n      db:\n        condition: service_healthy\n',
			wrong: 'services:\n  db:\n    image: postgres:19-trixie\n    healthcheck:\n      test: ["CMD-SHELL", "pg_isready -U notes"]\n  api:\n    image: dockercourse/notes-api:compose\n    depends_on:\n      - db\n',
			wrongs: [
				'services:\n  db:\n    image: postgres:19-trixie\n    healthcheck:\n      test: ["CMD-SHELL", "pg_isready -U notes"]\n  api:\n    image: dockercourse/notes-api:compose\n    depends_on:\n      db:\n        condition: service_started\n',
				'services:\n  db:\n    image: postgres:19-trixie\n    healthcheck:\n      test: ["CMD-SHELL", "pg_isready -U notes"]\n  api:\n    image: dockercourse/notes-api:compose\n    depends_on:\n      db: {}\n',
				'services:\n  db:\n    image: postgres:19-trixie\n    healthcheck:\n      test: ["CMD-SHELL", "pg_isready -U notes"]\n  api:\n    image: dockercourse/notes-api:compose\n    depends_on:\n      cache:\n        condition: service_healthy\n',
				// no depends_on and no health check at all
				'services:\n  db:\n    image: postgres:19-trixie\n  api:\n    image: dockercourse/notes-api:compose\n',
				// waits for a healthy db, but db has nothing that says when it is healthy
				'services:\n  db:\n    image: postgres:19-trixie\n  api:\n    image: dockercourse/notes-api:compose\n    healthcheck:\n      test: ["CMD", "true"]\n    depends_on:\n      db:\n        condition: service_healthy\n',
				// a health check that is not pg_isready, and api without one
				'services:\n  db:\n    image: postgres:19-trixie\n    healthcheck:\n      test: ["CMD", "true"]\n  api:\n    image: dockercourse/notes-api:compose\n    depends_on:\n      db:\n        condition: service_healthy\n',
				// two healthy waits are not enough when the health checks are missing: only a plain list of dependencies
				'services:\n  db:\n    image: postgres:19-trixie\n    healthcheck:\n      test: ["CMD-SHELL", "pg_isready -U notes"]\n  api:\n    image: dockercourse/notes-api:compose\n    healthcheck:\n      test: ["CMD", "true"]\n    depends_on: [db]\n'
			]
		},
		{
			after: 'returns only when every service is running',
			k: 'input',
			title: 'Check: start and wait',
			prompt: 'Write the command that starts the project in the background and returns only when every service is running and, where it has a health check, healthy.',
			validator: 'dockerCommand',
			args: { want: ['compose', 'up'], has: ['--wait'] },
			prefill: true,
			placeholder: 'docker compose up -d',
			sample: 'docker compose up -d --wait',
			wrong: 'docker compose up -d',
			wrongs: ['docker compose start --wait', 'docker compose up --build', 'docker-compose up -d --wait']
		}
	],
	[M + '10-5-profiles-and-override-files']: [
		{
			after: 'You switch it on with',
			k: 'input',
			title: 'Check: start with the tools profile',
			prompt: 'Write the command that starts the project in the background and includes the services of the profile tools.',
			validator: 'dockerCommand',
			args: {
				has: ['-d'], envPrefix: true, values: { '--profile': 'tools' },
				forbid: [
					{ re: /^(?!(\w+=\S+\s+)*docker compose .*\bup\b)/, msg: 'Start it with up.' },
					{ re: /\bup\b.*--profile/, msg: '--profile belongs before up (docker compose --profile tools up), not after it: up does not know that option.' },
					{ re: /^(?!(?=.*--profile[ =]tools(\s|$))|(?=.*\bCOMPOSE_PROFILES=tools(\s|$)))/s, msg: 'Switch the profile tools on: --profile tools before up, or COMPOSE_PROFILES=tools in front of the command.' }
				]
			},
			prefill: true,
			placeholder: 'docker compose up -d',
			sample: 'docker compose --profile tools up -d',
			wrong: 'docker compose up -d',
			alsoOk: ['COMPOSE_PROFILES=tools docker compose up -d', 'docker compose --profile=tools up -d'],
			wrongs: ['docker compose --profile tool up -d', 'docker compose --profile tools up', 'docker compose --profile tools down', 'docker compose --profile tools -d', 'docker compose up -d --profile tools', 'docker compose up --profile tools -d', 'COMPOSE_PROFILES=tool docker compose up -d', 'COMPOSE_PROFILES=tools docker compose down', 'COMPOSE_PROFILE=tools docker compose up -d']
		},
		{
			after: 'How the merge works.',
			k: 'input',
			title: 'Check: what does the merge do',
			prompt: 'Both files set the same key of the api service. Write replaced, merged or added for what the later file does to the earlier one.',
			validator: 'classify',
			args: { answers: { 'restart in both files': 'replaced', 'labels with different keys in both files': 'merged', 'ports in both files': 'added', 'environment with a new key in the later file': 'merged' }, categories: ['replaced', 'merged', 'added'] },
			prefill: true,
			placeholder: 'restart in both files:\nlabels with different keys in both files:\nports in both files:\nenvironment with a new key in the later file:',
			sample: 'restart in both files: replaced\nlabels with different keys in both files: merged\nports in both files: added\nenvironment with a new key in the later file: merged',
			wrong: 'restart in both files: merged\nlabels with different keys in both files: merged\nports in both files: replaced\nenvironment with a new key in the later file: merged',
			wrongs: ['restart in both files: replaced\nlabels with different keys in both files: replaced\nports in both files: replaced\nenvironment with a new key in the later file: replaced', 'restart in both files: replaced\nlabels with different keys in both files: merged\nports in both files: replaced\nenvironment with a new key in the later file: merged']
		}
	],
	[M + '10-6-docker-compose-day-to-day']: [
		{
			after: 'is the right tool for a one-off job',
			k: 'input',
			title: 'Check: a shell in the running api',
			prompt: 'Write the command that opens a shell inside the api container that is already running (not a new container).',
			validator: 'dockerCommand',
			args: { want: ['compose', 'exec'], forbid: [{ re: /^(?!.* api (sh|bash)$)/, msg: 'Name the service, then the shell: api sh (or api bash, if the image has it).' }] },
			prefill: true,
			placeholder: 'docker compose exec',
			sample: 'docker compose exec api sh',
			wrong: 'docker compose run api sh',
			alsoOk: ['docker compose exec api bash'],
			wrongs: ['docker compose exec sh', 'docker exec api sh', 'docker compose logs api sh', 'docker compose run api bash', 'docker compose exec api']
		},
		{
			after: 'If you changed the code and the image must be rebuilt',
			k: 'input',
			title: 'Check: replace only api',
			prompt: 'Write the command that rebuilds the image, replaces the api container and leaves db running, in the background.',
			validator: 'dockerCommand',
			args: { want: ['compose', 'up'], has: ['-d', '--build'], forbid: [{ re: /^(?!.* api$)/, msg: 'End with the service name, so that only api is replaced.' }] },
			prefill: true,
			placeholder: 'docker compose up -d',
			sample: 'docker compose up -d --build api',
			wrong: 'docker compose up -d --build',
			wrongs: ['docker compose restart api', 'docker compose down -v', 'docker compose up --build api']
		}
	]
};
