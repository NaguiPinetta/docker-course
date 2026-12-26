// Module 6 · Building images. Each lesson works in its own folder under ~/docker-practice/ (made by
// practice/m06-*.sh). Good fixtures run the Try it for real from practice/solutions/6.N/ (containers named
// dk-m06-test-*, which the scripts remove again); bad fixtures are the starting state or a typical mistake.

const NOT_PIN = ['user', 'secrets', 'apt', 'add', 'cmdForm', 'healthcheck', 'cacheOrder', 'workdir'];
const file = (f, p) => f.files?.[p] || '';
const first = (s) => (s || '').trim().split('\n')[0]?.trim() || '';
const labels = (f) => f.image?.Config?.Labels || {};
const lsHas = (f, id, name) => (f.runs?.[id]?.out || '').split('\n').some((l) => l.trim() === name);

const ORDER = { run: 'build_index', after: 'app/' };
const ONLY_ORDER = { skip: ['pin', 'user', 'secrets', 'apt', 'add', 'cmdForm', 'healthcheck', 'cacheOrder', 'workdir'], order: ORDER };

export const local = {
	'6.4': {
		title: 'Lesson 6.4 · Efficient layer caching',
		dir: 'caching', // folder under ~/docker-practice/
		steps: { build: true, rebuild: 'app/server.py', run: { port: 8080, path: '/health' } },
		checks: [
			{ name: 'The image builds', test: (f) => f.build?.ok === true, hint: 'Run docker build -t dockercourse/notes-api:caching . in the folder and fix the first error it prints.' },
			{ name: 'The index is built before the code is copied', test: (f, ctx) => ctx.lint.dockerfile(f.dockerfile, ONLY_ORDER).ok, hint: 'Step 4: copy tools/ and seed/, run build_index.py, and only then COPY app/ app/.' },
			{ name: 'A code change reuses the cached index layer', test: (f, ctx) => ctx.facts.cached(f.rebuild, /build_index/), hint: 'The checker changed app/server.py in a copy and rebuilt; the build_index step ran again. Nothing before that RUN may copy app/ (or the whole folder with COPY . .).' },
			{ name: 'The service answers on /health', test: (f) => f.run?.http?.status === 200, hint: 'Keep EXPOSE 8080 and CMD ["python", "app/server.py"], and make sure COPY app/ app/ is still there.' }
		],
		fixtures: {
			// shell commands run with the temp practice root as the working folder; $COURSE is the course repo
			good: ['bash "$COURSE/practice/m06-caching.sh"', 'cp "$COURSE/practice/solutions/6.4/Dockerfile" caching/Dockerfile'],
			bad: ['bash "$COURSE/practice/m06-caching.sh"']
		}
	},
	'6.1': {
		title: 'Lesson 6.1 · Your first Dockerfile',
		dir: 'first',
		steps: { build: true, run: { port: 8080, path: '/health' } },
		checks: [
			{ name: 'The image builds', test: (f) => f.build?.ok === true, hint: 'Step 3: run docker build --label course=docker -t dockercourse/notes-api:first . and fix the first error it prints.' },
			{ name: 'The base image has a version tag', test: (f, ctx) => ctx.lint.dockerfile(f.dockerfile, { skip: NOT_PIN }).ok, hint: 'Keep FROM python:3.15-slim-trixie as the first line, with its tag.' },
			{ name: 'The search index is built into the image', test: (f) => (f.build?.steps || []).some((s) => /build_index/.test(s.text)), hint: 'Step 3: add RUN python tools/build_index.py after COPY . . so the index is made when the image is built.' },
			{ name: 'The image records port 8080', test: (f, ctx) => ctx.facts.exposed(f).includes('8080/tcp'), hint: 'Step 3: add EXPOSE 8080.' },
			{ name: 'The image starts the service by default', test: (f) => [...(f.image?.Config?.Entrypoint || []), ...(f.image?.Config?.Cmd || [])].join(' ').includes('app/server.py'), hint: 'Step 3: end the Dockerfile with CMD ["python", "app/server.py"].' },
			{ name: 'The service answers on /health', test: (f) => f.run?.http?.status === 200, hint: 'The checker started your image and asked for /health. Check that WORKDIR /srv and COPY . . come before the CMD, then read docker logs for the error.' }
		],
		fixtures: {
			good: ['bash "$COURSE/practice/m06-first.sh"', 'cp "$COURSE/practice/solutions/6.1/Dockerfile" first/Dockerfile'],
			// only the FROM line: it builds, but there is no service in the image
			bad: ['bash "$COURSE/practice/m06-first.sh"']
		}
	},
	'6.2': {
		title: 'Lesson 6.2 · The Dockerfile instructions',
		dir: 'instructions',
		steps: { build: true, run: { port: 8080, path: '/health' } },
		checks: [
			{ name: 'The image builds', test: (f) => f.build?.ok === true, hint: 'Step 3: run docker build --label course=docker -t dockercourse/notes-api:instructions . and fix the first error it prints.' },
			{ name: 'The service runs as a user that is not root', test: (f, ctx) => !ctx.facts.isRoot(f), hint: 'Step 3: create the user in a RUN (groupadd, useradd), then add USER 10001 before EXPOSE.' },
			{ name: 'ENV sets PORT=8080 and DATA_DIR=/data', test: (f, ctx) => ctx.facts.env(f).PORT === '8080' && ctx.facts.env(f).DATA_DIR === '/data', hint: 'Step 3: add ENV PORT=8080 DATA_DIR=/data.' },
			{ name: 'LABEL records the title and the source', test: (f) => !!labels(f)['org.opencontainers.image.title'] && !!labels(f)['org.opencontainers.image.source'], hint: 'Step 3: add LABEL org.opencontainers.image.title="notes-api" and org.opencontainers.image.source="..." (any example address).' },
			{ name: 'The version label comes from ARG APP_VERSION and defaults to dev', test: (f) => labels(f)['org.opencontainers.image.version'] === 'dev', hint: 'Step 3: ARG APP_VERSION=dev, then LABEL org.opencontainers.image.version="$APP_VERSION".' },
			{ name: 'The service answers on /health as that user', test: (f) => f.run?.http?.status === 200, hint: 'The checker started your image and asked for /health. The user must own /data: chown app:app /data in the same RUN that creates it.' }
		],
		fixtures: {
			good: ['bash "$COURSE/practice/m06-instructions.sh"', 'cp "$COURSE/practice/solutions/6.2/Dockerfile" instructions/Dockerfile'],
			bad: ['bash "$COURSE/practice/m06-instructions.sh"']
		}
	},
	'6.3': {
		title: 'Lesson 6.3 · Build context and .dockerignore',
		dir: 'context',
		steps: { files: ['.dockerignore'], build: true, run: { port: 8080, path: '/health' }, runs: [{ id: 'ls', cmd: ['ls', '-A', '/srv'] }] },
		checks: [
			{ name: 'The image builds', test: (f) => f.build?.ok === true, hint: 'Run docker build --label course=docker -t dockercourse/notes-api:context . and fix the first error. If it cannot find seed/ or tools/, your .dockerignore ignores something the build needs.' },
			{ name: '.dockerignore leaves out .env, .git and scratch/, and keeps what the build needs', test: (f, ctx) => ctx.lint.dockerignore(file(f, '.dockerignore'), { ignore: ['.env', '.git', 'scratch/dump.bin'], keep: ['app/server.py', 'tools/build_index.py', 'seed/notes.json'] }).ok, hint: 'Step 4: create .dockerignore in this folder with the lines .git, .env, .env.* and scratch/.' },
			{ name: 'The .env file is not in the image', test: (f) => f.runs?.ls?.code === 0 && !lsHas(f, 'ls', '.env'), hint: 'Step 4: add .env to .dockerignore, then build again (step 4) so the image is made without it.' },
			{ name: 'The 20 MB scratch folder is not in the image', test: (f) => f.runs?.ls?.code === 0 && !lsHas(f, 'ls', 'scratch'), hint: 'Step 4: add scratch/ to .dockerignore, then build again.' },
			{ name: 'The .git folder is not in the image', test: (f) => f.runs?.ls?.code === 0 && !lsHas(f, 'ls', '.git'), hint: 'Step 4: add .git to .dockerignore, then build again.' },
			{ name: 'The service answers on /health', test: (f) => f.run?.http?.status === 200, hint: 'The checker started your image and asked for /health. Make sure .dockerignore does not list app/, tools/ or seed/.' }
		],
		fixtures: {
			good: ['bash "$COURSE/practice/m06-context.sh"', 'cp "$COURSE/practice/solutions/6.3/.dockerignore" context/.dockerignore'],
			// a .dockerignore that only hides the git folder: the secret and the big file still go in
			bad: ['bash "$COURSE/practice/m06-context.sh"', 'printf ".git\\n" > context/.dockerignore']
		}
	},
	'6.5': {
		title: 'Lesson 6.5 · Multi-stage builds',
		dir: 'stages',
		steps: { build: true, rebuild: 'app/server.py', run: { port: 8080, path: '/health' }, runs: [{ id: 'ls', cmd: ['ls', '-A', '/srv'] }] },
		checks: [
			{ name: 'The image builds', test: (f) => f.build?.ok === true, hint: 'Run docker build --label course=docker -t dockercourse/notes-api:stages . and fix the first error it prints.' },
			{ name: 'The Dockerfile has two stages', test: (f, ctx) => ctx.lint.parseDockerfile(f.dockerfile).filter((i) => i.cmd === 'FROM').length >= 2, hint: 'Step 2: start the build step with FROM python:3.15-slim-trixie AS build, then add a second FROM for the image that runs.' },
			{ name: 'The last stage copies the index from the build stage', test: (f, ctx) => ctx.lint.parseDockerfile(f.dockerfile).some((i) => i.cmd === 'COPY' && /--from=/.test(i.args)), hint: 'Step 2: in the second stage, COPY --from=build /srv/index/ index/.' },
			{ name: 'The index is in the final image', test: (f) => lsHas(f, 'ls', 'index'), hint: 'The final stage must copy index/ from the build stage: COPY --from=build /srv/index/ index/.' },
			{ name: 'The builder and its seed data are not in the final image', test: (f) => f.runs?.ls?.code === 0 && !lsHas(f, 'ls', 'tools') && !lsHas(f, 'ls', 'seed'), hint: 'Step 2: the second stage must not COPY tools/ or seed/ (and must not start FROM the build stage).' },
			{ name: 'A code change reuses the cached index step', test: (f, ctx) => ctx.facts.cached(f.rebuild, /build_index/), hint: 'The checker changed app/server.py and rebuilt; the build_index step ran again. Copy app/ in the final stage only, after the COPY --from line.' },
			{ name: 'The service answers on /health', test: (f) => f.run?.http?.status === 200, hint: 'Keep EXPOSE 8080 and CMD ["python", "app/server.py"] in the last stage, and copy app/ into it.' }
		],
		fixtures: {
			good: ['bash "$COURSE/practice/m06-stages.sh"', 'cp "$COURSE/practice/solutions/6.5/Dockerfile" stages/Dockerfile'],
			bad: ['bash "$COURSE/practice/m06-stages.sh"']
		}
	},
	'6.6': {
		title: 'Lesson 6.6 · ENTRYPOINT, CMD and signals',
		dir: 'signals',
		steps: { files: ['exit.txt'], build: true, run: { port: 8080, path: '/health' }, runs: [{ id: 'override', cmd: ['-c', 'print(6 * 7)'] }] },
		checks: [
			{ name: 'The image builds', test: (f) => f.build?.ok === true, hint: 'Run docker build --label course=docker -t dockercourse/notes-api:signals . and fix the first error it prints.' },
			{ name: 'The start command is in the exec form (no /bin/sh -c)', test: (f) => { const c = f.image?.Config; const w = [...(c?.Entrypoint || []), ...(c?.Cmd || [])]; return w.length > 0 && !/sh$/.test(w[0] || ''); }, hint: 'Step 4: replace the plain-text CMD with the list form: ENTRYPOINT ["python"] and CMD ["app/server.py"].' },
			{ name: 'ENTRYPOINT is python and CMD holds its default arguments', test: (f) => f.image?.Config?.Entrypoint?.[0] === 'python' && f.image?.Config?.Cmd?.[0] === 'app/server.py', hint: 'Step 4: ENTRYPOINT ["python"] on one line and CMD ["app/server.py"] on the next.' },
			{ name: 'Arguments after the image name replace CMD (python -c prints 42)', test: (f) => (f.runs?.override?.out || '').trim() === '42', hint: 'Step 6: docker run --rm dockercourse/notes-api:signals -c "print(6 * 7)" should print 42; that needs ENTRYPOINT ["python"].' },
			{ name: 'exit.txt: docker stop ended the service with exit code 0', test: (f) => first(file(f, 'exit.txt')) === '0', hint: 'Step 5: after the exec-form build, stop the container and save docker inspect --format \'{{.State.ExitCode}}\' to exit.txt. 137 means it was killed.' },
			{ name: 'The service answers on /health', test: (f) => f.run?.http?.status === 200, hint: 'Keep COPY app/ app/ and EXPOSE 8080 in the Dockerfile, and read docker logs for the error.' }
		],
		fixtures: {
			good: ['bash "$COURSE/practice/m06-signals.sh"', 'cp "$COURSE/practice/solutions/6.6/Dockerfile" signals/Dockerfile', 'bash "$COURSE/practice/solutions/6.6/try.sh"'],
			// still the shell form: the container was killed, exit code 137
			bad: ['bash "$COURSE/practice/m06-signals.sh"', 'printf "137\\n" > signals/exit.txt']
		}
	},
	'6.7': {
		title: 'Lesson 6.7 · Health checks',
		dir: 'health',
		steps: { files: ['unhealthy.txt'], build: true, run: { port: 8080, path: '/health', healthy: true, wait: 40 } },
		checks: [
			{ name: 'The image builds', test: (f) => f.build?.ok === true, hint: 'Run docker build --label course=docker -t dockercourse/notes-api:health . and fix the first error it prints.' },
			{ name: 'The image has a HEALTHCHECK', test: (f, ctx) => !!ctx.facts.healthcheck(f), hint: 'Step 2: add HEALTHCHECK ... CMD [...] between EXPOSE and CMD.' },
			{ name: 'The check uses the list form and not curl', test: (f, ctx) => { const t = ctx.facts.healthcheck(f); return !!t && t[0] === 'CMD' && !/\bcurl\b/.test(t.join(' ')); }, hint: 'Step 2: the slim image has no curl. Use CMD ["python", "-c", "import urllib.request; urllib.request.urlopen(\'http://127.0.0.1:8080/health\', timeout=2)"].' },
			{ name: 'The check runs at least every 10 seconds', test: (f) => { const i = f.image?.Config?.Healthcheck?.Interval || 0; return i > 0 && i <= 10e9; }, hint: 'Step 2: add --interval=5s after HEALTHCHECK. The default, 30 seconds, makes the lesson slow.' },
			{ name: 'Docker reports the container healthy', test: (f) => f.run?.health === 'healthy', hint: 'The checker waited 40 seconds. Run the container yourself (step 3) and read docker inspect --format \'{{json .State.Health}}\' for the output of the failing check.' },
			{ name: 'unhealthy.txt: the read-only container was reported unhealthy', test: (f) => first(file(f, 'unhealthy.txt')) === 'unhealthy', hint: 'Step 5: start the --read-only container, wait about 20 seconds, then save docker inspect --format \'{{.State.Health.Status}}\' dk-m06-unhealthy to unhealthy.txt.' }
		],
		fixtures: {
			good: ['bash "$COURSE/practice/m06-health.sh"', 'cp "$COURSE/practice/solutions/6.7/Dockerfile" health/Dockerfile', 'bash "$COURSE/practice/solutions/6.7/try.sh"'],
			// no HEALTHCHECK yet, and a status written by hand
			bad: ['bash "$COURSE/practice/m06-health.sh"', 'printf "healthy\\n" > health/unhealthy.txt']
		}
	}
};

