// Level 3: every check is tested. Local exercises: build the good and the bad fixture with real Docker and run
// the checks on both (skipped with a note when no Docker daemon is reachable). Browser exercises: the sample
// passes its validator and the wrong answer fails. Validators: unit tests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync, spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { LOCAL, BROWSER, runLocal } from '../src/lib/check/index.js';
import { buildSteps, baseImages, facts } from '../src/lib/check/docker.js';
import * as text from '../src/lib/check/text.js';

const COURSE = resolve(import.meta.dirname, '../..');
const base = mkdtempSync(join(tmpdir(), 'dk-test-'));
const dockerCli = (a) => { const r = spawnSync('docker', a, { encoding: 'utf8', maxBuffer: 64 << 20 }); return { code: r.status ?? 1, out: r.stdout || '', err: r.stderr || '' }; };
// SKIP_DOCKER=1: leave the Docker checks out (the publishing workflow does; its machine has Docker but not the images).
const DOCKER = !process.env.SKIP_DOCKER && dockerCli(['version', '--format', '{{.Server.Version}}']).code === 0;

function env(dir, tag, name) {
	return {
		dir, tag, name, docker: dockerCli,
		readFile: (p) => readFileSync(join(dir, p), 'utf8'),
		exists: (p) => existsSync(join(dir, p)),
		copyToTemp: () => { const t = mkdtempSync(join(tmpdir(), 'dk-test-copy-')); cpSync(dir, t, { recursive: true }); return t; },
		append: (d, p, s) => appendFileSync(join(d, p), s),
		http: async (url) => { const r = await fetch(url, { signal: AbortSignal.timeout(2000) }); return { status: r.status, body: await r.text() }; },
		sleep: (ms) => new Promise((r) => setTimeout(r, ms))
	};
}

function build(id, kind) {
	const root = join(base, id.replace(/\W/g, '_') + '-' + kind);
	execSync(`mkdir -p "${root}"`);
	for (const cmd of LOCAL[id].fixtures[kind]) execSync(cmd, { cwd: root, env: { ...process.env, COURSE, PRACTICE_ROOT: root }, stdio: 'pipe', shell: '/bin/bash' });
	return join(root, LOCAL[id].dir);
}

for (const id of Object.keys(LOCAL)) {
	const opts = { skip: DOCKER ? false : 'SKIP_DOCKER is set or no Docker daemon is reachable', timeout: 240_000 };
	test(`local check ${id}: good fixture passes every check`, opts, async () => {
		const dir = build(id, 'good');
		const r = await runLocal(id, env(dir, `dk-check-test:${id}-good`, `dk-check-test-${id}-good-${process.pid}`));
		assert.equal(r.blocked, null, r.blocked);
		assert.deepEqual(r.results.filter((x) => !x.pass).map((x) => x.name + (x.error ? ` (${x.error})` : '')), []);
	});
	test(`local check ${id}: bad fixture fails at least one check`, opts, async () => {
		const dir = build(id, 'bad');
		const r = await runLocal(id, env(dir, `dk-check-test:${id}-bad`, `dk-check-test-${id}-bad-${process.pid}`));
		assert.equal(r.blocked, null, r.blocked);
		assert.ok(r.results.some((x) => !x.pass), 'the bad fixture passed everything');
		for (const x of r.results) assert.ok(x.hint, `check "${x.name}" has no hint`);
	});
}

// The kit's hardened database (cap_drop ALL plus a few cap_add) once started fine and then failed on every restart
// ("Permission denied" on its own data folder). Start it, restart it and recreate it, all from the kit file itself.
test('13.x kit compose.security.yaml: the hardened database starts, restarts and is recreated healthy', { skip: DOCKER ? false : 'SKIP_DOCKER is set or no Docker daemon is reachable', timeout: 240_000 }, () => {
	const dir = mkdtempSync(join(tmpdir(), 'dk-test-kit-'));
	const project = `dk-test-kit-${process.pid}`;
	execSync(`mkdir -p "${dir}/secrets"`);
	execSync(`printf 'example-not-a-secret-1' > "${dir}/secrets/db_password.txt"; printf 'example-not-a-secret-2' > "${dir}/secrets/api_token.txt"; cp "${COURSE}/course/kit/files/compose.security.yaml" "${dir}/compose.security.yaml"`, { shell: '/bin/bash' });
	const stub = '    image: postgres:19-trixie\n    labels: { course: docker }\n';
	execSync(`cat > "${dir}/compose.yaml" <<'YAML'
services:
  api:
${stub}    volumes: ["notes-data:/data"]
  dbclient:
${stub}    profiles: [tools]
  db:
${stub}    environment: { POSTGRES_USER: notes, POSTGRES_DB: notes }
    volumes: ["db-data:/var/lib/postgresql"]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U $$\${POSTGRES_USER} -d $$\${POSTGRES_DB}"]
      interval: 2s
      timeout: 3s
      start_period: 5s
      retries: 10
volumes:
  notes-data: { labels: { course: docker } }
  db-data: { labels: { course: docker } }
YAML`, { shell: '/bin/bash' });
	const dc = (...a) => dockerCli(['compose', '--project-directory', dir, '-p', project, '-f', join(dir, 'compose.yaml'), '-f', join(dir, 'compose.security.yaml'), ...a]);
	const state = () => dockerCli(['inspect', '--format', '{{.State.Status}} {{.State.Health.Status}}', `${project}-db-1`]).out.trim();
	const seen = [];
	try {
		assert.equal(dc('config', '--quiet').code, 0, dc('config', '--quiet').err);
		const up = dc('up', '-d', '--wait', 'db'); assert.equal(up.code, 0, up.err); seen.push('start ' + state());
		const rs = dc('restart', 'db'); assert.equal(rs.code, 0, rs.err);
		for (let i = 0; i < 40 && !/healthy$/.test(state()) && !/^exited/.test(state()); i++) execSync('sleep 1');
		seen.push('restart ' + state());
		dc('down'); const again = dc('up', '-d', '--wait', 'db'); assert.equal(again.code, 0, again.err); seen.push('recreate ' + state());
		assert.deepEqual(seen, ['start running healthy', 'restart running healthy', 'recreate running healthy']);
	} finally {
		dc('down', '-v');
	}
});

