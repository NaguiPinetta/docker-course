// Module 7 · Image size and security. Lessons 7.1 to 7.4 build the learner's folder under ~/docker-practice/
// (size, nonroot, secrets, pinning) and ask the image questions; 7.5 and 7.6 read files the learner saved from a
// scanner (Trivy) and from BuildKit (SBOM and provenance), so no check needs the network or a scanner.
// Good fixtures copy the lesson's solution (practice/solutions/7.N/); bad fixtures are the starting state or a
// typical mistake. The secrets exercise uses a fake value made up by practice/m07-secrets.sh at run time.

const SETUP = (name) => `bash "$COURSE/practice/m07-${name}.sh"`;
const SOL = (n) => `$COURSE/practice/solutions/${n}`;
const file = (f, p) => f.files?.[p] || '';
const first = (s) => (s || '').trim().split('\n')[0]?.trim() || '';
const json = (s) => { try { return JSON.parse(s); } catch { return null; } };
const out = (f, id) => (f.runs?.[id]?.out || '').trim();
const ALL_RULES = ['pin', 'user', 'secrets', 'apt', 'add', 'cmdForm', 'healthcheck', 'cacheOrder', 'workdir'];
const only = (rule) => ({ skip: ALL_RULES.filter((r) => r !== rule) });
const baseSizeMB = (f) => (json(f.probe?.base?.out || '')?.[0]?.Size ?? 0) / 1e6;

// ---- 7.4: pinned requirements
const REQ_LINE = /^[A-Za-z0-9][A-Za-z0-9._-]*(\[[\w,-]+\])?==[0-9][\w.!+*-]*(\s*;[^#]*)?(\s+--hash=sha256:[0-9a-f]+)*\s*(#.*)?$/;
const reqLines = (text) => (text || '').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));

