// Module 15 · Deploying containers. Every lesson works in ~/docker-practice/deploy (made by practice/m15-deploy.sh)
// and saves the output of its commands in deploy/out/; the local checks read those files and the files the learner
// edits (k8s/deployment.yaml, stack.yaml, notes.nomad.hcl, deploy-decision.md). Good fixtures run the Try it for
// real (practice/solutions/15.N/try.sh: image dk-m15-test-<pid>, containers dk-m15-test-*-<pid>, host ports 4560 to
// 4563 on 127.0.0.1; the script removes everything it starts) or copy the solution file. Bad fixtures write the files
// a learner would have after a typical mistake and start nothing, except `docker compose config`, which only reads.
// Nothing here runs Kubernetes, Swarm or Nomad: their files are checked as text.

const SETUP = 'bash "$COURSE/practice/m15-deploy.sh"';
const TRY = (n) => `bash "$COURSE/practice/solutions/${n}/try.sh"`;
const SOL = (n, name, to) => `cp "$COURSE/practice/solutions/${n}/${name}" deploy/${to || name}`;
const w = (p, text) => `cat > ${p} <<'FIXTURE_EOF'\n${text}\nFIXTURE_EOF`;
const out = (p, ...lines) => `printf '%s\\n' ${lines.map((l) => `'${l}'`).join(' ')} > deploy/out/${p}`;
const file = (f, p) => f.files?.[p] || '';
const one = (f, p) => file(f, p).trim();
const DIGEST = /^[\w./-]+@sha256:[0-9a-f]{64}$/;
const HEX64 = '0123456789abcdef'.repeat(4);
const OK = /"status": "ok"/;