test('local checker leaves no containers behind', { skip: DOCKER ? false : 'SKIP_DOCKER is set or no Docker daemon is reachable' }, () => {
	const left = dockerCli(['ps', '-a', '--filter', 'label=course=docker', '--filter', `name=-${process.pid}`, '--format', '{{.Names}}']).out.trim();
	assert.equal(left, '');
});

for (const [slug, list] of Object.entries(BROWSER)) {
	for (const ex of list) {
		test(`browser check ${slug} · ${ex.title}: sample passes, wrong answer fails`, () => {
			const v = text.VALIDATORS[ex.validator];
			assert.ok(v, `unknown validator ${ex.validator}`);
			assert.ok(ex.sample, 'needs a sample answer');
			assert.equal(v(ex.sample, ex.args).ok, true, JSON.stringify(v(ex.sample, ex.args).messages));
			assert.equal(v(ex.wrong ?? '', ex.args).ok, false, 'a wrong answer passed');
			for (const [n, a] of (ex.alsoOk || []).entries()) assert.equal(v(a, ex.args).ok, true, `extra right answer ${n + 1} failed: ${JSON.stringify(v(a, ex.args).messages)}`);
			for (const [n, w] of (ex.wrongs || []).entries()) assert.equal(v(w, ex.args).ok, false, `extra wrong answer ${n + 1} passed`);
			if (ex.placeholder) assert.equal(v(ex.placeholder, ex.args).ok, false, 'the starting text already passes');
		});
	}
}

// ---------- validators ----------
const has = (r, re, level) => r.messages.some((m) => (!level || m.level === level) && re.test(m.text));

test('dockerfile: parsing', () => {
	const ins = text.parseDockerfile('# syntax=docker/dockerfile:1\nFROM python:3.15-slim-trixie AS build\nRUN apt-get update \\\n  # a comment inside\n  && apt-get install -y gcc\nCOPY --chown=app:app . /srv\nRUN <<EOF\necho hi\nEOF\nCMD ["python"]\n');
	assert.deepEqual(ins.map((i) => i.cmd), ['FROM', 'RUN', 'COPY', 'RUN', 'CMD']);
	assert.equal(ins[1].line, 3);
	assert.match(ins[1].args, /apt-get update\s+&& apt-get install -y gcc/);
	assert.match(ins[3].raw, /echo hi/);
	assert.deepEqual(text.imageRef('ghcr.io/acme/api:1.2@sha256:abc'), { name: 'ghcr.io/acme/api', tag: '1.2', digest: 'sha256:abc' });
	assert.deepEqual(text.imageRef('localhost:5000/api'), { name: 'localhost:5000/api', tag: '', digest: '' });
});

test('dockerfile: pinned bases', () => {
	assert.ok(has(text.dockerfile('FROM python\nCMD ["python"]'), /no tag/, 'error'));
	assert.ok(has(text.dockerfile('FROM python:latest\nCMD ["python"]'), /latest/, 'error'));
	assert.equal(has(text.dockerfile('FROM python:3.15-slim-trixie\nCMD ["python"]'), /tag|latest/, 'error'), false);
	assert.equal(has(text.dockerfile('FROM python@sha256:b70a\nCMD ["python"]'), /tag/, 'error'), false);
	assert.equal(has(text.dockerfile('FROM python:3.15-slim AS build\nFROM build\nCMD ["python"]'), /"build" has no tag/), false);
	assert.equal(has(text.dockerfile('FROM scratch\nCMD ["/app"]'), /tag/), false);
	assert.ok(has(text.dockerfile('FROM python:3.15-slim\nCMD ["python"]', { digest: true }), /digest/, 'warn'));
});

