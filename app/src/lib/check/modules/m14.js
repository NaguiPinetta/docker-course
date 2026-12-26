// Module 14 · Continuous integration. Every lesson works in ~/docker-practice/ci (made by practice/m14-ci.sh) and
// saves the output of its commands in ci/out/; the local checks read the workflow file and those files. Nothing
// here runs on GitHub or signs in anywhere. Good fixtures run each Try it for real
// (practice/solutions/14.N/try.sh: image names dk-m14-test-<pid>, a throwaway registry:3.1.5 on 127.0.0.1:4550,
// everything removed afterwards); 14.3 uses scan results recorded with Trivy 0.77.0 on 2026-12-22 so the tests
// need no database download. Bad fixtures write the files a learner would have after a typical mistake.
// The 14.1 card uses the `workflow` validator with `require`/`forbid` (triggers, permissions, push, pinned uses);
// the cards for permissions and pinning are `classify` cards, and the commands are `dockerCommand` cards.

const SETUP = 'bash "$COURSE/practice/m14-ci.sh"';
const TRY = (n) => `bash "$COURSE/practice/solutions/${n}/try.sh"`;
const w = (p, text) => `cat > ${p} <<'FIXTURE_EOF'\n${text}\nFIXTURE_EOF`;
const out = (p, ...lines) => `printf '%s\\n' ${lines.map((l) => `'${l}'`).join(' ')} > ci/out/${p}`;
const WF = '.github/workflows/image.yml';
const file = (f, p) => f.files?.[p] || '';
const lines = (f, p) => file(f, p).split('\n').map((l) => l.trim()).filter(Boolean);
const wf = (f) => file(f, WF);
const SHA = /@[0-9a-f]{40}\b/;
// every `uses:` reference of a workflow
const usesOf = (t) => [...t.matchAll(/^\s*-?\s*uses:\s*(\S+)/gm)].map((m) => m[1]).filter((u) => !u.startsWith('./'));
// the part of a workflow before `jobs:` (triggers, top-level permissions) and the part after it
const head = (t) => t.split(/^jobs:/m)[0];
const jobs = (t) => t.split(/^jobs:/m)[1] || '';
// BuildKit plain log: the step whose text matches re (#N [..] ...) is followed somewhere by "#N CACHED"
const stepNo = (log, re) => { const m = log.split('\n').map((l) => l.match(/^#(\d+) \[\d+\/\d+\] (.*)$/)).find((x) => x && re.test(x[2])); return m ? m[1] : null; };
const stepCached = (log, re) => { const n = stepNo(log, re); return n !== null && new RegExp(`^#${n} CACHED`, 'm').test(log); };
// every RUN, COPY and WORKDIR step of the log came from the cache
const allCached = (log) => { const ns = [...log.matchAll(/^#(\d+) \[\d+\/\d+\] (RUN|COPY|WORKDIR)/gm)].map((m) => m[1]); return ns.length > 0 && ns.every((n) => new RegExp(`^#${n} CACHED`, 'm').test(log)); };
const num = (f, p) => /^\d+$/.test(file(f, p).trim()) ? Number(file(f, p).trim()) : null;
const FAKE_PW = ['not', 'a', 'real', 'password'].join('-') + '-' + 'x'.repeat(6); // built at run time, never a real value

export const local = {
	'14.1': {
		title: 'Lesson 14.1 · Building images in CI',
		dir: 'ci',
		steps: { build: true, run: { port: 8080, path: '/health' }, files: [WF, 'out/1-build.txt', 'out/1-again.txt'] },
		checks: [
			{ name: 'The image builds', test: (f) => f.build?.ok === true, hint: 'Step 3: run docker buildx build in ~/docker-practice/ci and fix the first error. The Dockerfile comes from m14-ci.sh.' },
			{ name: 'The service answers on /health', test: (f) => f.run?.http?.status === 200, hint: 'Step 5: the image from the folder must start and answer /health. Do not change the Dockerfile.' },
			{ name: 'The workflow file exists', test: (f) => wf(f) !== '', hint: 'Step 2: create .github/workflows/image.yml in ~/docker-practice/ci.' },
			{ name: 'It starts on pull requests and on pushes', test: (f) => /^ {2}pull_request:/m.test(head(wf(f))) && /^ {2}push:/m.test(head(wf(f))), hint: 'Step 2: under on: write pull_request: and push: with branches: [main].' },
			{ name: 'The token can only read the repository', test: (f) => /^permissions:\n {2}contents: read\s*$/m.test(head(wf(f))) && !/write-all/.test(wf(f)), hint: 'Step 2: at the top level write permissions: with contents: read under it. Never write-all.' },
			{ name: 'Every action is pinned to a full commit SHA', test: (f) => { const u = usesOf(wf(f)); return u.length >= 3 && u.every((x) => SHA.test(x)); }, hint: 'Step 2: write uses: owner/action@<40 characters> # v1.2.3, with the SHAs of the course kit file. Not @v4, not @main.' },
			{ name: 'The build step does not push', test: (f) => /push: false/.test(wf(f)) && !/push: true/.test(wf(f)), hint: 'Step 2: in the build step write push: false and load: true. Pushing comes in Lesson 14.5.' },
			{ name: 'The clean build ran the index step', test: (f) => stepNo(file(f, 'out/1-build.txt'), /build_index/) !== null && !stepCached(file(f, 'out/1-build.txt'), /build_index/), hint: 'Step 3: build with --no-cache --progress=plain and save the log with 2> out/1-build.txt. The step RUN python tools/build_index.py must not say CACHED.' },
			{ name: 'The second build reused the cache', test: (f) => stepCached(file(f, 'out/1-again.txt'), /build_index/), hint: 'Step 4: build again without --no-cache, with 2> out/1-again.txt. The index step must say CACHED.' }
		],
		fixtures: {
			good: [SETUP, TRY('14.1')],
			// moving tags, every permission, no pull request trigger, a push in the build, and a log with no clean build
			bad: [SETUP, w('ci/.github/workflows/image.yml', 'name: image\non:\n  push:\n    branches: [main]\npermissions: write-all\njobs:\n  build:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@main\n      - uses: docker/build-push-action@v7\n        with:\n          push: true'), out('1-build.txt', '#7 [3/7] COPY tools/ tools/', '#7 CACHED', '#9 [5/7] RUN python tools/build_index.py', '#9 CACHED'), out('1-again.txt', '#9 [5/7] RUN python tools/build_index.py', '#9 CACHED')]
		}
	},
	'14.2': {
		title: 'Lesson 14.2 · Build cache in CI',
		dir: 'ci',
		steps: { files: [WF, 'out/2-cold.txt', 'out/2-cache.txt', 'out/2-warm.txt', 'out/2-change.txt'] },
		checks: [
			{ name: 'The first build wrote its cache', test: (f) => /writing cache image manifest/.test(file(f, 'out/2-cold.txt')), hint: 'Step 1: add --cache-to type=local,dest=out/cache,mode=max to docker buildx build and save the log with 2> out/2-cold.txt.' },
			{ name: 'The cache folder holds an index and blobs', test: (f) => lines(f, 'out/2-cache.txt').includes('index.json') && lines(f, 'out/2-cache.txt').includes('blobs'), hint: 'Step 1: ls out/cache > out/2-cache.txt after the build. If the folder is empty, check that the builder allows cache export (Docker Desktop does).' },
			{ name: 'The second build imported the cache', test: (f) => /importing cache manifest from/.test(file(f, 'out/2-warm.txt')), hint: 'Step 2: build with --cache-from type=local,src=out/cache and save the log with 2> out/2-warm.txt.' },
			{ name: 'Every step of the second build came from the cache', test: (f) => allCached(file(f, 'out/2-warm.txt')), hint: 'Step 2: build again without changing a file. If a step ran again, a file changed between step 1 and step 2.' },
			{ name: 'After a code change the slow index step was still cached', test: (f) => stepCached(file(f, 'out/2-change.txt'), /build_index/), hint: 'Step 3: change only app/server.py, then build with --cache-from. The Dockerfile must copy tools/ and seed/ before the index step (Lesson 6.4).' },
			{ name: 'The changed code was copied again', test: (f) => stepNo(file(f, 'out/2-change.txt'), /COPY app\//) !== null && !stepCached(file(f, 'out/2-change.txt'), /COPY app\//), hint: 'Step 3: append a line to app/server.py before the build, then save the log with 2> out/2-change.txt.' },
			{ name: 'The workflow reads the GitHub cache', test: (f) => /^\s+cache-from: type=gha\s*$/m.test(wf(f)), hint: 'Step 4: under with: of the build step write cache-from: type=gha.' },
			{ name: 'The workflow writes it with mode=max', test: (f) => /^\s+cache-to: type=gha,mode=max\s*$/m.test(wf(f)), hint: 'Step 4: under with: of the build step write cache-to: type=gha,mode=max.' }
		],
		fixtures: {
			good: [SETUP, TRY('14.2')],
			// a cache that was written but never read, a rebuild that did not use it, and a workflow with the default mode
			bad: [SETUP, w('ci/.github/workflows/image.yml', 'name: image\non: [push]\njobs:\n  build:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: docker/build-push-action@v7\n        with:\n          cache-to: type=gha'), out('2-cold.txt', '#13 exporting cache to client directory', '#13 writing cache image manifest sha256:abc 0.0s done'), out('2-cache.txt', 'blobs', 'index.json'), out('2-warm.txt', '#9 [5/7] RUN python tools/build_index.py', '#9 5.8 indexed 20000 notes'), out('2-change.txt', '#9 [5/7] RUN python tools/build_index.py', '#9 5.8 indexed 20000 notes', '#10 [6/7] COPY app/ app/', '#10 CACHED')]
		}
	},
	'14.3': {
		title: 'Lesson 14.3 · Scanning as a gate',
		dir: 'ci',
		steps: { files: [WF, '.trivyignore', 'out/3-critical.txt', 'out/3-high.txt', 'out/3-high-report.txt', 'out/3-final.txt'] },
		checks: [
			{ name: 'The CRITICAL gate ran and its exit code is saved', test: (f) => num(f, 'out/3-critical.txt') !== null, hint: 'Step 2: run the gate with --severity CRITICAL --exit-code 1, then echo $? > out/3-critical.txt in the very next command.' },
			{ name: 'The gate with HIGH, CRITICAL and fixable findings ran', test: (f) => num(f, 'out/3-high.txt') !== null && /Report Summary|Total:/.test(file(f, 'out/3-high-report.txt')) || (num(f, 'out/3-high.txt') === 0), hint: 'Step 3: run with --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 --quiet > out/3-high-report.txt, then echo $? > out/3-high.txt.' },
			{ name: 'The exit code matches the report', test: (f) => { const c = num(f, 'out/3-high.txt'); const hits = /CVE-\d+-\d+|GHSA-/.test(file(f, 'out/3-high-report.txt')); return c !== null && (c === 0 ? !hits : hits); }, hint: 'Step 3: exit code 1 means the report lists findings, 0 means it lists none. Save the code with echo $? right after the docker run.' },
			{ name: 'Every accepted finding has a reason and a date', test: (f) => { if (num(f, 'out/3-high.txt') === 0) return true; const l = file(f, '.trivyignore').split('\n'); const ids = l.map((x, i) => [x.trim(), i]).filter(([x]) => /^(CVE-\d+-\d+|GHSA-[\w-]+)$/.test(x)); return ids.length > 0 && ids.every(([, i]) => { let j = i - 1; while (j >= 0 && /^(CVE-\d+-\d+|GHSA-[\w-]+)$/.test(l[j].trim())) j--; return j >= 0 && /^#.*\d{4}-\d{2}-\d{2}/.test(l[j].trim()); }); }, hint: 'Step 4: write a comment line above the ID (or the group of IDs) in .trivyignore with the reason and a date such as 2026-12-22.' },
			{ name: 'Every accepted ID is in your report', test: (f) => { const rep = file(f, 'out/3-high-report.txt'); const ids = file(f, '.trivyignore').split('\n').map((x) => x.trim()).filter((x) => x && !x.startsWith('#')); return ids.every((x) => rep.includes(x)); }, hint: 'Step 4: accept only IDs that your own step 3 report lists, not others.' },
			{ name: 'The gate passes once the findings are accepted', test: (f) => num(f, 'out/3-final.txt') === 0, hint: 'Step 5: run the gate again in the folder that holds .trivyignore, then echo $? > out/3-final.txt. It must be 0.' },
			{ name: 'The workflow scans with the pinned Trivy image', test: (f) => /aquasec\/trivy:0\.77\.0\b/.test(wf(f)) && !/aquasec\/trivy(:latest)?(\s|$)/.test(wf(f)), hint: 'Step 6: run aquasec/trivy:0.77.0 in the scan step, never latest and never without a tag.' },
			{ name: 'The scan saves the image by its tag, not by an image ID', test: (f) => /docker save\s+(?!-o)[^\n]*(\$TAGS|\$\{TAGS\}|\S+:[\w.-]+)/.test(wf(f)) && !/imageid|IMAGE_ID/i.test(wf(f)), hint: 'Step 6: docker save $TAGS -o image.tar (or the tag you built). An image ID can fail to save when Docker keeps images in the containerd store, and the tags are what the publish job pushes.' },
				{ name: 'The scan step fails the job on findings', test: (f) => /--exit-code[ =]1\b/.test(wf(f)) && /--severity[ =]\S*(HIGH|CRITICAL)/.test(wf(f)), hint: 'Step 6: add --severity HIGH,CRITICAL and --exit-code 1 to the Trivy command.' },
			{ name: 'Nothing hides a failing scan', test: (f) => wf(f) !== '' && !/continue-on-error/.test(wf(f)) && !/\|\|\s*true/.test(wf(f)) && !/--exit-code[ =]0\b/.test(wf(f)), hint: 'Step 6: remove continue-on-error, || true and --exit-code 0: they turn the gate back into a notebook.' }
		],
		fixtures: {
			good: [SETUP, TRY('14.3')],
			// latest scanner, no exit code, a failure that is hidden, an ID with no reason or date, a gate that still fails
			bad: [SETUP, w('ci/.github/workflows/image.yml', 'name: image\non: [push]\njobs:\n  build:\n    runs-on: ubuntu-latest\n    steps:\n      - name: scan\n        continue-on-error: true\n        run: docker run --rm aquasec/trivy:latest image --input image.tar || true'), out('3-critical.txt', '0'), out('3-high.txt', '1'), out('3-high-report.txt', 'Total: 1 (HIGH: 1, CRITICAL: 0)', 'setuptools CVE-2025-47273 HIGH fixed'), out('3-final.txt', '1'), 'printf "CVE-2025-47273\\nCVE-2026-9999999\\n" > ci/.trivyignore']
		}
	},
	'14.4': {
		title: 'Lesson 14.4 · Tags from Git',
		dir: 'ci',
		steps: { files: [WF, 'out/4-tags.txt', 'out/4-sha.txt', 'out/4-images.txt', 'out/4-label.txt'] },
		checks: [
			{ name: 'The tag list has three tags', test: (f) => lines(f, 'out/4-tags.txt').length === 3, hint: 'Step 2: printf the commit tag, the version and major.minor into out/4-tags.txt, one per line.' },
			{ name: 'The commit tag is sha- plus the first 7 characters of the commit', test: (f) => { const s = file(f, 'out/4-sha.txt').trim(); return /^[0-9a-f]{40}$/.test(s) && lines(f, 'out/4-tags.txt').includes('sha-' + s.slice(0, 7)); }, hint: 'Step 2: sha-$(git rev-parse --short=7 HEAD), and git rev-parse HEAD > out/4-sha.txt.' },
			{ name: 'The version tag comes from Git, without the v', test: (f) => lines(f, 'out/4-tags.txt').some((l) => /^\d+\.\d+\.\d+$/.test(l)), hint: 'Step 2: git describe --tags --exact-match prints v0.1.0; remove the v with ${v#v}. Make the tag first: git tag v0.1.0.' },
			{ name: 'A major.minor tag follows the version', test: (f) => { const l = lines(f, 'out/4-tags.txt'); const v = l.find((x) => /^\d+\.\d+\.\d+$/.test(x)); return !!v && l.includes(v.replace(/\.\d+$/, '')); }, hint: 'Step 2: ${v%.*} cuts the last number: 0.1.0 becomes 0.1.' },
			{ name: 'latest is not one of the tags', test: (f) => lines(f, 'out/4-tags.txt').length > 0 && !lines(f, 'out/4-tags.txt').includes('latest'), hint: 'Step 2: the tags come from Git; latest tells nobody which code is in the image.' },
			{ name: 'One image carries all of these tags', test: (f) => { const have = lines(f, 'out/4-images.txt'); const want = lines(f, 'out/4-tags.txt'); return want.length === 3 && want.every((t) => have.includes(t)); }, hint: 'Step 3: build with one -t dk-m14-notes-api:<tag> for each line of out/4-tags.txt, then docker image ls dk-m14-notes-api --format {{.Tag}} > out/4-images.txt.' },
			{ name: 'The image label names the commit', test: (f) => /^[0-9a-f]{40}$/.test(file(f, 'out/4-label.txt').trim()) && file(f, 'out/4-label.txt').trim() === file(f, 'out/4-sha.txt').trim(), hint: 'Step 3: build with --label org.opencontainers.image.revision=$(git rev-parse HEAD), then save the label with docker image inspect --format.' },
			{ name: 'The workflow takes its tags from docker/metadata-action', test: (f) => /docker\/metadata-action@[0-9a-f]{40}\b/.test(wf(f)) && /type=sha/.test(wf(f)) && /type=semver/.test(wf(f)), hint: 'Step 5: add the metadata step, pinned to a SHA, with type=ref, type=semver and type=sha rules.' },
			{ name: 'The workflow does not make a latest tag', test: (f) => /^\s+flavor:\s*\|?\s*(\n\s+)?latest=false\s*$/m.test(wf(f)), hint: 'Step 5: under with: of the metadata step write flavor: latest=false. The action adds latest on version tags by itself; the tagging policy says we do not push it.' },
				{ name: 'The build step uses the tags and labels it made', test: (f) => /tags:\s*\$\{\{\s*steps\.meta\.outputs\.tags\s*\}\}/.test(wf(f)) && /labels:\s*\$\{\{\s*steps\.meta\.outputs\.labels\s*\}\}/.test(wf(f)), hint: 'Step 5: in the build step write tags: ${{ steps.meta.outputs.tags }} and labels: ${{ steps.meta.outputs.labels }}; the metadata step needs id: meta.' }
		],
		fixtures: {
			good: [SETUP, TRY('14.4')],
			// latest as the only tag, a typed version, no label, a workflow with a fixed tag
			bad: [SETUP, w('ci/.github/workflows/image.yml', 'name: image\non: [push]\njobs:\n  build:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: docker/build-push-action@v7\n        with:\n          tags: ghcr.io/example-org/notes-api:latest'), out('4-tags.txt', 'latest', 'v2-final'), out('4-sha.txt', '0123456789abcdef0123456789abcdef01234567'), out('4-images.txt', 'latest'), out('4-label.txt', '')]
		}
	},
	'14.5': {
		title: 'Lesson 14.5 · Pushing to a registry safely',
		dir: 'ci',
		steps: { files: [WF, 'out/5-ports.txt', 'out/5-feature.txt', 'out/5-gate.txt', 'out/5-empty.txt', 'out/5-main.txt', 'out/5-tag.txt', 'out/5-tags.json'] },
		checks: [
			{ name: 'The registry listens on 127.0.0.1 only', test: (f) => /^127\.0\.0\.1:4550->5000\/tcp$/m.test(file(f, 'out/5-ports.txt')), hint: 'Step 1: -p 127.0.0.1:4550:5000, then docker ps --filter name=dk-m14-registry --format {{.Ports}} > out/5-ports.txt.' },
			{ name: 'A feature branch was built and scanned but not pushed', test: (f) => /^not pushed:/m.test(file(f, 'out/5-feature.txt')) && !/^pushed:/m.test(file(f, 'out/5-feature.txt')), hint: 'Step 2: git checkout -b feature/try, then bash ci.sh > out/5-feature.txt 2>&1. The last line must say not pushed.' },
			{ name: 'A failing scan stopped the push', test: (f) => file(f, 'out/5-gate.txt') !== '' && !/scan passed/.test(file(f, 'out/5-gate.txt')) && !/^pushed:/m.test(file(f, 'out/5-gate.txt')), hint: 'Step 3: on main run GATE_SCAN=\'exit 1\' bash ci.sh > out/5-gate.txt 2>&1. The log must have no scan passed and no pushed line.' },
			{ name: 'The registry was still empty after those two runs', test: (f) => /NAME_UNKNOWN/.test(file(f, 'out/5-empty.txt')), hint: 'Step 3: curl http://127.0.0.1:4550/v2/dk-m14-notes-api/tags/list > out/5-empty.txt before you push from main. Start from an empty registry (step 1).' },
			{ name: 'main pushed after a passing scan', test: (f) => /scan passed/.test(file(f, 'out/5-main.txt')) && /^pushed: sha-[0-9a-f]{7}\b/m.test(file(f, 'out/5-main.txt')), hint: 'Step 4: on main run bash ci.sh > out/5-main.txt 2>&1. If the scan fails, accept or fix its findings first (Lesson 14.3).' },
			{ name: 'A version tag pushed the version tags', test: (f) => /^pushed: sha-[0-9a-f]{7} \d+\.\d+\.\d+ \d+\.\d+\s*$/m.test(file(f, 'out/5-tag.txt')), hint: 'Step 4: git tag v0.2.0 on main, then bash ci.sh > out/5-tag.txt 2>&1. The pushed line must list sha-, 0.2.0 and 0.2.' },
			{ name: 'The registry holds the commit tag and the version, and nothing from the feature branch', test: (f) => { try { const t = JSON.parse(file(f, 'out/5-tags.json')).tags || []; return t.some((x) => /^sha-[0-9a-f]{7}$/.test(x)) && t.some((x) => /^\d+\.\d+\.\d+$/.test(x)) && !t.some((x) => /feature/.test(x)); } catch { return false; } }, hint: 'Step 4: curl .../v2/dk-m14-notes-api/tags/list > out/5-tags.json after both pushes.' },
			{ name: 'packages: write is on the push job only', test: (f) => /packages: write/.test(jobs(wf(f))) && !/packages: write/.test(head(wf(f))) && !/write-all/.test(wf(f)), hint: 'Step 5: put permissions: contents: read and packages: write under the publish job. The top of the file keeps contents: read only.' },
			{ name: 'The push job runs only on the default branch or a version tag, never on a pull request', test: (f) => /^\s+if:.*!=\s*'pull_request'.*(default_branch|refs\/heads\/main).*refs\/tags\//m.test(wf(f)) && /^\s+needs: build\s*$/m.test(wf(f)), hint: 'Step 5: on the publish job write needs: build and if: github.event_name != \'pull_request\' && (the default branch || startsWith(github.ref, \'refs/tags/v\')).' },
			{ name: 'The publish job pushes the scanned image: download, load, push by tag, no rebuild', test: (f) => { const parts = wf(f).split(/^  publish:/m); const pub = parts[1] || ''; const bld = parts[0]; return /actions\/download-artifact@[0-9a-f]{40}\b/.test(pub) && /docker load\s+-i\s+\S+/.test(pub) && /docker push\b/.test(pub) && !/build-push-action|docker (buildx )?build\b/.test(pub) && /actions\/upload-artifact@[0-9a-f]{40}\b/.test(bld) && /if:\s*github\.event_name\s*!=\s*'pull_request'/.test(bld); }, hint: 'Step 5: the build job saves the tags (docker save $TAGS) and uploads image.tar when the event is not a pull request; the publish job downloads it, runs docker load -i image.tar and pushes each tag. No build-push-action in publish.' },
				{ name: 'The login uses the run\'s own token', test: (f) => /docker\/login-action@[0-9a-f]{40}\b/.test(wf(f)) && /password:\s*\$\{\{\s*secrets\.GITHUB_TOKEN\s*\}\}/.test(wf(f)), hint: 'Step 5: docker/login-action pinned to a SHA with password: ${{ secrets.GITHUB_TOKEN }}.' },
			{ name: 'No password is written in the file and no risky trigger is used', test: (f) => wf(f) !== '' && !/docker login/.test(wf(f)) && !/password:\s*(?!\$\{\{)\S/.test(wf(f)) && !/pull_request_target/.test(wf(f)), hint: 'Step 5: remove docker login -p lines and any typed password; secrets appear only as ${{ secrets.NAME }}. Use pull_request, not pull_request_target.' }
		],
		fixtures: {
			good: [SETUP, TRY('14.5')],
			// every permission, a push on pull requests, a moving action, a password typed in the login, a branch that pushed
			bad: [SETUP, w('ci/.github/workflows/image.yml', `name: image\non:\n  pull_request_target:\npermissions: write-all\njobs:\n  publish:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: docker/login-action@main\n        with:\n          password: ${FAKE_PW}\n      - run: docker login ghcr.io -u me -p ${FAKE_PW}`), out('5-ports.txt', '0.0.0.0:4550->5000/tcp'), out('5-feature.txt', 'scan passed', 'pushed: sha-1234567 feature-try'), out('5-gate.txt', 'scan passed', 'pushed: sha-1234567 main'), out('5-empty.txt', '{"name":"x","tags":["main"]}'), out('5-main.txt', 'pushed: sha-1234567 main'), out('5-tag.txt', 'pushed: sha-1234567 main'), out('5-tags.json', '{"name":"x","tags":["feature-try"]}')]
		}
	}
};

const M = 'modules/m14-continuous-integration/';
const PIN = (n, v, sha) => `${n}@${sha} # ${v}`;
const WF_OK = `name: image
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: ${PIN('actions/checkout', 'v7.0.1', '3d3c42e5aac5ba805825da76410c181273ba90b1')}
      - uses: ${PIN('docker/setup-buildx-action', 'v4.4.1', 'f87e5991a6d7451dcb8d9637bfbc97413f497069')}
      - uses: ${PIN('docker/build-push-action', 'v7.4.0', 'c3c9e263c25d99ce0380d002d59b67737d91b0dc')}
        with:
          context: .
          push: false
          load: true
          tags: dk-m14-notes-api:ci
`;
// the 14.1 workflow card: the mistakes the lesson warns about, one message each
const WF_ARGS = {
	require: [
		{ path: 'on', re: /\bpull_request\b/, msg: 'Start the workflow on pull requests: under on: write pull_request:.' },
		{ path: 'on.push.branches', re: /\bmain\b/, msg: 'Also start it on pushes to main: push: with branches: [main].' },
		{ path: 'permissions.contents', re: /^read$/, msg: 'Limit the token at the top of the file: permissions: with contents: read.' },
		{ re: /docker\/build-push-action@/, msg: 'Build the image with docker/build-push-action.' }
	],
	forbid: [
		{ re: /^\s*push:\s*['"]?true\b/mi, msg: 'push: true publishes the image. A pull request build must not push: use push: false.' },
		{ re: /^\s*permissions:\s*write-all\b/m, msg: 'permissions: write-all gives the token everything. A build needs contents: read only.' },
		{ re: /^\s*[\w-]+:\s*['"]?write\b/m, msg: 'No write permission here: reading the code and building the image needs contents: read only.' },
		{ re: /pull_request_target/, msg: 'Use pull_request, not pull_request_target.' },
		{ re: /^\s*-?\s*uses:\s*(?!\.\/)(?!docker:\/\/)(?![^\s@]+@[0-9a-f]{40}(\s|$))\S+/m, msg: 'Pin every action to a full 40-character commit SHA, with the version in a comment: a tag or a branch can be moved.' }
	]
};
const TRIVY = { run: { ref: 'aquasec/trivy:0.77.0' }, want: ['run'], has: ['--rm'] };
const need = (re, msg) => ({ re: new RegExp('^(?!.*' + re.source + ')', re.flags), msg });
const TRIVY_FORBID = [
	need(/\simage\s/, 'Trivy scans an image: add the subcommand image.'),
	need(/--input[ =]\S*image\.tar/, 'Scan the saved file: --input out/image.tar.'),
	need(/--severity[ =](?=\S*\bHIGH\b)(?=\S*\bCRITICAL\b)\S/, 'Add --severity HIGH,CRITICAL: the gate needs both levels.'),
	need(/\s(-v|--volume|--mount)[ =]\S/, 'Mount the folder that holds the file, or the container cannot see it: -v "$PWD":/work -w /work.'),
	need(/--ignore-unfixed/, 'Add --ignore-unfixed: only findings that have a fix stop the build.'),
	need(/--exit-code[ =]1\b/, 'Add --exit-code 1, or the scan prints findings and still exits 0.'),
	{ re: /--exit-code[ =]0\b/, msg: '--exit-code 0 never fails the step. Use 1.' },
	{ re: /aquasec\/trivy(:latest)?(\s|$)/, msg: 'Pin the scanner: aquasec/trivy:0.77.0, never latest.' },
	{ re: /--severity[ =]\S*(LOW|MEDIUM)/, msg: 'LOW and MEDIUM would fail almost every build: this gate is for HIGH and CRITICAL.' }
];
const TRIVY_OK = 'docker run --rm -v "$PWD":/work -w /work aquasec/trivy:0.77.0 image --input out/image.tar --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1';

export const browser = {
	[M + '14-1-building-images-in-ci']: [
		{
			after: 'The cost: you update pins by hand',
			k: 'input',
			title: 'Check: which action references are pinned',
			prompt: 'Each line is an action reference. Write pinned when it uses a full commit SHA that nobody can move, and moving when its owner can change what it runs.',
			validator: 'classify',
			args: { answers: { 'uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1': 'pinned', 'uses: actions/checkout@v7': 'moving', 'uses: docker/build-push-action@main': 'moving', 'uses: docker/setup-buildx-action@f87e5991a6d7451dcb8d9637bfbc97413f497069': 'pinned', 'uses: docker/login-action': 'moving' }, categories: ['pinned', 'moving'] },
			placeholder: 'uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1:\nuses: actions/checkout@v7:\nuses: docker/build-push-action@main:\nuses: docker/setup-buildx-action@f87e5991a6d7451dcb8d9637bfbc97413f497069:\nuses: docker/login-action:',
			prefill: true,
			sample: 'uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1: pinned\nuses: actions/checkout@v7: moving\nuses: docker/build-push-action@main: moving\nuses: docker/setup-buildx-action@f87e5991a6d7451dcb8d9637bfbc97413f497069: pinned\nuses: docker/login-action: moving',
			wrong: 'uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1: pinned\nuses: actions/checkout@v7: pinned\nuses: docker/build-push-action@main: moving\nuses: docker/setup-buildx-action@f87e5991a6d7451dcb8d9637bfbc97413f497069: pinned\nuses: docker/login-action: moving',
			wrongs: [
				'uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1: moving\nuses: actions/checkout@v7: moving\nuses: docker/build-push-action@main: moving\nuses: docker/setup-buildx-action@f87e5991a6d7451dcb8d9637bfbc97413f497069: pinned\nuses: docker/login-action: moving',
				'uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1: pinned\nuses: actions/checkout@v7: moving\nuses: docker/build-push-action@main: pinned\nuses: docker/setup-buildx-action@f87e5991a6d7451dcb8d9637bfbc97413f497069: pinned\nuses: docker/login-action: moving',
				'uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1: pinned\nuses: actions/checkout@v7: moving\nuses: docker/build-push-action@main: moving\nuses: docker/setup-buildx-action@f87e5991a6d7451dcb8d9637bfbc97413f497069: pinned',
				'uses: actions/checkout@v7: moving'
			]
		},
		{
			after: 'hands out everything and is never what a build needs',
			k: 'input',
			title: 'Check: which permissions are too wide',
			prompt: 'Each line is a setting for the token of a build job. Write ok when a build that only reads the code and builds the image needs it, and too wide when it gives away more.',
			validator: 'classify',
			args: { answers: { 'permissions: write-all': 'too wide', 'contents: read': 'ok', 'contents: write': 'too wide', 'packages: write': 'too wide' }, categories: ['ok', 'too wide'] },
			prefill: true,
			placeholder: 'permissions: write-all:\ncontents: read:\ncontents: write:\npackages: write:',
			sample: 'permissions: write-all: too wide\ncontents: read: ok\ncontents: write: too wide\npackages: write: too wide',
			wrong: 'permissions: write-all: ok\ncontents: read: ok\ncontents: write: too wide\npackages: write: too wide',
			wrongs: [
				'permissions: write-all: too wide\ncontents: read: too wide\ncontents: write: too wide\npackages: write: too wide',
				'permissions: write-all: too wide\ncontents: read: ok\ncontents: write: ok\npackages: write: too wide',
				'permissions: write-all: too wide\ncontents: read: ok\ncontents: write: too wide\npackages: write: ok',
				'permissions: write-all: too wide\ncontents: read: ok\ncontents: write: too wide'
			]
		},
		{
			after: 'Building is safe for any pull request',
			k: 'input',
			title: 'Check: write the build workflow',
			prompt: 'Write the workflow file: it starts on pull requests and on pushes to main, the token can only read contents, and one job checks out the code, sets up Buildx and builds the image without pushing it. Pin every action to a full commit SHA.',
			validator: 'workflow',
			args: WF_ARGS,
			prefill: true,
			placeholder: 'name: image\n',
			sample: WF_OK,
			wrong: 'name: image\non:\n  pull_request:\njobs:\n  build:\n    steps:\n      - uses: actions/checkout',
			alsoOk: [
				WF_OK.replace('branches: [main]', "branches: ['main']"),
					WF_OK.replace('    runs-on: ubuntu-latest', '    runs-on: ubuntu-latest\n    timeout-minutes: 15')
				],
				wrongs: [
					WF_OK.replace('push: false', 'push: true'),
					WF_OK.replace('permissions:\n  contents: read', 'permissions: write-all'),
					WF_OK.replace('permissions:\n  contents: read\n', ''),
					WF_OK.replace('permissions:\n  contents: read', 'permissions:\n  contents: write'),
					WF_OK.replace(/@[0-9a-f]{40} # v[\d.]+/g, '@main'),
					WF_OK.replace('  pull_request:\n', ''),
					WF_OK.replace('pull_request:', 'pull_request_target:'),
					'name: image\non:\n  pull_request:\n',
				'name: image\njobs:\n  build:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
				'name: image\non: [pull_request]\njobs:\n  build:\n    runs-on: ubuntu-latest\n',
				WF_OK.replace('runs-on: ubuntu-latest', 'name: build'),
				WF_OK.replace('actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1', 'actions/checkout'),
				WF_OK.replace('      - uses: docker/setup-buildx-action', '      - uses: docker/setup-buildx-action\n        run: docker buildx version\n      - uses: docker/x'),
				'name: image\non: [pull_request]\njobs:\n  build:\n    runs-on: ubuntu-latest\n    steps:\n      - name: nothing'
			]
		}
	],
	[M + '14-2-build-cache-in-ci']: [
		{
			after: '`--cache-to` says where to write the cache after the build',
			k: 'input',
			title: 'Check: build with a cache',
			prompt: 'Write the command that builds the current folder with Buildx, reads the cache from the folder out/cache, and writes every layer of every stage back to it.',
			validator: 'dockerCommand',
			args: {
				want: ['buildx', 'build'], has: ['--cache-from', '--cache-to'],
				match: { '--cache-from': /^type=local(?=.*\bsrc=out\/cache\/?(,|$))/, '--cache-to': /^type=local(?=.*\bdest=out\/cache\/?(,|$))(?=.*\bmode=max\b)/ },
				matchHint: { '--cache-from': 'read the folder the prompt names: type=local,src=out/cache', '--cache-to': 'write the same folder with every layer: type=local,dest=out/cache,mode=max' },
				forbid: [{ re: /--no-cache\b/, msg: '--no-cache turns the cache off, so there is nothing to export or import.' }]
			},
			prefill: true,
			placeholder: 'docker buildx build .',
			sample: 'docker buildx build --cache-from type=local,src=out/cache --cache-to type=local,dest=out/cache,mode=max .',
			alsoOk: [
				'docker buildx build --cache-to type=local,dest=out/cache,mode=max --cache-from type=local,src=out/cache --load -t dk-m14-notes-api:ci .',
				'docker buildx build --cache-from=type=local,src=out/cache --cache-to=type=local,dest=out/cache,mode=max .',
				'docker buildx build --cache-from type=local,src=out/cache --cache-to type=local,mode=max,dest=out/cache .'
			],
			wrong: 'docker buildx build --cache-to type=local,dest=out/cache,mode=max .',
			wrongs: [
				'docker buildx build --cache-from type=local,src=out/cache .',
				'docker buildx build --cache-from type=local,src=out/cache --cache-to type=local,dest=out/cache .',
				'docker buildx build --cache-from type=local,src=out/cache --cache-to type=local,dest=out/cache,mode=min .',
				'docker buildx build --no-cache --cache-from type=local,src=out/cache --cache-to type=local,dest=out/cache,mode=max .',
				'docker build --cache-from type=local,src=out/cache --cache-to type=local,dest=out/cache,mode=max .',
				'docker buildx build --cache-from out/cache --cache-to out/cache,mode=max .',
					'docker buildx build --cache-from type=gha --cache-to type=gha,mode=max .',
					'docker buildx build --cache-from type=local,src=cache --cache-to type=local,dest=cache,mode=max .',
					'docker buildx build --cache-from type=local,src=/tmp/c --cache-to type=local,dest=out/cache,mode=max .'
			]
		},
		{
			after: 'The default, `min`, exports only the layers',
			k: 'input',
			title: 'Check: which lines read and which write',
			prompt: 'Each line is a cache option. Write reads when it takes a cache into the build, and writes when it saves one after the build.',
			validator: 'classify',
			args: { answers: { 'cache-from: type=gha': 'reads', 'cache-to: type=gha,mode=max': 'writes', 'cache-to: type=local,dest=out/cache': 'writes', 'cache-from: type=local,src=out/cache': 'reads' }, categories: ['reads', 'writes'] },
			prefill: true,
			placeholder: 'cache-from: type=gha:\ncache-to: type=gha,mode=max:\ncache-to: type=local,dest=out/cache:\ncache-from: type=local,src=out/cache:',
			sample: 'cache-from: type=gha: reads\ncache-to: type=gha,mode=max: writes\ncache-to: type=local,dest=out/cache: writes\ncache-from: type=local,src=out/cache: reads',
			wrong: 'cache-from: type=gha: writes\ncache-to: type=gha,mode=max: writes\ncache-to: type=local,dest=out/cache: writes\ncache-from: type=local,src=out/cache: reads',
			wrongs: [
				'cache-from: type=gha: reads\ncache-to: type=gha,mode=max: reads\ncache-to: type=local,dest=out/cache: writes\ncache-from: type=local,src=out/cache: reads',
				'cache-from: type=gha: reads\ncache-to: type=gha,mode=max: writes\ncache-to: type=local,dest=out/cache: reads\ncache-from: type=local,src=out/cache: reads',
				'cache-from: type=gha: reads\ncache-to: type=gha,mode=max: writes\ncache-to: type=local,dest=out/cache: writes\ncache-from: type=local,src=out/cache: writes',
				'cache-from: type=gha: reads\ncache-to: type=gha,mode=max: writes'
			]
		},
		{
			after: 'Use `max` for a multi-stage Dockerfile',
			k: 'input',
			title: 'Check: min or max',
			prompt: 'For each mode write final when it exports only the layers of the final image, and all when it also exports the layers of build stages that are not in the image.',
			validator: 'classify',
			args: { answers: { 'mode=min': 'final', 'mode=max': 'all' }, categories: ['final', 'all'] },
			prefill: true,
			placeholder: 'mode=min:\nmode=max:',
			sample: 'mode=min: final\nmode=max: all',
			wrong: 'mode=min: all\nmode=max: final',
			wrongs: ['mode=min: all\nmode=max: all', 'mode=min: final\nmode=max: final', 'mode=min: final', 'mode=min: final\nmode=max: min']
		}
	],
	[M + '14-3-scanning-as-a-gate']: [
		{
			after: 'Trivy has an option for it',
			k: 'input',
			title: 'Check: write the gate command',
			prompt: 'Write the command that runs the pinned Trivy 0.77.0 as a container, scans the saved image out/image.tar, looks at HIGH and CRITICAL findings that have a fix, and fails with exit code 1 when it finds any.',
			validator: 'dockerCommand',
			args: { ...TRIVY, forbid: TRIVY_FORBID },
			prefill: true,
			placeholder: 'docker run --rm aquasec/trivy:0.77.0 image',
			sample: TRIVY_OK,
			alsoOk: [
				'docker run --rm -v "$PWD":/work -w /work aquasec/trivy:0.77.0 image --input out/image.tar --severity CRITICAL,HIGH --ignore-unfixed --exit-code=1',
				'docker run --rm --label course=docker -v dk-m14-trivy-cache:/root/.cache -v "$PWD":/work -w /work aquasec/trivy:0.77.0 image --input out/image.tar --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 --quiet',
				'docker run --rm --volume "$PWD":/work aquasec/trivy:0.77.0 image --input /work/out/image.tar --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1'
			],
			wrong: TRIVY_OK.replace('aquasec/trivy:0.77.0', 'aquasec/trivy:latest'),
			wrongs: [
				TRIVY_OK.replace('aquasec/trivy:0.77.0', 'aquasec/trivy'),
				TRIVY_OK.replace(' --exit-code 1', ''),
				TRIVY_OK.replace('--exit-code 1', '--exit-code 0'),
				TRIVY_OK.replace(' --ignore-unfixed', ''),
				TRIVY_OK.replace('HIGH,CRITICAL', 'LOW,MEDIUM'),
				TRIVY_OK.replace(' --input out/image.tar', ''),
				TRIVY_OK.replace('HIGH,CRITICAL', 'CRITICAL'),
				TRIVY_OK.replace(' -v "$PWD":/work -w /work', ''),
				'trivy image --input out/image.tar --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1',
				TRIVY_OK.replace(' image --input', ' --input')
			]
		},
		{
			after: 'A scan after the push is a notebook again',
			k: 'input',
			title: 'Check: gate or notebook',
			prompt: 'Each line is how a pipeline uses the scan. Write gate when a finding stops the image from being published, and notebook when the scan only records it.',
			validator: 'classify',
			args: { answers: { 'build, scan, push': 'gate', 'build, push, scan': 'notebook', 'trivy with --exit-code 1': 'gate', 'trivy without --exit-code': 'notebook', 'scan step with continue-on-error: true': 'notebook', 'scan step ending in || true': 'notebook' }, categories: ['gate', 'notebook'] },
			prefill: true,
			placeholder: 'build, scan, push:\nbuild, push, scan:\ntrivy with --exit-code 1:\ntrivy without --exit-code:\nscan step with continue-on-error: true:\nscan step ending in || true:',
			sample: 'build, scan, push: gate\nbuild, push, scan: notebook\ntrivy with --exit-code 1: gate\ntrivy without --exit-code: notebook\nscan step with continue-on-error: true: notebook\nscan step ending in || true: notebook',
			wrong: 'build, scan, push: gate\nbuild, push, scan: gate\ntrivy with --exit-code 1: gate\ntrivy without --exit-code: notebook\nscan step with continue-on-error: true: notebook\nscan step ending in || true: notebook',
			wrongs: [
				'build, scan, push: notebook\nbuild, push, scan: notebook\ntrivy with --exit-code 1: gate\ntrivy without --exit-code: notebook\nscan step with continue-on-error: true: notebook\nscan step ending in || true: notebook',
				'build, scan, push: gate\nbuild, push, scan: notebook\ntrivy with --exit-code 1: gate\ntrivy without --exit-code: gate\nscan step with continue-on-error: true: notebook\nscan step ending in || true: notebook',
				'build, scan, push: gate\nbuild, push, scan: notebook\ntrivy with --exit-code 1: gate\ntrivy without --exit-code: notebook\nscan step with continue-on-error: true: gate\nscan step ending in || true: notebook',
				'build, scan, push: gate\nbuild, push, scan: notebook\ntrivy with --exit-code 1: gate\ntrivy without --exit-code: notebook\nscan step with continue-on-error: true: notebook\nscan step ending in || true: gate'
			]
		}
	],
	[M + '14-4-tags-from-git']: [
		{
			after: 'The first row is the one to rely on',
			k: 'input',
			title: 'Check: which tags trace back to a commit',
			prompt: 'Each line is an image reference. Write traceable when it comes from Git and points to known code, and weak when it is typed by hand or tells nobody which code it holds.',
			validator: 'classify',
			args: { answers: { 'dk-m14-notes-api:sha-11bba2a': 'traceable', 'dk-m14-notes-api:0.1.0': 'traceable', 'dk-m14-notes-api:pr-42': 'traceable', 'dk-m14-notes-api:latest': 'weak', 'dk-m14-notes-api:v2-final': 'weak', 'dk-m14-notes-api:fixed': 'weak' }, categories: ['traceable', 'weak'] },
			prefill: true,
			placeholder: 'dk-m14-notes-api:sha-11bba2a:\ndk-m14-notes-api:0.1.0:\ndk-m14-notes-api:pr-42:\ndk-m14-notes-api:latest:\ndk-m14-notes-api:v2-final:\ndk-m14-notes-api:fixed:',
			sample: 'dk-m14-notes-api:sha-11bba2a: traceable\ndk-m14-notes-api:0.1.0: traceable\ndk-m14-notes-api:pr-42: traceable\ndk-m14-notes-api:latest: weak\ndk-m14-notes-api:v2-final: weak\ndk-m14-notes-api:fixed: weak',
			wrong: 'dk-m14-notes-api:sha-11bba2a: traceable\ndk-m14-notes-api:0.1.0: traceable\ndk-m14-notes-api:pr-42: traceable\ndk-m14-notes-api:latest: traceable\ndk-m14-notes-api:v2-final: weak\ndk-m14-notes-api:fixed: weak',
			wrongs: [
				'dk-m14-notes-api:sha-11bba2a: weak\ndk-m14-notes-api:0.1.0: traceable\ndk-m14-notes-api:pr-42: traceable\ndk-m14-notes-api:latest: weak\ndk-m14-notes-api:v2-final: weak\ndk-m14-notes-api:fixed: weak',
				'dk-m14-notes-api:sha-11bba2a: traceable\ndk-m14-notes-api:0.1.0: weak\ndk-m14-notes-api:pr-42: traceable\ndk-m14-notes-api:latest: weak\ndk-m14-notes-api:v2-final: weak\ndk-m14-notes-api:fixed: weak',
				'dk-m14-notes-api:sha-11bba2a: traceable\ndk-m14-notes-api:0.1.0: traceable\ndk-m14-notes-api:pr-42: traceable\ndk-m14-notes-api:latest: weak\ndk-m14-notes-api:v2-final: traceable\ndk-m14-notes-api:fixed: weak',
				'dk-m14-notes-api:sha-11bba2a: traceable\ndk-m14-notes-api:0.1.0: traceable\ndk-m14-notes-api:pr-42: traceable\ndk-m14-notes-api:latest: weak\ndk-m14-notes-api:v2-final: weak\ndk-m14-notes-api:fixed: traceable',
				'dk-m14-notes-api:latest: weak'
			]
		},
		{
			after: 'The build step then uses',
			k: 'input',
			title: 'Check: tag the image from Git',
			prompt: 'The commit starts with 1234567 and the Git tag is v0.1.0. Write the command that builds the current folder, loads the image into Docker and gives it two tags: dk-m14-notes-api:sha-1234567 and dk-m14-notes-api:0.1.0.',
			validator: 'dockerCommand',
			args: {
				want: ['buildx', 'build'], has: [['-t', '--tag'], '--load'],
				forbid: [
					need(/dk-m14-notes-api:sha-1234567\b/, 'Tag the commit too: one of the two tags is sha-1234567.'),
					need(/dk-m14-notes-api:0\.1\.0\b/, 'Tag the version, without the v: dk-m14-notes-api:0.1.0.'),
					{ re: /:latest\b/, msg: 'latest says nothing about the code. Use the tags from Git.' },
					{ re: /:v0\.1\.0\b/, msg: 'The image tag has no v: 0.1.0 (the Git tag is v0.1.0).' }
				]
			},
			prefill: true,
			placeholder: 'docker buildx build .',
			sample: 'docker buildx build --load -t dk-m14-notes-api:sha-1234567 -t dk-m14-notes-api:0.1.0 .',
			alsoOk: [
				'docker buildx build -t dk-m14-notes-api:0.1.0 -t dk-m14-notes-api:sha-1234567 --load .',
				'docker buildx build --load --tag dk-m14-notes-api:sha-1234567 --tag dk-m14-notes-api:0.1.0 --label course=docker .',
				'docker buildx build --load -t dk-m14-notes-api:sha-1234567 -t dk-m14-notes-api:0.1.0 -t dk-m14-notes-api:0.1 .'
			],
			wrong: 'docker buildx build --load -t dk-m14-notes-api:latest .',
			wrongs: [
				'docker buildx build --load -t dk-m14-notes-api:sha-1234567 .',
				'docker buildx build --load -t dk-m14-notes-api:0.1.0 .',
				'docker buildx build --load -t dk-m14-notes-api:sha-1234567 -t dk-m14-notes-api:v0.1.0 .',
				'docker buildx build --load -t dk-m14-notes-api:sha-1234567 -t dk-m14-notes-api:0.1.0 -t dk-m14-notes-api:latest .',
				'docker buildx build -t dk-m14-notes-api:sha-1234567 -t dk-m14-notes-api:0.1.0 .',
				'docker build --load -t dk-m14-notes-api:sha-1234567 -t dk-m14-notes-api:0.1.0 .'
			]
		}
	],
	[M + '14-5-pushing-to-a-registry-safely']: [
		{
			after: 'In the workflow it is one `if:` on the push job',
			k: 'input',
			title: 'Check: which runs may push',
			prompt: 'Each line is a run of your pipeline. Write push when it may publish the image, and no push when it must only build and scan.',
			validator: 'classify',
			args: { answers: { 'pull request from a fork': 'no push', 'pull request from your own branch': 'no push', 'push to main': 'push', 'push of the tag v0.2.0': 'push', 'push to feature/try': 'no push' }, categories: ['push', 'no push'] },
			prefill: true,
			placeholder: 'pull request from a fork:\npull request from your own branch:\npush to main:\npush of the tag v0.2.0:\npush to feature/try:',
			sample: 'pull request from a fork: no push\npull request from your own branch: no push\npush to main: push\npush of the tag v0.2.0: push\npush to feature/try: no push',
			wrong: 'pull request from a fork: push\npull request from your own branch: no push\npush to main: push\npush of the tag v0.2.0: push\npush to feature/try: no push',
			wrongs: [
				'pull request from a fork: no push\npull request from your own branch: push\npush to main: push\npush of the tag v0.2.0: push\npush to feature/try: no push',
				'pull request from a fork: no push\npull request from your own branch: no push\npush to main: no push\npush of the tag v0.2.0: push\npush to feature/try: no push',
				'pull request from a fork: no push\npull request from your own branch: no push\npush to main: push\npush of the tag v0.2.0: no push\npush to feature/try: no push',
				'pull request from a fork: no push\npull request from your own branch: no push\npush to main: push\npush of the tag v0.2.0: push\npush to feature/try: push',
				'push to main: push'
			]
		},
		{
			after: 'Write `packages: write` on the **job that pushes**',
			k: 'input',
			title: 'Check: where packages: write belongs',
			prompt: 'Each line says where a permission is written. Write right when it follows the lesson, and too wide when it gives the whole workflow more than it needs.',
			validator: 'classify',
			args: { answers: { 'packages: write on the publish job': 'right', 'packages: write at the top of the file': 'too wide', 'contents: read at the top of the file': 'right', 'permissions: write-all at the top of the file': 'too wide', 'packages: write on the build job': 'too wide' }, categories: ['right', 'too wide'] },
			prefill: true,
			placeholder: 'packages: write on the publish job:\npackages: write at the top of the file:\ncontents: read at the top of the file:\npermissions: write-all at the top of the file:\npackages: write on the build job:',
			sample: 'packages: write on the publish job: right\npackages: write at the top of the file: too wide\ncontents: read at the top of the file: right\npermissions: write-all at the top of the file: too wide\npackages: write on the build job: too wide',
			wrong: 'packages: write on the publish job: right\npackages: write at the top of the file: right\ncontents: read at the top of the file: right\npermissions: write-all at the top of the file: too wide\npackages: write on the build job: too wide',
			wrongs: [
				'packages: write on the publish job: too wide\npackages: write at the top of the file: too wide\ncontents: read at the top of the file: right\npermissions: write-all at the top of the file: too wide\npackages: write on the build job: too wide',
				'packages: write on the publish job: right\npackages: write at the top of the file: too wide\ncontents: read at the top of the file: right\npermissions: write-all at the top of the file: right\npackages: write on the build job: too wide',
				'packages: write on the publish job: right\npackages: write at the top of the file: too wide\ncontents: read at the top of the file: right\npermissions: write-all at the top of the file: too wide\npackages: write on the build job: right',
				'packages: write on the publish job: right\npackages: write at the top of the file: too wide\ncontents: read at the top of the file: too wide\npermissions: write-all at the top of the file: too wide\npackages: write on the build job: too wide'
			]
		},
		{
			after: 'The old shape `docker login -u name -p the-password` is wrong twice',
			k: 'input',
			title: 'Check: sign in without a typed password',
			prompt: 'A script has to sign in to ghcr.io as octocat. The token is in a file or a variable, not in the command. Write the docker login command that reads the password from standard input.',
			validator: 'dockerCommand',
			args: {
				want: ['login'], has: ['--password-stdin'],
				forbid: [
					{ re: /(^|\s)(-p|--password)(\s|=|$)/, msg: 'Never put the password in the command: it lands in the history and the log. Use --password-stdin.' },
					need(/(-u|--username)[ =]\S+/, 'Name the user: -u octocat.'),
					need(/\bghcr\.io\b/, 'Name the registry: ghcr.io.')
				]
			},
			prefill: true,
			placeholder: 'docker login',
			sample: 'docker login ghcr.io -u octocat --password-stdin',
			alsoOk: ['docker login ghcr.io --username octocat --password-stdin', 'docker login --username=octocat --password-stdin ghcr.io', 'docker login ghcr.io -u "$GITHUB_ACTOR" --password-stdin'],
			wrong: `docker login ghcr.io -u octocat -p ${FAKE_PW}`,
			wrongs: [
				`docker login ghcr.io -u octocat --password ${FAKE_PW}`,
				`docker login ghcr.io -u octocat --password=${FAKE_PW}`,
				'docker login ghcr.io -u octocat',
				'docker login ghcr.io --password-stdin',
				'docker login -u octocat --password-stdin',
				`docker login ghcr.io -u octocat -p ${FAKE_PW} --password-stdin`
			]
		}
	]
};
