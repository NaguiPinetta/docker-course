// Module 11 · Developer experience. Every lesson works in ~/docker-practice/devloop (made by
// practice/m11-devloop.sh) and saves the output of its commands there; the local checks read those files.
// A made-up token, built at run time so secret scanners don't mistake the source for a real one.
const FAKE_TOKEN = ['tok', 'live', 'f4ke'.repeat(5)].join('-');
// Good fixtures run the Try it for real (practice/solutions/11.N/try.sh: a per-run Compose project dk-m11-test-<pid>, ports
// 4520-4525 on 127.0.0.1, everything labelled course=docker and removed again; Compose watch runs in the
// background with an alarm and is stopped). The first build installs debugpy with pip, so it needs the network.
// Bad fixtures write the files a learner would have after a typical mistake. They never start a container;
// where they need Compose's view of a wrong file they only run "docker compose config", which starts nothing.

const SETUP = 'bash "$COURSE/practice/m11-devloop.sh"';
const TRY = (n) => `bash "$COURSE/practice/solutions/${n}/try.sh"`;
const put = (p, ...lines) => `printf '%s\\n' ${lines.map((l) => `'${l}'`).join(' ')} > devloop/${p}`;
// write a wrong override file, then let Compose describe it (config only)
const wrongOverride = (yaml, flags = '') => `cat > devloop/compose.override.yaml <<'WRONG'\n${yaml}\nWRONG\n(cd devloop && docker compose ${flags} config --format json > config.json)`;
const file = (f, p) => f.files?.[p] || '';
const json = (f, p) => { try { return JSON.parse(file(f, p)); } catch { return null; } };
const svc = (f, name = 'api') => json(f, 'config.json')?.services?.[name];
const watch = (f) => svc(f)?.develop?.watch || [];
const at = (w, dir) => new RegExp('/' + dir + '/?$').test(String(w.path));
const num = (s) => { const m = /: ([\d.]+) s$/m.exec(s); return m ? parseFloat(m[1]) : NaN; };