test('dockerfile: secrets, user, form, hygiene', () => {
	const r = text.dockerfile('FROM python:3.15-slim\nENV API_TOKEN=abc123 PORT=8080\nARG DB_PASSWORD=hunter2\nARG NPM_TOKEN\nRUN apt-get update\nRUN apt-get install -y curl\nADD . /srv\nUSER root\nCMD python app.py');
	assert.ok(has(r, /ENV API_TOKEN/, 'error'));
	assert.equal(has(r, /PORT/), false);
	assert.ok(has(r, /ARG DB_PASSWORD has a secret default/, 'error'));
	assert.ok(has(r, /ARG NPM_TOKEN/, 'warn'));
	assert.ok(has(r, /apt-get update on its own/, 'warn'));
	assert.ok(has(r, /--no-install-recommends/, 'warn'));
	assert.ok(has(r, /var\/lib\/apt\/lists/, 'warn'));
	assert.ok(has(r, /Use COPY/, 'warn'));
	assert.ok(has(r, /last USER is root/, 'error'));
	assert.ok(has(r, /shell form/, 'warn'));
	assert.ok(has(text.dockerfile('FROM alpine:3.22\nCMD ["sh"]'), /No USER/, 'error'));
	assert.equal(has(text.dockerfile('FROM alpine:3.22\nUSER 10001\nCMD ["sh"]'), /USER/, 'error'), false);
	assert.ok(has(text.dockerfile("FROM alpine:3.22\nUSER 1\nCMD ['sh']"), /not valid JSON/, 'error'));
	assert.ok(has(text.dockerfile('FROM alpine:3.22\nUSER 1\nCMD ["sh"]'), /HEALTHCHECK/, 'warn'));
	assert.equal(text.dockerfile('FROM alpine:3.22\nUSER 1\nCMD ["sh"]', { skip: ['healthcheck'] }).messages.some((m) => /HEALTHCHECK/.test(m.text)), false);
	assert.ok(has(text.dockerfile('FORM alpine:3.22'), /not a Dockerfile instruction/, 'error'));
	assert.ok(has(text.dockerfile('RUN echo hi'), /starts with FROM/, 'error'));
	assert.ok(has(text.dockerfile('FROM alpine:3.22\nUSER 1\nCMD ["sh"]', { expose: 8080 }), /EXPOSE 8080/, 'error'));
	assert.equal(text.dockerfile('').ok, false);
});

test('dockerfile: cache order', () => {
	const bad = 'FROM python:3.15-slim\nWORKDIR /srv\nCOPY . .\nRUN python tools/build_index.py\nCMD ["python", "app/server.py"]';
	const good = 'FROM python:3.15-slim\nWORKDIR /srv\nCOPY tools/ tools/\nCOPY seed/ seed/\nRUN python tools/build_index.py\nCOPY app/ app/\nCMD ["python", "app/server.py"]';
	const order = { skip: ['user', 'healthcheck'], order: { run: 'build_index', after: 'app/' } };
	assert.ok(has(text.dockerfile(bad), /COPY \. \. comes before a RUN/, 'warn'));
	assert.equal(text.dockerfile(bad, order).ok, false);
	assert.equal(text.dockerfile(good, order).ok, true);
	assert.equal(text.dockerfile('FROM python:3.15-slim\nCOPY ./app ./app\nRUN python tools/build_index.py\nCMD ["x"]', order).ok, false);
	assert.equal(text.dockerfile('FROM python:3.15-slim\nCOPY tools seed ./\nRUN python tools/build_index.py\nCMD ["x"]', order).ok, false, 'app/ never copied');
	assert.equal(text.dockerfile('FROM python:3.15-slim\nCOPY . .\nCMD ["x"]', order).ok, false, 'no RUN');
	// a COPY --from another stage does not count as copying the context
	assert.equal(text.dockerfile('FROM python:3.15-slim AS b\nRUN true\nFROM python:3.15-slim\nCOPY --from=b /srv/app app/\nCOPY tools/ tools/\nRUN python tools/build_index.py\nCOPY app/ app/\nCMD ["x"]', order).ok, true);
});

test('dockerignore matches like Docker', () => {
	const rules = text.parseDockerignore('.git\n**/__pycache__\nindex/\n*.md\n!README.md\n/data\n');
	const ig = (p) => text.isDockerIgnored(rules, p);
	assert.equal(ig('.git/HEAD'), true);
	assert.equal(ig('app/__pycache__/server.cpython-315.pyc'), true);
	assert.equal(ig('__pycache__/x.pyc'), true);
	assert.equal(ig('index/search.json'), true);
	assert.equal(ig('NOTES.md'), true);
	assert.equal(ig('README.md'), false);
	assert.equal(ig('docs/guide.md'), false, 'unlike .gitignore, *.md matches only at the root');
	assert.equal(ig('data/notes.db'), true);
	assert.equal(ig('app/server.py'), false);
	assert.equal(text.dockerignore('.git\n__pycache__', { ignore: ['app/__pycache__/x.pyc'] }).ok, false);
	assert.equal(text.dockerignore('.git\n**/__pycache__', { ignore: ['app/__pycache__/x.pyc'], keep: ['app/server.py'] }).ok, true);
	assert.equal(text.dockerignore('*', { keep: ['app/server.py'] }).ok, false);
	assert.equal(text.dockerignore('# nothing').ok, false);
});

