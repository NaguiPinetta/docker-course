// Module 4 · Using third-party images. Every lesson works in ~/docker-practice/images (made by
// practice/m04-images.sh) and saves what it saw there; the local checks read those files and compare them with
// what Docker itself says about postgres:19-trixie and bash:5.3 (probes and one-shot runs; nothing is pulled).
// Good fixtures run the Try it for real (practice/solutions/4.N/try.sh; Lesson 4.3 starts and removes a
// dk-m04-test-* database and volume on 127.0.0.1:4459); bad fixtures write or run a typical mistake.

const SETUP = 'bash "$COURSE/practice/m04-images.sh"';
const PG = 'postgres:19-trixie';
const TOOL = 'bash:5.3';
const PROBE_PG = { id: 'pg', args: ['image', 'inspect', PG] };
const file = (f, p) => f.files?.[p] || '';
const lines = (s) => s.split('\n').map((l) => l.trim()).filter(Boolean);
// "key: value" lines of a notes file; lines starting with # are ignored; keys in lower case
const fields = (s) => Object.fromEntries(lines(s).filter((l) => !l.startsWith('#')).map((l) => l.match(/^([^:]+?)\s*:\s*(.*)$/)).filter(Boolean).map((m) => [m[1].toLowerCase(), m[2].trim()]));
// the image as docker image inspect sees it, or null when it is not on this computer
const image = (f) => { try { return f.probe?.pg?.code === 0 ? JSON.parse(f.probe.pg.out)[0] : null; } catch { return null; } };
// an answer as a list of words, without the brackets and quotes JSON output adds
const tokens = (s) => (s || '').replace(/[[\]{}"'`]/g, ' ').split(/[\s,]+/).map((t) => t.replace(/:$/, '')).filter(Boolean);
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const TRUST = ['image', 'badge', 'source', 'last updated', 'docs', 'verdict', 'other image', 'other badge'];

export const local = {
	'4.1': {
		title: 'Lesson 4.1 · Finding images you can trust',
		dir: 'images',
		steps: { files: ['trust.md'], probe: [PROBE_PG] },
		checks: [
			{ name: 'postgres:19-trixie is on this computer', test: (f) => !!image(f), hint: 'Step 5: run docker pull postgres:19-trixie, then docker image ls postgres to see it.' },
			{ name: 'trust.md names the badge of the official image', test: (f) => /official/i.test(fields(file(f, 'trust.md')).badge || ''), hint: 'Step 6: on the badge line, write the badge the Docker Hub page shows for postgres (Docker Official Image).' },
			{ name: 'trust.md links the source repository', test: (f) => /github\.com\/docker-library\/postgres/i.test(fields(file(f, 'trust.md')).source || ''), hint: 'Steps 3 and 4: on the source line, write the repository the image is built from, as imagetools inspect shows it (github.com/docker-library/postgres).' },
			{ name: 'Every line of trust.md is filled, with one more image from another account', test: (f) => { const t = fields(file(f, 'trust.md')); return TRUST.every((k) => t[k]) && t['other image'].includes('/'); }, hint: 'Step 6: fill last updated, docs, verdict, other image and other badge. The other image is one from the search in step 2 whose name has a slash (another account).' }
		],
		fixtures: {
			good: [SETUP, 'cp "$COURSE/practice/solutions/4.1/trust.md" images/trust.md'],
			bad: [SETUP]
		}
	},
	'4.2': {
		title: 'Lesson 4.2 · Tags and digests',
		dir: 'images',
		steps: { files: ['digest.txt', 'version.txt'], probe: [PROBE_PG], runs: [{ id: 'version', image: PG, cmd: ['postgres', '--version'] }] },
		checks: [
			{ name: 'digest.txt holds an image name with a digest', test: (f) => /^[\w./-]+@sha256:[0-9a-f]{64}$/.test(file(f, 'digest.txt').trim()), hint: "Step 4: save docker image inspect --format '{{index .RepoDigests 0}}' postgres:19-trixie > digest.txt. It looks like postgres@sha256: and 64 characters, not like postgres:19-trixie." },
			{ name: 'It is the digest of the postgres:19-trixie on this computer', test: (f) => (image(f)?.RepoDigests || []).includes(file(f, 'digest.txt').trim()), hint: 'Step 4: the digest must come from the image you pulled. Run the command again; if you pulled postgres:19-trixie again since, the digest may have changed.' },
			{ name: 'version.txt shows what the pinned image prints', test: (f) => { const v = file(f, 'version.txt').trim(); return /PostgreSQL\) 19/.test(v) && v === (f.runs.version?.out || '').trim(); }, hint: 'Step 6: docker run --rm --label course=docker "$(cat digest.txt)" postgres --version > version.txt.' }
		],
		fixtures: {
			good: [SETUP, 'bash "$COURSE/practice/solutions/4.2/try.sh"'],
			// saved the tag instead of the digest, and never ran the pinned image
			bad: [SETUP, 'printf "postgres:19-trixie\\n" > images/digest.txt']
		}
	},
	'4.3': {
		title: 'Lesson 4.3 · Running databases',
		dir: 'images',
		steps: { files: ['health.txt', 'port.txt', 'mounts.txt', 'survived.txt'] },
		checks: [
			{ name: 'health.txt says the database was healthy', test: (f) => file(f, 'health.txt').trim() === 'healthy', hint: "Step 3: start the container with --health-cmd \"pg_isready -U notes -d notes\", wait until docker ps says healthy, then save docker inspect --format '{{.State.Health.Status}}' dk-m04-db > health.txt." },
			{ name: 'The port is published on 127.0.0.1 only', test: (f) => { const p = lines(file(f, 'port.txt')); return p.some((l) => l.startsWith('5432/tcp')) && p.every((l) => /-> 127\.0\.0\.1:\d+$/.test(l)); }, hint: 'Step 2: publish with -p 127.0.0.1:4450:5432, not -p 4450:5432. Then save docker port dk-m04-db > port.txt (step 6).' },
			{ name: 'The data is in a named volume at /var/lib/postgresql', test: (f) => { const m = lines(file(f, 'mounts.txt')); return m.some((l) => { const x = l.match(/^volume (\S+) \/var\/lib\/postgresql$/); return x && !/^[0-9a-f]{64}$/.test(x[1]); }); }, hint: 'Steps 1 and 2: create the volume dk-m04-pgdata and mount it with -v dk-m04-pgdata:/var/lib/postgresql (not .../data). Then save the mounts as in step 6.' },
			{ name: 'The row survived the new container', test: (f) => { const s = file(f, 'survived.txt'); return /the team checks the weekly report/.test(s) && /\(1 row\)/.test(s); }, hint: 'Steps 7 and 8: start the new container with the same -v dk-m04-pgdata:/var/lib/postgresql, then save the SELECT into survived.txt. "(0 rows)" or an error means the data was not in the volume.' }
		],
		fixtures: {
			good: [SETUP, 'bash "$COURSE/practice/solutions/4.3/try.sh"'],
			// published on every address and mounted no volume: the image's anonymous volume took the data
			bad: [
				SETUP,
				'printf "healthy\\n" > images/health.txt',
				'printf "5432/tcp -> 0.0.0.0:4450\\n5432/tcp -> [::]:4450\\n" > images/port.txt',
				'printf "volume 4d096c7fc2217f455254c842f82290b3816c31b8c0d90e1808f5064e40323b32 /var/lib/postgresql\\n" > images/mounts.txt',
				'printf "ERROR:  relation \\"notes\\" does not exist\\n" > images/survived.txt'
			]
		}
	},
	'4.4': {
		title: 'Lesson 4.4 · Command-line tools in a container',
		dir: 'images',
		steps: { files: ['report.txt'], runs: [{ id: 'bash', image: TOOL, cmd: ['bash', '-c', 'echo "$BASH_VERSION"'] }] },
		checks: [
			{ name: 'report.txt counts 10 subjects, 10 verbs and 10 objects', test: (f) => { const r = file(f, 'report.txt'); return ['SUBJECTS', 'VERBS', 'OBJECTS'].every((k) => new RegExp(`^${k}: 10$`, 'm').test(r)); }, hint: 'Step 4: run scripts/report.sh in bash:5.3 with the folder mounted (-v "$PWD":/work -w /work), so it writes report.txt in your folder.' },
			{ name: 'It was made by the bash of bash:5.3', test: (f) => { const v = (f.runs.bash?.out || '').trim(); return !!v && file(f, 'report.txt').includes(`with bash ${v}`); }, hint: 'Step 4: run the script with the image, docker run ... bash:5.3 bash scripts/report.sh, not with the bash of your computer.' },
			{ name: 'It was made by your user, not root', test: (f) => { const m = file(f, 'report.txt').match(/made by user (\d+)/); const me = typeof process !== 'undefined' && process.getuid ? process.getuid() : null; return !!m && m[1] !== '0' && (me === null || +m[1] === me); }, hint: 'Step 4: add --user "$(id -u):$(id -g)" to the docker run command; without it the script runs as root (user 0).' }
		],
		fixtures: {
			good: [SETUP, 'bash "$COURSE/practice/solutions/4.4/try.sh"'],
			// forgot --user: the report is made by root
			bad: [SETUP, 'cd images && docker run --rm --label course=docker --network none -v "$PWD":/work -w /work bash:5.3 bash scripts/report.sh >/dev/null']
		}
	},
	'4.5': {
		title: 'Lesson 4.5 · Reading an image before you run it',
		dir: 'images',
		steps: { files: ['reading.md'], probe: [PROBE_PG] },
		checks: [
			{
				name: 'reading.md names the user, entrypoint and command',
				test: (f) => {
					const c = image(f)?.Config, r = fields(file(f, 'reading.md'));
					if (!c) return false;
					const user = c.User ? tokens(r.user).includes(c.User) : /\broot\b|^0$|empty/i.test(r.user || '');
					return user && same(tokens(r.entrypoint), c.Entrypoint || []) && same(tokens(r.cmd), c.Cmd || []);
				},
				hint: "Step 1: copy user, entrypoint and cmd from docker image inspect. An empty user (\"\") is root: write root."
			},
			{
				name: 'reading.md names the ports and the volumes',
				test: (f) => {
					const c = image(f)?.Config, r = fields(file(f, 'reading.md'));
					if (!c) return false;
					const ports = (xs) => xs.map((p) => p.replace(/\/tcp$/, '')).sort();
					return same(ports(tokens(r.ports)), ports(Object.keys(c.ExposedPorts || {}))) && same(tokens(r.volumes).sort(), Object.keys(c.Volumes || {}).sort());
				},
				hint: 'Step 2: copy the ports and the volumes exactly as the image declares them. The volume is /var/lib/postgresql, not the /data folder older guides use.'
			},
			{
				name: 'reading.md names the stop signal and where the data goes',
				test: (f) => {
					const c = image(f)?.Config, r = fields(file(f, 'reading.md'));
					if (!c) return false;
					const pgdata = (c.Env || []).find((e) => e.startsWith('PGDATA='))?.slice(7);
					return (r['stop signal'] || '').toUpperCase() === (c.StopSignal || '').toUpperCase() && !!c.StopSignal && r.pgdata === pgdata;
				},
				hint: 'Step 2: the stop signal is in the first line of output (stop=...), PGDATA in the list of environment variables.'
			}
		],
		fixtures: {
			good: [SETUP, 'cp "$COURSE/practice/solutions/4.5/reading.md" images/reading.md'],
			// copied the volume from an older guide
			bad: [SETUP, 'sed "s#^volumes: .*#volumes: /var/lib/postgresql/data#" "$COURSE/practice/solutions/4.5/reading.md" > images/reading.md']
		}
	}
};

export const browser = {
	'modules/m04-using-third-party-images/4-1-finding-images-you-can-trust': [
		{
			after: 'a public repository with the Dockerfile and the build scripts',
			k: 'input',
			title: 'Check: good sign or warning sign?',
			prompt: 'You are looking at an image on Docker Hub. Sort each thing you notice: write "good sign" or "warning sign" after each line.',
			validator: 'classify',
			args: { answers: { 'The Dockerfile is in a public repository': 'good sign', 'Its tags were last updated three years ago': 'warning sign', 'It has only a latest tag, no version tags': 'warning sign', 'The docs list its variables, ports and volumes': 'good sign', 'A name like postgres-official from a personal account': 'warning sign', 'The project website links to this exact image name': 'good sign' } },
			prefill: true,
			placeholder: 'The Dockerfile is in a public repository:\nIts tags were last updated three years ago:\nIt has only a latest tag, no version tags:\nThe docs list its variables, ports and volumes:\nA name like postgres-official from a personal account:\nThe project website links to this exact image name:',
			sample: 'The Dockerfile is in a public repository: good sign\nIts tags were last updated three years ago: warning sign\nIt has only a latest tag, no version tags: warning sign\nThe docs list its variables, ports and volumes: good sign\nA name like postgres-official from a personal account: warning sign\nThe project website links to this exact image name: good sign',
			wrong: 'The Dockerfile is in a public repository: good sign\nIts tags were last updated three years ago: good sign\nIt has only a latest tag, no version tags: good sign\nThe docs list its variables, ports and volumes: good sign\nA name like postgres-official from a personal account: warning sign\nThe project website links to this exact image name: good sign'
		}
	],
	'modules/m04-using-third-party-images/4-2-tags-and-digests': [
		{
			after: 'Docker uses the digest and ignores the tag',
			k: 'input',
			title: 'Check: does it move?',
			prompt: 'Can each reference point to a different image tomorrow? Write "moves" or "fixed" after each one.',
			validator: 'classify',
			args: { answers: { 'postgres:latest': 'moves', 'postgres:19': 'moves', 'postgres:19.0': 'moves', 'postgres:19-trixie': 'moves', 'postgres@sha256:ffa9a690…': 'fixed', 'postgres:19-trixie@sha256:ffa9a690…': 'fixed' } },
			prefill: true,
			placeholder: 'postgres:latest:\npostgres:19:\npostgres:19.0:\npostgres:19-trixie:\npostgres@sha256:ffa9a690…:\npostgres:19-trixie@sha256:ffa9a690…:',
			sample: 'postgres:latest: moves\npostgres:19: moves\npostgres:19.0: moves\npostgres:19-trixie: moves\npostgres@sha256:ffa9a690…: fixed\npostgres:19-trixie@sha256:ffa9a690…: fixed',
			wrong: 'postgres:latest: moves\npostgres:19: moves\npostgres:19.0: fixed\npostgres:19-trixie: fixed\npostgres@sha256:ffa9a690…: fixed\npostgres:19-trixie@sha256:ffa9a690…: moves'
		}
	],
	'modules/m04-using-third-party-images/4-3-running-databases': [
		{
			after: 'Ports: only on your computer.',
			k: 'input',
			title: 'Check: start the database',
			prompt: 'Write one docker run command that starts postgres:19-trixie in the background as dk-m04-db, with the password POSTGRES_PASSWORD=example-not-a-secret (a fake value), the named volume dk-m04-pgdata at /var/lib/postgresql, and port 5432 published on 127.0.0.1 port 4450.',
			validator: 'dockerCommand',
			args: { want: ['run'], has: ['-d', '--name', '-e', '-v', '-p'], run: { image: 'postgres', publish: '5432', name: 'dk-m04-db' } },
			placeholder: 'docker run postgres:19-trixie',
			sample: 'docker run -d --name dk-m04-db --label course=docker -e POSTGRES_PASSWORD=example-not-a-secret -v dk-m04-pgdata:/var/lib/postgresql -p 127.0.0.1:4450:5432 postgres:19-trixie',
			wrong: 'docker run -d --name dk-m04-db -e POSTGRES_PASSWORD=example-not-a-secret -p 127.0.0.1:4450:5432 postgres:19-trixie'
		}
	],
	'modules/m04-using-third-party-images/4-4-command-line-tools-in-a-container': [
		{
			after: 'removes the container when the tool ends.',
			k: 'input',
			title: 'Check: run a tool as yourself',
			prompt: 'Write one docker run command that runs bash scripts/report.sh with the bash:5.3 image on your current folder (mounted at /work, started there), as your own user, and removes the container afterwards.',
			validator: 'dockerCommand',
			args: { want: ['run'], has: ['--rm', '-v', '-w', ['--user', '-u']], run: { image: 'bash' } },
			placeholder: 'docker run bash:5.3 bash scripts/report.sh',
			sample: 'docker run --rm --label course=docker -v "$PWD":/work -w /work --user "$(id -u):$(id -g)" bash:5.3 bash scripts/report.sh',
			wrong: 'docker run --rm -v "$PWD":/work -w /work bash:5.3 bash scripts/report.sh'
		}
	],
	'modules/m04-using-third-party-images/4-5-reading-an-image-before-you-run-it': [
		{
			after: 'how Docker asks it to stop, and whether it reports its own health.',
			k: 'input',
			title: 'Check: read one setting',
			prompt: 'Write one command that prints only the user that postgres:19-trixie runs as, from the image config, without starting a container.',
			validator: 'dockerCommand',
			args: { any: [['image', 'inspect'], ['inspect']], has: [['--format', '-f']] },
			placeholder: 'docker image ls postgres:19-trixie',
			sample: "docker image inspect --format '{{.Config.User}}' postgres:19-trixie",
			wrong: 'docker run --rm postgres:19-trixie whoami'
		}
	]
};
