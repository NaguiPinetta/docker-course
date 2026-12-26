// Module 3 · Running containers. Every lesson works in ~/docker-practice/run (made by practice/m03-run.sh).
// run.sh in that folder grows lesson by lesson into the service's documented run command; the checks read it
// with the docker run validator and a small option parser. Facts about containers the learner started are read
// from files the learner saved (docker inspect --format ... > file), so no check depends on a container that
// still exists. Good fixtures run the Try it for real (practice/solutions/3.N/try.sh, labelled
// dk-m03-test-* containers that the script removes again); bad fixtures write a typical mistake.

const SETUP = 'bash "$COURSE/practice/m03-run.sh"';
const file = (f, p) => f.files?.[p] || '';
const first = (s) => (s || '').trim().split('\n')[0]?.trim() || '';

// The docker run line of run.sh: comments dropped, backslash-continued lines joined.
export function runLine(text) {
	const joined = (text || '').replace(/\r\n/g, '\n').replace(/\\\n/g, ' ');
	return joined.split('\n').map((l) => l.trim()).find((l) => /^docker\s+(container\s+)?run\b/.test(l)) || '';
}

// Options of docker run that take a value; enough for the flags this module teaches.
const VALUE = new Set(['-p', '--publish', '-e', '--env', '--env-file', '-v', '--volume', '--mount', '--name', '-w', '--workdir', '-u', '--user', '--network', '--net', '--restart', '-m', '--memory', '--memory-swap', '--memory-reservation', '--cpus', '--pids-limit', '--entrypoint', '-l', '--label', '-h', '--hostname', '--stop-timeout', '--stop-signal', '--health-cmd', '--platform', '--pull', '--detach-keys', '-a', '--attach']);
const ALIAS = { '--publish': '-p', '--env': '-e', '--memory': '-m', '--label': '-l', '--detach': '-d', '--interactive': '-i', '--tty': '-t' };

/** Options of a docker run line as { name: [values] } (switches get true), plus image and command. */
export function runOptions(line, lint) {
	const w = lint.words(line).words;
	const o = {};
	const put = (n, v) => { n = ALIAS[n] || n; (o[n] ||= []).push(v); };
	let k = w[1] === 'container' ? 3 : 2;
	for (; k < w.length; k++) {
		const a = w[k];
		if (!a.startsWith('-')) break;
		if (a.startsWith('--')) {
			const [n, v] = a.split(/=(.*)/s);
			if (v !== undefined) put(n, v);
			else if (VALUE.has(n)) put(n, w[++k]);
			else put(n, true);
		} else if (VALUE.has(a.slice(0, 2)) && a.length > 2) put(a.slice(0, 2), a.slice(2));
		else if (VALUE.has(a)) put(a, w[++k]);
		else for (const c of a.slice(1)) put('-' + c, true); // grouped switches such as -it or -dit
	}
	return { opts: o, image: w[k] || '', cmd: w.slice(k + 1) };
}