test('docker run command shape', () => {
	const ok = (s, a) => text.dockerRun(s, a).ok;
	assert.equal(ok('docker run -d --rm -p 127.0.0.1:8080:8080 --name notes dockercourse/notes-api:caching'), true);
	assert.equal(ok('docker container run -it --rm alpine:3.22 sh'), true);
	assert.equal(ok('docker run -p 8080 notes-api'), true);
	assert.equal(ok('docker run -p 8080:80:90 notes-api'), false);
	assert.equal(ok('docker run -v data /data notes-api'), false);
	assert.equal(ok('docker run -v notes-data:/data notes-api'), true);
	assert.equal(ok('docker run --rm --restart always notes-api'), false);
	assert.equal(ok('docker run --restrat always notes-api'), false);
	assert.equal(ok('docker run -d --name'), false);
	assert.equal(ok('docker run -d'), false);
	assert.equal(ok('docker build .'), false);
	assert.equal(ok('docker run -d notes-api', { has: ['-p'] }), false);
	assert.equal(ok('docker run -dp 8080:8080 notes-api', { has: ['-d', '-p'] }), true);
	assert.equal(ok('docker run -itq alpine:3.22'), true);
	assert.equal(ok('docker run -dz alpine:3.22'), false);
	assert.equal(ok('docker run -p 9090:80 notes-api', { publish: 8080 }), false);
	assert.ok(has(text.dockerRun('docker run -v /var/run/docker.sock:/var/run/docker.sock x:1'), /root/, 'warn'));
	assert.ok(has(text.dockerRun('docker run --privileged x:1'), /isolation/, 'warn'));
	assert.ok(has(text.dockerRun('docker run -e API_KEY=abc x:1'), /env-file/, 'warn'));
	assert.equal(ok('docker run -e "MSG=hello world" x:1'), true);
	assert.equal(ok('docker run -e "MSG=hello x:1'), false);
});

test('compose', () => {
	const good = 'services:\n  api:\n    build: .\n    ports: ["127.0.0.1:8080:8080"]\n    depends_on:\n      db:\n        condition: service_healthy\n  db:\n    image: postgres:18\n    env_file: .env\n    volumes: ["pgdata:/var/lib/postgresql"]\n    healthcheck:\n      test: ["CMD", "pg_isready", "-U", "postgres"]\nvolumes:\n  pgdata:\n';
	assert.equal(text.compose(good, { services: ['api', 'db'], healthy: true }).ok, true, JSON.stringify(text.compose(good).messages));
	assert.equal(text.compose('services:\n  db:\n    image: postgres\n').ok, false);
	assert.equal(text.compose('services:\n  db:\n    image: postgres:latest\n').ok, false);
	assert.equal(text.compose('services:\n  db:\n    image: postgres:18\n    environment:\n      POSTGRES_PASSWORD: hunter2\n').ok, false);
	assert.equal(text.compose('services:\n  db:\n    image: postgres:18\n    environment:\n      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}\n').ok, true);
	assert.equal(text.compose('services:\n  db:\n    image: postgres:18\n    environment: ["POSTGRES_PASSWORD=x"]\n').ok, false);
	assert.equal(text.compose('services:\n  db:\n    image: postgres:18\n    volumes: ["pgdata:/var/lib/postgresql"]\n').ok, false);
	assert.equal(text.compose('services:\n  api:\n    build: .\n    volumes: ["./app:/srv/app"]\n').ok, true);
	assert.equal(text.compose('services:\n  api:\n    build: .\n    depends_on: [db]\n').ok, false);
	assert.ok(has(text.compose('services:\n  db:\n    image: postgres:18\n    ports: ["5432:5432"]\n'), /127\.0\.0\.1/, 'warn'));
	assert.ok(has(text.compose('version: "3.8"\nservices:\n  a:\n    image: x:1\n'), /obsolete/, 'warn'));
	assert.equal(text.compose('services:\n  a:\n    image: x:1\n    imgae: y\n').ok, false);
	assert.equal(text.compose('servcies:\n  a:\n    image: x:1\n').ok, false);
	assert.equal(text.compose('services:\n\ta:\n').ok, false);
	assert.equal(text.compose('services:\n  api:\n    build: .\n    depends_on: [db]\n  db:\n    image: x:1\n', { healthy: true }).ok, false);
});