export const browser = {
	'modules/m06-building-images/6-4-efficient-layer-caching': [
		{
			after: 'Order the Dockerfile from what changes least to what changes most',
			k: 'input',
			title: 'Check: reorder the Dockerfile',
			prompt: 'Rewrite this Dockerfile so that a change in app/ never reruns the index step.',
			validator: 'dockerfile',
			args: ONLY_ORDER,
			prefill: true,
			placeholder: 'FROM python:3.15-slim-trixie\nWORKDIR /srv\nCOPY . .\nRUN python tools/build_index.py\nEXPOSE 8080\nCMD ["python", "app/server.py"]',
			sample: 'FROM python:3.15-slim-trixie\nWORKDIR /srv\nCOPY tools/ tools/\nCOPY seed/ seed/\nRUN python tools/build_index.py\nCOPY app/ app/\nEXPOSE 8080\nCMD ["python", "app/server.py"]',
			wrong: 'FROM python:3.15-slim-trixie\nWORKDIR /srv\nCOPY . .\nRUN python tools/build_index.py\nEXPOSE 8080\nCMD ["python", "app/server.py"]'
		}
	],
	'modules/m06-building-images/6-1-your-first-dockerfile': [
		{
			after: 'Build time and run time are different moments',
			k: 'input',
			title: 'Check: write the Dockerfile',
			prompt: 'Write the whole Dockerfile for notes-api: start from python:3.15-slim-trixie, work in /srv, copy the folder in, run python tools/build_index.py, record port 8080, and start python app/server.py.',
			validator: 'dockerfile',
			args: { skip: NOT_PIN, expose: 8080, from: 'python:3.15-slim-trixie', require: [{ cmd: 'CMD', has: 'app/server.py', msg: 'No CMD that starts python app/server.py: RUN runs at build time, CMD is what runs when the container starts.' }, { cmd: 'RUN', has: 'build_index', msg: 'No RUN python tools/build_index.py: the index must be built while the image is built.' }] },
			prefill: true,
			placeholder: 'FROM python:3.15-slim-trixie',
			sample: 'FROM python:3.15-slim-trixie\nWORKDIR /srv\nCOPY . .\nRUN python tools/build_index.py\nEXPOSE 8080\nCMD ["python", "app/server.py"]',
			wrong: 'FROM python\nWORKDIR /srv\nCOPY . .\nRUN python tools/build_index.py\nCMD ["python", "app/server.py"]',
			wrongs: [
				'FROM python:3.15-slim-trixie\nWORKDIR /srv\nCOPY . .\nRUN python tools/build_index.py\nEXPOSE 8080\nRUN python app/server.py',
				'FROM python:3.15-slim-trixie\nWORKDIR /srv\nCOPY . .\nEXPOSE 8080\nCMD ["python", "app/server.py"]'
			]
		}
	],
	'modules/m06-building-images/6-2-the-dockerfile-instructions': [
		{
			after: 'The backslash continues the line',
			k: 'input',
			title: 'Check: fix the Dockerfile',
			prompt: 'Fix this Dockerfile: pin the base image, take the secret out of ENV, use COPY instead of ADD, add a non-root user (created in a RUN, then USER 10001), EXPOSE the port, and use the list form for CMD.',
			validator: 'dockerfile',
			args: { skip: ['healthcheck', 'cacheOrder'], expose: 8080 },
			prefill: true,
			placeholder: 'FROM python\nENV API_TOKEN=abc123\nADD . /srv\nWORKDIR /srv\nRUN python tools/build_index.py\nCMD python app/server.py',
			sample: 'FROM python:3.15-slim-trixie\nENV PORT=8080 DATA_DIR=/data\nWORKDIR /srv\nRUN groupadd --gid 10001 app && useradd --uid 10001 --gid app --no-create-home app && mkdir /data && chown app:app /data\nCOPY . .\nRUN python tools/build_index.py\nUSER 10001\nEXPOSE 8080\nCMD ["python", "app/server.py"]',
			wrong: 'FROM python:3.15-slim-trixie\nENV API_TOKEN=abc123\nWORKDIR /srv\nCOPY . .\nRUN python tools/build_index.py\nEXPOSE 8080\nCMD ["python", "app/server.py"]'
		}
	],
	'modules/m06-building-images/6-3-build-context-and-dockerignore': [
		{
			after: 'Two things to know',
			k: 'input',
			title: 'Check: write the .dockerignore',
			prompt: 'Write a .dockerignore that leaves out .git, .env, the scratch/ folder and every .pyc file in any folder (for example app/x.pyc), and keeps app/, tools/ and seed/.',
			validator: 'dockerignore',
			args: { ignore: ['.env', '.git', 'scratch/dump.bin', 'app/x.pyc'], keep: ['app/server.py', 'tools/build_index.py', 'seed/notes.json'] },
			prefill: true,
			placeholder: '# one pattern per line',
			sample: '.git\n.env\nscratch/\n**/*.pyc',
			wrong: '.git\n.env\nscratch/\n*.pyc'
		}
	],
	'modules/m06-building-images/6-5-multi-stage-builds': [
		{
			after: 'builds up to the end of the stage called',
			k: 'input',
			title: 'Check: build one stage',
			prompt: 'Write the command that builds only the stage named build of the Dockerfile in this folder, as the image dockercourse/notes-api:stages-build, with the label course=docker.',
			validator: 'dockerCommand',
			args: { want: ['build'], has: ['--target', '-t', '--label'], values: { '--target': 'build', '-t|--tag': 'dockercourse/notes-api:stages-build' } },
			placeholder: 'docker build .',
			sample: 'docker build --label course=docker --target build -t dockercourse/notes-api:stages-build .',
			wrong: 'docker build --label course=docker -t dockercourse/notes-api:stages-build .'
		}
	],
	'modules/m06-building-images/6-6-entrypoint-cmd-and-signals': [
		{
			after: 'Two other ways round it exist',
			k: 'input',
			title: 'Check: run another program from the image',
			prompt: 'The image dockercourse/notes-api:signals has ENTRYPOINT ["python"]. Write a docker run command that removes the container afterwards and runs the program id with the argument -u instead, by replacing the entrypoint.',
			validator: 'dockerCommand',
			args: { want: ['run'], has: ['--rm', '--entrypoint'], values: { '--entrypoint': 'id' }, run: { image: 'dockercourse/notes-api' } },
			placeholder: 'docker run --rm dockercourse/notes-api:signals',
			sample: 'docker run --rm --entrypoint id dockercourse/notes-api:signals -u',
			wrong: 'docker run --rm dockercourse/notes-api:signals id -u'
		}
	],
	'modules/m06-building-images/6-7-health-checks': [
		{
			after: 'Keep the check honest',
			k: 'input',
			title: 'Check: a health check without curl',
			prompt: 'This HEALTHCHECK uses curl, which the slim Python image does not have. Replace it with a check in the list form that uses Python, runs every 5 seconds and allows a 5 second start period.',
			validator: 'dockerfile',
			args: { skip: ['user', 'secrets', 'apt', 'add', 'cmdForm', 'cacheOrder', 'workdir'], noCurl: true, healthcheck: { maxInterval: 10, flags: ['interval', 'start-period'], exec: true, forbid: ['curl', 'wget'] } },
			prefill: true,
			placeholder: 'FROM python:3.15-slim-trixie\nWORKDIR /srv\nCOPY . .\nEXPOSE 8080\nHEALTHCHECK --interval=30s CMD curl -f http://127.0.0.1:8080/health || exit 1\nCMD ["python", "app/server.py"]',
			sample: 'FROM python:3.15-slim-trixie\nWORKDIR /srv\nCOPY . .\nEXPOSE 8080\nHEALTHCHECK --interval=5s --timeout=3s --start-period=5s --retries=3 \\\n  CMD ["python", "-c", "import urllib.request; urllib.request.urlopen(\'http://127.0.0.1:8080/health\', timeout=2)"]\nCMD ["python", "app/server.py"]',
			wrong: 'FROM python:3.15-slim-trixie\nWORKDIR /srv\nCOPY . .\nEXPOSE 8080\nHEALTHCHECK --interval=5s CMD curl -f http://127.0.0.1:8080/health || exit 1\nCMD ["python", "app/server.py"]',
			wrongs: [
				// the interval was left at 30 seconds
				'FROM python:3.15-slim-trixie\nWORKDIR /srv\nCOPY . .\nEXPOSE 8080\nHEALTHCHECK --interval=30s --start-period=5s CMD ["python", "-c", "import urllib.request; urllib.request.urlopen(\'http://127.0.0.1:8080/health\', timeout=2)"]\nCMD ["python", "app/server.py"]',
				// shell form
				'FROM python:3.15-slim-trixie\nWORKDIR /srv\nCOPY . .\nEXPOSE 8080\nHEALTHCHECK --interval=5s --start-period=5s CMD python -c "import urllib.request; urllib.request.urlopen(\'http://127.0.0.1:8080/health\', timeout=2)"\nCMD ["python", "app/server.py"]',
				// wget is not in the slim image either
				'FROM python:3.15-slim-trixie\nWORKDIR /srv\nCOPY . .\nEXPOSE 8080\nHEALTHCHECK --interval=5s --start-period=5s CMD ["wget", "-q", "-O", "-", "http://127.0.0.1:8080/health"]\nCMD ["python", "app/server.py"]'
			]
		}
	]
};