export const local = {
	'11.1': {
		title: 'Lesson 11.1 · Hot reloading with Compose watch',
		dir: 'devloop',
		steps: { files: ['config.json', 'watch.log', 'health-before.txt', 'health-after.txt', 'sync-time.txt', 'search-before.txt', 'search-after.txt', 'rebuild-time.txt'] },
		checks: [
			{ name: 'Compose copies app/ into /srv/app and restarts the service', test: (f) => watch(f).some((w) => at(w, 'app') && w.action === 'sync+restart' && w.target === '/srv/app'), hint: 'Step 2: under develop: watch: add action: sync+restart, path: ./app, target: /srv/app to the api service of compose.override.yaml, then docker compose config --format json > config.json.' },
			{ name: 'seed/ and tools/ rebuild the image and are not copied', test: (f) => ['seed', 'tools'].every((d) => watch(f).some((w) => at(w, d) && w.action === 'rebuild') && !watch(f).some((w) => at(w, d) && /^sync/.test(w.action))), hint: 'Step 2: the image builds the search index from seed/ and tools/, so both need action: rebuild. A sync would leave the old index in place.' },
			{ name: 'The service port is published on 127.0.0.1 only', test: (f) => { const p = svc(f)?.ports || []; return p.length > 0 && p.every((x) => x.host_ip === '127.0.0.1'); }, hint: 'Step 2: every port line in the Compose files must start with 127.0.0.1. Check compose.yaml and compose.override.yaml, then save config.json again.' },
			{ name: 'Terminal 1 printed a sync for the code change', test: (f) => /Syncing service "api" after \d+ changes? w/.test(file(f, 'watch.log')), hint: 'Step 3: start docker compose up --watch 2>&1 | tee watch.log and keep it running while you edit in step 4. Watch must print Watch enabled.' },
			{ name: 'Terminal 1 printed a rebuild for the seed change', test: (f) => /Rebuilding service\(s\) \["api"\]/.test(file(f, 'watch.log')), hint: 'Step 5: save a change in seed/notes.json while watch is still running; it prints Rebuilding service(s) and builds the image again.' },
			{ name: 'The code change reached the running service (build 1 became 2)', test: (f) => /"build": "1"/.test(file(f, 'health-before.txt')) && /"build": "2"/.test(file(f, 'health-after.txt')), hint: 'Step 4: save health-before.txt before the edit (build 1), change BUILD = "1" to "2" in app/server.py while watch runs, and save health-after.txt once it answers build 2.' },
			{ name: 'The new seed word was found only after the rebuild', test: (f) => json(f, 'search-before.txt')?.count === 0 && json(f, 'search-after.txt')?.count > 0, hint: 'Step 5: search for dragonfruit before the change (count 0), add "the dragonfruit order" to objects in seed/notes.json, wait for the rebuild, and search again (count above 0).' },
			{ name: 'Both timings were saved', test: (f) => num(file(f, 'sync-time.txt')) >= 0 && /^sync:/.test(file(f, 'sync-time.txt')) && /^rebuild:/.test(file(f, 'rebuild-time.txt')) && num(file(f, 'rebuild-time.txt')) > 0, hint: 'Steps 4 and 5: python3 stopwatch.py wait sync ... > sync-time.txt and python3 stopwatch.py waitnot rebuild ... > rebuild-time.txt, run right after you save each change.' }
		],
		fixtures: {
			good: [SETUP, TRY('11.1')],
			// the seed is copied instead of rebuilt, the code is copied without a restart, nothing was ever updated
			bad: [SETUP, wrongOverride('services:\n  api:\n    build:\n      target: dev\n    ports:\n      - "4520:8080"\n    develop:\n      watch:\n        - action: sync\n          path: ./app\n          target: /srv/app\n        - action: sync\n          path: ./seed\n          target: /srv/seed'), put('watch.log', 'Watch enabled', 'Syncing service api'), put('health-before.txt', '{"status": "ok", "build": "1"}'), put('health-after.txt', '{"status": "ok", "build": "1"}'), put('search-before.txt', '{"query": "dragonfruit", "count": 0, "notes": []}'), put('search-after.txt', '{"query": "dragonfruit", "count": 0, "notes": []}'), put('sync-time.txt', 'sync: 0.8 s'), put('rebuild-time.txt', 'rebuild: gave up after 60 s')]
		}
	},
	'11.2': {
		title: 'Lesson 11.2 · Debuggers in a container',
		dir: 'devloop',
		steps: { files: ['config.json', 'debug-port.txt', 'dap.txt', 'all-interfaces.txt', 'runtime-no-debugpy.txt'] },
		checks: [
			{ name: 'The service starts under debugpy and listens on 0.0.0.0 inside the container', test: (f) => { const c = (svc(f)?.command || []).join(' '); return /-m debugpy/.test(c) && /--listen 0\.0\.0\.0:5678/.test(c); }, hint: 'Step 1: command: ["python", "-m", "debugpy", "--listen", "0.0.0.0:5678", "app/server.py"] in the api service, then docker compose config --format json > config.json.' },
			{ name: 'The debug port is published on 127.0.0.1 only', test: (f) => { const p = (svc(f)?.ports || []).filter((x) => x.target === 5678); return p.length > 0 && p.every((x) => x.host_ip === '127.0.0.1'); }, hint: 'Step 1: the ports line must be "127.0.0.1:4521:5678". Without 127.0.0.1 the debugger, which has no password, is open to your whole network.' },
			{ name: 'The development image is built from the dev stage', test: (f) => svc(f)?.build?.target === 'dev', hint: 'Step 1: under build: set target: dev. Only the dev stage of the Dockerfile has debugpy.' },
			{ name: 'Compose reports the debug port on 127.0.0.1', test: (f) => /^127\.0\.0\.1:\d+$/m.test(file(f, 'debug-port.txt')), hint: 'Step 2: with the service running, docker compose port api 5678 > debug-port.txt must print 127.0.0.1:4521.' },
			{ name: 'A breakpoint stopped the running service', test: (f) => /^stopped: breakpoint at \/srv\/app\/server\.py:\d+ in do_GET\(\)/m.test(file(f, 'dap.txt')), hint: 'Step 3: python3 dap_break.py 4521 4520 | tee dap.txt, with the service up. If it cannot connect, check step 1 and that the container is running.' },
			{ name: 'Without an address the port has no host_ip, which means every interface', test: (f) => /published: "4521"/.test(file(f, 'all-interfaces.txt')) && !/host_ip/.test(file(f, 'all-interfaces.txt')), hint: 'Step 4: change the line to "4521:5678", run docker compose config | grep -B3 -A2 \'published: "4521"\' > all-interfaces.txt (do not start it), then put 127.0.0.1: back.' },
			{ name: 'The image you ship has no debugger', test: (f) => /No module named 'debugpy'/.test(file(f, 'runtime-no-debugpy.txt')), hint: 'Step 5: docker compose -f compose.yaml run ... api python -c "import debugpy" must fail. If it works, the debugger is in the final stage of your Dockerfile.' }
		],
		fixtures: {
			good: [SETUP, TRY('11.2')],
			// the debug port has no address, so it is open on every interface; the debugger is in the shipped image
			bad: [SETUP, wrongOverride('services:\n  api:\n    build:\n      target: dev\n    command: ["python", "-m", "debugpy", "--listen", "0.0.0.0:5678", "app/server.py"]\n    ports:\n      - "4521:5678"'), put('debug-port.txt', '0.0.0.0:4521'), put('dap.txt', 'ConnectionRefusedError: [Errno 61] Connection refused'), put('all-interfaces.txt', '      - mode: ingress', '        target: 5678', '        published: "4521"', '        host_ip: 127.0.0.1'), put('runtime-no-debugpy.txt', 'debugpy 1.8.23')]
		}
	},
	'11.3': {
		title: 'Lesson 11.3 · Running tests in containers',
		dir: 'devloop',
		steps: { files: ['config.json', 'tests-pass.txt', 'tests-fail.txt', 'srv-test.txt', 'srv-runtime.txt'] },
		checks: [
			{ name: 'A test service builds the test stage and is held back by a profile', test: (f) => { const s = svc(f, 'test'); return s?.build?.target === 'test' && (s.profiles || []).includes('test'); }, hint: 'Step 1: add a test service with build: context: ., target: test and profiles: ["test"] to compose.override.yaml, then docker compose --profile test config --format json > config.json.' },
			{ name: 'The test service carries the course label and publishes no port', test: (f) => { const s = svc(f, 'test'); return s?.labels?.course === 'docker' && !(s.ports || []).length; }, hint: 'Step 1: add labels: course: docker (also under build:) to the test service. A test run needs no ports.' },
			{ name: 'The tests passed and the command returned exit code 0', test: (f) => /^OK$/m.test(file(f, 'tests-pass.txt')) && /Ran [3-9]\d* tests?/.test(file(f, 'tests-pass.txt')) && /^exit code 0$/m.test(file(f, 'tests-pass.txt')), hint: 'Step 2: docker compose run --rm --build --quiet-build test > tests-pass.txt 2>&1; echo "exit code $?" >> tests-pass.txt, on unbroken code.' },
			{ name: 'With the code broken the tests failed and the exit code was not 0', test: (f) => /^FAILED/m.test(file(f, 'tests-fail.txt')) && /^exit code [1-9]\d*$/m.test(file(f, 'tests-fail.txt')), hint: 'Step 3: change 201 to 200 in app/server.py and run the tests with --build. Without --build the test image still holds the old, good code and the tests pass.' },
			{ name: 'The failing test is named in the output', test: (f) => /^FAIL: test_\w+/m.test(file(f, 'tests-fail.txt')), hint: 'Step 3: the unittest output starts the failure with FAIL: and the test name. Save the whole output with 2>&1.' },
			{ name: 'The test image holds the tests', test: (f) => /^tests$/m.test(file(f, 'srv-test.txt')) && /^app$/m.test(file(f, 'srv-test.txt')), hint: 'Step 4: docker compose run --rm --quiet-build test ls /srv > srv-test.txt lists /srv in the test image: app and tests.' },
			{ name: 'The image you ship has no tests', test: (f) => /^app$/m.test(file(f, 'srv-runtime.txt')) && !/tests/.test(file(f, 'srv-runtime.txt')), hint: 'Step 4: docker compose -f compose.yaml run --rm --quiet-build --no-deps api ls /srv > srv-runtime.txt. The runtime stage must not COPY tests/; -f compose.yaml leaves the override file out.' }
		],
		fixtures: {
			good: [SETUP, TRY('11.3')],
			// no profile, built from the dev stage; the tests ran against a stale image (no --build) and passed; tests in the shipped image
			bad: [SETUP, wrongOverride('services:\n  api:\n    build:\n      target: dev\n  test:\n    build:\n      target: dev\n    ports:\n      - "127.0.0.1:4523:8080"', '--profile test'), put('tests-pass.txt', 'Ran 4 tests in 0.5s', 'OK', 'exit code 0'), put('tests-fail.txt', 'Ran 4 tests in 0.5s', 'OK', 'exit code 0'), put('srv-test.txt', 'app', 'tests'), put('srv-runtime.txt', 'app', 'tests')]
		}
	},
	'11.4': {
		title: 'Lesson 11.4 · Dev containers',
		dir: 'devloop',
		steps: { files: ['.devcontainer/devcontainer.json', 'devc-test.txt', 'devc-user.txt', 'devc-health.txt', 'devc-ports.txt', 'devc-edit.txt'] },
		checks: [
			{ name: 'devcontainer.json is valid JSON that builds the dev stage of the Dockerfile', test: (f) => { const d = json(f, '.devcontainer/devcontainer.json'); return d?.build?.dockerfile === '../Dockerfile' && d.build.target === 'dev'; }, hint: 'Step 1: "build": { "dockerfile": "../Dockerfile", "context": "..", "target": "dev" } in .devcontainer/devcontainer.json, and python3 -m json.tool must accept the file (no comments, no trailing commas).' },
			{ name: 'The workspace mount and folder are both set', test: (f) => { const d = json(f, '.devcontainer/devcontainer.json'); return /target=\/workspaces\/\w[\w-]*/.test(d?.workspaceMount || '') && /^\/workspaces\/\w[\w-]*$/.test(d?.workspaceFolder || ''); }, hint: 'Step 1: set "workspaceMount" (source=${localWorkspaceFolder},target=/workspaces/devloop,type=bind) and "workspaceFolder": "/workspaces/devloop" together.' },
			{ name: 'runArgs publish the service and the debugger on 127.0.0.1 only, and label the container', test: (f) => { const a = json(f, '.devcontainer/devcontainer.json')?.runArgs || []; const p = a.flatMap((x, i) => (x === '-p' || x === '--publish' ? [a[i + 1]] : [])); return p.length >= 2 && p.every((x) => /^127\.0\.0\.1:\d+:\d+$/.test(x)) && a.includes('course=docker'); }, hint: 'Step 1: "runArgs": ["--label", "course=docker", "-p", "127.0.0.1:4524:8080", "-p", "127.0.0.1:4525:5678"]. These go to docker run unchanged, so the address belongs in them.' },
			{ name: 'The editor works as a non-root user', test: (f) => { const u = json(f, '.devcontainer/devcontainer.json')?.remoteUser; return !!u && u !== 'root' && u !== '0'; }, hint: 'Step 1: "remoteUser": "app" (the user from the Dockerfile, UID 10001).' },
			{ name: 'postCreateCommand runs the tests', test: (f) => /unittest/.test(String(json(f, '.devcontainer/devcontainer.json')?.postCreateCommand || '')), hint: 'Step 1: "postCreateCommand": "python tools/build_index.py && python -m unittest discover -s tests".' },
			{ name: 'The tests passed inside the container with your folder mounted', test: (f) => /Ran [3-9]\d* tests?/.test(file(f, 'devc-test.txt')) && /^OK$/m.test(file(f, 'devc-test.txt')), hint: 'Step 3: docker exec dk-m11-devc sh -c \'python tools/build_index.py && python -m unittest discover -s tests\' > devc-test.txt 2>&1, with the container from step 2 running.' },
			{ name: 'The container runs as UID 10001, not root', test: (f) => file(f, 'devc-user.txt').trim() === '10001', hint: 'Step 2: add -u app to docker run, step 3: docker exec dk-m11-devc id -u > devc-user.txt.' },
			{ name: 'The service answered through 127.0.0.1:4524', test: (f) => json(f, 'devc-health.txt')?.status === 'ok', hint: 'Step 4: start the service with docker exec -d ..., wait for it, then curl -s http://127.0.0.1:4524/health > devc-health.txt.' },
			{ name: 'Both ports are published on 127.0.0.1 and nothing else', test: (f) => { const l = file(f, 'devc-ports.txt').split('\n').filter(Boolean); return l.length >= 2 && l.every((x) => /-> 127\.0\.0\.1:\d+$/.test(x)) && /5678\/tcp -> 127\.0\.0\.1:4525/.test(file(f, 'devc-ports.txt')); }, hint: 'Step 2: -p 127.0.0.1:4524:8080 -p 127.0.0.1:4525:5678, then docker port dk-m11-devc > devc-ports.txt.' },
			{ name: 'An edit on your computer is visible inside the container', test: (f) => /^\d+:BUILD = "4"$/m.test(file(f, 'devc-edit.txt')), hint: 'Step 5: change BUILD = "1" to "4" in app/server.py on your computer, then docker exec dk-m11-devc grep -n \'^BUILD\' app/server.py > devc-edit.txt. The folder must be mounted with -v in step 2.' }
		],
		fixtures: {
			good: [SETUP, TRY('11.4')],
			// published to every interface, running as root, no workspace mount: the folder is not shared
			bad: [SETUP, 'mkdir -p devloop/.devcontainer', `cat > devloop/.devcontainer/devcontainer.json <<'WRONG'\n{\n  "name": "notes-api dev",\n  "build": { "dockerfile": "../Dockerfile", "context": ".." },\n  "runArgs": ["-p", "4524:8080", "-p", "4525:5678"],\n  "remoteUser": "root"\n}\nWRONG`, put('devc-test.txt', 'ModuleNotFoundError'), put('devc-user.txt', '0'), put('devc-health.txt', 'curl: (7) Failed to connect'), put('devc-ports.txt', '5678/tcp -> 0.0.0.0:4525', '8080/tcp -> 0.0.0.0:4524'), put('devc-edit.txt', '22:BUILD = "1"')]
		}
	},
	'11.5': {
		title: 'Lesson 11.5 · When not to containerise the dev loop',
		dir: 'devloop',
		steps: { files: ['loop.txt'] },
		checks: [
			{ name: 'The tests ran on your computer and were timed', test: (f) => /^host-tests: [\d.]+ s$/m.test(file(f, 'loop.txt')), hint: 'Step 1: python3 stopwatch.py run host-tests python3 -m unittest discover -s tests > loop.txt. If the line says failed, fix the code first (Lesson 11.3 step 3 breaks it on purpose).' },
			{ name: 'The tests ran in a container and were timed', test: (f) => /^container-tests: [\d.]+ s$/m.test(file(f, 'loop.txt')), hint: 'Step 2: python3 stopwatch.py run container-tests docker compose run --rm --build --quiet-build test >> loop.txt (two arrows, to add to the file). The test service from Lesson 11.3 must be in compose.override.yaml.' },
			{ name: 'The decision names host, container or mixed, with a reason', test: (f) => /^decision: (host|container|mixed) - \S+(\s+\S+){3,}/m.test(file(f, 'loop.txt')), hint: 'Step 3: one line, for example decision: mixed - a reason of at least four words. Start with decision: and one of host, container or mixed, then a dash.' }
		],
		fixtures: {
			good: [SETUP, TRY('11.5')],
			// the host run failed, there is no container timing, and the decision is not one of the three
			bad: [SETUP, put('loop.txt', 'host-tests: failed (exit code 1) after 0.3 s', 'decision: maybe - because')]
		}
	}
};