test('compose card options (TASK-06)', () => {
	const c = (t, a) => text.compose(t, a);
	const api = (extra) => `services:\n  api:\n    build: .\n    image: dockercourse/notes-api:compose\n${extra}`;
	// loopbackPorts: short and long form
	assert.equal(c(api('    ports: ["127.0.0.1:4510:8080"]\n'), { loopbackPorts: true }).ok, true);
	assert.equal(c(api('    ports: ["0.0.0.0:4510:8080"]\n'), { loopbackPorts: true }).ok, false);
	assert.equal(c(api('    ports: ["4510:8080"]\n'), { loopbackPorts: true }).ok, false);
	assert.equal(c(api('    ports: ["8080"]\n'), { loopbackPorts: true }).ok, false);
	assert.equal(c(api('    ports:\n      - target: 8080\n        published: 4510\n'), { loopbackPorts: true }).ok, false);
	assert.equal(c(api('    ports:\n      - target: 8080\n        published: 4510\n        host_ip: 127.0.0.1\n'), { loopbackPorts: true }).ok, true);
	assert.equal(c(api('    ports: ["4510:8080"]\n')).ok, true, 'without the option nothing changes');
	// pinned also checks the tag of an image that is built
	assert.equal(c('services:\n  api:\n    build: .\n    image: dockercourse/notes-api:latest\n').ok, true);
	assert.equal(c('services:\n  api:\n    build: .\n    image: dockercourse/notes-api:latest\n', { pinned: true }).ok, false);
	assert.equal(c('services:\n  api:\n    build: .\n    image: notes-api\n', { pinned: true }).ok, false);
	assert.equal(c('services:\n  api:\n    build: .\n    image: dockercourse/notes-api:compose\n', { pinned: true }).ok, true);
	// labels: services, volumes, networks; mapping or list; restricted kinds
	const lab = 'services:\n  api:\n    image: x:1\n    labels:\n      course: docker\nvolumes:\n  data:\n    labels:\n      - course=docker\n';
	assert.equal(c(lab, { labels: 'course' }).ok, true);
	assert.equal(c(lab.replace('    labels:\n      course: docker\n', ''), { labels: 'course' }).ok, false);
	assert.equal(c(lab.replace('    labels:\n      - course=docker\n', ''), { labels: 'course' }).ok, false);
	assert.equal(c(lab + 'networks:\n  backend:\n', { labels: 'course' }).ok, false);
	assert.equal(c(lab.replace('    labels:\n      course: docker\n', ''), { labels: { key: 'course', of: ['volumes'] } }).ok, true);
	assert.equal(c(lab, { labels: 'team' }).ok, false);
	// require and forbid: dotted paths, presence, regex, whole-text patterns
	const r = { require: [{ service: 'api', path: 'build.target', re: /^dev$/, msg: 'target dev' }] };
	assert.equal(c('services:\n  api:\n    build:\n      context: .\n      target: dev\n', r).ok, true);
	assert.equal(c('services:\n  api:\n    build:\n      context: .\n', r).ok, false);
	assert.equal(c('services:\n  api:\n    build: .\n', r).ok, false);
	assert.equal(c('services:\n  api:\n    image: x:1\n', { require: [{ service: 'api', path: 'restart' }] }).ok, false);
	assert.equal(c('services:\n  api:\n    image: x:1\n    ports: ["127.0.0.1:1:2"]\n', { require: [{ service: 'api', path: 'ports', re: /^127\.0\.0\.1:1:2$/m }] }).ok, true);
	assert.equal(c('services:\n  api:\n    image: x:1\n    privileged: true\n', { forbid: [{ service: 'api', path: 'privileged', msg: 'no' }] }).ok, false);
	assert.equal(c('services:\n  api:\n    image: x:1\n', { forbid: [{ service: 'api', path: 'privileged', msg: 'no' }] }).ok, true);
	assert.equal(c('services:\n  api:\n    image: x:1\n# TODO password\n', { forbid: [{ re: /TODO/, msg: 'no TODO' }] }).ok, false);
	assert.equal(c('services:\n  api:\n    image: x:1\n', { services: ['api'], require: [{ service: 'db', path: 'image' }] }).ok, false);
	// healthy: a wait is required, and what is waited for needs a health check
	const wait = (db) => `services:\n  api:\n    image: a:1\n    depends_on:\n      db:\n        condition: service_healthy\n  db:\n    image: postgres:19\n${db}`;
	assert.equal(c(wait('    healthcheck:\n      test: ["CMD", "true"]\n'), { healthy: true }).ok, true);
	assert.equal(c(wait(''), { healthy: true }).ok, false);
	assert.equal(c(wait(''), {}).ok, true, 'without the option a missing check is only a warning');
	assert.equal(c('services:\n  api:\n    image: a:1\n  db:\n    image: postgres:19\n', { healthy: true }).ok, false, 'no depends_on at all');
	// a secret-looking variable may not carry a default value
	const tok = (v) => `services:\n  api:\n    image: a:1\n    environment:\n      ADMIN_TOKEN: ${v}\n`;
	assert.equal(c(tok('${ADMIN_TOKEN}')).ok, true);
	assert.equal(c(tok('${ADMIN_TOKEN:-tok-live-4f9a}')).ok, false);
	assert.equal(c(tok('${ADMIN_TOKEN-tok-live-4f9a}')).ok, false);
	assert.equal(c('services:\n  api:\n    image: a:1\n    environment:\n      PORT: ${PORT:-8080}\n').ok, true);
});

test('dockerCommand envPrefix (TASK-06)', () => {
	const d = (l, a) => text.dockerCommand(l, a).ok;
	const a = { envPrefix: true, has: ['-d'], forbid: [{ re: /^(?!(\w+=\S+\s+)*docker compose .*\bup\b)/, msg: 'up' }] };
	assert.equal(d('COMPOSE_PROFILES=tools docker compose up -d', a), true);
	assert.equal(d('A=1 B=2 docker compose up -d', a), true);
	assert.equal(d('COMPOSE_PROFILES=tools docker compose up -d'), false, 'refused without envPrefix');
	assert.equal(d('COMPOSE_PROFILES=tools docker compose down -d', a), false);
	assert.equal(d('COMPOSE_PROFILES=tools', a), false);
});

test('workflow (shared with the Git course)', () => {
	assert.equal(text.workflow('on: push\njobs:\n  build:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v5\n      - run: docker build -t app .\n').ok, true);
	assert.equal(text.workflow('jobs: {}').ok, false);
});

