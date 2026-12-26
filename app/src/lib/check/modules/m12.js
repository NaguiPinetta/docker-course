// Module 12 · Container registries. Every lesson works in ~/docker-practice/registry (made by
// practice/m12-registry.sh) and saves the output of its commands in registry/out/; the local checks read those
// files (and compose.prod.yaml in 12.5). Good fixtures run the Try it for real (practice/solutions/12.N/try.sh):
// a throwaway registry:3.1.5 container dk-m12-test-<pid> published on 127.0.0.1:4539 only, with its own volume,
// image names dk-m12-test-<pid>…, and nothing is ever pushed outside this computer (12.1 only reads Docker Hub
// anonymously). The scripts remove the container, the volume and every image name they made. Bad fixtures write
// the files a learner would have after a typical mistake and start no registry.

const SETUP = 'bash "$COURSE/practice/m12-registry.sh"';
const TRY = (n) => `bash "$COURSE/practice/solutions/${n}/try.sh"`;
const out = (p, ...lines) => `printf '%s\\n' ${lines.map((l) => `'${l}'`).join(' ')} > registry/out/${p}`;
const file = (f, p) => f.files?.[p] || '';
const lines = (f, p) => file(f, p).split('\n').map((l) => l.trim()).filter(Boolean);
const HEX = /sha256:[0-9a-f]{64}/;
const HOST = '127\\.0\\.0\\.1:45\\d\\d';
// "tag sha256:..." lines of the 12.3 files, as a Map tag -> digest
const tagMap = (f, p) => new Map(lines(f, p).map((l) => l.split(/\s+/)).filter((x) => x.length === 2 && HEX.test(x[1])));
// a fake but well-formed digest for the bad fixtures
const D1 = 'sha256:' + 'a1b2c3d4'.repeat(8);
const D2 = 'sha256:' + 'e5f6a7b8'.repeat(8);