// ---- 7.5: a Trivy JSON report
const vulns = (report) => (report?.Results || []).flatMap((r) => r.Vulnerabilities || []);
const high = (report) => vulns(report).filter((v) => v.Severity === 'HIGH' || v.Severity === 'CRITICAL');
const fixable = (report) => high(report).filter((v) => v.FixedVersion);
const num = (text, key) => { const m = (text || '').match(new RegExp('^' + key + ':\\s*(\\d+)\\s*$', 'm')); return m ? +m[1] : null; };
// .trivyignore entries: each ID with the comment line directly above it
function ignoreEntries(text) {
	const lines = (text || '').split('\n').map((l) => l.trim());
	return lines.map((l, i) => ({ l, prev: lines[i - 1] || '' })).filter((x) => x.l && !x.l.startsWith('#')).map((x) => ({ id: x.l.split(/\s+/)[0], comment: x.prev.startsWith('#') ? x.prev.replace(/^#\s*/, '') : '' }));
}

// ---- 7.6: SBOM and provenance files made by BuildKit and Trivy
const spdx = (f) => json(file(f, 'sbom.spdx.json'))?.predicate;
const prov = (f) => json(file(f, 'provenance.json'));
const baseDigest = (f) => (prov(f)?.predicate?.buildDefinition?.resolvedDependencies || []).find((d) => /pkg:docker\/python@/.test(d.uri || ''))?.digest?.sha256 || '';

export const local = {
	'7.1': {
		title: 'Lesson 7.1 · Choosing a small, maintained base image',
		dir: 'size',
		steps: { build: true, probe: [{ id: 'base', args: ['image', 'inspect', 'python:3.15-slim-trixie'] }], run: { port: 8080, path: '/health' } },
		checks: [
			{ name: 'The image builds', test: (f) => f.build?.ok === true, hint: 'Run docker build --label course=docker -t dockercourse/notes-api:size . in ~/docker-practice/size and fix the first error.' },
			{ name: 'The base image has a version tag (not latest)', test: (f, ctx) => ctx.lint.dockerfile(f.dockerfile, only('pin')).ok, hint: 'Keep FROM python:3.15-slim-trixie (or another version tag). A tag-less or :latest base moves under you.' },
			{ name: 'The download is not left behind in a lower layer', test: (f, ctx) => f.build?.ok && ctx.facts.sizeMB(f) < baseSizeMB(f) + 15, hint: 'Step 4: join the three RUN lines into one RUN with &&, so the file is created, used and deleted in the same layer.' },
			{ name: 'The service answers on /health', test: (f) => f.run?.http?.status === 200, hint: 'Keep EXPOSE 8080, CMD ["python", "app/server.py"] and COPY app/ app/.' }
		],
		fixtures: {
			good: [SETUP('size'), `cp "${SOL('7.1')}/Dockerfile" size/Dockerfile`],
			bad: [SETUP('size')]
		}
	},
	'7.2': {
		title: 'Lesson 7.2 · Running as a non-root user',
		dir: 'nonroot',
		steps: {
			build: true,
			run: { port: 8080, path: '/health' },
			runs: [
				{ id: 'uid', cmd: ['id', '-u'] },
				{ id: 'data', cmd: ['sh', '-c', 'touch /data/probe && echo writable || echo blocked'] },
				{ id: 'code', cmd: ['sh', '-c', 'test -w /srv/app/server.py && echo writable || echo readonly'] }
			]
		},
		checks: [
			{ name: 'The image builds', test: (f) => f.build?.ok === true, hint: 'Run docker build --label course=docker -t dockercourse/notes-api:nonroot . and fix the first error.' },
			{ name: 'The image sets a user that is not root', test: (f, ctx) => f.build?.ok && !ctx.facts.isRoot(f), hint: 'Step 3: add USER 10001 before CMD.' },
			{ name: 'The user has a fixed numeric ID of 1000 or more', test: (f, ctx) => /^[1-9]\d{3,}(:\d+)?$/.test(ctx.facts.user(f)), hint: 'Step 3: USER 10001 (a number), not a name, so an orchestrator such as Kubernetes can verify that it is not root.' },
			{ name: 'The container process runs with that ID, not 0', test: (f) => /^[1-9]\d*$/.test(out(f, 'uid')), hint: 'id -u printed 0 or nothing. Put USER after the last instruction that needs root and before CMD.' },
			{ name: 'The service can write to /data', test: (f) => out(f, 'data') === 'writable', hint: 'Step 3: create /data in the image and chown it to the user: mkdir /data && chown app:app /data (before USER).' },
			{ name: 'The service cannot change its own code', test: (f) => out(f, 'code') === 'readonly', hint: 'Do not chown /srv: the code stays owned by root and only /data belongs to the app user.' },
			{ name: 'The service answers on /health', test: (f) => f.run?.http?.status === 200, hint: 'As a non-root user the service must still start: check docker logs for a permission error on /data.' }
		],
		fixtures: {
			good: [SETUP('nonroot'), `cp "${SOL('7.2')}/Dockerfile" nonroot/Dockerfile`],
			// the user is created but USER was forgotten, so the container still runs as root
			bad: [SETUP('nonroot'), `grep -v '^USER' "${SOL('7.2')}/Dockerfile" > nonroot/Dockerfile`]
		}
	},
	'7.3': {
		title: 'Lesson 7.3 · Keeping secrets out of images',
		dir: 'secrets',
		steps: {
			build: true,
			files: ['.env', '.dockerignore'],
			run: { port: 8080, path: '/health' },
			runs: [
				{ id: 'envfile', cmd: ['sh', '-c', 'test -e /srv/.env && echo present || echo absent'] },
				{ id: 'grep', cmd: ['sh', '-c', 'grep -rl example-not-a-secret /srv | wc -l'] }
			]
		},
		checks: [
			{ name: 'The image builds without the secret (the secret mount is optional)', test: (f) => f.build?.ok === true, hint: 'A RUN --mount=type=secret step must still pass when no secret is given: test with [ -s /run/secrets/api_token ] and print a message otherwise.' },
			{ name: 'No ARG or ENV in the Dockerfile holds a secret', test: (f, ctx) => ctx.lint.dockerfile(f.dockerfile, only('secrets')).ok && !/^\s*ARG\s+API_TOKEN\b/m.test(f.dockerfile), hint: 'Step 3: delete the ARG API_TOKEN and ENV API_TOKEN lines.' },
			{ name: 'The fake token is not in docker history', test: (f) => { const t = file(f, '.env').match(/API_TOKEN=(\S+)/)?.[1]; return !!t && f.history?.length > 0 && !JSON.stringify(f.history).includes(t); }, hint: 'Step 3: the value is in an ARG or ENV line, or in a RUN line that expands it. Remove it and build again.' },
			{ name: 'The fake token is not in the image environment', test: (f) => { const t = file(f, '.env').match(/API_TOKEN=(\S+)/)?.[1]; return !!t && !!f.image && !JSON.stringify(f.image.Config?.Env || []).includes(t); }, hint: 'Step 3: remove ENV API_TOKEN. Pass the token when you start the container instead.' },
			{ name: '.env is not part of the image', test: (f) => out(f, 'envfile') === 'absent' && out(f, 'grep') === '0', hint: 'Step 3: add .env to .dockerignore and copy only app/ (COPY app/ app/) instead of COPY . .' },
			{ name: '.dockerignore keeps .env out of the build context', test: (f, ctx) => ctx.lint.dockerignore(file(f, '.dockerignore'), { ignore: ['.env'] }).ok, hint: 'Step 3: add a line .env to .dockerignore.' },
			{ name: 'The step that needs the token uses a build secret', test: (f) => /RUN\s+(--\S+\s+)*--mount=type=secret,id=\w+/.test(f.dockerfile.replace(/\\\n/g, ' ')), hint: 'Step 3: RUN --mount=type=secret,id=api_token ... and read the value from /run/secrets/api_token.' },
			{ name: 'The service answers on /health', test: (f) => f.run?.http?.status === 200, hint: 'Keep EXPOSE 8080, CMD ["python", "app/server.py"] and COPY app/ app/.' }
		],
		fixtures: {
			good: [SETUP('secrets'), `cp "${SOL('7.3')}/Dockerfile" "${SOL('7.3')}/.dockerignore" secrets/`],
			// only the ENV line was removed: the ARG default, the history line and the copied .env stay
			bad: [SETUP('secrets'), 'sed -i.bak "/^ENV API_TOKEN/d" secrets/Dockerfile && rm secrets/Dockerfile.bak']
		}
	},
	'7.4': {
		title: 'Lesson 7.4 · Pinning base images and dependencies',
		dir: 'pinning',
		steps: { build: true, files: ['requirements.txt'], probe: [{ id: 'base', args: ['image', 'inspect', 'python:3.15-slim-trixie'] }], run: { port: 8080, path: '/health' } },
		checks: [
			{ name: 'The image builds', test: (f) => f.build?.ok === true, hint: 'Build with docker build --label course=docker -t dockercourse/notes-api:pinning . If the digest is rejected, copy it again from docker image inspect.' },
			{ name: 'The base image is pinned by digest', test: (f, ctx) => /^sha256:[0-9a-f]{64}$/.test(ctx.facts.baseRef(f).digest), hint: 'Step 3: FROM python:3.15-slim-trixie@sha256:<64 hex characters>.' },
			{ name: 'The tag stays next to the digest, so people can read the version', test: (f, ctx) => ctx.facts.baseRef(f).tag === '3.15-slim-trixie', hint: 'Keep the tag: FROM python:3.15-slim-trixie@sha256:... (Docker uses the digest and ignores the tag).' },
			{ name: 'The digest is the one of the image on this computer', test: (f, ctx) => { const d = ctx.facts.baseRef(f).digest; const have = (json(f.probe?.base?.out || '')?.[0]?.RepoDigests || []).map((x) => x.split('@')[1]); return !!d && have.includes(d); }, hint: 'Step 2: docker image inspect --format \'{{index .RepoDigests 0}}\' python:3.15-slim-trixie, then copy what comes after the @ sign.' },
			{ name: 'requirements.txt pins every package with ==', test: (f) => { const l = reqLines(file(f, 'requirements.txt')); return l.length >= 2 && l.every((x) => REQ_LINE.test(x)); }, hint: 'Step 4: run the pip freeze command of the lesson and save its output to requirements.txt (name==version, one per line, no loose lines).' },
			{ name: 'requirements.txt still lists requests', test: (f) => reqLines(file(f, 'requirements.txt')).some((x) => /^requests==/i.test(x)), hint: 'Step 4: install requests in the throwaway container before pip freeze.' },
			{ name: 'The service answers on /health', test: (f) => f.run?.http?.status === 200, hint: 'Build again (step 3) and read docker logs for the error.' }
		],
		fixtures: {
			good: [SETUP('pinning'), `bash "${SOL('7.4')}/try.sh"`],
			// pinned the tag a second time instead of the digest; requirements with a loose line
			bad: [SETUP('pinning'), 'printf "requests>=2.0\\nidna==3.22\\n" > pinning/requirements.txt']
		}
	},
	'7.5': {
		title: 'Lesson 7.5 · Scanning images and reading the report',
		dir: 'scan',
		steps: { files: ['scan.json', 'triage.txt', '.trivyignore'] },
		checks: [
			{ name: 'scan.json is a Trivy report of dockercourse/notes-api:scan', test: (f) => { const r = json(file(f, 'scan.json')); return r?.SchemaVersion === 2 && Array.isArray(r.Results) && (r.Metadata?.RepoTags || []).some((t) => /(^|\/)dockercourse\/notes-api:scan$/.test(t)); }, hint: 'Step 1: docker build -t dockercourse/notes-api:scan ., docker save it to image.tar. Step 3: run trivy image --input /work/image.tar --format json --output /work/scan.json.' },
			{ name: 'triage.txt: high-critical is the number of HIGH and CRITICAL findings in scan.json', test: (f) => { const r = json(file(f, 'scan.json')); return !!r && num(file(f, 'triage.txt'), 'high-critical') === high(r).length; }, hint: 'Step 4: trivy convert --format table --severity HIGH,CRITICAL /work/scan.json; add the Total: lines together.' },
			{ name: 'triage.txt: fixable is how many of them have a fixed version', test: (f) => { const r = json(file(f, 'scan.json')); return !!r && num(file(f, 'triage.txt'), 'fixable') === fixable(r).length; }, hint: 'Step 5: the same scan with --ignore-unfixed shows only findings with a Fixed Version; add its Total: lines.' },
			{ name: '.trivyignore accepts at least one finding that is in scan.json', test: (f) => { const r = json(file(f, 'scan.json')); const ids = new Set(vulns(r).map((v) => v.VulnerabilityID)); const e = ignoreEntries(file(f, '.trivyignore')); return e.length > 0 && e.every((x) => ids.has(x.id)); }, hint: 'Step 6: one line per accepted ID, copied from the report (CVE-... or GHSA-...).' },
			{ name: 'Every accepted finding has a reason and a date on the line above', test: (f) => { const e = ignoreEntries(file(f, '.trivyignore')); return e.length > 0 && e.every((x) => x.comment.split(/\s+/).length >= 6 && /\d{4}-\d{2}-\d{2}/.test(x.comment)); }, hint: 'Step 6: put a # comment directly above each ID with the reason (at least 6 words) and a date, for example 2026-12-18.' }
		],
		fixtures: {
			good: [SETUP('scan'), `cp "${SOL('7.5')}/scan.json" "${SOL('7.5')}/triage.txt" "${SOL('7.5')}/.trivyignore" scan/`],
			// counted every severity, accepted a finding with no reason
			bad: [SETUP('scan'), `cp "${SOL('7.5')}/scan.json" scan/`, 'printf "high-critical: 14\\nfixable: 14\\n" > scan/triage.txt', 'printf "CVE-2026-76642\\n" > scan/.trivyignore']
		}
	},
	'7.6': {
		title: 'Lesson 7.6 · SBOMs and provenance',
		dir: 'sbom',
		steps: { files: ['sbom.spdx.json', 'provenance.json', 'sbom.cdx.json', 'count.txt', 'base.txt'] },
		checks: [
			{ name: 'sbom.spdx.json is an SPDX SBOM that lists Python', test: (f) => { const s = spdx(f); return /^SPDX-/.test(s?.spdxVersion || '') && (s.packages || []).some((p) => p.name === 'python'); }, hint: 'Step 2: docker buildx build --sbom=true --provenance=mode=max --output type=local,dest=out . then cp out/sbom.spdx.json . (the SBOM is inside an in-toto wrapper: look under predicate).' },
			{ name: 'provenance.json is SLSA provenance that names the build', test: (f) => /slsa\.dev\/provenance/.test(prov(f)?.predicateType || '') && !!prov(f)?.predicate?.buildDefinition?.buildType, hint: 'Step 2: cp out/provenance.json . after a build with --provenance=mode=max.' },
			{ name: 'count.txt: the number of packages in the SPDX SBOM', test: (f) => { const n = (spdx(f)?.packages || []).length; return n > 0 && +first(file(f, 'count.txt')) === n; }, hint: 'Step 3: node -e \'console.log(require("./sbom.spdx.json").predicate.packages.length)\' > count.txt' },
			{ name: 'base.txt: the digest of the base image, as recorded in the provenance', test: (f) => { const d = baseDigest(f); return /^[0-9a-f]{64}$/.test(d) && first(file(f, 'base.txt')).replace(/^sha256:/, '') === d; }, hint: 'Step 4: find the resolvedDependencies entry for python in provenance.json and save its sha256 value to base.txt.' },
			{ name: 'sbom.cdx.json is a CycloneDX SBOM with components', test: (f) => { const c = json(file(f, 'sbom.cdx.json')); return c?.bomFormat === 'CycloneDX' && (c.components || []).length > 0; }, hint: 'Step 5: trivy image --input /work/image.tar --format cyclonedx --output /work/sbom.cdx.json.' }
		],
		fixtures: {
			good: [SETUP('sbom'), `cp "${SOL('7.6')}/sbom.spdx.json" "${SOL('7.6')}/provenance.json" "${SOL('7.6')}/sbom.cdx.json" "${SOL('7.6')}/count.txt" "${SOL('7.6')}/base.txt" sbom/`],
			// built without --sbom and --provenance: nothing to read; and a made-up count
			bad: [SETUP('sbom'), `cp "${SOL('7.6')}/provenance.json" "${SOL('7.6')}/sbom.cdx.json" sbom/`, 'printf "999\\n" > sbom/count.txt']
		}
	}
};

const M = 'modules/m07-image-size-and-security/';

export const browser = {
	[M + '7-1-choosing-a-small-maintained-base-image']: [
		{
			after: 'A later layer can hide a file but never remove it.',
			k: 'input',
			title: 'Check: does the file stay in the image?',
			prompt: 'For each case, write stays if the file still adds to the size of the image, or gone if it does not. One "case: answer" per line.',
			validator: 'classify',
			args: { answers: { 'A file made by one RUN and deleted by rm in the next RUN': 'stays', 'A file made and deleted inside the same RUN, joined with &&': 'gone', 'COPY . . followed by RUN rm -rf .git': 'stays', 'A .git folder kept out by .dockerignore': 'gone', 'Packages installed by apt-get, with the lists removed in a separate RUN': 'stays' }, categories: ['stays', 'gone'] },
			prefill: true,
			placeholder: 'A file made by one RUN and deleted by rm in the next RUN:\nA file made and deleted inside the same RUN, joined with &&:\nCOPY . . followed by RUN rm -rf .git:\nA .git folder kept out by .dockerignore:\nPackages installed by apt-get, with the lists removed in a separate RUN:',
			sample: 'A file made by one RUN and deleted by rm in the next RUN: stays\nA file made and deleted inside the same RUN, joined with &&: gone\nCOPY . . followed by RUN rm -rf .git: stays\nA .git folder kept out by .dockerignore: gone\nPackages installed by apt-get, with the lists removed in a separate RUN: stays',
			wrong: 'A file made by one RUN and deleted by rm in the next RUN: gone\nA file made and deleted inside the same RUN, joined with &&: gone\nCOPY . . followed by RUN rm -rf .git: gone\nA .git folder kept out by .dockerignore: gone\nPackages installed by apt-get, with the lists removed in a separate RUN: gone'
		}
	],
	[M + '7-2-running-as-a-non-root-user']: [
		{
			after: 'The fix is two lines.',
			k: 'input',
			title: 'Check: add the user',
			prompt: 'This Dockerfile runs as root. Create a user with ID 10001 that owns /data, and switch to it before CMD.',
			validator: 'dockerfile',
			args: { skip: ['secrets', 'apt', 'add', 'cmdForm', 'healthcheck', 'cacheOrder', 'workdir'], expose: 8080, userNumeric: true, require: [{ cmd: 'RUN', has: /chown\s+(-R\s+)?\S+\s+\/data\b/, msg: 'Nothing gives the user /data: add chown app:app /data to the RUN, before USER.' }], forbid: [{ cmd: 'RUN', has: /chown\s[^&;|]*\/srv/, msg: 'Do not chown /srv: the code stays owned by root, and only /data belongs to the app user.' }] },
			prefill: true,
			placeholder: 'FROM python:3.15-slim-trixie\nWORKDIR /srv\nCOPY app/ app/\nRUN mkdir /data\nEXPOSE 8080\nCMD ["python", "app/server.py"]',
			sample: 'FROM python:3.15-slim-trixie\nWORKDIR /srv\nCOPY app/ app/\nRUN groupadd --gid 10001 app \\\n && useradd --uid 10001 --gid app --no-create-home --shell /usr/sbin/nologin app \\\n && mkdir /data \\\n && chown app:app /data\nUSER 10001\nEXPOSE 8080\nCMD ["python", "app/server.py"]',
			wrong: 'FROM python:3.15-slim-trixie\nWORKDIR /srv\nCOPY app/ app/\nRUN mkdir /data\nUSER root\nEXPOSE 8080\nCMD ["python", "app/server.py"]',
			wrongs: [
				// chown of the code instead of /data
				'FROM python:3.15-slim-trixie\nWORKDIR /srv\nCOPY app/ app/\nRUN groupadd --gid 10001 app && useradd --uid 10001 --gid app app && mkdir /data && chown -R app /srv\nUSER 10001\nEXPOSE 8080\nCMD ["python", "app/server.py"]',
				// the user by name
				'FROM python:3.15-slim-trixie\nWORKDIR /srv\nCOPY app/ app/\nRUN groupadd --gid 10001 app && useradd --uid 10001 --gid app app && mkdir /data && chown app:app /data\nUSER app\nEXPOSE 8080\nCMD ["python", "app/server.py"]'
			]
		}
	],
	[M + '7-3-keeping-secrets-out-of-images']: [
		{
			after: 'A build secret exists only while one step runs.',
			k: 'input',
			title: 'Check: hand over the token as a build secret',
			prompt: 'Write the build command that gives the token in your environment variable API_TOKEN to the build as a secret called api_token, and tags the image dockercourse/notes-api:secrets.',
			validator: 'dockerCommand',
			args: { want: ['build'], has: ['--secret', ['-t', '--tag']], not: ['--build-arg'], values: { '-t|--tag': 'dockercourse/notes-api:secrets' }, match: { '--secret': /^(?=.*(^|,)id=api_token(,|$))(?=.*(^|,)env=API_TOKEN(,|$))/ }, matchHint: { '--secret': 'use id=api_token,env=API_TOKEN' } },
			prefill: true,
			placeholder: 'docker build --build-arg API_TOKEN=example-not-a-secret -t dockercourse/notes-api:secrets .',
			sample: 'docker build --secret id=api_token,env=API_TOKEN -t dockercourse/notes-api:secrets .',
			wrong: 'docker build --build-arg API_TOKEN=example-not-a-secret -t dockercourse/notes-api:secrets .',
			wrongs: [
				'docker build --secret id=token,env=API_TOKEN -t dockercourse/notes-api:secrets .',
				'docker build --secret id=api_token,env=TOKEN -t dockercourse/notes-api:secrets .',
				'docker build --secret id=api_token,env=API_TOKEN -t dockercourse/notes-api:latest .'
			]
		}
	],
	[M + '7-4-pinning-base-images-and-dependencies']: [
		{
			after: 'means writing down exactly which one you mean',
			k: 'input',
			title: 'Check: pinned or loose?',
			prompt: 'Write pinned if the line gives the same result next month, or loose if it can change. One "line: answer" per line.',
			validator: 'classify',
			args: { answers: { 'FROM python:latest': 'loose', 'FROM python:3.15-slim-trixie': 'loose', 'FROM python:3.15-slim-trixie@sha256:b70a7fb3e60ceaf202ec9643be7d05cfddd334840ec58c54cda64242d743e41d': 'pinned', 'requests': 'loose', 'requests>=2.30': 'loose', 'requests==2.34.2': 'pinned' }, categories: ['pinned', 'loose'] },
			prefill: true,
			placeholder: 'FROM python:latest:\nFROM python:3.15-slim-trixie:\nFROM python:3.15-slim-trixie@sha256:b70a7fb3e60ceaf202ec9643be7d05cfddd334840ec58c54cda64242d743e41d:\nrequests:\nrequests>=2.30:\nrequests==2.34.2:',
			sample: 'FROM python:latest: loose\nFROM python:3.15-slim-trixie: loose\nFROM python:3.15-slim-trixie@sha256:b70a7fb3e60ceaf202ec9643be7d05cfddd334840ec58c54cda64242d743e41d: pinned\nrequests: loose\nrequests>=2.30: loose\nrequests==2.34.2: pinned',
			wrong: 'FROM python:latest: loose\nFROM python:3.15-slim-trixie: pinned\nFROM python:3.15-slim-trixie@sha256:b70a7fb3e60ceaf202ec9643be7d05cfddd334840ec58c54cda64242d743e41d: pinned\nrequests: loose\nrequests>=2.30: pinned\nrequests==2.34.2: pinned'
		}
	],
	[M + '7-5-scanning-images-and-reading-the-report']: [
		{
			after: 'Trivy is one of several',
			k: 'input',
			title: 'Check: scan a saved image',
			prompt: 'Write the docker run command that runs Trivy (aquasec/trivy:0.77.0) in a throwaway container with your current folder mounted at /work, and scans /work/image.tar for HIGH and CRITICAL findings only.',
			validator: 'dockerCommand',
			args: { want: ['run'], has: ['--rm', ['-v', '--volume'], '--severity'], values: { '--severity': 'HIGH,CRITICAL' }, match: { '-v|--volume': /:\/work(:ro)?$/ }, matchHint: { '-v|--volume': 'mount your folder at /work, not the Docker socket' }, forbid: [{ re: /docker\.sock/, msg: 'Do not mount the Docker socket: Trivy scans a saved file and needs no control of Docker.' }], run: { ref: 'aquasec/trivy:0.77.0' } },
			prefill: true,
			placeholder: 'docker run aquasec/trivy:0.77.0 image --input /work/image.tar',
			sample: 'docker run --rm -v "$PWD":/work aquasec/trivy:0.77.0 image --input /work/image.tar --severity HIGH,CRITICAL',
			wrong: 'docker run aquasec/trivy:0.77.0 image --input /work/image.tar --severity HIGH,CRITICAL',
			wrongs: [
				'docker run --rm -v "$PWD":/work aquasec/trivy:latest image --input /work/image.tar --severity HIGH,CRITICAL',
				'docker run --rm -v /var/run/docker.sock:/var/run/docker.sock -v "$PWD":/work aquasec/trivy:0.77.0 image --input /work/image.tar --severity HIGH,CRITICAL',
				'docker run --rm -v "$PWD":/work aquasec/trivy:0.77.0 image --input /work/image.tar'
			]
		}
	],
	[M + '7-6-sboms-and-provenance']: [
		{
			after: 'The flags are',
			k: 'input',
			title: 'Check: build with an SBOM and provenance',
			prompt: 'Write the build command that adds an SBOM and full (max) provenance, and writes the result to a folder called out.',
			validator: 'dockerCommand',
			args: { any: [['buildx', 'build'], ['build']], has: ['--sbom', '--provenance', ['--output', '-o']], values: { '--sbom': 'true', '--provenance': 'mode=max', '-o|--output': 'type=local,dest=out' } },
			prefill: true,
			placeholder: 'docker buildx build -t dockercourse/notes-api:sbom .',
			sample: 'docker buildx build --sbom=true --provenance=mode=max --output type=local,dest=out .',
			wrong: 'docker buildx build --sbom=true --output type=local,dest=out .',
			wrongs: [
				'docker buildx build --sbom=true --provenance=true --output type=local,dest=out .',
				'docker buildx build --sbom=true --provenance=mode=min --output type=local,dest=out .',
				'docker buildx build --sbom=true --provenance=mode=max --output type=local,dest=build .'
			]
		}
	]
};