test('workflow require and forbid (wave 5 review)', () => {
	const wf = 'on:\n  pull_request:\n  push:\n    branches: [main]\npermissions:\n  contents: read\njobs:\n  a:\n    runs-on: x\n    permissions:\n      packages: write\n    steps:\n      - run: echo hi\n';
	const w = (t, a) => text.workflow(t, a);
	assert.equal(w(wf).ok, true, 'no args: unchanged');
	assert.equal(w(wf, { require: [{ path: 'on', re: /pull_request/ }] }).ok, true);
	assert.equal(w(wf.replace('  pull_request:\n', ''), { require: [{ path: 'on', re: /pull_request/, msg: 'needs pr' }] }).ok, false);
	assert.equal(w('on: [pull_request]\njobs:\n  a:\n    runs-on: x\n    steps:\n      - run: x\n', { require: [{ path: 'on', re: /pull_request/ }] }).ok, true, 'list form');
	assert.equal(w(wf, { require: [{ path: 'on.pull_request' }] }).ok, true, 'a key with no value is present');
	assert.equal(w(wf, { require: [{ path: 'on.push.branches', re: /\bmain\b/ }] }).ok, true);
	assert.equal(w(wf, { require: [{ path: 'on.push.branches', re: /\bdevelop\b/ }] }).ok, false);
	assert.equal(w(wf, { require: [{ path: 'permissions.contents', re: /^read$/ }] }).ok, true);
	assert.equal(w(wf.replace('permissions:\n  contents: read\n', ''), { require: [{ path: 'permissions' }] }).ok, false, 'absent');
	assert.equal(w(wf, { forbid: [{ path: 'permissions', re: /write/ }] }).ok, true, 'top level is read only');
	assert.equal(w(wf, { forbid: [{ path: 'jobs.*.permissions', re: /write/, msg: 'job writes' }] }).ok, false, '* walks every job');
	assert.equal(w(wf, { forbid: [{ re: /^\s*permissions:\s*write-all/m }] }).ok, true);
	assert.equal(w(wf.replace('permissions:\n  contents: read', 'permissions: write-all'), { forbid: [{ re: /^\s*permissions:\s*write-all/m, msg: 'wide' }] }).ok, false);
	assert.ok(has(w(wf, { forbid: [{ path: 'jobs.*.permissions', re: /write/, msg: 'job writes' }] }), /job writes/, 'error'));
	assert.equal(w(wf, { forbid: [{ path: 'concurrency' }] }).ok, true, 'forbid on an absent path passes');
});

test('Module 14 workflows: the kit file and every solution parse, and the scanned image is the pushed image', () => {
	const kit = readFileSync(join(COURSE, 'course/kit/files/.github/workflows/image.yml'), 'utf8');
	assert.deepEqual(text.workflow(kit).messages.filter((m) => m.level !== 'ok'), []);
	for (const n of ['14.1', '14.2', '14.3', '14.4', '14.5']) {
		const t = readFileSync(join(COURSE, `practice/solutions/${n}/image.yml`), 'utf8');
		assert.equal(text.workflow(t).ok, true, `${n} image.yml: ${JSON.stringify(text.workflow(t).messages)}`);
		assert.doesNotMatch(t, /imageid|IMAGE_ID/i, `${n}: save by tag, not by image ID`);
	}
	assert.equal(readFileSync(join(COURSE, 'practice/solutions/14.5/image.yml'), 'utf8'), kit, 'the 14.5 solution is the kit file');
	const [build, publish] = kit.split(/^  publish:/m);
	assert.match(build, /docker save \$TAGS -o image\.tar/);
	assert.match(build, /upload-artifact@[0-9a-f]{40}/);
	assert.match(build, /flavor: latest=false/);
	assert.doesNotMatch(build, /packages: write/);
	assert.match(publish, /download-artifact@[0-9a-f]{40}/);
	assert.match(publish, /docker load -i image\.tar/);
	assert.match(publish, /docker push "\$t"/);
	assert.doesNotMatch(publish, /build-push-action|buildx|checkout/, 'the publish job does not rebuild');
	assert.match(publish, /permissions:\n\s+packages: write\n\s+steps:/);
});

test('compose: a health check switched off does not count (wave 5 review)', () => {
	const svc = (hc) => `services:\n  api:\n    image: a:1\n    healthcheck:\n${hc}\n`;
	const req = { require: [{ service: 'api', path: 'healthcheck.test', msg: 'needs one' }] };
	assert.equal(text.compose(svc('      test: ["CMD", "python", "-c", "print(1)"]'), req).ok, true);
	assert.equal(text.compose(svc('      test: ["CMD-SHELL", "exit 0"]'), req).ok, true);
	assert.equal(text.compose(svc('      test: ["NONE"]'), req).ok, false);
	assert.equal(text.compose(svc('      test: NONE'), req).ok, false);
	assert.equal(text.compose(svc('      disable: true'), req).ok, false);
	assert.equal(text.compose(svc('      test: ["NONE"]'), { require: [{ service: 'api', path: 'healthcheck' }] }).ok, false);
	const dep = (hc) => `services:\n  api:\n    image: a:1\n    depends_on:\n      db:\n        condition: service_healthy\n  db:\n    image: b:1\n    healthcheck:\n${hc}\n`;
	assert.equal(text.compose(dep('      test: ["CMD", "true"]'), { healthy: true }).ok, true);
	assert.equal(text.compose(dep('      test: ["NONE"]'), { healthy: true }).ok, false);
	assert.equal(text.compose(dep('      test: ["NONE"]')).ok, true, 'without healthy the file is still valid Compose');
});