export const local = {
	'12.1': {
		title: 'Lesson 12.1 · Docker Hub',
		dir: 'registry',
		steps: { files: ['out/1-name.txt', 'out/1-limit.txt', 'out/1-search.txt', 'out/1-names.txt'] },
		checks: [
			{ name: 'The full name of an official image was read from Docker Hub', test: (f) => /docker\.io\/library\/python:3\.15-slim-trixie/.test(file(f, 'out/1-name.txt')), hint: 'Step 2: docker buildx imagetools inspect python:3.15-slim-trixie | head -3 > out/1-name.txt. The Name line starts with docker.io/library/.' },
			{ name: 'The pull allowance was read from the response headers', test: (f) => /^ratelimit-limit: \d+;w=\d+/mi.test(file(f, 'out/1-limit.txt')) && /^ratelimit-remaining: \d+;w=\d+/mi.test(file(f, 'out/1-limit.txt')), hint: 'Step 3: run both commands, token first. If out/1-limit.txt is empty, the token request failed: check your network and run the first command alone to see its output.' },
			{ name: 'The search found the official python image', test: (f) => /^python\s.*\[OK\]/m.test(file(f, 'out/1-search.txt')), hint: 'Step 4: docker search --limit 5 --filter is-official=true python > out/1-search.txt.' },
			{ name: 'Your image has a Docker Hub name: namespace/name:tag, no registry host', test: (f) => lines(f, 'out/1-names.txt').some((l) => /^[a-z0-9_-]+\/[a-z0-9._-]+:[\w.-]+\s/.test(l)), hint: 'Step 5: docker tag dk-m12-notes-api:0.1.0 acme/notes-api:0.1.0, then list both names into out/1-names.txt.' },
			{ name: 'The Hub name carries a version, not latest', test: (f) => { const l = lines(f, 'out/1-names.txt').filter((x) => /^[a-z0-9_-]+\/[a-z0-9._-]+:/.test(x)); return l.length > 0 && l.every((x) => !/:latest\s/.test(x)); }, hint: 'Step 5: write the tag yourself: acme/notes-api:0.1.0. Without a tag, docker tag makes latest.' },
			{ name: 'Both names point to the same image', test: (f) => { const ids = lines(f, 'out/1-names.txt').map((l) => l.split(/\s+/)[1]); return ids.length >= 2 && new Set(ids).size === 1; }, hint: 'Step 5: docker tag adds a second name to the same image; both rows must show the same ID.' }
		],
		fixtures: {
			good: [SETUP, TRY('12.1')],
			// no namespace and latest, an empty limit file (no network), nothing searched
			bad: [SETUP, out('1-name.txt', 'Name:      python:3.15-slim-trixie'), 'printf "" > registry/out/1-limit.txt', out('1-search.txt', 'Error response from daemon: no results'), out('1-names.txt', 'dk-m12-notes-api:0.1.0 aaaaaaaaaaaa', 'dk-m12-notes-api:latest bbbbbbbbbbbb')]
		}
	},
	'12.2': {
		title: 'Lesson 12.2 · Other registries',
		dir: 'registry',
		steps: { files: ['out/2-ps.txt', 'out/2-empty.txt', 'out/2-push.txt', 'out/2-catalog.txt', 'out/2-tags.txt', 'out/2-pull.txt'] },
		checks: [
			{ name: 'The registry container is published on 127.0.0.1 only and labelled', test: (f) => { const l = lines(f, 'out/2-ps.txt'); return l.length === 1 && /^dk-m12-\S+ /.test(l[0]) && new RegExp(`(^| )${HOST}->5000/tcp`).test(l[0]) && !/0\.0\.0\.0|\[::\]/.test(l[0]) && /\sdocker$/.test(l[0]); }, hint: 'Step 1: docker run -d --name dk-m12-registry --label course=docker -p 127.0.0.1:4530:5000 ... registry:3.1.5. The ports column must start with 127.0.0.1.' },
			{ name: 'The new registry was empty', test: (f) => /^\{"repositories":\s*\[\]\}$/.test(file(f, 'out/2-empty.txt').trim()), hint: 'Step 2: curl -s http://127.0.0.1:4530/v2/_catalog > out/2-empty.txt, before you push anything.' },
			{ name: 'The push went to the local registry, named with its host', test: (f) => new RegExp(`The push refers to repository \\[${HOST}/\\S+\\]`).test(file(f, 'out/2-push.txt')) && HEX.test(file(f, 'out/2-push.txt')), hint: 'Step 3: docker tag dk-m12-notes-api:0.1.0 127.0.0.1:4530/notes/api:0.1.0 first, then docker push that name. A name without the host goes to Docker Hub.' },
			{ name: 'The registry lists the repository notes/api', test: (f) => /"notes\/api"/.test(file(f, 'out/2-catalog.txt')), hint: 'Step 4: curl -s http://127.0.0.1:4530/v2/_catalog > out/2-catalog.txt after the push.' },
			{ name: 'The tag 0.1.0 is in the registry', test: (f) => /"tags":\s*\[[^\]]*"0\.1\.0"/.test(file(f, 'out/2-tags.txt')), hint: 'Step 4: curl -s http://127.0.0.1:4530/v2/notes/api/tags/list > out/2-tags.txt.' },
			{ name: 'The image was pulled back from the local registry', test: (f) => /Pulling from notes\/api/.test(file(f, 'out/2-pull.txt')) && /Downloaded newer image for 127\.0\.0\.1:45\d\d\/notes\/api:0\.1\.0/.test(file(f, 'out/2-pull.txt')), hint: 'Step 5: remove both local names first (docker image rm ... dk-m12-notes-api:0.1.0), then docker pull 127.0.0.1:4530/notes/api:0.1.0 > out/2-pull.txt 2>&1.' }
		],
		fixtures: {
			good: [SETUP, TRY('12.2')],
			// published to every interface, the push went to Hub without a host, nothing in the registry
			bad: [SETUP, out('2-ps.txt', 'dk-m12-registry 0.0.0.0:4530->5000/tcp, [::]:4530->5000/tcp docker'), out('2-empty.txt', '{"repositories":[]}'), out('2-push.txt', 'The push refers to repository [docker.io/notes/api]', 'denied: requested access to the resource is denied'), out('2-catalog.txt', '{"repositories":[]}'), out('2-tags.txt', '{"name":"notes/api","tags":[]}'), out('2-pull.txt', 'Error response from daemon: pull access denied for notes/api')]
		}
	},
	'12.3': {
		title: 'Lesson 12.3 · Image tagging best practices',
		dir: 'registry',
		steps: { files: ['out/3-sha.txt', 'out/3-same.txt', 'out/3-release.txt', 'out/3-scratch.txt', 'out/3-tags.txt'] },
		checks: [
			{ name: 'A tag with the Git commit was pushed', test: (f) => { const sha = file(f, 'out/3-sha.txt').trim(); return /^[0-9a-f]{7,12}$/.test(sha) && tagMap(f, 'out/3-same.txt').has(`sha-${sha}`); }, hint: 'Steps 1 and 2: git rev-parse --short HEAD > out/3-sha.txt, then tag and push sha-<that id> and list it in out/3-same.txt.' },
			{ name: '0.1.0, 0.1 and the commit tag point to one image', test: (f) => { const m = tagMap(f, 'out/3-same.txt'); return m.has('0.1.0') && m.has('0.1') && m.size >= 3 && new Set(m.values()).size === 1; }, hint: 'Step 2: tag the same local image three times and push each name; the three digests must match.' },
			{ name: 'After the release, 0.1.0 still has its old digest', test: (f) => { const a = tagMap(f, 'out/3-same.txt').get('0.1.0'); const b = tagMap(f, 'out/3-release.txt').get('0.1.0'); return !!a && a === b; }, hint: 'Step 3: the new build is 0.1.1. Never push it as 0.1.0: a release tag is written once.' },
			{ name: 'The minor tag 0.1 moved to the new release', test: (f) => { const m = tagMap(f, 'out/3-release.txt'); return m.has('0.1.1') && m.get('0.1') === m.get('0.1.1') && m.get('0.1') !== m.get('0.1.0'); }, hint: 'Step 3: tag the 0.1.1 image as 0.1 too and push it; then 0.1 and 0.1.1 show one digest and 0.1.0 another.' },
			{ name: 'A tag that was pushed twice changed its digest', test: (f) => { const l = lines(f, 'out/3-scratch.txt').map((x) => x.split(/\s+/)); return l.length === 2 && HEX.test(l[0][1]) && HEX.test(l[1][1]) && l[0][1] !== l[1][1]; }, hint: 'Step 4: push the scratch tag with the 0.1.0 image, note the digest, then push it again with the 0.1.1 image and note it again. Two different digests show that a tag is only a name.' },
			{ name: 'The registry has no latest tag', test: (f) => { const t = file(f, 'out/3-tags.txt'); return /"tags":\s*\[/.test(t) && !/"latest"/.test(t) && /"0\.1\.1"/.test(t); }, hint: 'Step 5: curl -s http://127.0.0.1:4530/v2/notes/api/tags/list > out/3-tags.txt. If latest is listed, you pushed a name without a tag.' }
		],
		fixtures: {
			good: [SETUP, TRY('12.3')],
			// the release overwrote 0.1.0, the minor tag did not move, latest was pushed
			bad: [SETUP, out('3-sha.txt', '7d938ad'), out('3-same.txt', `0.1.0 ${D1}`, `0.1 ${D1}`, `latest ${D1}`), out('3-release.txt', `0.1.0 ${D2}`, `0.1 ${D1}`, `0.1.1 ${D2}`), out('3-scratch.txt', `first ${D1}`, `second ${D1}`), out('3-tags.txt', '{"name":"notes/api","tags":["0.1","0.1.0","0.1.1","latest"]}')]
		}
	},
	'12.4': {
		title: 'Lesson 12.4 · Multi-platform images with buildx',
		dir: 'registry',
		steps: { files: ['out/4-platforms.txt', 'out/4-build.txt', 'out/4-inspect.txt', 'out/4-digests.txt', 'out/4-run.txt', 'out/4-trap.txt'] },
		checks: [
			{ name: 'Your builder lists linux/amd64 and linux/arm64', test: (f) => /^Platforms:/m.test(file(f, 'out/4-platforms.txt')) && /linux\/amd64/.test(file(f, 'out/4-platforms.txt')) && /linux\/arm64/.test(file(f, 'out/4-platforms.txt')), hint: 'Step 1: docker buildx inspect | grep -i platforms > out/4-platforms.txt. If one platform is missing, your builder cannot build for it: read the lesson note on builders.' },
			{ name: 'The build pushed one tag for two platforms', test: (f) => new RegExp(`pushing manifest for ${HOST}/notes/api:0\\.2\\.0`).test(file(f, 'out/4-build.txt')), hint: 'Step 3: docker buildx build -f Dockerfile.cross --platform linux/amd64,linux/arm64 ... -t 127.0.0.1:4530/notes/api:0.2.0 --push . > out/4-build.txt 2>&1. Without --push nothing is sent to the registry.' },
			{ name: 'The tag is an index with an amd64 and an arm64 entry', test: (f) => /application\/vnd\.oci\.image\.index\.v1\+json/.test(file(f, 'out/4-inspect.txt')) && /Platform:\s+linux\/amd64/.test(file(f, 'out/4-inspect.txt')) && /Platform:\s+linux\/arm64/.test(file(f, 'out/4-inspect.txt')), hint: 'Step 4: docker buildx imagetools inspect 127.0.0.1:4530/notes/api:0.2.0 > out/4-inspect.txt. An index lists one entry per platform.' },
			{ name: 'Each platform has its own digest', test: (f) => { const l = lines(f, 'out/4-digests.txt').map((x) => x.split(/\s+/)); return l.length === 2 && l.some((x) => x[0] === 'linux/amd64') && l.some((x) => x[0] === 'linux/arm64') && l.every((x) => HEX.test(x[1])) && l[0][1] !== l[1][1]; }, hint: 'Step 5: the --format command lists linux/amd64 and linux/arm64, each with its own sha256 digest.' },
			{ name: 'The image ran on this computer and printed its processor', test: (f) => /^(aarch64|x86_64)$/.test(file(f, 'out/4-run.txt').trim()), hint: 'Step 6: docker run --rm ... 127.0.0.1:4530/notes/api:0.2.0 python -c "import platform; print(platform.machine())" > out/4-run.txt. Docker pulls only the entry for your own platform.' },
			{ name: 'Asking for a platform that was not built fails', test: (f) => /no matching manifest for linux\/amd64/.test(file(f, 'out/4-trap.txt')), hint: 'Step 7: build 0.2.0-arm64 for linux/arm64 only, push it, then docker pull --platform linux/amd64 on it; the error goes to out/4-trap.txt (2>&1).' }
		],
		fixtures: {
			good: [SETUP, TRY('12.4')],
			// one platform only, not pushed
			bad: [SETUP, out('4-platforms.txt', 'Platforms:        linux/arm64'), out('4-build.txt', '#12 exporting to image', '#12 DONE 0.4s'), out('4-inspect.txt', 'Error: not found'), out('4-digests.txt', `linux/arm64 ${D1}`), out('4-run.txt', 'Unable to find image'), out('4-trap.txt', '')]
		}
	},
	'12.5': {
		title: 'Lesson 12.5 · Pulling by digest in production',
		dir: 'registry',
		steps: { files: ['compose.prod.yaml', 'out/5-digest.txt', 'out/5-config.txt', 'out/5-running.txt', 'out/5-stable-1.txt', 'out/5-stable-2.txt', 'out/5-running-after.txt'] },
		checks: [
			{ name: 'The digest of 0.1.0 was read from the registry', test: (f) => new RegExp(`^${HEX.source}$`).test(file(f, 'out/5-digest.txt').trim()), hint: 'Step 1: docker buildx imagetools inspect --format \'{{json .Manifest.Digest}}\' 127.0.0.1:4530/notes/api:0.1.0 | tr -d \'"\' > out/5-digest.txt. It must be sha256: and 64 hex characters.' },
			{ name: 'compose.prod.yaml writes the host, the tag and the digest you read', test: (f) => { const d = file(f, 'out/5-digest.txt').trim(); const m = file(f, 'compose.prod.yaml').match(new RegExp(`^\\s+image:\\s*${HOST}/notes/api:\\d+\\.\\d+\\.\\d+@(${HEX.source})\\s*$`, 'm')); return !!m && m[1] === d; }, hint: 'Step 2: image: 127.0.0.1:4530/notes/api:0.1.0@sha256:<the digest from step 1>, all in one line, with the full 64 characters.' },
			{ name: 'The port is published on 127.0.0.1 only', test: (f) => /host_ip: 127\.0\.0\.1/.test(file(f, 'out/5-config.txt')) && !/host_ip: (0\.0\.0\.0|::)/.test(file(f, 'out/5-config.txt')) && /published: "4534"/.test(file(f, 'out/5-config.txt')), hint: 'Step 2: ports: - "127.0.0.1:4534:8080". docker compose config must show host_ip: 127.0.0.1.' },
			{ name: 'docker compose config shows the digest', test: (f) => { const d = file(f, 'out/5-digest.txt').trim(); return HEX.test(d) && file(f, 'out/5-config.txt').includes(`@${d}`); }, hint: 'Step 2: docker compose -f compose.prod.yaml config > out/5-config.txt; the image line must end in @sha256:...' },
			{ name: 'The container runs the image by that digest', test: (f) => { const d = file(f, 'out/5-digest.txt').trim(); return HEX.test(d) && file(f, 'out/5-running.txt').trim().endsWith(`@${d}`); }, hint: 'Step 3: docker compose -f compose.prod.yaml up -d, then docker inspect --format \'{{.Config.Image}}\' dk-m12-prod-api-1 > out/5-running.txt.' },
			{ name: 'The stable tag moved to another image', test: (f) => { const a = file(f, 'out/5-stable-1.txt').trim(); const b = file(f, 'out/5-stable-2.txt').trim(); return HEX.test(a) && HEX.test(b) && a !== b; }, hint: 'Step 4: push stable with 0.1.0, save its digest, change the code, build 0.1.2, push stable again, save the digest again. The two digests must differ.' },
			{ name: 'The container still runs the old digest after the tag moved', test: (f) => { const d = file(f, 'out/5-digest.txt').trim(); return HEX.test(d) && file(f, 'out/5-running-after.txt').trim().endsWith(`@${d}`) && d !== file(f, 'out/5-stable-2.txt').trim(); }, hint: 'Step 5: run docker compose -f compose.prod.yaml up -d again, then inspect the container again. A digest does not follow a tag.' }
		],
		fixtures: {
			good: [SETUP, TRY('12.5')],
			// tag only, port open to the network, the tag never moved
			bad: [SETUP, `printf 'name: dk-m12-prod\\nservices:\\n  api:\\n    image: 127.0.0.1:4530/notes/api:0.1.0\\n    ports:\\n      - "4534:8080"\\n' > registry/compose.prod.yaml`, out('5-digest.txt', D1), out('5-config.txt', '    image: 127.0.0.1:4530/notes/api:0.1.0', '        host_ip: 0.0.0.0', '        published: "4534"'), out('5-running.txt', '127.0.0.1:4530/notes/api:0.1.0'), out('5-stable-1.txt', D1), out('5-stable-2.txt', D1), out('5-running-after.txt', '127.0.0.1:4530/notes/api:0.1.0')]
		}
	}
};

// ---------- browser cards ----------
const M = 'modules/m12-container-registries/';
// a fake digest that looks like a digest but is not one of ours
const DIGEST = 'sha256:' + '0123abcd'.repeat(8);
const PROD_OK = `name: dk-m12-prod\n\nservices:\n  api:\n    image: 127.0.0.1:4530/notes/api:0.1.1\n    restart: unless-stopped\n    ports:\n      - "127.0.0.1:4534:8080"\n    labels:\n      course: docker\n\nnetworks:\n  default:\n    labels:\n      course: docker\n`;
const PIN_OK = PROD_OK.replace(':0.1.1\n', `:0.1.1@${DIGEST}\n`);
const CROSS_OK = `# This stage runs on the computer that builds, so it is never emulated.
FROM --platform=$BUILDPLATFORM python:3.15-slim-trixie AS prep
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py && mkdir /data

FROM python:3.15-slim-trixie
WORKDIR /srv
COPY --from=prep /srv/index/ index/
COPY --from=prep /srv/seed/ seed/
COPY --from=prep --chown=10001:10001 /data /data
COPY app/ app/
USER 10001
EXPOSE 8080
CMD ["python", "app/server.py"]
`;

export const browser = {
	[M + '12-1-docker-hub']: [
		{
			after: 'A full image name has up to four parts',
			k: 'input',
			title: 'Check: read an image name',
			prompt: 'Take the full name docker.io/library/python:3.15-slim-trixie. Write each part and what it is, one per line, as part: kind, where the kind is registry, namespace, repository or tag. Write the tag with its colon, :3.15-slim-trixie.',
			validator: 'classify',
			args: { answers: { 'docker.io': 'registry', library: 'namespace', python: 'repository', ':3.15-slim-trixie': 'tag' }, categories: ['registry', 'namespace', 'repository', 'tag'] },
			prefill: true,
			placeholder: 'docker.io:\nlibrary:\npython:\n:3.15-slim-trixie:',
			sample: 'docker.io: registry\nlibrary: namespace\npython: repository\n:3.15-slim-trixie: tag',
			wrong: 'docker.io: namespace\nlibrary: registry\npython: tag\n:3.15-slim-trixie: repository',
			wrongs: ['docker.io: registry\nlibrary: repository\npython: namespace\n:3.15-slim-trixie: tag', 'docker.io: tag\nlibrary: namespace\npython: repository\n:3.15-slim-trixie: registry', 'docker.io: registry\nlibrary: namespace\npython: repository']
		},
		{
			after: 'The name decides where an image goes',
			k: 'input',
			title: 'Check: name an image for Docker Hub',
			prompt: 'Give the local image dk-m12-notes-api:0.1.0 a second name for the Docker Hub namespace acme: repository notes-api, the same tag. Write the one docker command (do not push it).',
			validator: 'dockerCommand',
			args: {
				any: [['tag'], ['image', 'tag']],
				forbid: [
					{ re: /:latest\b/, msg: 'Latest is not a version. Keep the tag 0.1.0.' },
					{ re: /^(?!.*\sdk-m12-notes-api:0\.1\.0\s+acme\/notes-api:0\.1\.0$).*$/, msg: 'The source is dk-m12-notes-api:0.1.0 and the new name is acme/notes-api:0.1.0 (source first, then the new name, with the tag).' }
				]
			},
			prefill: true,
			placeholder: 'docker tag ',
			sample: 'docker tag dk-m12-notes-api:0.1.0 acme/notes-api:0.1.0',
			alsoOk: ['docker image tag dk-m12-notes-api:0.1.0 acme/notes-api:0.1.0'],
			wrong: 'docker push acme/notes-api:0.1.0',
			wrongs: ['docker tag dk-m12-notes-api:0.1.0 dk-m12-notes-api:latest', 'docker tag dk-m12-notes-api:0.1.0 acme/notes-api', 'docker tag dk-m12-notes-api:0.1.0 acme/notes-api:latest', 'docker tag acme/notes-api:0.1.0 dk-m12-notes-api:0.1.0', 'docker tag dk-m12-notes-api:0.1.0 dk-m12-notes-api:0.1.0', 'docker tag dk-m12-notes-api acme/notes-api:0.1.0', 'docker tag dk-m12-notes-api:0.1.0 hub.docker.com/acme/notes-api:0.1.0', 'docker login']
		}
	],
	[M + '12-2-other-registries']: [
		{
			after: 'The first part of the name is the address',
			k: 'input',
			title: 'Check: where does each push go',
			prompt: 'For each docker push, write where it goes: hub (Docker Hub), local (your registry on this computer) or ghcr (GitHub Container Registry).',
			validator: 'classify',
			args: {
				answers: {
					'docker push notes/api:0.1.0': 'hub',
					'docker push acme/notes-api:0.1.0': 'hub',
					'docker push 127.0.0.1:4530/notes/api:0.1.0': 'local',
					'docker push ghcr.io/acme/notes-api:0.1.0': 'ghcr'
				},
				categories: ['hub', 'local', 'ghcr']
			},
			prefill: true,
			placeholder: 'docker push notes/api:0.1.0:\ndocker push acme/notes-api:0.1.0:\ndocker push 127.0.0.1:4530/notes/api:0.1.0:\ndocker push ghcr.io/acme/notes-api:0.1.0:',
			sample: 'docker push notes/api:0.1.0: hub\ndocker push acme/notes-api:0.1.0: hub\ndocker push 127.0.0.1:4530/notes/api:0.1.0: local\ndocker push ghcr.io/acme/notes-api:0.1.0: ghcr',
			wrong: 'docker push notes/api:0.1.0: local\ndocker push acme/notes-api:0.1.0: hub\ndocker push 127.0.0.1:4530/notes/api:0.1.0: local\ndocker push ghcr.io/acme/notes-api:0.1.0: ghcr',
			wrongs: ['docker push notes/api:0.1.0: ghcr\ndocker push acme/notes-api:0.1.0: hub\ndocker push 127.0.0.1:4530/notes/api:0.1.0: local\ndocker push ghcr.io/acme/notes-api:0.1.0: ghcr', 'docker push notes/api:0.1.0: hub\ndocker push acme/notes-api:0.1.0: local\ndocker push 127.0.0.1:4530/notes/api:0.1.0: local\ndocker push ghcr.io/acme/notes-api:0.1.0: ghcr', 'docker push notes/api:0.1.0: hub\ndocker push acme/notes-api:0.1.0: hub\ndocker push 127.0.0.1:4530/notes/api:0.1.0: hub\ndocker push ghcr.io/acme/notes-api:0.1.0: hub']
		},
		{
			after: 'The registry itself is an ordinary container',
			k: 'input',
			title: 'Check: start the local registry',
			prompt: 'Write the docker run command that starts the registry in the background: name dk-m12-registry, label course=docker, host port 4530 on 127.0.0.1 only (container port 5000), data in the volume dk-m12-registry-data at /var/lib/registry, image registry:3.1.5.',
			validator: 'dockerCommand',
			args: {
				want: ['run'], has: [['-d', '--detach'], '--name', '--label', ['-p', '--publish'], ['-v', '--volume']],
				match: { '--name': /^dk-m12-registry$/, '--label': /^course=docker$/, '-p|--publish': /^127\.0\.0\.1:4530:5000$/, '-v|--volume': /^dk-m12-registry-data:\/var\/lib\/registry$/ },
				matchHint: { '--name': 'dk-m12-registry', '--label': 'course=docker', '-p|--publish': '127.0.0.1:4530:5000, so only this computer can reach the registry', '-v|--volume': 'dk-m12-registry-data:/var/lib/registry' },
				forbid: [{ re: /^(?!.*\sregistry:3\.1\.5$).*$/, msg: 'The image goes last, pinned: registry:3.1.5 (not latest, not registry:3, not a bare registry).' }]
			},
			prefill: true,
			placeholder: 'docker run ',
			sample: 'docker run -d --name dk-m12-registry --label course=docker -p 127.0.0.1:4530:5000 -v dk-m12-registry-data:/var/lib/registry registry:3.1.5',
			alsoOk: ['docker run --detach --name=dk-m12-registry --label=course=docker --publish 127.0.0.1:4530:5000 --volume dk-m12-registry-data:/var/lib/registry registry:3.1.5'],
			wrong: 'docker run -d --name dk-m12-registry -p 4530:5000 -v dk-m12-registry-data:/var/lib/registry registry:3',
			wrongs: [
				'docker run -d --name dk-m12-registry --label course=docker -p 4530:5000 -v dk-m12-registry-data:/var/lib/registry registry:3.1.5',
				'docker run -d --name dk-m12-registry --label course=docker -p 0.0.0.0:4530:5000 -v dk-m12-registry-data:/var/lib/registry registry:3.1.5',
				'docker run -d --name dk-m12-registry --label course=docker -p 127.0.0.1:4530:5000 -v dk-m12-registry-data:/var/lib/registry registry',
				'docker run -d --name dk-m12-registry --label course=docker -p 127.0.0.1:4530:5000 -v dk-m12-registry-data:/var/lib/registry registry:latest',
				'docker run -d --name dk-m12-registry --label course=docker -p 127.0.0.1:4530:5000 -v dk-m12-registry-data:/var/lib/registry registry:3',
				'docker run -d --name registry --label course=docker -p 127.0.0.1:4530:5000 -v dk-m12-registry-data:/var/lib/registry registry:3.1.5',
				'docker run -d --name dk-m12-registry --label course=docker -p 127.0.0.1:4530:5000 registry:3.1.5',
				'docker run -d --name dk-m12-registry -p 127.0.0.1:4530:5000 -v dk-m12-registry-data:/var/lib/registry registry:3.1.5',
				'docker run -d --name dk-m12-registry --label course=docker -p 127.0.0.1:4530:5000 -v /tmp/registry:/var/lib/registry registry:3.1.5',
				'docker run --name dk-m12-registry --label course=docker -p 127.0.0.1:4530:5000 -v dk-m12-registry-data:/var/lib/registry registry:3.1.5'
			]
		},
		{
			after: 'Pushing is two commands',
			k: 'input',
			title: 'Check: push to the local registry',
			prompt: 'The image already has the name 127.0.0.1:4530/notes/api:0.1.0 (docker tag did that). Write the command that pushes it to your local registry.',
			validator: 'dockerCommand',
			args: {
				any: [['push'], ['image', 'push']],
				forbid: [
					{ re: /:latest\b/, msg: 'Push the version tag 0.1.0, not latest.' },
					{ re: /^(?!.*\s127\.0\.0\.1:4530\/notes\/api:0\.1\.0$).*$/, msg: 'Push the whole name, with the registry host first: 127.0.0.1:4530/notes/api:0.1.0. A name without the host goes to Docker Hub.' }
				]
			},
			prefill: true,
			placeholder: 'docker push ',
			sample: 'docker push 127.0.0.1:4530/notes/api:0.1.0',
			alsoOk: ['docker image push 127.0.0.1:4530/notes/api:0.1.0'],
			wrong: 'docker push dk-m12-notes-api:0.1.0',
			wrongs: ['docker push notes/api:0.1.0', 'docker push dk-m12-notes-api', 'docker push 127.0.0.1:4530/notes/api', 'docker push 127.0.0.1:4530/notes/api:latest', 'docker push 4530/notes/api:0.1.0', 'docker push localhost/notes/api:0.1.0', 'docker push ghcr.io/acme/notes-api:0.1.0', 'docker push -a 127.0.0.1:4530/notes/api', 'docker tag dk-m12-notes-api:0.1.0 127.0.0.1:4530/notes/api:0.1.0']
		}
	],
	[M + '12-3-image-tagging-best-practices']: [
		{
			after: 'Four kinds of tag',
			k: 'input',
			title: 'Check: sort the tags',
			prompt: 'For each tag of the image 127.0.0.1:4530/notes/api (written with its colon), write release (written once, never moves), moving (the team moves it on purpose) or avoid (do not use for a release).',
			validator: 'classify',
			args: { answers: { ':0.1.1': 'release', ':sha-7d938ad': 'release', ':0.1': 'moving', ':stable': 'moving', ':latest': 'avoid', ':dev': 'avoid' }, categories: ['release', 'moving', 'avoid'] },
			prefill: true,
			placeholder: ':0.1.1:\n:sha-7d938ad:\n:0.1:\n:stable:\n:latest:\n:dev:',
			sample: ':0.1.1: release\n:sha-7d938ad: release\n:0.1: moving\n:stable: moving\n:latest: avoid\n:dev: avoid',
			wrong: ':0.1.1: release\n:sha-7d938ad: release\n:0.1: release\n:stable: moving\n:latest: avoid\n:dev: avoid',
			wrongs: [':0.1.1: moving\n:sha-7d938ad: release\n:0.1: moving\n:stable: moving\n:latest: avoid\n:dev: avoid', ':0.1.1: release\n:sha-7d938ad: moving\n:0.1: moving\n:stable: moving\n:latest: avoid\n:dev: avoid', ':0.1.1: release\n:sha-7d938ad: release\n:0.1: moving\n:stable: release\n:latest: avoid\n:dev: avoid', ':0.1.1: release\n:sha-7d938ad: release\n:0.1: moving\n:stable: moving\n:latest: release\n:dev: avoid', ':0.1.1: release\n:sha-7d938ad: release\n:0.1: release\n:stable: moving\n:latest: avoid\n:dev: avoid', ':0.1.1: release\n:sha-7d938ad: release\n:0.1: moving\n:stable: moving\n:latest: avoid\n:dev: moving']
		},
		{
			after: 'Release names are written once',
			k: 'input',
			title: 'Check: move the minor tag',
			prompt: 'Release 0.1.1 is built as dk-m12-notes-api:0.1.1. Write the docker tag command that also names it 127.0.0.1:4530/notes/api:0.1, the minor tag that follows the newest 0.1 release.',
			validator: 'dockerCommand',
			args: {
				any: [['tag'], ['image', 'tag']],
				forbid: [
					{ re: /:latest\b/, msg: 'Do not use latest as a name for a release.' },
					{ re: /^(?!.*\sdk-m12-notes-api:0\.1\.1\s+127\.0\.0\.1:4530\/notes\/api:0\.1$).*$/, msg: 'The source is dk-m12-notes-api:0.1.1 and the new name is 127.0.0.1:4530/notes/api:0.1 (the host is part of the name; the tag is 0.1).' }
				]
			},
			prefill: true,
			placeholder: 'docker tag ',
			sample: 'docker tag dk-m12-notes-api:0.1.1 127.0.0.1:4530/notes/api:0.1',
			alsoOk: ['docker image tag dk-m12-notes-api:0.1.1 127.0.0.1:4530/notes/api:0.1'],
			wrong: 'docker tag dk-m12-notes-api:0.1.1 notes/api:0.1',
			wrongs: ['docker tag dk-m12-notes-api:0.1.1 127.0.0.1:4530/notes/api:latest', 'docker tag dk-m12-notes-api:0.1.1 127.0.0.1:4530/notes/api', 'docker tag dk-m12-notes-api:0.1.1 127.0.0.1:4530/notes/api:0.1.0', 'docker tag dk-m12-notes-api:0.1.0 127.0.0.1:4530/notes/api:0.1', 'docker tag 127.0.0.1:4530/notes/api:0.1 dk-m12-notes-api:0.1.1', 'docker tag dk-m12-notes-api:0.1.1 notes/api:0.1', 'docker push 127.0.0.1:4530/notes/api:0.1']
		},
		{
			after: 'In production the file names a release',
			k: 'input',
			title: 'Check: the production Compose file',
			prompt: 'Write a compose.prod.yaml with one service, api, that runs release 0.1.1 from the registry at 127.0.0.1:4530 (repository notes/api), restarts unless stopped, publishes 8080 as 127.0.0.1:4534, and carries the label course=docker on the service and the default network.',
			validator: 'compose',
			args: {
				services: ['api'], pinned: true, loopbackPorts: true, labels: 'course',
				require: [
					{ service: 'api', path: 'image', re: /^127\.0\.0\.1:4530\/notes\/api:\d+\.\d+\.\d+$/, msg: 'Name the image with the registry host, the repository and a full release tag: 127.0.0.1:4530/notes/api:0.1.1. Not latest, not a moving tag such as 0.1, not a name without the host.' },
					{ service: 'api', path: 'image', re: /:0\.1\.1$/, msg: 'This file runs release 0.1.1.' },
					{ service: 'api', path: 'restart', re: /^unless-stopped$/, msg: 'Add restart: unless-stopped.' },
					{ service: 'api', path: 'ports', re: /^127\.0\.0\.1:4534:8080$/m, msg: 'Publish port 8080 as "127.0.0.1:4534:8080".' }
				]
			},
			prefill: true,
			placeholder: 'name: dk-m12-prod\n\nservices:\n  api:\n',
			sample: PROD_OK,
			wrong: PROD_OK.replace(':0.1.1\n', ':latest\n'),
			wrongs: [
				PROD_OK.replace(':0.1.1\n', ':0.1\n'),
				PROD_OK.replace(':0.1.1\n', '\n'),
				PROD_OK.replace('127.0.0.1:4530/notes/api:0.1.1', 'notes/api:0.1.1'),
				PROD_OK.replace(':0.1.1\n', ':0.1.0\n'),
				PROD_OK.replace(':0.1.1\n', ':stable\n'),
				PROD_OK.replace('"127.0.0.1:4534:8080"', '"4534:8080"'),
				PROD_OK.replace('"127.0.0.1:4534:8080"', '"0.0.0.0:4534:8080"'),
				PROD_OK.replace('    restart: unless-stopped\n', ''),
				PROD_OK.replace('    labels:\n      course: docker\n\nnetworks', '\nnetworks')
			]
		}
	],
	[M + '12-4-multi-platform-images-with-buildx']: [
		{
			after: 'You can build for several platforms in one command',
			k: 'input',
			title: 'Check: build and push for two platforms',
			prompt: 'Write the one command that builds Dockerfile.cross for linux/amd64 and linux/arm64 in one go, names the result 127.0.0.1:4530/notes/api:0.2.0 and pushes it. Use the current docker buildx, and the build folder . at the end.',
			validator: 'dockerCommand',
			args: {
				want: ['buildx', 'build'],
				has: ['--platform', '--push', ['-f', '--file'], ['-t', '--tag']],
				match: { '--platform': /^linux\/amd64,linux\/arm64$|^linux\/arm64,linux\/amd64$/, '-t|--tag': /^127\.0\.0\.1:4530\/notes\/api:0\.2\.0$/, '-f|--file': /^Dockerfile\.cross$/ },
				matchHint: { '--platform': 'both linux/amd64 and linux/arm64, separated by a comma', '-t|--tag': 'the name with the host, repository and a release tag: 127.0.0.1:4530/notes/api:0.2.0', '-f|--file': 'Dockerfile.cross' },
				forbid: [{ re: /:latest\b/, msg: 'Do not push latest.' }]
			},
			prefill: true,
			placeholder: 'docker buildx build ',
			sample: 'docker buildx build -f Dockerfile.cross --platform linux/amd64,linux/arm64 -t 127.0.0.1:4530/notes/api:0.2.0 --push .',
			alsoOk: ['docker buildx build --platform linux/arm64,linux/amd64 --file Dockerfile.cross --tag 127.0.0.1:4530/notes/api:0.2.0 --push --label course=docker .'],
			wrong: 'docker build -t 127.0.0.1:4530/notes/api:0.2.0 .',
			wrongs: [
				'docker buildx build -f Dockerfile.cross --platform linux/amd64 -t 127.0.0.1:4530/notes/api:0.2.0 --push .',
				'docker buildx build -f Dockerfile.cross --platform linux/arm64 -t 127.0.0.1:4530/notes/api:0.2.0 --push .',
				'docker buildx build -f Dockerfile.cross --platform linux/amd64,linux/arm64 -t 127.0.0.1:4530/notes/api:0.2.0 .',
				'docker buildx build -f Dockerfile.cross --platform linux/amd64,linux/arm64 -t notes/api:0.2.0 --push .',
				'docker buildx build -f Dockerfile.cross --platform linux/amd64,linux/arm64 -t 127.0.0.1:4530/notes/api:latest --push .',
				'docker buildx build -f Dockerfile.cross --platform linux/amd64,linux/arm64 -t 127.0.0.1:4530/notes/api --push .',
				'docker buildx build --platform linux/amd64,linux/arm64 -t 127.0.0.1:4530/notes/api:0.2.0 --push .',
				'docker buildx build -f Dockerfile --platform linux/amd64,linux/arm64 -t 127.0.0.1:4530/notes/api:0.2.0 --push .',
				'docker buildx build -f Dockerfile.cross -t 127.0.0.1:4530/notes/api:0.2.0 --push .'
			]
		},
		{
			after: 'Why a RUN step can stop a cross build',
			k: 'input',
			title: 'Check: a Dockerfile that builds on any platform',
			prompt: 'Write Dockerfile.cross. Stage one runs on the build computer ("FROM --platform=$BUILDPLATFORM", named prep): copy tools/ and seed/, run python tools/build_index.py and make /data. The final stage has no RUN: it copies the index and seed from prep, /data owned by 10001:10001, then app/, and runs as USER 10001 with CMD ["python", "app/server.py"].',
			validator: 'dockerfile',
			args: {
				skip: ['secrets', 'apt', 'add', 'healthcheck', 'cacheOrder', 'workdir'],
				from: 'python:3.15-slim-trixie', userNumeric: true,
				require: [
					{ cmd: 'FROM', has: /--platform=\$BUILDPLATFORM\s+python:3\.15-slim-trixie\s+AS\s+prep/i, msg: 'The first stage must be: FROM --platform=$BUILDPLATFORM python:3.15-slim-trixie AS prep.' },
					{ cmd: 'COPY', has: /--from=prep/, msg: 'The final stage copies what stage prep made: COPY --from=prep ...' },
					{ cmd: 'COPY', has: /--from=prep\s+\/srv\/index\/\s+index\//, msg: 'Copy the index that prep built: COPY --from=prep /srv/index/ index/.' },
					{ cmd: 'RUN', has: /build_index\.py/, msg: 'Stage prep must build the index: RUN python tools/build_index.py.' },
					{ cmd: 'CMD', has: /^\[/, msg: 'Write CMD in exec form: CMD ["python", "app/server.py"].' },
					{ cmd: 'COPY', has: /--from=prep\s+--chown=10001:10001\s+\/data\s+\/data/, msg: 'Copy /data from prep with --chown=10001:10001, so the user that runs the service can write there.' }
				],
				forbid: [{ cmd: 'RUN', final: true, msg: 'Any RUN in the final stage would have to run on the target processor. Do the work in stage prep (make /data there) and copy it with --chown.' }]
			},
			prefill: true,
			placeholder: 'FROM --platform=$BUILDPLATFORM python:3.15-slim-trixie AS prep\nWORKDIR /srv\n',
			sample: CROSS_OK,
			alsoOk: [CROSS_OK.replace('RUN python tools/build_index.py && mkdir /data', 'RUN python tools/build_index.py && mkdir /data && chown 10001:10001 /data')],
			wrong: 'FROM python:3.15-slim-trixie\nWORKDIR /srv\nCOPY tools/ tools/\nCOPY seed/ seed/\nRUN python tools/build_index.py\nCOPY app/ app/\nRUN groupadd --gid 10001 app && useradd --uid 10001 --gid app app\nUSER 10001\nCMD ["python", "app/server.py"]',
			wrongs: [
				CROSS_OK.replace('FROM --platform=$BUILDPLATFORM python', 'FROM python'),
				CROSS_OK.replace('COPY --from=prep --chown=10001:10001 /data /data\n', 'RUN mkdir /data && chown 10001:10001 /data\n'),
				CROSS_OK.replace('COPY --from=prep --chown=10001:10001 /data /data\n', ''),
				CROSS_OK.replace('USER 10001\n', ''),
				CROSS_OK.replace('USER 10001', 'USER root'),
				CROSS_OK.replace('python:3.15-slim-trixie\nWORKDIR /srv\nCOPY --from', 'python:latest\nWORKDIR /srv\nCOPY --from'),
				CROSS_OK.replace('COPY --from=prep /srv/index/ index/\n', ''),
				CROSS_OK.replace('CMD ["python", "app/server.py"]', 'CMD python app/server.py'),
				CROSS_OK.replace('USER 10001\n', 'RUN echo ready\nUSER 10001\n'),
				CROSS_OK.replace('RUN python tools/build_index.py && mkdir /data', 'RUN mkdir /data'),
				CROSS_OK.replace('COPY app/ app/\n', 'COPY app/ app/\nRUN touch /srv/ready\n')
			]
		}
	],
	[M + '12-5-pulling-by-digest-in-production']: [
		{
			after: 'Read the digest from the registry',
			k: 'input',
			title: 'Check: pull by digest',
			prompt: 'Write the command that pulls tag 0.1.0 of 127.0.0.1:4530/notes/api by digest. Use the digest sha256:' + '0123abcd'.repeat(8) + '. Keep the tag in the name so a person can read it.',
			validator: 'dockerCommand',
			args: {
				any: [['pull'], ['image', 'pull']],
				forbid: [
					{ re: /^(?!.*\s127\.0\.0\.1:4530\/notes\/api:0\.1\.0@sha256:0123abcd0123abcd0123abcd0123abcd0123abcd0123abcd0123abcd0123abcd$).*$/, msg: 'Write host/repository:tag@digest in one word, with the whole digest: 127.0.0.1:4530/notes/api:0.1.0@sha256:' + '0123abcd'.repeat(8) + '.' }
				]
			},
			prefill: true,
			placeholder: 'docker pull ',
			sample: `docker pull 127.0.0.1:4530/notes/api:0.1.0@${DIGEST}`,
			wrong: 'docker pull 127.0.0.1:4530/notes/api:0.1.0',
			wrongs: [
				'docker pull 127.0.0.1:4530/notes/api:latest',
				'docker pull 127.0.0.1:4530/notes/api',
				'docker pull 127.0.0.1:4530/notes/api@sha256:0123abcd',
				`docker pull notes/api:0.1.0@${DIGEST}`,
				`docker pull 127.0.0.1:4530/notes/api:0.1.0 ${DIGEST}`,
				`docker pull 127.0.0.1:4530/notes/api:0.1.0@${DIGEST.replace('0123abcd0123abcd', '0123abcd')}`,
				`docker push 127.0.0.1:4530/notes/api:0.1.0@${DIGEST}`
			]
		},
		{
			after: 'The production file carries the digest',
			k: 'input',
			title: 'Check: the production Compose file with a digest',
			prompt: 'Write compose.prod.yaml for release 0.1.1: the api service uses 127.0.0.1:4530/notes/api:0.1.1 pinned by digest ' + DIGEST + ', restarts unless stopped, publishes 8080 as 127.0.0.1:4534, and carries the label course=docker on the service and the default network.',
			validator: 'compose',
			args: {
				services: ['api'], pinned: true, loopbackPorts: true, labels: 'course',
				require: [
					{ service: 'api', path: 'image', re: /^127\.0\.0\.1:4530\/notes\/api:0\.1\.1@sha256:[0-9a-f]{64}$/, msg: 'The image is the host, repository, tag and the full digest in one line: 127.0.0.1:4530/notes/api:0.1.1@sha256:<64 hex characters>. A tag alone can move.' },
					{ service: 'api', path: 'image', re: new RegExp(`@${DIGEST}$`), msg: 'Use the digest from the prompt, all 64 characters.' },
					{ service: 'api', path: 'restart', re: /^unless-stopped$/, msg: 'Add restart: unless-stopped.' },
					{ service: 'api', path: 'ports', re: /^127\.0\.0\.1:4534:8080$/m, msg: 'Publish port 8080 as "127.0.0.1:4534:8080".' }
				]
			},
			prefill: true,
			placeholder: 'name: dk-m12-prod\n\nservices:\n  api:\n',
			sample: PIN_OK,
			wrong: PROD_OK,
			wrongs: [
				PROD_OK.replace(':0.1.1\n', ':latest\n'),
				PROD_OK.replace(':0.1.1\n', ':0.1\n'),
				PIN_OK.replace(DIGEST, 'sha256:0123abcd'),
				PIN_OK.replace(DIGEST, DIGEST.slice(0, -2)),
				PIN_OK.replace(`:0.1.1@${DIGEST}`, `@${DIGEST.replace('0123', '9999')}`),
				PIN_OK.replace(`:0.1.1@${DIGEST}`, `@${DIGEST}`).replace('127.0.0.1:4530/', ''),
				PIN_OK.replace('127.0.0.1:4530/notes/api', 'notes/api'),
				PIN_OK.replace('"127.0.0.1:4534:8080"', '"4534:8080"'),
				PIN_OK.replace('    restart: unless-stopped\n', '')
			]
		},
		{
			after: 'Some lines in a production file are safe',
			k: 'input',
			title: 'Check: which image lines are safe',
			prompt: 'Each line is the image: of a production service. Write safe when it always starts the same image bytes, or moves when the registry can change what it starts.',
			validator: 'classify',
			args: {
				answers: {
					'image: 127.0.0.1:4530/notes/api:latest': 'moves',
					'image: 127.0.0.1:4530/notes/api': 'moves',
					'image: 127.0.0.1:4530/notes/api:0.1': 'moves',
					'image: 127.0.0.1:4530/notes/api:0.1.1': 'moves',
					'image: 127.0.0.1:4530/notes/api:0.1.1@sha256:0123abcd...': 'safe',
					'image: 127.0.0.1:4530/notes/api@sha256:0123abcd...': 'safe'
				},
				categories: ['safe', 'moves']
			},
			prefill: true,
			placeholder: 'image: 127.0.0.1:4530/notes/api:latest\nimage: 127.0.0.1:4530/notes/api\nimage: 127.0.0.1:4530/notes/api:0.1\nimage: 127.0.0.1:4530/notes/api:0.1.1\nimage: 127.0.0.1:4530/notes/api:0.1.1@sha256:0123abcd...\nimage: 127.0.0.1:4530/notes/api@sha256:0123abcd...',
			sample: 'image: 127.0.0.1:4530/notes/api:latest: moves\nimage: 127.0.0.1:4530/notes/api: moves\nimage: 127.0.0.1:4530/notes/api:0.1: moves\nimage: 127.0.0.1:4530/notes/api:0.1.1: moves\nimage: 127.0.0.1:4530/notes/api:0.1.1@sha256:0123abcd...: safe\nimage: 127.0.0.1:4530/notes/api@sha256:0123abcd...: safe',
			wrong: 'image: 127.0.0.1:4530/notes/api:latest: moves\nimage: 127.0.0.1:4530/notes/api: moves\nimage: 127.0.0.1:4530/notes/api:0.1: moves\nimage: 127.0.0.1:4530/notes/api:0.1.1: safe\nimage: 127.0.0.1:4530/notes/api:0.1.1@sha256:0123abcd...: safe\nimage: 127.0.0.1:4530/notes/api@sha256:0123abcd...: safe',
			wrongs: ['image: 127.0.0.1:4530/notes/api:latest: safe\nimage: 127.0.0.1:4530/notes/api: moves\nimage: 127.0.0.1:4530/notes/api:0.1: moves\nimage: 127.0.0.1:4530/notes/api:0.1.1: moves\nimage: 127.0.0.1:4530/notes/api:0.1.1@sha256:0123abcd...: safe\nimage: 127.0.0.1:4530/notes/api@sha256:0123abcd...: safe', 'image: 127.0.0.1:4530/notes/api:latest: moves\nimage: 127.0.0.1:4530/notes/api: moves\nimage: 127.0.0.1:4530/notes/api:0.1: safe\nimage: 127.0.0.1:4530/notes/api:0.1.1: moves\nimage: 127.0.0.1:4530/notes/api:0.1.1@sha256:0123abcd...: safe\nimage: 127.0.0.1:4530/notes/api@sha256:0123abcd...: safe', 'image: 127.0.0.1:4530/notes/api:latest: moves\nimage: 127.0.0.1:4530/notes/api: moves\nimage: 127.0.0.1:4530/notes/api:0.1: moves\nimage: 127.0.0.1:4530/notes/api:0.1.1: moves\nimage: 127.0.0.1:4530/notes/api:0.1.1@sha256:0123abcd...: moves\nimage: 127.0.0.1:4530/notes/api@sha256:0123abcd...: safe']
		}
	]
};
