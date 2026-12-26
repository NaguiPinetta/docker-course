// Module 1 · Linux and app basics for containers. One local check per Try it, plus browser cards where the
// learner writes something a validator can read (a docker command, a script, a Dockerfile, a sorted list).

const BASE = 'python:3.15-slim-trixie';
const text = (f, p) => f.files?.[p] ?? '';
const lastLine = (s) => (s || '').trim().split('\n').pop() || '';

// "- Label: value" lines of a saved profile.md, as { label (lower case): value }.
function profile(md) {
	const out = {};
	for (const l of (md || '').split('\n')) {
		const m = l.match(/^\s*[-*]\s*([A-Za-z][A-Za-z ]*?)\s*:\s*(.*)$/);
		if (m) out[m[1].toLowerCase()] = m[2].trim();
	}
	return out;
}
const PROFILE_LABELS = ['runtime', 'system libraries or packages', 'start command', 'port', 'settings', 'reads', 'writes', 'other services', 'health check', 'stops on'];

// Dockerfile rules not taught yet in Module 1, for the 1.4 card: only the user rule stays on.
const ONLY_USER = { skip: ['pin', 'secrets', 'apt', 'add', 'cmdForm', 'healthcheck', 'cacheOrder', 'workdir'] };
// The apt rule of lint.js gives warnings, not errors; the 1.3 checks look for those warnings directly.
const ONLY_APT = { skip: ['pin', 'user', 'secrets', 'add', 'cmdForm', 'healthcheck', 'cacheOrder', 'workdir'] };
const aptWarn = (ctx, f, re) => ctx.lint.dockerfile(f.dockerfile, ONLY_APT).messages.some((m) => re.test(m.text));