test('build log parsing and facts', () => {
	const log = '#6 [2/4] WORKDIR /srv\n#6 CACHED\n\n#7 [3/4] COPY . .\n#7 DONE 0.0s\n\n#8 [4/4] RUN python tools/build_index.py\n#8 5.334 indexed\n#8 DONE 5.3s\n';
	const steps = buildSteps(log);
	assert.deepEqual(steps.map((s) => [s.n, s.cached]), [[6, true], [7, false], [8, false]]);
	assert.equal(facts.cached({ steps }, /build_index/), false);
	assert.equal(facts.cached({ steps }, /WORKDIR/), true);
	assert.equal(facts.cached({ steps }, /nothing-like-this/), false);
	assert.deepEqual(baseImages('FROM --platform=$BUILDPLATFORM golang:1.25 AS build\nFROM build AS test\nFROM gcr.io/distroless/static:nonroot\nFROM scratch\n'), ['golang:1.25', 'gcr.io/distroless/static:nonroot']);
	const f = { image: { Size: 61e6, Config: { User: '10001', ExposedPorts: { '8080/tcp': {} }, Env: ['PATH=/usr/bin', 'A=b=c'] } }, dockerfile: 'FROM python:3.15-slim\n' };
	assert.equal(facts.isRoot(f), false);
	assert.equal(facts.isRoot({ image: { Config: { User: '' } } }), true);
	assert.equal(Math.round(facts.sizeMB(f)), 61);
	assert.deepEqual(facts.exposed(f), ['8080/tcp']);
	assert.equal(facts.env(f).A, 'b=c');
	assert.equal(facts.baseRef(f).tag, '3.15-slim');
});

test('classify', () => {
	const a = { answers: { 'Shares the host kernel': 'container', 'Has its own kernel': 'vm', 'Starts in about a second': ['container'] } };
	assert.equal(text.classify('Shares the host kernel: container\nHas its own kernel: VM\n- Starts in about a second: container', a).ok, true);
	assert.ok(has(text.classify('Shares the host kernel: vm\nHas its own kernel: vm\nStarts in about a second: container', a), /is not container|is not vm/));
	assert.ok(has(text.classify('Shares the host kernel: container', a), /Still to sort/));
	assert.ok(has(text.classify('Shares the host kernel: banana\nHas its own kernel: vm\nStarts in about a second: container', a), /not a category/));
	assert.ok(has(text.classify('Shares the host kernel container', a), /no category/));
	assert.equal(text.classify('', a).ok, false);
});

test('dockerCommand', () => {
	const ok = (s, a) => text.dockerCommand(s, a).ok;
	assert.equal(ok('docker image ls'), true);
	assert.equal(ok('docker ps -a', { want: ['ps'], has: ['-a'] }), true);
	assert.equal(ok('docker container ls --all', { any: [['ps'], ['container', 'ls']], has: [['-a', '--all']] }), true);
	assert.equal(ok('docker ps', { want: ['ps'], has: ['-a'] }), false);
	assert.equal(ok('docker imgaes'), false);
	assert.equal(ok('docker image list'), true);
	assert.equal(ok('docker image lst'), false);
	assert.equal(ok('docker exec -it web sh', { want: ['exec'] }), true);
	assert.equal(ok('docker logs web', { want: ['exec'] }), false);
	assert.equal(ok('docker run -p 8080:80:90 x:1'), false, 'run commands get the docker run checks too');
	assert.equal(ok('docker rm -f web', { not: ['-f'] }), false);
	assert.equal(ok('docker ps\ndocker images'), false);
	assert.equal(ok('ls -la'), false);
});

test('shellScript', () => {
	const good = '#!/bin/sh\nset -eu\n# wait for nothing, then start\nmkdir -p "$DATA_DIR"\nexec "$@"\n';
	assert.equal(text.shellScript(good).ok, true, JSON.stringify(text.shellScript(good).messages));
	assert.ok(has(text.shellScript('set -e\nexec "$@"'), /shebang/));
	assert.ok(has(text.shellScript('#!/bin/sh\nexec "$@"'), /set -e/));
	assert.ok(has(text.shellScript('#!/bin/sh\nset -e\npython app/server.py'), /exec/));
	assert.ok(has(text.shellScript('#!/bin/sh\nset -e\nexec $@'), /quotes/));
	assert.ok(has(text.shellScript('#!/bin/bash\nset -e\nexec "$@"', { posix: true }), /no bash/));
	assert.ok(has(text.shellScript('#!/bin/sh\nset -e\nexport API_TOKEN=abc123\nexec "$@"'), /secret/));
	assert.equal(text.shellScript('#!/bin/sh\nset -e\nexport API_TOKEN="${API_TOKEN:?}"\nexec "$@"').ok, true);
});

test('collect: files, read-only probes and one-shot runs', { skip: DOCKER ? false : 'SKIP_DOCKER is set or no Docker daemon is reachable' }, async () => {
	const { collect, isReadOnly } = await import('../src/lib/check/docker.js');
	const dir = mkdtempSync(join(tmpdir(), 'dk-test-probe-'));
	appendFileSync(join(dir, 'answers.md'), 'hello\n');
	const f = await collect({ steps: { files: ['answers.md', 'nope.md'], probe: [{ id: 'v', args: ['version', '--format', '{{.Server.Version}}'] }], runs: [{ id: 'os', image: 'python:3.15-slim-trixie', cmd: ['id', '-u'] }] } }, env(dir, 'dk-check-test:probe', 'dk-check-test-probe'));
	assert.equal(f.files['answers.md'], 'hello\n');
	assert.equal(f.files['nope.md'], null);
	assert.match(f.probe.v.out, /^\d+\./);
	assert.equal(f.runs.os.out.trim(), '0');
	assert.equal(isReadOnly(['rm', '-f', 'x']), false);
	assert.equal(isReadOnly(['image', 'inspect', 'x']), true);
	await assert.rejects(collect({ steps: { probe: [{ id: 'bad', args: ['rm', '-f', 'x'] }] } }, env(dir, 't', 'n')), /not a read-only/);
	const g = await collect({ steps: { runs: [{ id: 'x', image: 'dk-no-such-image:0', cmd: ['true'] }] } }, env(dir, 't', 'n'));
	assert.deepEqual(g.missingBases, ['dk-no-such-image:0']);
});