// ---- text helpers for manifests (no YAML package: the local checker runs without npm install) ----
const strip = (t) => t.replace(/^\s*#.*$/gm, '');
// the key line (from the key on) and the lines indented under it
function block(text, re) {
	const L = strip(text).split('\n');
	const i = L.findIndex((l) => re.test(l));
	if (i < 0) return null;
	const ind = L[i].search(/\S/);
	const body = [L[i].slice(ind)];
	for (let j = i + 1; j < L.length; j++) {
		if (!L[j].trim()) continue;
		if (L[j].search(/\S/) <= ind) break;
		body.push(L[j]);
	}
	return body.join('\n');
}
const imageOf = (t) => (strip(t).match(/^\s*(?:-\s*)?image\s*[:=]\s*"?([^\s"]+)"?/m) || [])[1] || '';
const pinnedImage = (img) => /@sha256:[0-9a-f]{64}$/.test(img) || (/^[^@]+:[A-Za-z0-9._-]+$/.test(img.replace(/^[^/]*\//, 'x/')) && !/:latest$/.test(img) && /:[^:/]+$/.test(img));
const replicasOf = (t) => Number((strip(t).match(/^\s*(?:replicas|count)\s*[:=]\s*(\d+)/m) || [])[1] || 0);

// ---- the files of the starting folder, for the bad fixtures ----
const K8S_OK = (extra = {}) => `apiVersion: apps/v1
kind: Deployment
metadata:
  name: notes-api
spec:
  replicas: ${extra.replicas ?? 2}
  selector:
    matchLabels:
      app: notes-api
  template:
    metadata:
      labels:
        app: notes-api
    spec:
      containers:
        - name: notes-api
          image: ${extra.image ?? `registry.example.com/notes-api@sha256:${HEX64}`}
${extra.probe ?? '          readinessProbe:\n            httpGet:\n              path: /health\n              port: 8080\n'}${extra.resources ?? '          resources:\n            requests:\n              cpu: 100m\n              memory: 64Mi\n            limits:\n              memory: 128Mi\n'}${extra.security ?? '          securityContext:\n            runAsNonRoot: true\n            allowPrivilegeEscalation: false\n'}`;

export const local = {
	'15.1': {
		title: 'Lesson 15.1 · What deploying a container means',
		dir: 'deploy',
		steps: { files: ['out/1-digest.txt', 'out/1-image.txt', 'out/1-ps.txt', 'out/1-health.txt', 'out/1-config.txt', 'out/2-digest.txt', 'out/2-candidate.txt', 'out/2-live-during.txt', 'out/3-image.txt', 'out/3-health.txt', 'out/4-image.txt', 'out/4-health.txt', 'out/5-left.txt'] },
		checks: [
			{ name: 'Version 1.0.0 has a digest written down', test: (f) => DIGEST.test(one(f, 'out/1-digest.txt')), hint: 'Step 1: docker image inspect dk-m15-notes-api:1.0.0 --format \'{{index .RepoDigests 0}}\' > out/1-digest.txt. The line must look like name@sha256: and 64 hex characters.' },
			{ name: 'The live container was started from that digest, not from a tag', test: (f) => DIGEST.test(one(f, 'out/1-image.txt')) && one(f, 'out/1-image.txt') === one(f, 'out/1-digest.txt'), hint: 'Step 2: start it with "$(cat out/1-digest.txt)" as the image, then docker inspect -f \'{{.Config.Image}}\' dk-m15-live > out/1-image.txt. With a tag, that file shows a tag and the check fails.' },
			{ name: 'It became healthy and answered /health', test: (f) => /\(healthy\)/.test(file(f, 'out/1-ps.txt')) && OK.test(file(f, 'out/1-health.txt')), hint: 'Step 2: wait with the until loop, then save docker ps --format \'{{.Status}}\' and curl http://127.0.0.1:4560/health. The status must say (healthy).' },
			{ name: 'It has a restart policy, a memory limit and a port on 127.0.0.1 only', test: (f) => { const c = one(f, 'out/1-config.txt'); return /^(unless-stopped|always|on-failure) [1-9]\d+ /.test(c) && /"HostIp":"127\.0\.0\.1","HostPort":"4560"/.test(c) && !/"HostIp":"(0\.0\.0\.0|)"/.test(c); }, hint: 'Step 2: add --restart unless-stopped, --memory 128m and -p 127.0.0.1:4560:8080 to docker run, then save the docker inspect line to out/1-config.txt.' },
			{ name: 'Release 1.0.1 has its own, different digest', test: (f) => DIGEST.test(one(f, 'out/2-digest.txt')) && one(f, 'out/2-digest.txt') !== one(f, 'out/1-digest.txt'), hint: 'Step 3: change app/server.py first, then build 1.0.1 and save its digest to out/2-digest.txt. An unchanged build gives the same digest.' },
			{ name: 'The new version was healthy beside the old one, which kept answering', test: (f) => OK.test(file(f, 'out/2-candidate.txt')) && OK.test(file(f, 'out/2-live-during.txt')), hint: 'Step 3: start 1.0.1 on port 4561, wait for healthy, then curl both 4561 and 4560 while both run.' },
			{ name: 'The replace put the new digest on the live port', test: (f) => one(f, 'out/3-image.txt') === one(f, 'out/2-digest.txt') && DIGEST.test(one(f, 'out/3-image.txt')) && OK.test(file(f, 'out/3-health.txt')), hint: 'Step 4: stop and remove dk-m15-live, then docker run it again on 4560 with "$(cat out/2-digest.txt)". Save the image and the health answer.' },
			{ name: 'The rollback put the first digest back', test: (f) => one(f, 'out/4-image.txt') === one(f, 'out/1-digest.txt') && OK.test(file(f, 'out/4-health.txt')), hint: 'Step 5: stop and remove dk-m15-live, run it again with "$(cat out/1-digest.txt)" and save out/4-image.txt and out/4-health.txt.' },
			{ name: 'Nothing of the exercise is left', test: (f) => one(f, 'out/5-left.txt') === '0', hint: 'Step 6: docker rm -f dk-m15-live, remove the two images, then count with docker ps -a -q --filter name=dk-m15- | wc -l. A forgotten dk-m15-new stays in the count: remove it by name.' }
		],
		fixtures: {
			good: [SETUP, TRY('15.1')],
			// deployed by tag with no restart policy, a port open to the network, no spare-port check, nothing rolled back
			bad: [SETUP, out('1-digest.txt', 'dk-m15-notes-api@sha256:abc'), out('1-image.txt', 'dk-m15-notes-api:1.0.0'), out('1-ps.txt', 'Up 2 seconds'), out('1-health.txt', ''), out('1-config.txt', 'no 0 {"8080/tcp":[{"HostIp":"0.0.0.0","HostPort":"4560"}]}'), out('2-digest.txt', 'dk-m15-notes-api@sha256:abc'), out('2-candidate.txt', ''), out('2-live-during.txt', ''), out('3-image.txt', 'dk-m15-notes-api:1.0.1'), out('3-health.txt', ''), out('4-image.txt', 'dk-m15-notes-api:1.0.1'), out('4-health.txt', ''), out('5-left.txt', '1')]
		}
	},
	'15.2': {
		title: 'Lesson 15.2 · Platform as a service options',
		dir: 'deploy',
		steps: { files: ['out/2-health-a.txt', 'out/2-health-b.txt', 'out/2-post.txt', 'out/2-notes-a.txt', 'out/2-notes-b.txt', 'out/2-logs.txt', 'out/2-exit.txt', 'out/2-left.txt'] },
		checks: [
			{ name: 'Each copy answered /health on the port it was given', test: (f) => OK.test(file(f, 'out/2-health-a.txt')) && OK.test(file(f, 'out/2-health-b.txt')), hint: 'Steps 2 and 3: -e PORT=4562 with -p 127.0.0.1:4562:4562 for copy a, and 4563 for copy b. Wait for healthy before the curl. The health check follows PORT, so both must answer.' },
			{ name: 'The log shows the service listening on its own port', test: (f) => /notes-api listening on port 4562/.test(file(f, 'out/2-logs.txt')), hint: 'Step 5: docker logs dk-m15-paas-a > out/2-logs.txt 2>&1. If the line says port 8080, PORT was not passed with -e.' },
			{ name: 'The note was written on copy a', test: (f) => /"text": "only on copy a"/.test(file(f, 'out/2-post.txt')) && /only on copy a/.test(file(f, 'out/2-notes-a.txt')), hint: 'Step 4: curl -s -X POST -d \'{"text": "only on copy a"}\' to port 4562, then read /notes there.' },
			{ name: 'Copy b does not have the note: state stays inside one copy', test: (f) => one(f, 'out/2-notes-b.txt') === '[]', hint: 'Step 4: read /notes on port 4563. It must be [] . If it shows the note, both calls went to the same copy.' },
			{ name: 'docker stop ended copy a cleanly, with exit code 0', test: (f) => one(f, 'out/2-exit.txt') === '0', hint: 'Step 5: docker stop dk-m15-paas-a, then docker inspect -f \'{{.State.ExitCode}}\' dk-m15-paas-a > out/2-exit.txt. 137 means the process ignored SIGTERM and was killed.' },
			{ name: 'Nothing of the exercise is left', test: (f) => one(f, 'out/2-left.txt') === '0', hint: 'Step 6: docker rm -f dk-m15-paas-a dk-m15-paas-b, then count with docker ps -a -q --filter name=dk-m15-paas | wc -l.' }
		],
		fixtures: {
			good: [SETUP, TRY('15.2')],
			// PORT never passed, both calls went to one copy, killed instead of stopped, a copy left behind
			bad: [SETUP, out('2-health-a.txt', ''), out('2-health-b.txt', ''), out('2-post.txt', '{"id": 1, "text": "only on copy a"}'), out('2-notes-a.txt', '[{"id": 1, "text": "only on copy a"}]'), out('2-notes-b.txt', '[{"id": 1, "text": "only on copy a"}]'), out('2-logs.txt', 'notes-api listening on port 8080, data in /data'), out('2-exit.txt', '137'), out('2-left.txt', '1')]
		}
	},
	'15.3': {
		title: 'Lesson 15.3 · Kubernetes: the basic idea',
		dir: 'deploy',
		steps: { files: ['k8s/deployment.yaml'] },
		checks: [
			{ name: 'The file is a Deployment, written with spaces', test: (f) => /^apiVersion:\s*apps\/v1/m.test(file(f, 'k8s/deployment.yaml')) && /^kind:\s*Deployment/m.test(file(f, 'k8s/deployment.yaml')) && !/\t/.test(file(f, 'k8s/deployment.yaml')), hint: 'Step 2: keep apiVersion: apps/v1 and kind: Deployment, and indent with spaces (YAML does not allow tabs).' },
			{ name: 'The image is a version or a digest, not latest', test: (f) => pinnedImage(imageOf(file(f, 'k8s/deployment.yaml'))), hint: 'Step 2: image: registry.example.com/notes-api@sha256: and 64 hex characters (or a version tag such as :1.0.1). No tag and :latest both fail.' },
			{ name: 'Two or more replicas', test: (f) => replicasOf(file(f, 'k8s/deployment.yaml')) >= 2, hint: 'Step 2: replicas: 2 under spec. With one copy, a crash or a node failure is an outage, and an update has no spare copy if something goes wrong.' },
			{ name: 'A readiness probe asks /health on port 8080', test: (f) => { const b = block(file(f, 'k8s/deployment.yaml'), /readinessProbe:/); return !!b && /path:\s*\/health\b/.test(b) && /port:\s*8080\b/.test(b); }, hint: 'Step 2: readinessProbe: httpGet: path: /health and port: 8080, under the container (same level as image).' },
			{ name: 'Resource requests (cpu and memory) and a memory limit are set', test: (f) => { const r = block(file(f, 'k8s/deployment.yaml'), /^\s*resources:/); if (!r) return false; const q = block(r, /requests:/), l = block(r, /limits:/); return !!q && !!l && /cpu:/.test(q) && /memory:/.test(q) && /memory:/.test(l); }, hint: 'Step 2: resources: requests: cpu and memory, and limits: memory (for example 128Mi), under the container.' },
			{ name: 'The container is not privileged', test: (f) => !/privileged:\s*true/.test(strip(file(f, 'k8s/deployment.yaml'))), hint: 'Step 2: delete privileged: true. It turns off most of the isolation of a container.' },
			{ name: 'It runs as non-root and cannot gain privileges', test: (f) => /runAsNonRoot:\s*true/.test(strip(file(f, 'k8s/deployment.yaml'))) && /allowPrivilegeEscalation:\s*false/.test(strip(file(f, 'k8s/deployment.yaml'))), hint: 'Step 2: securityContext: runAsNonRoot: true and allowPrivilegeEscalation: false.' }
		],
		fixtures: {
			good: [SETUP, SOL('15.3', 'deployment.yaml', 'k8s/deployment.yaml')],
			// the starting file as it is: latest, one replica, no probe, no resources, privileged
			bad: [SETUP]
		}
	},
	'15.4': {
		title: 'Lesson 15.4 · Docker Swarm and Nomad',
		dir: 'deploy',
		steps: { files: ['stack.yaml', 'notes.nomad.hcl', 'out/4-config.txt'] },
		checks: [
			{ name: 'Compose can read stack.yaml', test: (f) => /^name: /.test(file(f, 'out/4-config.txt')) && /^services:/m.test(file(f, 'out/4-config.txt')), hint: 'Step 3: docker compose -f stack.yaml config > out/4-config.txt. An empty or error-only file means the YAML is wrong: run the command without the redirect to see the line.' },
			{ name: 'The stack image is a version or a digest, not latest', test: (f) => pinnedImage(imageOf(file(f, 'stack.yaml'))), hint: 'Step 2: image: registry.example.com/notes-api@sha256: and 64 hex characters, or a version tag.' },
			{ name: 'The stack has a health check on /health', test: (f) => { const b = block(file(f, 'stack.yaml'), /^\s*healthcheck:/); return !!b && /\/health/.test(b); }, hint: 'Step 2: healthcheck: test: with a command that asks http://127.0.0.1:8080/health (Python is in the image; curl is not).' },
			{ name: 'Two or more replicas', test: (f) => replicasOf(file(f, 'stack.yaml')) >= 2, hint: 'Step 2: deploy: replicas: 2.' },
			{ name: 'Updates start the new copy first and roll back on failure', test: (f) => { const u = block(file(f, 'stack.yaml'), /^\s*update_config:/); return !!u && /order:\s*start-first/.test(u) && /failure_action:\s*rollback/.test(u); }, hint: 'Step 2: deploy: update_config: order: start-first and failure_action: rollback.' },
			{ name: 'The stack sets a memory limit', test: (f) => { const l = block(file(f, 'stack.yaml'), /^\s*limits:/); return !!l && /memory:/.test(l); }, hint: 'Step 2: deploy: resources: limits: memory: 128M.' },
			{ name: 'The Nomad image is a version or a digest, not latest', test: (f) => pinnedImage(imageOf(file(f, 'notes.nomad.hcl'))), hint: 'Step 4: config { image = "registry.example.com/notes-api@sha256:..." } with a digest or a version tag.' },
			{ name: 'The Nomad group has two or more copies', test: (f) => replicasOf(file(f, 'notes.nomad.hcl')) >= 2, hint: 'Step 4: count = 2 in the group.' },
			{ name: 'The Nomad update block reverts a failed deploy', test: (f) => { const u = block(file(f, 'notes.nomad.hcl'), /^\s*update\s*\{/); return !!u && /auto_revert\s*=\s*true/.test(u); }, hint: 'Step 4: group { update { max_parallel = 1 auto_revert = true } }.' },
			{ name: 'The Nomad service has an http check on /health', test: (f) => { const c = block(file(f, 'notes.nomad.hcl'), /^\s*check\s*\{/); return !!c && /type\s*=\s*"http"/.test(c) && /path\s*=\s*"\/health"/.test(c); }, hint: 'Step 4: service { port = "http" provider = "nomad" check { type = "http" path = "/health" interval = "5s" timeout = "2s" } }.' },
			{ name: 'The Nomad service is registered by Nomad itself, not by Consul', test: (f) => { const s = block(file(f, 'notes.nomad.hcl'), /^\s*service\s*\{/); return !!s && /provider\s*=\s*"nomad"/.test(s); }, hint: 'Step 4: inside service { } write provider = "nomad". The default is Consul, which has to be running as well.' },
			{ name: 'The Nomad task sets memory', test: (f) => { const r = block(file(f, 'notes.nomad.hcl'), /^\s*resources\s*\{/); return !!r && /memory\s*=\s*\d+/.test(r); }, hint: 'Step 4: task { resources { cpu = 200 memory = 128 } }.' }
		],
		fixtures: {
			good: [SETUP, SOL('15.4', 'stack.yaml'), SOL('15.4', 'notes.nomad.hcl'), '(cd deploy && docker compose -f stack.yaml config > out/4-config.txt)'],
			// the starting files as they are; Compose reads the stack file, nothing is fixed
			bad: [SETUP, '(cd deploy && docker compose -f stack.yaml config > out/4-config.txt)']
		}
	},
	'15.5': {
		title: 'Lesson 15.5 · Choosing for your service',
		dir: 'deploy',
		steps: { files: ['deploy-decision.md'] },
		checks: [
			{ name: 'All eight rows have an answer', test: (f) => rows(f).length === 8 && rows(f).every((r) => r.answer.length > 3), hint: 'Step 2: fill the "Our answer" cell of every row, 1 to 8. Keep the | separators and do not add or remove rows.' },
			{ name: 'Every answer is marked decided, guess (?) or open, and has a name', test: (f) => rows(f).length === 8 && rows(f).every((r) => /^(decided|guess|open)/i.test(r.mark) && r.who.length > 1), hint: 'Step 3: write decided, guess (?) or open in the fourth column, and a person or role in the last one.' },
			{ name: 'Row 1 names the image and how it is identified', test: (f) => /digest|tag|sha256|@/i.test(row(f, 1).answer), hint: 'Step 2, row 1: say which image is deployed and whether it is named by a digest or a tag.' },
			{ name: 'Row 2 gives numbers: copies, memory or CPU', test: (f) => /\d|one|two|three|four/i.test(row(f, 2).answer) && /memory|MB|GB|cpu|mb|gb/i.test(row(f, 2).answer), hint: 'Step 2, row 2: for example "two copies, 128 MB and half a CPU each", from Lesson 15.1.' },
			{ name: 'Row 3 names exactly one platform', test: (f) => platforms(row(f, 3).answer).length === 1, hint: 'Step 2, row 3: choose one of one host with Compose, PaaS, Kubernetes, Swarm or Nomad. Two names in the answer count as no decision.' },
			{ name: 'Row 4 gives reasons that cover the three questions', test: (f) => { const p = platforms(row(f, 3).answer)[0]; const g = reasonGroups(row(f, 4).answer); return row(f, 4).answer.length >= 60 && g >= (p === 'kubernetes' ? 3 : 2); }, hint: 'Step 2, row 4: say how many services and copies, who runs the platform (and who is on call), and what you give up by choosing something simpler. Kubernetes needs all three.' },
			{ name: 'Row 5 says how you know a deploy worked', test: (f) => /health|readiness|probe|check|logs/i.test(row(f, 5).answer), hint: 'Step 2, row 5: the health check or readiness probe the deploy waits for, and who looks.' },
			{ name: 'Row 7 says how you roll back', test: (f) => /digest|previous|roll ?back|undo|revert|last (good|working)|older/i.test(row(f, 7).answer), hint: 'Step 2, row 7: for example "deploy the previous digest again, about two minutes".' },
			{ name: 'Row 8 says what would make you choose again', test: (f) => row(f, 8).answer.length > 15, hint: 'Step 2, row 8: the signs that you outgrew this choice, such as more services or a need the platform cannot meet.' }
		],
		fixtures: {
			good: [SETUP, SOL('15.5', 'deploy-decision.md')],
			// Kubernetes for one small service, with "everyone uses it" as the only reason
			bad: [SETUP, 'sed -e \'s/^| 3 | \\(.*\\) | A platform as a service (PaaS)\\. |/| 3 | \\1 | Kubernetes. |/\' -e \'s/^| 4 | \\(.*\\) | One small service with two copies[^|]*|/| 4 | \\1 | Everyone uses it, and it is on job adverts. |/\' "$COURSE/practice/solutions/15.5/deploy-decision.md" > deploy/deploy-decision.md']
		}
	}
};

// ---- the decision record: rows of the table in deploy-decision.md ----
function rows(f) {
	return file(f, 'deploy-decision.md').split('\n').filter((l) => /^\|\s*\d+\s*\|/.test(l)).map((l) => {
		const c = l.split('|').slice(1, -1).map((x) => x.trim());
		return { n: Number(c[0]), question: c[1] || '', answer: c[2] || '', mark: c[3] || '', who: c[4] || '' };
	});
}
const row = (f, n) => rows(f).find((r) => r.n === n) || { answer: '', mark: '', who: '' };
function platforms(t) {
	const s = [];
	if (/\bcompose\b|one host|single host|one server/i.test(t)) s.push('compose');
	if (/\bpaas\b|platform as a service/i.test(t)) s.push('paas');
	if (/kubernetes|\bk8s\b/i.test(t)) s.push('kubernetes');
	if (/\bswarm\b/i.test(t)) s.push('swarm');
	if (/\bnomad\b/i.test(t)) s.push('nomad');
	return s;
}
// how many of the three questions the reasons touch: size, who runs it, what is given up
function reasonGroups(t) {
	return [
		/\b(\d+|one|single|two|three|four|five|several|many|few|dozens?|forty)\b[^.;]{0,30}\b(services?|copies|replicas|instances|teams?)\b|autoscal|\bscale\b/i,
		/on[- ]call|platform team|managed|we (run|operate|patch)|operate|upgrade|nobody (wants|owns)|provider runs|someone (runs|owns)|maintain|\b\w+ (runs|owns|patches)\b/i,
		/give up|gives? up|lose|trade-?off|cost|complex|learning|instead of|simpler|depend on|\bsingle\b|maintain|patch|\bgap\b|accept/i
	].filter((re) => re.test(t)).length;
}

// ---------------- browser cards ----------------
const M = 'modules/m15-deploying-containers/';
const DIG = 'sha256:' + 'a1b2c3d4'.repeat(8);
const REF = `registry.example.com/notes-api@${DIG}`;
const DEPLOY_OK = `services:
  api:
    image: ${REF}
    labels:
      course: docker
    restart: unless-stopped
    mem_limit: 128m
    env_file: notes.env
    ports:
      - "127.0.0.1:4560:8080"
    healthcheck:
      test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/health', timeout=2)"]
      interval: 5s
      timeout: 3s
      start_period: 5s
      retries: 3
`;
const STACK_OK = `services:
  api:
    image: ${REF}
    ports:
      - "8080:8080"
    healthcheck:
      test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/health', timeout=2)"]
      interval: 5s
    deploy:
      replicas: 2
      update_config:
        parallelism: 1
        order: start-first
        failure_action: rollback
      resources:
        limits:
          memory: 128M
`;
const lines = (...l) => l.join('\n');
const REVIEW = [['image: registry.example.com/notes-api:latest', 'fix'], ['image: registry.example.com/notes-api:1.0.1', 'keep'], ['replicas: 1', 'fix'], ['replicas: 2', 'keep'], ['no readinessProbe on the container', 'fix'], ['readinessProbe httpGet path /health port 8080', 'keep'], ['no resources section', 'fix'], ['resources requests cpu 100m memory 64Mi, limits memory 128Mi', 'keep'], ['privileged: true', 'fix'], ['runAsNonRoot: true', 'keep'], ['allowPrivilegeEscalation: false', 'keep']];

export const browser = {
	[M + '15-1-what-deploying-a-container-means']: [
		{
			after: 'Be honest about the gap',
			k: 'input',
			title: 'Check: write the deploy file',
			prompt: `Write a compose.yaml with one service, api, that deploys the notes-api image by digest: ${REF}. Give it the label course=docker, a restart policy, a memory limit, settings from notes.env, a health check, and port 8080 published on 127.0.0.1:4560 only.`,
			validator: 'compose',
			args: {
				services: ['api'], pinned: true, loopbackPorts: true, labels: 'course',
				require: [
					{ service: 'api', path: 'image', re: new RegExp(`@${DIG}$`), msg: `Deploy by digest: the image is exactly ${REF}. A tag can be moved; a digest cannot.` },
					{ service: 'api', path: 'restart', re: /^(unless-stopped|always|on-failure(:\d+)?)$/, msg: 'Add a restart policy, for example restart: unless-stopped.' },
					{ service: 'api', path: 'healthcheck.test', msg: 'Add a healthcheck: a deploy that is not checked is only started. Use test: with a command that asks /health.' },
					{ service: 'api', path: 'env_file', re: /(^|\n)(\.\/)?notes\.env($|\n)/, msg: 'The settings come from env_file: notes.env.' },
					{ service: 'api', path: 'ports', re: /^127\.0\.0\.1:4560:8080$/m, msg: 'Publish port 8080 as "127.0.0.1:4560:8080".' },
					{ re: /mem_limit|memory:/, msg: 'Add a memory limit, for example mem_limit: 128m.' }
				],
				forbid: [{ service: 'api', path: 'privileged', re: /true/, msg: 'Remove privileged: true: it turns off most of the isolation.' }]
			},
			prefill: true,
			placeholder: 'services:\n  api:\n',
			sample: DEPLOY_OK,
			wrong: DEPLOY_OK.replace(`@${DIG}`, ':latest'),
			wrongs: [
				// a moving tag instead of the digest
				DEPLOY_OK.replace(`@${DIG}`, ':1.0.0'),
				DEPLOY_OK.replace(`@${DIG}`, ''),
				// a deploy with no health check, or one that is switched off
				DEPLOY_OK.replace(/    healthcheck:[\s\S]*$/, ''),
				DEPLOY_OK.replace(/    healthcheck:[\s\S]*$/, '    healthcheck:\n      test: ["NONE"]\n'),
				DEPLOY_OK.replace(/    healthcheck:[\s\S]*$/, '    healthcheck:\n      disable: true\n'),
				DEPLOY_OK.replace('    restart: unless-stopped\n', ''),
				DEPLOY_OK.replace('    mem_limit: 128m\n', ''),
				DEPLOY_OK.replace('"127.0.0.1:4560:8080"', '"0.0.0.0:4560:8080"'),
				DEPLOY_OK.replace('"127.0.0.1:4560:8080"', '"4560:8080"'),
				DEPLOY_OK.replace('    labels:\n      course: docker\n', ''),
				DEPLOY_OK.replace('    env_file: notes.env\n', ''),
				DEPLOY_OK.replace('    restart: unless-stopped\n', '    restart: unless-stopped\n    privileged: true\n'),
				// a different digest: not the image that was built
				DEPLOY_OK.replace('a1b2c3d4', 'ffffffff')
			],
			alsoOk: [
				DEPLOY_OK.replace('    mem_limit: 128m\n', '    deploy:\n      resources:\n        limits:\n          memory: 128M\n'),
				DEPLOY_OK.replace('restart: unless-stopped', 'restart: always'),
				DEPLOY_OK.replace('    ports:\n      - "127.0.0.1:4560:8080"\n', '    ports:\n      - target: 8080\n        published: 4560\n        host_ip: 127.0.0.1\n')
			]
		}
	],
	[M + '15-2-platform-as-a-service-options']: [
		{
			after: 'The platform runs your container; it does not make it good.',
			k: 'input',
			title: 'Check: the platform or you?',
			prompt: 'For each job, write platform if a PaaS does it for you, or you if it stays yours. One "job: answer" per line.',
			validator: 'classify',
			args: {
				answers: {
					'Restarting a copy that crashed': 'platform',
					'HTTPS certificates for the public address': 'platform',
					'Patching the servers underneath': 'platform',
					'Collecting the lines the process prints': 'platform',
					'Choosing which image version runs': 'you',
					'Patching the base image inside your image': 'you',
					'The health path that says the service works': 'you',
					'Writing logs to standard output instead of a file': 'you'
				},
				categories: ['platform', 'you']
			},
			prefill: true,
			placeholder: 'Restarting a copy that crashed:\nHTTPS certificates for the public address:\nPatching the servers underneath:\nCollecting the lines the process prints:\nChoosing which image version runs:\nPatching the base image inside your image:\nThe health path that says the service works:\nWriting logs to standard output instead of a file:',
			sample: 'Restarting a copy that crashed: platform\nHTTPS certificates for the public address: platform\nPatching the servers underneath: platform\nCollecting the lines the process prints: platform\nChoosing which image version runs: you\nPatching the base image inside your image: you\nThe health path that says the service works: you\nWriting logs to standard output instead of a file: you',
			wrong: 'Restarting a copy that crashed: platform\nHTTPS certificates for the public address: platform\nPatching the servers underneath: platform\nCollecting the lines the process prints: platform\nChoosing which image version runs: platform\nPatching the base image inside your image: platform\nThe health path that says the service works: platform\nWriting logs to standard output instead of a file: platform',
			wrongs: [
				// the base image is yours; the servers are not
				'Restarting a copy that crashed: platform\nHTTPS certificates for the public address: platform\nPatching the servers underneath: you\nCollecting the lines the process prints: platform\nChoosing which image version runs: you\nPatching the base image inside your image: platform\nThe health path that says the service works: you\nWriting logs to standard output instead of a file: you',
				// the health path is yours
				'Restarting a copy that crashed: platform\nHTTPS certificates for the public address: platform\nPatching the servers underneath: platform\nCollecting the lines the process prints: platform\nChoosing which image version runs: you\nPatching the base image inside your image: you\nThe health path that says the service works: platform\nWriting logs to standard output instead of a file: you',
				// the platform cannot make your code write to stdout
				'Restarting a copy that crashed: platform\nHTTPS certificates for the public address: platform\nPatching the servers underneath: platform\nCollecting the lines the process prints: platform\nChoosing which image version runs: you\nPatching the base image inside your image: you\nThe health path that says the service works: you\nWriting logs to standard output instead of a file: platform'
			]
		}
	],
	[M + '15-3-kubernetes-the-basic-idea']: [
		{
			after: 'The same mistakes as before, in new words.',
			k: 'input',
			title: 'Check: review the manifest',
			prompt: 'Each line is from the Deployment of a service that must stay up. Write keep if it is fine, or fix if it must change before a deploy. One "line: answer" per line.',
			validator: 'classify',
			args: {
				answers: {
					'image: registry.example.com/notes-api:latest': 'fix',
					'image: registry.example.com/notes-api:1.0.1': 'keep',
					'replicas: 1': 'fix',
					'replicas: 2': 'keep',
					'no readinessProbe on the container': 'fix',
					'readinessProbe httpGet path /health port 8080': 'keep',
					'no resources section': 'fix',
					'resources requests cpu 100m memory 64Mi, limits memory 128Mi': 'keep',
					'privileged: true': 'fix',
					'runAsNonRoot: true': 'keep',
					'allowPrivilegeEscalation: false': 'keep'
				},
				categories: ['keep', 'fix']
			},
			prefill: true,
			placeholder: 'image: registry.example.com/notes-api:latest:\nimage: registry.example.com/notes-api:1.0.1:\nreplicas: 1:\nreplicas: 2:\nno readinessProbe on the container:\nreadinessProbe httpGet path /health port 8080:\nno resources section:\nresources requests cpu 100m memory 64Mi, limits memory 128Mi:\nprivileged: true:\nrunAsNonRoot: true:\nallowPrivilegeEscalation: false:',
			sample: lines('image: registry.example.com/notes-api:latest: fix', 'image: registry.example.com/notes-api:1.0.1: keep', 'replicas: 1: fix', 'replicas: 2: keep', 'no readinessProbe on the container: fix', 'readinessProbe httpGet path /health port 8080: keep', 'no resources section: fix', 'resources requests cpu 100m memory 64Mi, limits memory 128Mi: keep', 'privileged: true: fix', 'runAsNonRoot: true: keep', 'allowPrivilegeEscalation: false: keep'),
			wrong: lines('image: registry.example.com/notes-api:latest: keep', 'image: registry.example.com/notes-api:1.0.1: keep', 'replicas: 1: keep', 'replicas: 2: keep', 'no readinessProbe on the container: keep', 'readinessProbe httpGet path /health port 8080: keep', 'no resources section: keep', 'resources requests cpu 100m memory 64Mi, limits memory 128Mi: keep', 'privileged: true: keep', 'runAsNonRoot: true: keep', 'allowPrivilegeEscalation: false: keep'),
			// each mistake the lesson warns about, marked keep in an otherwise right review
			wrongs: [0, 2, 4, 6, 8].map((n) => REVIEW.map(([l, a], i) => `${l}: ${i === n ? 'keep' : a}`).join('\n')),
		}
	],
	[M + '15-4-docker-swarm-and-nomad']: [
		{
			after: 'Here is the part of a stack file that matters for a deploy',
			k: 'input',
			title: 'Check: write the stack file',
			prompt: `Write the stack file for service api: image ${REF}, a health check, and a deploy section with two replicas, updates that start the new copy first (order start-first) and roll back on failure, and a memory limit.`,
			validator: 'compose',
			args: {
				services: ['api'], pinned: true,
				require: [
					{ service: 'api', path: 'image', re: /@sha256:[0-9a-f]{64}$|:\d[\w.-]*$/, msg: 'Name the image by digest or by a version tag.' },
					{ service: 'api', path: 'healthcheck.test', msg: 'Add a healthcheck with a test: the swarm needs it to know a new copy works.' },
					{ service: 'api', path: 'deploy.replicas', re: /^([2-9]|\d{2,})$/, msg: 'deploy: replicas: 2 (or more): with one copy a crash is an outage and an update has no spare copy.' },
					{ service: 'api', path: 'deploy.update_config.order', re: /^start-first$/, msg: 'deploy: update_config: order: start-first, so the new copy starts before the old one stops.' },
					{ service: 'api', path: 'deploy.update_config.failure_action', re: /^rollback$/, msg: 'deploy: update_config: failure_action: rollback, to go back when the new copy fails.' },
					{ service: 'api', path: 'deploy.resources.limits.memory', msg: 'deploy: resources: limits: memory: 128M.' }
				],
				forbid: [{ service: 'api', path: 'privileged', re: /true/, msg: 'Remove privileged: true.' }]
			},
			prefill: true,
			placeholder: 'services:\n  api:\n    image: registry.example.com/notes-api:latest\n    deploy:\n      replicas: 1\n',
			sample: STACK_OK,
			wrong: STACK_OK.replace(`@${DIG}`, ':latest'),
			wrongs: [
				STACK_OK.replace(`@${DIG}`, ''),
				STACK_OK.replace('replicas: 2', 'replicas: 1'),
				STACK_OK.replace('order: start-first', 'order: stop-first'),
				STACK_OK.replace('        order: start-first\n', ''),
				STACK_OK.replace('        failure_action: rollback\n', ''),
				STACK_OK.replace(/      resources:[\s\S]*$/, ''),
				STACK_OK.replace(/    healthcheck:[\s\S]*?(    deploy:)/, '$1'),
				STACK_OK.replace(/    healthcheck:[\s\S]*?(    deploy:)/, '    healthcheck:\n      test: ["NONE"]\n$1'),
				STACK_OK.replace('    deploy:\n', '    privileged: true\n    deploy:\n')
			],
			alsoOk: [
				STACK_OK.replace(`@${DIG}`, ':1.0.1'),
				STACK_OK.replace('replicas: 2', 'replicas: 3'),
				STACK_OK.replace('        failure_action: rollback\n', '        failure_action: rollback\n        monitor: 20s\n')
			]
		}
	],
	[M + '15-5-choosing-for-your-service']: [
		{
			after: 'Three questions decide most of it.',
			k: 'input',
			title: 'Check: the lightest option that fits',
			prompt: 'For each case, write the lightest option that fits: compose (one host with Compose), paas, kubernetes or swarm/nomad. One "case: answer" per line.',
			validator: 'classify',
			args: {
				answers: {
					'One small internal service, two copies, a team of four, nobody wants to run servers': 'paas',
					'One service on one server the team already owns, a few users, a short gap at night is fine': 'compose',
					'Forty services owned by eight teams, with a platform team that runs the cluster': 'kubernetes',
					'Five services on three servers, a team that knows Compose and wants rolling updates without a big new tool': 'swarm/nomad',
					'One small service, and the team wants Kubernetes because it is on every job advert; nobody has run a cluster': ['paas', 'compose']
				},
				categories: ['compose', 'paas', 'kubernetes', 'swarm/nomad']
			},
			prefill: true,
			placeholder: 'One small internal service, two copies, a team of four, nobody wants to run servers:\nOne service on one server the team already owns, a few users, a short gap at night is fine:\nForty services owned by eight teams, with a platform team that runs the cluster:\nFive services on three servers, a team that knows Compose and wants rolling updates without a big new tool:\nOne small service, and the team wants Kubernetes because it is on every job advert; nobody has run a cluster:',
			sample: lines('One small internal service, two copies, a team of four, nobody wants to run servers: paas', 'One service on one server the team already owns, a few users, a short gap at night is fine: compose', 'Forty services owned by eight teams, with a platform team that runs the cluster: kubernetes', 'Five services on three servers, a team that knows Compose and wants rolling updates without a big new tool: swarm/nomad', 'One small service, and the team wants Kubernetes because it is on every job advert; nobody has run a cluster: paas'),
			wrong: lines('One small internal service, two copies, a team of four, nobody wants to run servers: kubernetes', 'One service on one server the team already owns, a few users, a short gap at night is fine: kubernetes', 'Forty services owned by eight teams, with a platform team that runs the cluster: kubernetes', 'Five services on three servers, a team that knows Compose and wants rolling updates without a big new tool: kubernetes', 'One small service, and the team wants Kubernetes because it is on every job advert; nobody has run a cluster: kubernetes'),
			wrongs: [
				// Kubernetes for one small service, chosen for a reason that is not about the service
				lines('One small internal service, two copies, a team of four, nobody wants to run servers: paas', 'One service on one server the team already owns, a few users, a short gap at night is fine: compose', 'Forty services owned by eight teams, with a platform team that runs the cluster: kubernetes', 'Five services on three servers, a team that knows Compose and wants rolling updates without a big new tool: swarm/nomad', 'One small service, and the team wants Kubernetes because it is on every job advert; nobody has run a cluster: kubernetes'),
				lines('One small internal service, two copies, a team of four, nobody wants to run servers: kubernetes', 'One service on one server the team already owns, a few users, a short gap at night is fine: compose', 'Forty services owned by eight teams, with a platform team that runs the cluster: kubernetes', 'Five services on three servers, a team that knows Compose and wants rolling updates without a big new tool: swarm/nomad', 'One small service, and the team wants Kubernetes because it is on every job advert; nobody has run a cluster: paas'),
				// forty services on one host with Compose
				lines('One small internal service, two copies, a team of four, nobody wants to run servers: paas', 'One service on one server the team already owns, a few users, a short gap at night is fine: compose', 'Forty services owned by eight teams, with a platform team that runs the cluster: compose', 'Five services on three servers, a team that knows Compose and wants rolling updates without a big new tool: swarm/nomad', 'One small service, and the team wants Kubernetes because it is on every job advert; nobody has run a cluster: paas'),
				lines('One small internal service, two copies, a team of four, nobody wants to run servers: paas', 'One service on one server the team already owns, a few users, a short gap at night is fine: kubernetes', 'Forty services owned by eight teams, with a platform team that runs the cluster: kubernetes', 'Five services on three servers, a team that knows Compose and wants rolling updates without a big new tool: swarm/nomad', 'One small service, and the team wants Kubernetes because it is on every job advert; nobody has run a cluster: paas')
			],
			alsoOk: [
				lines('One small internal service, two copies, a team of four, nobody wants to run servers: paas', 'One service on one server the team already owns, a few users, a short gap at night is fine: compose', 'Forty services owned by eight teams, with a platform team that runs the cluster: kubernetes', 'Five services on three servers, a team that knows Compose and wants rolling updates without a big new tool: swarm/nomad', 'One small service, and the team wants Kubernetes because it is on every job advert; nobody has run a cluster: compose')
			]
		}
	]
};