export const local = {
	'1.1': {
		title: 'Lesson 1.1 · Shell commands you will use daily',
		dir: 'shell',
		steps: { files: ['settings.txt', 'python-files.txt'] },
		checks: [
			{ name: 'settings.txt holds the line that reads PORT', test: (f) => /os\.environ.*"PORT"/.test(text(f, 'settings.txt')), hint: 'Step 6: inside the container run grep -n "environ" app/server.py > settings.txt from the /work folder.' },
			{ name: 'settings.txt holds the line that reads DATA_DIR', test: (f) => /os\.environ.*"DATA_DIR"/.test(text(f, 'settings.txt')), hint: 'Step 6: grep for "environ", not for one setting name, so both lines land in settings.txt.' },
			{ name: 'Each line in settings.txt starts with its line number', test: (f) => { const l = text(f, 'settings.txt').trim().split('\n').filter(Boolean); return l.length > 0 && l.every((x) => /^\d+:/.test(x)); }, hint: 'Step 6: add -n to grep, so every match starts with its line number, like 19:.' },
			{ name: 'python-files.txt lists both Python files', test: (f) => { const t = text(f, 'python-files.txt'); return /app\/server\.py/.test(t) && /tools\/build_index\.py/.test(t); }, hint: 'Step 6: run find . -name "*.py" > python-files.txt from the /work folder, not from inside app/.' }
		],
		fixtures: {
			good: ['bash "$COURSE/practice/m01-shell.sh"', 'cd shell && grep -n "environ" app/server.py > settings.txt && find . -name "*.py" > python-files.txt'],
			bad: ['bash "$COURSE/practice/m01-shell.sh"', 'cd shell && grep "PORT" app/server.py > settings.txt']
		}
	},
	'1.2': {
		title: 'Lesson 1.2 · Shell scripts for entrypoints',
		dir: 'entrypoint',
		steps: {
			files: ['docker-entrypoint.sh'],
			build: true,
			run: { port: 8080, path: '/health' },
			runs: [
				// what is PID 1 once the script has handed over? With exec it is the command itself.
				{ id: 'pid1', cmd: ['python', '-c', 'print(open("/proc/1/cmdline").read().replace(chr(0), " ").strip())'] },
				// a data folder that cannot be made: the script must stop before the command runs
				{ id: 'fail', args: ['-e', 'DATA_DIR=/proc/notes'], cmd: ['python', '-c', 'print("service started")'] }
			]
		},
		checks: [
			{ name: 'The image builds', test: (f) => f.build?.ok === true, hint: 'Step 2: run docker build in the entrypoint folder and fix the first error it prints.' },
			{ name: 'The script is a valid entrypoint (shebang, set -e, exec "$@")', test: (f, ctx) => ctx.lint.shellScript(text(f, 'docker-entrypoint.sh'), { exec: true, strict: true }).ok, hint: 'Step 5: start with #!/bin/sh, add set -eu near the top, and end with exec "$@" (with the quotes).' },
			{ name: 'A failing step stops the container before the service starts', test: (f) => f.runs.fail && f.runs.fail.code !== 0 && !/service started/.test(f.runs.fail.out), hint: 'Step 5: add set -eu near the top of docker-entrypoint.sh, then build again (step 6).' },
			{ name: 'The service is PID 1, not the shell', test: (f) => /^python\b/.test(lastLine(f.runs.pid1?.out)), hint: 'Step 5: start the command with exec "$@", so the shell is replaced by the service; then build again.' },
			{ name: 'The service answers on /health', test: (f) => f.run?.http?.status === 200, hint: 'Keep mkdir -p "$DATA_DIR" in the script and CMD ["python", "app/server.py"] in the Dockerfile; check docker logs for the error.' }
		],
		fixtures: {
			good: ['bash "$COURSE/practice/m01-entrypoint.sh"', 'cp "$COURSE/practice/solutions/1.2/docker-entrypoint.sh" entrypoint/docker-entrypoint.sh'],
			bad: ['bash "$COURSE/practice/m01-entrypoint.sh"']
		}
	},
	'1.3': {
		title: 'Lesson 1.3 · Package managers: apt, apk and dnf',
		dir: 'packages',
		// apt-get must download the package lists and sqlite3 from the Debian mirrors, so this build needs the network.
		steps: {
			build: true,
			network: true,
			runs: [
				{ id: 'tool', cmd: ['sqlite3', '--version'] },
				{ id: 'lists', cmd: ['find', '/var/lib/apt/lists', '-type', 'f'] }
			]
		},
		checks: [
			{ name: 'The image builds', test: (f) => f.build?.ok === true, hint: 'Step 5: run docker build in the packages folder and read the first error; apt-get needs the network.' },
			{ name: 'sqlite3 is installed in the image', test: (f) => f.runs.tool?.code === 0, hint: 'Step 5: keep apt-get install ... sqlite3 in the RUN line (the Debian package is called sqlite3).' },
			{ name: 'apt-get update and apt-get install are in one RUN', test: (f, ctx) => /apt-get\s+(-\S+\s+)*install/.test(f.dockerfile) && !aptWarn(ctx, f, /apt-get update on its own/), hint: 'Step 5: join the two lines into one RUN with &&, so the lists are never older than the install.' },
			{ name: 'The install skips recommended extras', test: (f, ctx) => !aptWarn(ctx, f, /--no-install-recommends/), hint: 'Step 5: add --no-install-recommends to apt-get install.' },
			{ name: 'No package lists are left in the image', test: (f) => f.runs.lists?.code === 0 && f.runs.lists.out.trim() === '', hint: 'Step 5: end the same RUN with && rm -rf /var/lib/apt/lists/* (a later RUN cannot shrink the earlier layer).' }
		],
		fixtures: {
			good: ['bash "$COURSE/practice/m01-packages.sh"', 'cp "$COURSE/practice/solutions/1.3/Dockerfile" packages/Dockerfile'],
			bad: ['bash "$COURSE/practice/m01-packages.sh"']
		}
	},
	'1.4': {
		title: 'Lesson 1.4 · Users, groups and file permissions',
		dir: 'users',
		steps: {
			build: true,
			run: { port: 8080, path: '/health' },
			runs: [
				{ id: 'who', cmd: ['id'] },
				{ id: 'write', cmd: ['sh', '-c', 'touch /data/.check && echo writable'] }
			]
		},
		checks: [
			{ name: 'The image builds', test: (f) => f.build?.ok === true, hint: 'Step 4: run docker build in the users folder and fix the first error it prints.' },
			{ name: 'The service runs as a non-root user', test: (f, ctx) => !ctx.facts.isRoot(f) && /^uid=[1-9]/.test(f.runs.who?.out || ''), hint: 'Keep USER 10001 as the last USER line, after the RUN that creates the user.' },
			{ name: 'The user has a name and its own group', test: (f) => /^uid=\d+\(\w+\) gid=(\d+)\((\w+)\)/.test(f.runs.who?.out || '') && !/gid=0\(/.test(f.runs.who?.out || ''), hint: 'Step 4: create the group and user with groupadd --gid 10001 app and useradd --uid 10001 --gid app.' },
			{ name: 'The user can write to /data', test: (f) => /writable/.test(f.runs.write?.out || ''), hint: 'Step 4: in the same RUN, mkdir /data and chown app:app /data, before the USER line.' },
			{ name: 'The service answers on /health', test: (f) => f.run?.http?.status === 200, hint: 'The service writes notes.db into /data; give the user that folder (step 4) and build again.' }
		],
		fixtures: {
			good: ['bash "$COURSE/practice/m01-users.sh"', 'cp "$COURSE/practice/solutions/1.4/Dockerfile" users/Dockerfile'],
			bad: ['bash "$COURSE/practice/m01-users.sh"']
		}
	},
	'1.5': {
		title: 'Lesson 1.5 · Programming languages and their runtimes',
		dir: 'runtime',
		steps: {
			files: ['python-version.txt', 'imports.txt'],
			runs: [{ id: 'version', image: BASE, cmd: ['python', '--version'] }]
		},
		checks: [
			{ name: 'python-version.txt holds the version the image reports', test: (f) => { const t = text(f, 'python-version.txt').trim(); return !!t && t === (f.runs.version?.out || '').trim(); }, hint: `Step 2: run docker run --rm ${BASE} python --version > python-version.txt in the runtime folder.` },
			{ name: 'imports.txt lists the modules the code imports', test: (f) => { const t = text(f, 'imports.txt'); return /^import sqlite3$/m.test(t) && /^from http\.server import/m.test(t) && /^import hashlib$/m.test(t); }, hint: 'Step 4: grep both files, app/server.py and tools/build_index.py, for lines that start with import or from.' },
			{ name: 'imports.txt has each line once', test: (f) => { const l = text(f, 'imports.txt').trim().split('\n').filter(Boolean); return l.length > 0 && new Set(l).size === l.length; }, hint: 'Step 4: pipe the grep through sort -u, which sorts and drops repeated lines.' }
		],
		fixtures: {
			good: ['bash "$COURSE/practice/m01-runtime.sh"', `cd runtime && docker run --rm --label course=docker ${BASE} python --version > python-version.txt && grep -h -E "^(import|from)" app/server.py tools/build_index.py | sort -u > imports.txt`],
			bad: ['bash "$COURSE/practice/m01-runtime.sh"', 'cd runtime && echo "Python 3" > python-version.txt && grep -h -E "^(import|from)" app/server.py tools/build_index.py > imports.txt']
		}
	},
	'1.6': {
		title: 'Lesson 1.6 · What a service needs to run',
		dir: 'profile',
		steps: { files: ['profile.md'] },
		checks: [
			{ name: 'Every line of profile.md is filled in', test: (f) => { const p = profile(text(f, 'profile.md')); return PROFILE_LABELS.every((l) => p[l]); }, hint: 'Step 7: write an answer after every colon; "none" is an answer.' },
			{ name: 'Runtime names Python', test: (f) => /python/i.test(profile(text(f, 'profile.md')).runtime || ''), hint: 'Step 2: the Dockerfile FROM line and the CMD say which runtime runs the code.' },
			{ name: 'Port is the one the service listens on', test: (f) => /\b8080\b/.test(profile(text(f, 'profile.md')).port || ''), hint: 'Step 4: the first log line says which port the service listens on inside the container.' },
			{ name: 'Settings names both environment variables', test: (f) => { const s = profile(text(f, 'profile.md')).settings || ''; return /\bPORT\b/.test(s) && /\bDATA_DIR\b/.test(s); }, hint: 'Step 2: grep -n "environ" app/server.py shows every setting the code reads.' },
			{ name: 'Writes names the data folder', test: (f) => /\/data\b/.test(profile(text(f, 'profile.md')).writes || ''), hint: 'Step 5: docker diff shows the folder and file the service created while it ran.' },
			{ name: 'Health check names the endpoint', test: (f) => /\/health\b/.test(profile(text(f, 'profile.md'))['health check'] || ''), hint: 'Step 3: the path you asked with curl to see whether the service is up.' }
		],
		fixtures: {
			good: ['bash "$COURSE/practice/m01-profile.sh"', 'cp "$COURSE/practice/solutions/1.6/profile.md" profile/profile.md'],
			bad: ['bash "$COURSE/practice/m01-profile.sh"']
		}
	}
};

const M = 'modules/m01-linux-and-app-basics-for-containers/';

export const browser = {
	[M + '1-1-shell-commands-you-will-use-daily']: [
		{
			after: 'A shell inside a container',
			k: 'input',
			title: 'Check: open a throwaway shell',
			prompt: `Write one docker command that opens an interactive bash shell in ${BASE} and removes the container when you exit.`,
			validator: 'dockerCommand',
			args: { want: ['run'], has: ['--rm', '-i', '-t'], run: { image: 'python' } },
			placeholder: `docker run ${BASE} bash`,
			sample: `docker run --rm -it ${BASE} bash`,
			wrong: `docker run -it ${BASE} bash`
		}
	],
	[M + '1-2-shell-scripts-for-entrypoints']: [
		{
			after: 'A good entrypoint script for',
			k: 'input',
			title: 'Check: fix the entrypoint script',
			prompt: 'Make this script stop at the first error and hand PID 1 to the command it was given.',
			validator: 'shellScript',
			args: { exec: true, strict: true, shebang: '/bin/sh' },
			prefill: true,
			placeholder: '#!/bin/sh\n# Runs before the service: prepares the data folder, then starts the command it was given.\nDATA_DIR="${DATA_DIR:-/data}"\nmkdir -p "$DATA_DIR"\necho "entrypoint: data in $DATA_DIR"\n"$@"',
			sample: '#!/bin/sh\nset -eu\nDATA_DIR="${DATA_DIR:-/data}"\nmkdir -p "$DATA_DIR"\necho "entrypoint: data in $DATA_DIR"\nexec "$@"',
			wrong: '#!/bin/sh\nset -eu\nDATA_DIR="${DATA_DIR:-/data}"\nmkdir -p "$DATA_DIR"\nexec $@'
		}
	],
	[M + '1-3-package-managers-apt-apk-and-dnf']: [
		{
			after: 'Which one an image uses depends on',
			k: 'input',
			title: 'Check: which package manager?',
			prompt: 'Write the package manager each base image uses, one per line as image: manager (apt, apk or dnf).',
			validator: 'classify',
			args: { answers: { 'python:3.15-slim-trixie': 'apt', 'ubuntu:24.04': 'apt', 'alpine:3.22': 'apk', 'fedora:45': 'dnf', 'debian:trixie-slim': 'apt' }, categories: ['apt', 'apk', 'dnf'] },
			prefill: true,
			placeholder: 'python:3.15-slim-trixie:\nubuntu:24.04:\nalpine:3.22:\nfedora:45:\ndebian:trixie-slim:',
			sample: 'python:3.15-slim-trixie: apt\nubuntu:24.04: apt\nalpine:3.22: apk\nfedora:45: dnf\ndebian:trixie-slim: apt',
			wrong: 'python:3.15-slim-trixie: dnf\nubuntu:24.04: apt\nalpine:3.22: apt\nfedora:45: dnf\ndebian:trixie-slim: apt'
		}
	],
	[M + '1-4-users-groups-and-file-permissions']: [
		{
			after: 'The fix is to make a real user',
			k: 'input',
			title: 'Check: run as a non-root user',
			prompt: 'Change this Dockerfile so the service runs as a user that is not root.',
			validator: 'dockerfile',
			args: ONLY_USER,
			prefill: true,
			placeholder: 'FROM python:3.15-slim-trixie\nWORKDIR /srv\nCOPY tools/ tools/\nCOPY seed/ seed/\nRUN python tools/build_index.py\nCOPY app/ app/\nEXPOSE 8080\nCMD ["python", "app/server.py"]',
			sample: 'FROM python:3.15-slim-trixie\nWORKDIR /srv\nCOPY tools/ tools/\nCOPY seed/ seed/\nRUN python tools/build_index.py\nCOPY app/ app/\nRUN groupadd --gid 10001 app \\\n && useradd --uid 10001 --gid app --no-create-home app \\\n && mkdir /data && chown app:app /data\nUSER 10001\nEXPOSE 8080\nCMD ["python", "app/server.py"]',
			wrong: 'FROM python:3.15-slim-trixie\nWORKDIR /srv\nCOPY app/ app/\nRUN useradd --uid 10001 app\nUSER 10001\nRUN mkdir /data\nUSER root\nEXPOSE 8080\nCMD ["python", "app/server.py"]'
		}
	],
	[M + '1-5-programming-languages-and-their-runtimes']: [
		{
			after: 'Languages fall into a few families',
			k: 'input',
			title: 'Check: what ships with the code?',
			prompt: 'For a typical service in each language, write what the image must hold to run it: runtime (an interpreter or virtual machine plus the code) or binary (one compiled program).',
			validator: 'classify',
			args: { answers: { Python: 'runtime', 'Node.js': 'runtime', Java: 'runtime', Ruby: 'runtime', PHP: 'runtime', Go: 'binary', Rust: 'binary' }, categories: ['runtime', 'binary'] },
			prefill: true,
			placeholder: 'Python:\nNode.js:\nJava:\nRuby:\nPHP:\nGo:\nRust:',
			sample: 'Python: runtime\nNode.js: runtime\nJava: runtime\nRuby: runtime\nPHP: runtime\nGo: binary\nRust: binary',
			wrong: 'Python: runtime\nNode.js: runtime\nJava: binary\nRuby: runtime\nPHP: runtime\nGo: runtime\nRust: binary'
		}
	],
	[M + '1-6-what-a-service-needs-to-run']: [
		{
			after: 'Six questions describe almost any service',
			k: 'input',
			title: 'Check: sort what notes-api needs',
			prompt: 'Sort each fact about notes-api into one of: runtime, port, setting, reads, writes. One per line, as fact: category.',
			validator: 'classify',
			args: { answers: { 'Python 3': 'runtime', '8080': 'port', PORT: 'setting', DATA_DIR: 'setting', 'index/search.json': 'reads', '/data/notes.db': 'writes' }, categories: ['runtime', 'port', 'setting', 'reads', 'writes'] },
			prefill: true,
			placeholder: 'Python 3:\n8080:\nPORT:\nDATA_DIR:\nindex/search.json:\n/data/notes.db:',
			sample: 'Python 3: runtime\n8080: port\nPORT: setting\nDATA_DIR: setting\nindex/search.json: reads\n/data/notes.db: writes',
			wrong: 'Python 3: runtime\n8080: setting\nPORT: port\nDATA_DIR: writes\nindex/search.json: reads\n/data/notes.db: writes'
		}
	]
};