test('dockerCommand values', () => {
	const a = { want: ['run'], values: { '-m|--memory': ['128m'], '--pids-limit': '64' } };
	assert.equal(text.dockerCommand('docker run --memory 128m --pids-limit 64 x:1', a).ok, true);
	assert.equal(text.dockerCommand('docker run -m 128M --pids-limit=64 x:1', a).ok, true);
	assert.ok(has(text.dockerCommand('docker run --memory 128m --pids-limit 100 x:1', a), /should be 64/));
	assert.equal(text.dockerCommand('docker run --memory=256m x:1', a).ok, false);
});

test('dockerfile: require, forbid, userNumeric and healthcheck options', () => {
	const base = 'FROM python:3.15-slim-trixie\nRUN python tools/build_index.py\n';
	const d = (t, a) => text.dockerfile(t, { skip: ['user', 'healthcheck', 'cacheOrder'], ...a });
	assert.ok(has(d(base + 'RUN python app/server.py', { require: ['CMD'] }), /needs CMD/));
	assert.equal(d(base + 'CMD ["python", "app/server.py"]', { require: ['CMD'] }).ok, true);
	assert.ok(has(d('FROM python:3.15-slim-trixie\nCMD ["x"]', { require: [{ cmd: 'RUN', has: 'build_index' }] }), /needs RUN with build_index/));
	assert.equal(d(base + 'CMD ["x"]', { require: [{ cmd: 'RUN', has: /build_index/ }] }).ok, true);
	assert.ok(has(d(base + 'RUN chown -R app /srv\nCMD ["x"]', { forbid: [{ cmd: 'RUN', has: /chown\s.*\/srv/, msg: 'no chown of /srv' }] }), /no chown/));
	// final: true applies a rule to the last stage only
	const two = 'FROM python:3.15-slim-trixie AS prep\nRUN python tools/build_index.py && chown 1:1 /srv\nFROM python:3.15-slim-trixie\nCOPY --from=prep /srv /srv\n';
	assert.equal(d(two + 'CMD ["x"]', { forbid: [{ cmd: 'RUN', final: true, msg: 'no RUN here' }] }).ok, true);
	assert.ok(has(d(two + 'RUN id\nCMD ["x"]', { forbid: [{ cmd: 'RUN', final: true, msg: 'no RUN here' }] }), /no RUN here/));
	assert.ok(has(d(two + 'CMD ["x"]', { require: [{ cmd: 'RUN', final: true, msg: 'needs a final RUN' }] }), /needs a final RUN/));
	const u = (name) => text.dockerfile(base + `USER ${name}\nCMD ["x"]`, { skip: ['pin', 'healthcheck', 'cacheOrder', 'cmdForm'], userNumeric: true });
	assert.ok(has(u('app'), /numeric ID/));
	assert.equal(u('10001').ok, true);
	const hc = (line, o) => text.dockerfile(base + line + '\nCMD ["x"]', { skip: ['user', 'cacheOrder'], healthcheck: { maxInterval: 10, flags: ['interval'], exec: true, forbid: ['curl', 'wget'], ...o } });
	assert.equal(hc('HEALTHCHECK --interval=5s CMD ["python", "-c", "1"]').ok, true);
	assert.ok(has(hc('HEALTHCHECK --interval=30s CMD ["python", "-c", "1"]'), /too slow/));
	assert.ok(has(hc('HEALTHCHECK CMD ["python", "-c", "1"]'), /needs --interval/));
	assert.ok(has(hc('HEALTHCHECK --interval=5s CMD python -c 1'), /list form/));
	assert.ok(has(hc('HEALTHCHECK --interval=5s CMD ["wget", "-q", "x"]'), /no wget/));
});

test('dockerCommand: match, forbid and exact image reference', () => {
	const a = { want: ['run'], match: { '-p|--publish': /^127\.0\.0\.1:/ }, forbid: [{ re: /docker\.sock/, msg: 'no socket' }], run: { ref: 'aquasec/trivy:0.77.0' } };
	assert.equal(text.dockerCommand('docker run --rm -p 127.0.0.1:8080:8080 aquasec/trivy:0.77.0 image', a).ok, true);
	assert.equal(text.dockerCommand('docker run --rm aquasec/trivy:0.77.0 image', a).ok, true, 'no -p is fine');
	assert.equal(text.dockerCommand('docker run -p 0.0.0.0:8080:8080 aquasec/trivy:0.77.0', a).ok, false);
	assert.equal(text.dockerCommand('docker run -p 8080:8080 aquasec/trivy:0.77.0', a).ok, false);
	assert.ok(has(text.dockerCommand('docker run -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy:0.77.0', a), /no socket/));
	assert.ok(has(text.dockerCommand('docker run aquasec/trivy:latest', a), /exactly aquasec\/trivy:0.77.0/));
});
