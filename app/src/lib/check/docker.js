// Local checks over the learner's real Docker: build, rebuild, run, inspect. Takes the place of repo.js in the
// Git course. No Node imports: everything that touches the machine comes in through `env`, so the tests can
// pass their own. Offline: it never pulls (it stops when a base image is missing) and builds with
// --network=none unless an exercise says why it needs the network.
//
// env = {
//   docker(args[]) -> { code, out, err }        runs the docker CLI, never throws
//   readFile(path), exists(path)                 relative to the exercise folder
//   copyToTemp() -> dir                          a throwaway copy of the exercise folder (for rebuilds)
//   append(dir, path, text)                      appends to a file in that copy
//   http(url) -> Promise<{ status, body }>       a GET to 127.0.0.1 only
//   sleep(ms) -> Promise
//   dir, tag, name                               exercise folder, image tag, container name to use
// }
import { parseDockerfile, imageRef } from './lint.js';

export const LABEL = 'course=docker';

/** The images a Dockerfile builds FROM (not stage names, not scratch, not ${ARG} references). */
export function baseImages(text) {
	const stages = new Set();
	const out = [];
	for (const i of parseDockerfile(text)) {
		if (i.cmd !== 'FROM') continue;
		const w = i.args.replace(/^--\S+\s+/g, '').split(/\s+/);
		if (w[0] && w[0] !== 'scratch' && !stages.has(w[0]) && !w[0].includes('$')) out.push(w[0]);
		if (/^as$/i.test(w[1] || '') && w[2]) stages.add(w[2]);
	}
	return out;
}