const run = (f, ctx) => runOptions(runLine(file(f, 'run.sh')), ctx.lint);
// KEY=value lines of an env file
const envFile = (s) => Object.fromEntries((s || '').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#') && l.includes('=')).map((l) => l.split(/=(.*)/s).slice(0, 2)));
// The port notes-api listens on, from what run.sh passes: -e PORT=..., or PORT in notes.env when run.sh uses it.
function servicePort(f, ctx) {
	const { opts } = run(f, ctx);
	for (const e of opts['-e'] || []) { const m = String(e).match(/^PORT=(\d+)$/); if (m) return m[1]; }
	if ((opts['--env-file'] || []).some((p) => /(^|\/)notes\.env$/.test(p))) return envFile(file(f, 'notes.env')).PORT || '8080';
	return '8080';
}
// -p values as { ip, host, container }
const publishes = (opts) => (opts['-p'] || []).map((p) => { const m = String(p).match(/^(?:([\d.]+):)?(?:(\d*):)?(\d+)(?:\/\w+)?$/); return m ? { ip: m[1] || '', host: m[2] || '', container: m[3] } : { bad: p }; });
const hasLabel = (opts) => (opts['-l'] || []).some((l) => l === 'course=docker');
const sizeBytes = (v) => { const m = String(v || '').toLowerCase().match(/^(\d+(?:\.\d+)?)([bkmg]?)b?$/); return m ? Math.round(+m[1] * { '': 1, b: 1, k: 1024, m: 1024 ** 2, g: 1024 ** 3 }[m[2]]) : 0; };

export const local = {
	'3.1': {
		title: 'Lesson 3.1 · docker run: the core flags',
		dir: 'run',
		steps: { files: ['run.sh', 'notes.env'], build: true, run: { port: 8080, path: '/health' } },
		checks: [
			{ name: 'The image builds', test: (f) => f.build?.ok === true, hint: 'Step 2: run docker build --label course=docker -t dockercourse/notes-api:run . in ~/docker-practice/run and fix the first error.' },
			{ name: 'run.sh holds one valid docker run of dockercourse/notes-api:run', test: (f, ctx) => { const l = runLine(file(f, 'run.sh')); return !!l && ctx.lint.dockerRun(l, { image: 'dockercourse/notes-api' }).ok; }, hint: 'Step 6: one line in run.sh, docker run [options] dockercourse/notes-api:run, with every option before the image name.' },
			{ name: 'It runs in the background, under a name', test: (f, ctx) => { const { opts } = run(f, ctx); return !!opts['-d'] && (opts['--name'] || []).length > 0; }, hint: 'Step 6: add -d and --name notes-web, both before dockercourse/notes-api:run.' },
			{ name: 'It publishes the service port on 127.0.0.1 only', test: (f, ctx) => { const p = publishes(run(f, ctx).opts); return p.length > 0 && p.every((x) => x.ip === '127.0.0.1' && x.host && x.container === servicePort(f, ctx)); }, hint: 'Step 6: -p 127.0.0.1:4440:8080 (address, host port, then the port the service listens on inside).' },
			{ name: 'It labels the container course=docker', test: (f, ctx) => hasLabel(run(f, ctx).opts), hint: 'Step 6: add --label course=docker, so the course\'s containers are easy to find and clean up.' },
			{ name: 'The service answers on /health', test: (f) => f.run?.http?.status === 200, hint: 'The checker started your image and asked for /health. Build it again (step 2) and read docker logs for the error.' }
		],
		fixtures: {
			good: [SETUP, 'cp "$COURSE/practice/solutions/3.1/run.sh" run/run.sh'],
			// the options after the image name: Docker reads them as the command to run, not as options
			bad: [SETUP, 'printf "docker run dockercourse/notes-api:run -d --name notes-web -p 127.0.0.1:4440:8080\\n" > run/run.sh']
		}
	},
	'3.2': {
		title: 'Lesson 3.2 · Ports, environment variables and names',
		dir: 'run',
		steps: {
			files: ['run.sh', 'notes.env'],
			build: true,
			// what notes.env sets, passed with -e: the checker cannot pass your file, so it passes the same values
			run: { port: 9090, path: '/health', args: ['-e', 'PORT=9090', '-e', 'DATA_DIR=/data/notes'] }
		},
		checks: [
			{ name: 'notes.env sets PORT=9090', test: (f) => envFile(file(f, 'notes.env')).PORT === '9090', hint: 'Step 5: write PORT=9090 on its own line in notes.env (no spaces around =, no quotes).' },
			{ name: 'notes.env sets DATA_DIR=/data/notes', test: (f) => envFile(file(f, 'notes.env')).DATA_DIR === '/data/notes', hint: 'Step 5: add DATA_DIR=/data/notes on its own line in notes.env.' },
			{ name: 'run.sh reads its settings from notes.env', test: (f, ctx) => (run(f, ctx).opts['--env-file'] || []).some((p) => /(^|\/)notes\.env$/.test(p)), hint: 'Step 6: add --env-file notes.env to the command in run.sh, before the image name.' },
			{ name: 'run.sh publishes 127.0.0.1:4440 to the port the service now listens on', test: (f, ctx) => { const p = publishes(run(f, ctx).opts); return p.length === 1 && p[0].ip === '127.0.0.1' && p[0].host === '4440' && p[0].container === '9090'; }, hint: 'Step 6: the service listens on 9090 now, so the right-hand side of -p changes: -p 127.0.0.1:4440:9090.' },
			{ name: 'The service answers on 9090 when PORT=9090 is set', test: (f) => f.run?.http?.status === 200, hint: 'The checker started your image with -e PORT=9090 -e DATA_DIR=/data/notes. Build it again (Lesson 3.1, step 2) and read docker logs for the error.' }
		],
		fixtures: {
			good: [SETUP, 'cp "$COURSE/practice/solutions/3.2/notes.env" "$COURSE/practice/solutions/3.2/run.sh" run/'],
			// the setting changed, the mapping did not: requests to 4440 reach a port nobody listens on
			bad: [SETUP, 'cp "$COURSE/practice/solutions/3.2/notes.env" run/', 'printf "docker run -d --name notes-web --label course=docker --env-file notes.env -p 127.0.0.1:4440:8080 dockercourse/notes-api:run\\n" > run/run.sh']
		}
	},
	'3.3': {
		title: 'Lesson 3.3 · Foreground, detached and interactive',
		dir: 'run',
		steps: { files: ['lines.txt', 'tty.txt', 'seed/notes.json'] },
		checks: [
			{ name: 'lines.txt counts every line of seed/notes.json', test: (f) => { const want = (file(f, 'seed/notes.json').match(/\n/g) || []).length; return want > 0 && first(file(f, 'lines.txt')) === String(want); }, hint: 'Step 4: pipe the file into wc -l with -i, so the container reads your input: cat seed/notes.json | docker run --rm -i ... wc -l > lines.txt.' },
			{ name: 'tty.txt shows the container had a terminal', test: (f) => /^\/dev\/pts\/\d+$/.test(first(file(f, 'tty.txt'))), hint: 'Step 5: run tty with -t: docker run --rm -t --label course=docker dockercourse/notes-api:run tty > tty.txt.' }
		],
		fixtures: {
			good: [SETUP, 'bash "$COURSE/practice/solutions/3.3/try.sh"'],
			// forgot -i: the container never sees the piped file and counts nothing; and no -t for tty
			bad: [SETUP, 'printf "0\\n" > run/lines.txt', 'printf "not a tty\\n" > run/tty.txt']
		}
	},
	'3.4': {
		title: 'Lesson 3.4 · Logs, exec and attach',
		dir: 'run',
		steps: { files: ['logs.txt', 'data.txt', 'count.txt'] },
		checks: [
			{ name: 'logs.txt holds the whole log, from the start line', test: (f) => /^notes-api listening on port \d+/.test(first(file(f, 'logs.txt'))), hint: 'Step 4: save the whole log, without --tail: docker logs notes-logs > logs.txt.' },
			{ name: 'logs.txt shows the two notes you added', test: (f) => (file(f, 'logs.txt').match(/^POST \/notes$/gm) || []).length >= 2, hint: 'Step 3: add two notes with curl -X POST, then save the log again (step 4).' },
			{ name: 'data.txt lists the database inside the container', test: (f) => /^notes\.db$/m.test(file(f, 'data.txt')), hint: 'Step 5: docker exec notes-logs ls /data > data.txt (ls runs inside the container, the > on your computer).' },
			{ name: 'count.txt holds the number of notes in the database', test: (f) => +first(file(f, 'count.txt')) >= 2, hint: 'Step 5: run the python -c line with docker exec and save what it prints to count.txt.' }
		],
		fixtures: {
			good: [SETUP, 'bash "$COURSE/practice/solutions/3.4/try.sh"'],
			// saved only the last lines, and ran ls on the laptop instead of in the container
			bad: [SETUP, 'printf "POST /notes\\nGET /notes\\n" > run/logs.txt', 'ls run > run/data.txt', 'printf "\\n" > run/count.txt']
		}
	},
	'3.5': {
		title: 'Lesson 3.5 · Lifecycle and restart policies',
		dir: 'run',
		steps: { files: ['crash.txt', 'restart.txt', 'run.sh'] },
		checks: [
			{ name: 'crash.txt: on-failure gave up after 3 restarts', test: (f) => first(file(f, 'crash.txt')) === 'on-failure 3 exited', hint: 'Step 5: start notes-crash with --restart on-failure:3, wait a few seconds, then save the docker inspect line to crash.txt.' },
			{ name: 'run.sh restarts the service unless you stop it', test: (f, ctx) => (run(f, ctx).opts['--restart'] || [])[0] === 'unless-stopped', hint: 'Step 6: add --restart unless-stopped to the command in run.sh, before the image name.' },
			{ name: 'run.sh is still a valid docker run (no --rm next to --restart)', test: (f, ctx) => ctx.lint.dockerRun(runLine(file(f, 'run.sh'))).ok, hint: 'Step 6: --rm and --restart cannot go together; keep --restart and leave out --rm.' },
			{ name: 'restart.txt: Docker started notes-web again after its process ended', test: (f) => { const m = first(file(f, 'restart.txt')).match(/^unless-stopped (\d+) running$/); return !!m && +m[1] >= 1; }, hint: 'Step 7: with notes-web started from run.sh, run docker exec notes-web sh -c \'kill 1\', wait two seconds, then save the docker inspect line to restart.txt.' }
		],
		fixtures: {
			good: [SETUP, 'cp "$COURSE/practice/solutions/3.2/notes.env" "$COURSE/practice/solutions/3.5/run.sh" run/', 'bash "$COURSE/practice/solutions/3.5/try.sh"'],
			// ran the crash without a restart policy, and kept --rm in run.sh
			bad: [SETUP, 'printf "no 0 exited\\n" > run/crash.txt', 'printf "docker run -d --rm --name notes-web --label course=docker --restart unless-stopped -p 127.0.0.1:4440:8080 dockercourse/notes-api:run\\n" > run/run.sh', 'printf "no 0 exited\\n" > run/restart.txt']
		}
	},
	'3.6': {
		title: 'Lesson 3.6 · Resource limits',
		dir: 'run',
		steps: {
			files: ['run.sh', 'limits.txt'],
			build: true,
			// the limits the lesson's run.sh sets: the service must start and answer inside them
			run: { port: 8080, path: '/health', args: ['--memory', '128m', '--cpus', '0.5', '--pids-limit', '64'] }
		},
		checks: [
			{ name: 'run.sh sets a memory limit', test: (f, ctx) => sizeBytes((run(f, ctx).opts['-m'] || [])[0]) >= 32 * 1024 ** 2, hint: 'Step 6: add --memory 128m to run.sh (at least 32m: the service needs about 25 MiB).' },
			{ name: 'run.sh sets a CPU limit', test: (f, ctx) => +((run(f, ctx).opts['--cpus'] || [])[0] || 0) > 0, hint: 'Step 6: add --cpus 0.5 to run.sh.' },
			{ name: 'run.sh sets a process limit', test: (f, ctx) => +((run(f, ctx).opts['--pids-limit'] || [])[0] || 0) > 0, hint: 'Step 6: add --pids-limit 64 to run.sh.' },
			{ name: 'limits.txt shows the new memory limit next to the others', test: (f) => first(file(f, 'limits.txt')) === '268435456 500000000 64', hint: 'Step 8: docker update --memory 256m --memory-swap 256m notes-web, then save the docker inspect line to limits.txt.' },
			{ name: 'The service starts and answers inside those limits', test: (f) => f.run?.http?.status === 200, hint: 'The checker started your image with --memory 128m --cpus 0.5 --pids-limit 64. Build it again (Lesson 3.1, step 2) and read docker logs.' }
		],
		fixtures: {
			good: [SETUP, 'cp "$COURSE/practice/solutions/3.6/run.sh" "$COURSE/practice/solutions/3.2/notes.env" run/', 'bash "$COURSE/practice/solutions/3.6/try.sh"'],
			// updated the memory without --memory-swap (Docker refuses), so the inspect line still shows 128 MB
			bad: [SETUP, 'cp "$COURSE/practice/solutions/3.5/run.sh" "$COURSE/practice/solutions/3.2/notes.env" run/', 'printf "134217728 500000000 64\\n" > run/limits.txt']
		}
	}
};

const M = 'modules/m03-running-containers/';

export const browser = {
	[M + '3-1-docker-run-the-core-flags']: [
		{
			after: 'Options go before the image name.',
			k: 'input',
			title: 'Check: put the options in their place',
			prompt: 'Fix this command so dockercourse/notes-api:run starts in the background, named notes-web, with port 8080 published on 127.0.0.1:4440.',
			validator: 'dockerRun',
			args: { has: ['-d', '-p'], image: 'dockercourse/notes-api', publish: '8080', name: 'notes-web' },
			prefill: true,
			placeholder: 'docker run dockercourse/notes-api:run -d --name notes-web -p 127.0.0.1:4440:8080',
			sample: 'docker run -d --name notes-web --label course=docker -p 127.0.0.1:4440:8080 dockercourse/notes-api:run',
			wrong: 'docker run -d --name notes-web -p 127.0.0.1:8080:4440 dockercourse/notes-api:run'
		}
	],
	[M + '3-2-ports-environment-variables-and-names']: [
		{
			after: 'Change the port the service listens on and the mapping must change with it.',
			k: 'input',
			title: 'Check: follow the port',
			prompt: 'notes-api now gets PORT=9090. Fix the command so 127.0.0.1:4441 on your computer still reaches the service.',
			validator: 'dockerRun',
			args: { has: ['-d', '-e', '-p'], image: 'dockercourse/notes-api', publish: '9090' },
			prefill: true,
			placeholder: 'docker run -d --name notes-9090 -e PORT=9090 -p 127.0.0.1:4441:8080 dockercourse/notes-api:run',
			sample: 'docker run -d --name notes-9090 -e PORT=9090 -p 127.0.0.1:4441:9090 dockercourse/notes-api:run',
			wrong: 'docker run -d --name notes-9090 -e PORT=9090 -p 127.0.0.1:9090:4441 dockercourse/notes-api:run'
		}
	],
	[M + '3-3-foreground-detached-and-interactive']: [
		{
			after: 'Which flags for which job.',
			k: 'input',
			title: 'Check: pick the flags',
			prompt: 'Write the flags each job needs: -d, -it, -i, or none (plain foreground). One "job: flags" per line.',
			validator: 'classify',
			args: { answers: { 'Start notes-api and keep using the same terminal': '-d', 'Open a shell in a new container to look around': '-it', 'Pipe a file into a command that runs in a container': '-i', 'Run a one-off job and read its output as it runs': 'none', 'Run a long job in the background and read its log later': '-d' }, categories: ['-d', '-it', '-i', 'none'] },
			prefill: true,
			placeholder: 'Start notes-api and keep using the same terminal:\nOpen a shell in a new container to look around:\nPipe a file into a command that runs in a container:\nRun a one-off job and read its output as it runs:\nRun a long job in the background and read its log later:',
			sample: 'Start notes-api and keep using the same terminal: -d\nOpen a shell in a new container to look around: -it\nPipe a file into a command that runs in a container: -i\nRun a one-off job and read its output as it runs: none\nRun a long job in the background and read its log later: -d',
			wrong: 'Start notes-api and keep using the same terminal: -it\nOpen a shell in a new container to look around: -i\nPipe a file into a command that runs in a container: -it\nRun a one-off job and read its output as it runs: none\nRun a long job in the background and read its log later: -d'
		}
	],
	[M + '3-4-logs-exec-and-attach']: [
		{
			after: 'You will use four options all the time.',
			k: 'input',
			title: 'Check: follow the log',
			prompt: 'Write one command that shows the last 20 lines of the log of notes-logs and then keeps printing new lines as they come.',
			validator: 'dockerCommand',
			args: { any: [['logs'], ['container', 'logs']], has: [['-f', '--follow'], '--tail'] },
			placeholder: 'docker logs notes-logs',
			sample: 'docker logs -f --tail 20 notes-logs',
			wrong: 'docker attach notes-logs'
		}
	],
	[M + '3-5-lifecycle-and-restart-policies']: [
		{
			after: 'A restart policy tells Docker what to do',
			k: 'input',
			title: 'Check: choose a restart policy',
			prompt: 'Write the restart policy each container should have: no, on-failure, unless-stopped or always. One "container: policy" per line.',
			validator: 'classify',
			args: { answers: { 'A test you start by hand and read once': 'no', 'A one-off data migration that should retry if it fails': 'on-failure', 'Your team\'s local notes-api, which should come back after a crash but stay down when you stop it': 'unless-stopped', 'A log shipper that must run whenever Docker runs, even after someone stopped it by hand': 'always' }, categories: ['no', 'on-failure', 'unless-stopped', 'always'] },
			prefill: true,
			placeholder: 'A test you start by hand and read once:\nA one-off data migration that should retry if it fails:\nYour team\'s local notes-api, which should come back after a crash but stay down when you stop it:\nA log shipper that must run whenever Docker runs, even after someone stopped it by hand:',
			sample: 'A test you start by hand and read once: no\nA one-off data migration that should retry if it fails: on-failure\nYour team\'s local notes-api, which should come back after a crash but stay down when you stop it: unless-stopped\nA log shipper that must run whenever Docker runs, even after someone stopped it by hand: always',
			wrong: 'A test you start by hand and read once: always\nA one-off data migration that should retry if it fails: on-failure\nYour team\'s local notes-api, which should come back after a crash but stay down when you stop it: always\nA log shipper that must run whenever Docker runs, even after someone stopped it by hand: unless-stopped'
		}
	],
	[M + '3-6-resource-limits']: [
		{
			after: 'Three limits cover most services.',
			k: 'input',
			title: 'Check: set the three limits',
			prompt: 'Add a memory limit of 128 MB, half a CPU and at most 64 processes to this command.',
			validator: 'dockerCommand',
			args: { want: ['run'], has: [['-m', '--memory'], '--cpus', '--pids-limit'], values: { '-m|--memory': ['128m', '128mb'], '--cpus': ['0.5', '.5'], '--pids-limit': '64' }, run: { image: 'dockercourse/notes-api' } },
			prefill: true,
			placeholder: 'docker run -d --name notes-web --label course=docker -p 127.0.0.1:4440:8080 dockercourse/notes-api:run',
			sample: 'docker run -d --name notes-web --label course=docker --memory 128m --cpus 0.5 --pids-limit 64 -p 127.0.0.1:4440:8080 dockercourse/notes-api:run',
			wrong: 'docker run -d --name notes-web --label course=docker --memory 128m --cpus 0.5 -p 127.0.0.1:4440:8080 dockercourse/notes-api:run'
		}
	]
};