const M = 'modules/m11-developer-experience/';
const WATCH_ITEMS = ['app/server.py, Python code that is read once when the service starts', 'seed/notes.json, which the image turns into the search index when it is built', 'tools/build_index.py, the script that builds the index', 'requirements.txt, the file the Dockerfile installs packages from', 'a template file the program reads again on every request', 'a .venv folder built on your own computer'];
const watchAnswers = ['sync+restart', 'rebuild', 'rebuild', 'rebuild', 'sync', 'ignore'];
const watchList = (answers) => WATCH_ITEMS.map((t, i) => `${t}: ${answers[i]}`).join('\n');

const DEV_OK = 'services:\n  api:\n    build:\n      context: .\n      target: dev\n    ports:\n      - "127.0.0.1:4520:8080"\n    environment:\n      ADMIN_TOKEN: ${ADMIN_TOKEN}\n    develop:\n      watch:\n        - action: sync+restart\n          path: ./app\n          target: /srv/app\n';

export const browser = {
	[M + '11-1-hot-reloading-with-compose-watch']: [
		{
			after: 'relative to the Compose file.',
			k: 'input',
			title: 'Check: choose the watch action',
			prompt: 'Each line is a change in your folder. Write the action Compose watch should take: sync, sync+restart, rebuild, or ignore (never copied into the container).',
			validator: 'classify',
			args: { answers: Object.fromEntries(WATCH_ITEMS.map((t, i) => [t, watchAnswers[i]])), categories: ['sync', 'sync+restart', 'rebuild', 'ignore'] },
			prefill: true,
			placeholder: WATCH_ITEMS.map((t) => t + ':').join('\n'),
			sample: watchList(watchAnswers),
			wrong: watchList(['sync', 'sync', 'sync', 'sync', 'sync', 'sync']),
			wrongs: [
				// the files the image builds from are copied: the container keeps the old index and the old packages
				watchList(['sync+restart', 'sync', 'rebuild', 'rebuild', 'sync', 'ignore']),
				watchList(['sync+restart', 'rebuild', 'rebuild', 'sync', 'sync', 'ignore']),
				// code read at start-up copied without a restart; installed dependencies copied from the host
				watchList(['sync', 'rebuild', 'rebuild', 'rebuild', 'sync', 'ignore']),
				watchList(['sync+restart', 'rebuild', 'rebuild', 'rebuild', 'sync', 'sync'])
			]
		},
		{
			after: 'A save becomes a result in about a second.',
			k: 'input',
			title: 'Check: a development service without a written secret',
			prompt: 'Write the api service for compose.override.yaml: build the dev stage from this folder, publish the service on 127.0.0.1:4520, copy app/ in and restart on a change, and pass ADMIN_TOKEN from your shell with ${ADMIN_TOKEN}. Do not write a token value in the file.',
			validator: 'compose',
			args: {
				services: ['api'], loopbackPorts: true, pinned: true,
				require: [
					{ service: 'api', path: 'build.target', re: /^dev$/, msg: 'Build the dev stage: build: with context: . and target: dev.' },
					{ service: 'api', path: 'ports', re: /^127\.0\.0\.1:4520:8080$/m, msg: 'Publish the service as "127.0.0.1:4520:8080".' },
					{ service: 'api', path: 'environment', re: /ADMIN_TOKEN"?[:=]"?\$\{ADMIN_TOKEN\}/, msg: 'Pass the token from your shell: ADMIN_TOKEN: ${ADMIN_TOKEN}, with no default value after it.' },
					{ service: 'api', path: 'develop.watch', msg: 'Add develop: watch: so Compose copies your changes in.' },
					{ service: 'api', path: 'develop.watch', re: /^(?=.*"action":"sync\+restart")(?=.*"path":"\.\/app")/m, msg: 'Watch ./app with action: sync+restart.' }
				]
			},
			prefill: true,
			placeholder: 'services:\n  api:\n    environment:\n      ADMIN_TOKEN:',
			sample: DEV_OK,
			wrong: 'services:\n  api:\n    build:\n      context: .\n      target: dev\n    environment:\n      ADMIN_TOKEN: example-not-a-secret\n',
			wrongs: [
				'services:\n  api:\n    build:\n      context: .\n      target: dev\n    environment:\n      - ADMIN_TOKEN=hunter2\n',
				'services:\n  api:\n    build: .\n    environment:\n      PROD_DB_PASSWORD: s3cret-prod-value\n',
				'services:\n  web:\n    build: .\n    environment:\n      ADMIN_TOKEN: ${ADMIN_TOKEN}\n',
				// one mistake at a time, in an otherwise right file
				DEV_OK.replace('127.0.0.1:4520:8080', '4520:8080'),
				DEV_OK.replace('127.0.0.1:4520:8080', '0.0.0.0:4520:8080'),
				DEV_OK.replace('      target: dev\n', ''),
				DEV_OK.replace(/    develop:[\s\S]*$/, ''),
				DEV_OK.replace('${ADMIN_TOKEN}', '${ADMIN_TOKEN:-' + FAKE_TOKEN + '}'),
				DEV_OK.replace('${ADMIN_TOKEN}', '${ADMIN_TOKEN-' + FAKE_TOKEN + '}'),
				DEV_OK.replace('ADMIN_TOKEN: ${ADMIN_TOKEN}', 'ADMIN_TOKEN: ' + FAKE_TOKEN + ''),
				DEV_OK.replace('sync+restart', 'rebuild'),
				DEV_OK.replace('path: ./app', 'path: ./seed')
			]
		}
	],
	[M + '11-2-debuggers-in-a-container']: [
		{
			after: 'Two addresses, two meanings.',
			k: 'input',
			title: 'Check: publish the debug port safely',
			prompt: 'Write one docker run command: start dk-m11-devloop-api:dev in the background as dk-m11-debug, labelled course=docker, with the container\'s port 5678 published as 4521 on this computer only, running python -m debugpy --listen 0.0.0.0:5678 app/server.py.',
			validator: 'dockerCommand',
			args: {
				want: ['run'],
				has: ['-d', ['-p', '--publish'], '--label', '--name'],
				values: { '--label': 'course=docker', '--name': 'dk-m11-debug' },
				match: { '-p|--publish': /^127\.0\.0\.1:4521:5678$/ },
				matchHint: { '-p|--publish': 'publish 5678 as 127.0.0.1:4521:5678, so only this computer reaches the debugger' },
				forbid: [{ re: /^(?!.*--listen\s+0\.0\.0\.0:5678)/s, msg: 'Start the debugger with --listen 0.0.0.0:5678: inside the container it must listen on every address, or the published port cannot reach it.' }],
				run: { image: 'dk-m11-devloop-api', name: 'dk-m11-debug', publish: 5678 }
			},
			prefill: true,
			placeholder: 'docker run -d --name dk-m11-debug dk-m11-devloop-api:dev',
			sample: 'docker run -d --label course=docker --name dk-m11-debug -p 127.0.0.1:4521:5678 dk-m11-devloop-api:dev python -m debugpy --listen 0.0.0.0:5678 app/server.py',
			wrong: 'docker run -d --label course=docker --name dk-m11-debug -p 4521:5678 dk-m11-devloop-api:dev python -m debugpy --listen 0.0.0.0:5678 app/server.py',
			alsoOk: ['docker run -d --label course=docker --name dk-m11-debug --publish 127.0.0.1:4521:5678 dk-m11-devloop-api:dev python -m debugpy --listen 0.0.0.0:5678 app/server.py'],
			wrongs: [
				'docker run -d --label course=docker --name dk-m11-debug --publish 0.0.0.0:4521:5678 dk-m11-devloop-api:dev python -m debugpy --listen 0.0.0.0:5678 app/server.py',
				'docker run -d --label course=docker --name dk-m11-debug -p 0.0.0.0:4521:5678 dk-m11-devloop-api:dev python -m debugpy --listen 0.0.0.0:5678 app/server.py',
				'docker run -d --label course=docker --name dk-m11-debug -p 127.0.0.1:4521:5678 dk-m11-devloop-api:dev python -m debugpy --listen 127.0.0.1:5678 app/server.py',
				'docker run -d --name dk-m11-debug -p 127.0.0.1:4521:5678 dk-m11-devloop-api:dev python -m debugpy --listen 0.0.0.0:5678 app/server.py',
				'docker run -d --label course=docker --name dk-m11-debug -p 127.0.0.1:4521:5678 dk-m11-devloop-api:dev python app/server.py',
				'docker run -d --label course=docker --name dk-m11-debug -p 127.0.0.1:5678:5678 dk-m11-devloop-api:dev python -m debugpy --listen 0.0.0.0:5678 app/server.py'
			]
		}
	],
	[M + '11-3-running-tests-in-containers']: [
		{
			after: 'That is how scripts, hooks and CI know.',
			k: 'input',
			title: 'Check: run the tests once, against the current code',
			prompt: 'Write the one command that rebuilds the test image if the code changed, runs the test service once in the foreground, and removes its container afterwards.',
			validator: 'dockerCommand',
			args: {
				want: ['compose', 'run'],
				has: ['--rm', '--build'],
				not: ['-d', '--detach'],
				forbid: [{ re: /^(?!.*\btest\s*$)/s, msg: 'Name the test service last: docker compose run ... test.' }]
			},
			prefill: true,
			placeholder: 'docker compose run test',
			sample: 'docker compose run --rm --build test',
			wrong: 'docker compose run --rm test',
			wrongs: [
				'docker compose run --build test',
				'docker compose up test',
				'docker compose run --rm --build -d test',
				'docker compose exec api python -m unittest discover -s tests',
				'docker compose run --rm --build api'
			]
		}
	],
	[M + '11-4-dev-containers']: [
		{
			after: 'Each key is a docker option in disguise.',
			k: 'input',
			title: 'Check: what the tool runs for your devcontainer.json',
			prompt: 'Write the docker run command that does what the lesson\'s devcontainer.json says: image dk-m11-devc:dev in the background as dk-m11-devc, labelled course=docker, as user app, your current folder mounted at /workspaces/devloop and used as the working folder, DATA_DIR=/tmp/notes-data, port 8080 published as 4524 and port 5678 as 4525 on this computer only, running sleep infinity so it waits for you.',
			validator: 'dockerCommand',
			args: {
				want: ['run'],
				has: ['-d', '--label', '--name', ['-u', '--user'], ['-v', '--volume'], ['-w', '--workdir'], ['-e', '--env'], ['-p', '--publish']],
				values: { '--label': 'course=docker', '--name': 'dk-m11-devc', '-u|--user': 'app', '-w|--workdir': '/workspaces/devloop', '-e|--env': 'DATA_DIR=/tmp/notes-data' },
				match: { '-p|--publish': /^127\.0\.0\.1:(4524:8080|4525:5678)$/, '-v|--volume': /:\/workspaces\/devloop$/ },
				matchHint: { '-p|--publish': 'both ports on 127.0.0.1: 127.0.0.1:4524:8080 and 127.0.0.1:4525:5678', '-v|--volume': 'mount your folder at /workspaces/devloop' },
				forbid: [
					{ re: /^(?!.*4524:8080)/s, msg: 'Publish the service: 127.0.0.1:4524:8080.' },
					{ re: /^(?!.*4525:5678)/s, msg: 'Publish the debugger: 127.0.0.1:4525:5678.' },
					{ re: /^(?!.*sleep infinity\s*$)/s, msg: 'End with sleep infinity, so the container waits for the editor instead of starting the service.' }
				],
				run: { image: 'dk-m11-devc', name: 'dk-m11-devc' }
			},
			prefill: true,
			placeholder: 'docker run -d --name dk-m11-devc dk-m11-devc:dev',
			sample: 'docker run -d --label course=docker --name dk-m11-devc -u app -v "$PWD":/workspaces/devloop -w /workspaces/devloop -e DATA_DIR=/tmp/notes-data -p 127.0.0.1:4524:8080 -p 127.0.0.1:4525:5678 dk-m11-devc:dev sleep infinity',
			wrong: 'docker run -d --label course=docker --name dk-m11-devc -u app -v "$PWD":/workspaces/devloop -w /workspaces/devloop -e DATA_DIR=/tmp/notes-data -p 4524:8080 -p 4525:5678 dk-m11-devc:dev sleep infinity',
			wrongs: [
				'docker run -d --label course=docker --name dk-m11-devc -u app -v "$PWD":/workspaces/devloop -w /workspaces/devloop -e DATA_DIR=/tmp/notes-data -p 0.0.0.0:4524:8080 -p 127.0.0.1:4525:5678 dk-m11-devc:dev sleep infinity',
				'docker run -d --label course=docker --name dk-m11-devc -u root -v "$PWD":/workspaces/devloop -w /workspaces/devloop -e DATA_DIR=/tmp/notes-data -p 127.0.0.1:4524:8080 -p 127.0.0.1:4525:5678 dk-m11-devc:dev sleep infinity',
				'docker run -d --label course=docker --name dk-m11-devc -u app -w /workspaces/devloop -e DATA_DIR=/tmp/notes-data -p 127.0.0.1:4524:8080 -p 127.0.0.1:4525:5678 dk-m11-devc:dev sleep infinity',
				'docker run -d --label course=docker --name dk-m11-devc -u app -v "$PWD":/srv -w /workspaces/devloop -e DATA_DIR=/tmp/notes-data -p 127.0.0.1:4524:8080 -p 127.0.0.1:4525:5678 dk-m11-devc:dev sleep infinity',
				'docker run -d --label course=docker --name dk-m11-devc -u app -v "$PWD":/workspaces/devloop -w /workspaces/devloop -e DATA_DIR=/tmp/notes-data -p 127.0.0.1:4524:8080 -p 127.0.0.1:4525:5678 dk-m11-devc:dev'
			]
		}
	],
	[M + '11-5-when-not-to-containerise-the-dev-loop']: [
		{
			after: 'Four situations where the host is the better choice:',
			k: 'input',
			title: 'Check: host, container or mixed',
			prompt: 'For each situation, write where the daily dev loop should run: host, container or mixed (your code on the host, its dependencies in containers).',
			validator: 'classify',
			args: { answers: { 'A pure Python service with no system libraries, and you run the unit tests all day': 'host', 'A service that links a Linux system library your Mac does not have': 'container', 'A service that needs a database, and you edit its code all day': 'mixed', 'New people spend two days installing tools before their first passing test': 'container', 'A mobile app that needs a phone simulator on your screen': 'host' }, categories: ['host', 'container', 'mixed'] },
			prefill: true,
			placeholder: 'A pure Python service with no system libraries, and you run the unit tests all day:\nA service that links a Linux system library your Mac does not have:\nA service that needs a database, and you edit its code all day:\nNew people spend two days installing tools before their first passing test:\nA mobile app that needs a phone simulator on your screen:',
			sample: 'A pure Python service with no system libraries, and you run the unit tests all day: host\nA service that links a Linux system library your Mac does not have: container\nA service that needs a database, and you edit its code all day: mixed\nNew people spend two days installing tools before their first passing test: container\nA mobile app that needs a phone simulator on your screen: host',
			wrong: 'A pure Python service with no system libraries, and you run the unit tests all day: container\nA service that links a Linux system library your Mac does not have: container\nA service that needs a database, and you edit its code all day: container\nNew people spend two days installing tools before their first passing test: container\nA mobile app that needs a phone simulator on your screen: container',
			wrongs: [
				'A pure Python service with no system libraries, and you run the unit tests all day: host\nA service that links a Linux system library your Mac does not have: host\nA service that needs a database, and you edit its code all day: host\nNew people spend two days installing tools before their first passing test: host\nA mobile app that needs a phone simulator on your screen: host',
				'A pure Python service with no system libraries, and you run the unit tests all day: mixed\nA service that links a Linux system library your Mac does not have: mixed\nA service that needs a database, and you edit its code all day: mixed\nNew people spend two days installing tools before their first passing test: mixed\nA mobile app that needs a phone simulator on your screen: mixed'
			]
		}
	]
};