/** Steps of a plain-progress BuildKit log: [{ n, text, cached }]. */
export function buildSteps(log) {
	const steps = new Map();
	for (const line of log.split('\n')) {
		const h = line.match(/^#(\d+) (\[.*)$/);
		if (h && !steps.has(h[1])) steps.set(h[1], { n: +h[1], text: h[2], cached: false });
		const c = line.match(/^#(\d+) CACHED\s*$/);
		if (c && steps.has(c[1])) steps.get(c[1]).cached = true;
	}
	return [...steps.values()];
}

const json = (r) => { try { return r.code === 0 ? JSON.parse(r.out) : null; } catch { return null; } };

export const docker = {
	available: (env) => env.docker(['version', '--format', '{{.Server.Version}}']).code === 0,
	hasImage: (env, ref) => env.docker(['image', 'inspect', '--format', '{{.Id}}', ref]).code === 0,
	inspectImage: (env, ref) => json(env.docker(['image', 'inspect', ref]))?.[0] ?? null,
	inspectContainer: (env, name) => json(env.docker(['container', 'inspect', name]))?.[0] ?? null,
	history: (env, ref) => {
		const r = env.docker(['history', '--no-trunc', '--format', '{{json .}}', ref]);
		return r.code ? [] : r.out.split('\n').filter(Boolean).map((l) => JSON.parse(l));
	},
	build: (env, dir, tag, opts = {}) => {
		const args = ['build', '--progress=plain', '--label', LABEL, '-t', tag];
		if (!opts.network) args.push('--network=none');
		if (opts.file) args.push('-f', opts.file);
		const r = env.docker([...args, dir]);
		const log = r.out + r.err;
		return { ok: r.code === 0, log, steps: buildSteps(log), error: r.code ? log.split('\n').filter((l) => /ERROR|error:/i.test(l)).slice(-3).join('\n') : '' };
	}
};

/**
 * Collect the facts an exercise's checks need. ex.steps says what to do:
 *   build: true                      build the folder as env.tag
 *   rebuild: 'app/server.py'         copy the folder, change that file, build again, record which steps were cached
 *   run: { port: 8080, path: '/health', wait: 20 }   start a container, wait until it answers or is healthy
 *   network: true                    let build and rebuild reach the network (only where a lesson installs packages)
 *   files: ['answers.md']            read files the learner saved in the folder
 *   probe: [{ id, args }]            read-only docker commands (see READ_ONLY)
 *   runs: [{ id, image, cmd, args }] one-shot --rm --network none containers
 * Returns f = { dockerfile, missingBases, build, image, history, rebuild, run, files, probe, runs, notes[] }.
 * The container it starts is always removed again; nothing else is removed.
 */
// Docker commands a probe may run: they only read, never change anything.
const READ_ONLY = [['version'], ['info'], ['image', 'inspect'], ['image', 'ls'], ['image', 'history'], ['container', 'inspect'], ['container', 'ls'], ['ps'], ['volume', 'inspect'], ['volume', 'ls'], ['network', 'inspect'], ['network', 'ls'], ['logs'], ['system', 'df'], ['context', 'show'], ['context', 'ls'], ['buildx', 'version'], ['compose', 'version']];
export const isReadOnly = (args) => READ_ONLY.some((r) => r.every((w, i) => args[i] === w));

export async function collect(ex, env) {
	const s = ex.steps || {};
	const f = { notes: [], files: {}, probe: {}, runs: {}, dockerfile: env.exists('Dockerfile') ? env.readFile('Dockerfile') : '' };
	// files: answers or outputs the learner saved in the practice folder
	for (const p of s.files || []) f.files[p] = env.exists(p) ? env.readFile(p) : null;
	// probe: read-only docker commands, for example [{ id: 'base', args: ['image', 'inspect', 'python:3.15-slim-trixie'] }]
	for (const p of s.probe || []) {
		if (!isReadOnly(p.args)) throw new Error(`probe ${p.id}: docker ${p.args.join(' ')} is not a read-only command`);
		f.probe[p.id] = env.docker(p.args);
	}
	const needsImage = s.build || s.rebuild || s.run || (s.runs || []).some((r) => !r.image);
	if (!needsImage) {
		const bases = [...new Set((s.runs || []).map((r) => r.image))];
		f.missingBases = bases.filter((b) => !docker.hasImage(env, b));
		if (!f.missingBases.length) await oneShots(s, env, f);
		return f;
	}
	if (!f.dockerfile) { f.notes.push('No Dockerfile in this folder.'); return f; }
	f.missingBases = baseImages(f.dockerfile).filter((b) => !docker.hasImage(env, b));
	if (f.missingBases.length) return f; // the checker never pulls; it asks the learner to
	if (s.build) {
		f.build = docker.build(env, env.dir, env.tag, { network: s.network });
		if (f.build.ok) { f.image = docker.inspectImage(env, env.tag); f.history = docker.history(env, env.tag); }
	}
	if (s.rebuild && f.build?.ok) {
		const tmp = env.copyToTemp();
		env.append(tmp, s.rebuild, '\n# changed by check.mjs to test the build cache\n');
		f.rebuild = docker.build(env, tmp, env.tag + '-rebuild', { network: s.network });
	}
	if (s.run && f.build?.ok) {
		const port = String(s.run.port || 8080);
		const name = env.name;
		const r = env.docker(['run', '-d', '--label', LABEL, '--name', name, '-p', `127.0.0.1::${port}`, ...(s.run.args || []), env.tag]);
		f.run = { started: r.code === 0, error: r.code ? r.err.trim() : '' };
		if (f.run.started) {
			try {
				const hostPort = (env.docker(['port', name, `${port}/tcp`]).out.split('\n')[0] || '').split(':').pop();
				const until = Date.now() + (s.run.wait || 20) * 1000;
				while (Date.now() < until) {
					const c = docker.inspectContainer(env, name);
					f.run.state = c?.State;
					if (!c?.State?.Running) break;
					if (s.run.path && hostPort) {
						try { f.run.http = await env.http(`http://127.0.0.1:${hostPort}${s.run.path}`); } catch (e) { f.run.http = { status: 0, body: String(e.message || e) }; }
					}
					const health = c.State.Health?.Status;
					if ((!s.run.path || f.run.http?.status === 200) && (!health || health === 'healthy' || !s.run.healthy)) break;
					await env.sleep(500);
				}
				f.run.health = f.run.state?.Health?.Status ?? 'none';
				f.run.logs = env.docker(['logs', '--tail', '20', name]).out;
			} finally {
				env.docker(['rm', '-f', name]);
			}
		}
	}
	if (f.build?.ok || !s.build) await oneShots(s, env, f);
	return f;
}

/**
 * runs: one-shot containers, for example [{ id: 'who', cmd: ['id', '-u'] }] runs the built image, or
 * [{ id: 'os', image: 'python:3.15-slim-trixie', cmd: ['cat', '/etc/os-release'], args: ['--memory', '64m'] }].
 * Always --rm, no network, labelled; output in f.runs[id] = { code, out, err }.
 */
async function oneShots(s, env, f) {
	for (const r of s.runs || []) {
		const image = r.image || env.tag;
		f.runs[r.id] = env.docker(['run', '--rm', '--label', LABEL, '--network', 'none', ...(r.args || []), image, ...(r.cmd || [])]);
	}
}

/** Helpers the checks use: f is the facts object from collect(). */
export const facts = {
	cached: (build, re) => (build?.steps || []).filter((st) => re.test(st.text)).every((st) => st.cached) && (build?.steps || []).some((st) => re.test(st.text)),
	user: (f) => f.image?.Config?.User || '',
	isRoot: (f) => { const u = facts.user(f).split(':')[0]; return u === '' || u === 'root' || u === '0'; },
	sizeMB: (f) => (f.image?.Size ?? 0) / 1e6,
	exposed: (f) => Object.keys(f.image?.Config?.ExposedPorts || {}),
	env: (f) => Object.fromEntries((f.image?.Config?.Env || []).map((e) => e.split(/=(.*)/s).slice(0, 2))),
	volumes: (f) => Object.keys(f.image?.Config?.Volumes || {}),
	healthcheck: (f) => f.image?.Config?.Healthcheck?.Test || null,
	baseRef: (f) => imageRef(baseImages(f.dockerfile)[0] || '')
};
