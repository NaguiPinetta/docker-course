// Browser-level checks: shape and syntax of what a learner types or pastes. Pure functions, no Docker needed.
// Every validator returns { ok, messages: [{ level: 'error' | 'warn' | 'ok', text }] }.
import { parseDocument } from 'yaml';

import { result, err, warn, good, words, imageRef, SECRET_NAME, dockerfile, dockerignore, dockerRun, dockerCommand, classify, shellScript } from './lint.js';
export * from './lint.js';

// ---------- Compose ----------
const COMPOSE_TOP = ['services', 'volumes', 'networks', 'configs', 'secrets', 'name', 'include', 'version', 'x-'];
const SERVICE_KEYS = ['image', 'build', 'command', 'entrypoint', 'environment', 'env_file', 'ports', 'expose', 'volumes', 'networks', 'depends_on', 'healthcheck', 'restart', 'user', 'working_dir', 'labels', 'secrets', 'configs', 'profiles', 'develop', 'deploy', 'read_only', 'cap_add', 'cap_drop', 'security_opt', 'tmpfs', 'init', 'stop_signal', 'stop_grace_period', 'container_name', 'hostname', 'extra_hosts', 'logging', 'platform', 'pull_policy', 'mem_limit', 'cpus', 'ulimits', 'network_mode', 'stdin_open', 'tty', 'extends', 'post_start', 'pre_stop', 'annotations', 'attach', 'privileged', 'pid', 'ipc', 'shm_size', 'devices', 'dns', 'domainname', 'gpus', 'scale', 'sysctls', 'userns_mode', 'volumes_from', 'x-'];
const DB_PORTS = ['5432', '3306', '6379', '27017', '1433', '9200', '5672'];
// a value at a dotted path inside a service, as text to match (undefined when absent). Ports and other lists
// become one line per item; a long-form port is written as host_ip:published:target.
function at(obj, path) {
	let v = obj;
	for (const k of String(path).split('.')) { if (v == null || typeof v !== 'object') return undefined; v = v[k]; }
	if (v === undefined || v === null) return undefined;
	const one = (x) => (x && typeof x === 'object' ? (x.target != null && x.action === undefined ? `${x.host_ip ? x.host_ip + ':' : ''}${x.published ?? ''}:${x.target}` : JSON.stringify(x)) : String(x));
	return Array.isArray(v) ? v.map(one).join('\n') : one(v);
}
// a health check that does something: test: ["NONE"] and disable: true switch the check off
const realHealthcheck = (h) => !!h && typeof h === 'object' && !h.disable && h.test != null && !/^NONE$/i.test(String(Array.isArray(h.test) ? h.test[0] : h.test).trim());
const hasLabel = (l, key) => (Array.isArray(l) ? l.some((x) => String(x).split('=')[0] === key) : !!l && typeof l === 'object' && key in l);
/**
 * args: {
 *   services: ['api', 'db'],          these services must exist
 *   healthy: true,                    some service waits for another with condition: service_healthy, every
 *                                     depends_on uses it, and every dependency has a healthcheck
 *   loopbackPorts: true,              every published port (short or long form) is bound to 127.0.0.1
 *   pinned: true,                     every image tag is pinned, also when build: is set
 *   labels: 'course',                 every service, volume and network has this label key; or
 *   labels: { key: 'course', of: ['volumes'] }   only these kinds (services, volumes, networks)
 *   require: [{ service, path, re, msg }], forbid: [{ service, path, re, msg }]
 *                                     path is dotted into the service ('build.target', 'ports'); without re it only
 *                                     tests presence. Without service and path, re is matched on the YAML text.
 *                                     A health check with test: ["NONE"] (or disable: true) counts as absent for
 *                                     path 'healthcheck' and 'healthcheck.test'; with `healthy: true` it is an error.
 * }
 */
export function compose(text, args = {}) {
	const y = yaml(text);
	if (!y.ok) return y;
	const d = y.data;
	const m = [];
	if (!d || typeof d !== 'object' || Array.isArray(d)) return result([err('A Compose file is a YAML mapping with a "services" key.')]);
	for (const k of Object.keys(d)) if (!COMPOSE_TOP.some((t) => k === t || (t.endsWith('-') && k.startsWith(t)))) m.push(err(`Unknown top-level key "${k}". Compose knows: services, volumes, networks, configs, secrets, name, include.`));
	if (d.version) m.push(warn('"version" is obsolete; Compose ignores it. Remove the line.'));
	const svcs = d.services;
	if (!svcs || typeof svcs !== 'object' || !Object.keys(svcs).length) return result([...m, err('No services: add at least one under "services".')]);
	const declared = new Set(Object.keys(d.volumes || {}));
	let waits = 0;
	if (args.labels) {
		const key = typeof args.labels === 'string' ? args.labels : args.labels.key;
		const of = args.labels.of || ['services', 'volumes', 'networks'];
		if (of.includes('services')) for (const n of Object.keys(svcs)) if (svcs[n] && typeof svcs[n] === 'object' && !hasLabel(svcs[n].labels, key)) m.push(err(`Service "${n}" needs the label ${key}: add it under labels:.`));
		for (const kind of ['volumes', 'networks']) if (of.includes(kind)) for (const [n, v] of Object.entries(d[kind] || {})) if (!hasLabel(v?.labels, key)) m.push(err(`The ${kind === 'volumes' ? 'volume' : 'network'} "${n}" needs the label ${key}: add it under labels:.`));
	}
	for (const [name, s] of Object.entries(svcs)) {
		const S = `Service "${name}"`;
		if (!s || typeof s !== 'object') { m.push(err(`${S} is empty.`)); continue; }
		for (const k of Object.keys(s)) if (!SERVICE_KEYS.some((t) => k === t || (t.endsWith('-') && k.startsWith(t)))) m.push(err(`${S}: unknown key "${k}".`));
		if (!s.image && !s.build) m.push(err(`${S} needs "image" or "build".`));
		if (s.image && (!s.build || args.pinned)) {
			const r = imageRef(String(s.image));
			if (!r.tag && !r.digest) m.push(err(`${S}: image "${s.image}" has no tag, so it means latest and changes under you. Pin a version.`));
			else if (r.tag === 'latest') m.push(err(`${S}: image "${s.image}" uses latest. Pin a version.`));
		}
		const env = Array.isArray(s.environment) ? s.environment.map((e) => String(e).split(/=(.*)/s)) : Object.entries(s.environment || {});
		for (const [k, v] of env) {
			if (!SECRET_NAME.test(k) || v == null || v === '') continue;
			if (/^\$\{\w+:?-[^}]+\}/.test(String(v))) m.push(err(`${S}: ${k} has a default value written in the file (\${...:-value}). Anyone with the repo can read it. Leave the default out: \${${k}}.`));
			else if (!/^\$\{?\w+/.test(String(v))) m.push(err(`${S}: ${k} is written in the file. Anyone with the repo can read it. Put it in an env file kept out of Git, or use secrets:.`));
		}
		for (const p of s.ports || []) {
			const ps = typeof p === 'object' ? `${p.host_ip ? p.host_ip + ':' : ''}${p.published ?? ''}:${p.target}` : String(p);
			const parts = ps.split(':');
			const target = parts[parts.length - 1].split('/')[0];
			if (!/^\d+(-\d+)?$/.test(target)) { m.push(err(`${S}: port "${ps}" is not HOST:CONTAINER.`)); continue; }
			if (args.loopbackPorts && !ps.startsWith('127.0.0.1:')) m.push(err(`${S}: port "${ps}" is open to the network. Bind it to this computer: "127.0.0.1:HOST:${target}".`));
			if (DB_PORTS.includes(target) && parts.length < 3) m.push(warn(`${S}: port ${ps} opens the database to your whole network. For local development bind it to this computer: "127.0.0.1:${parts.length === 2 ? parts[0] : target}:${target}".`));
		}
		for (const v of s.volumes || []) {
			const src = typeof v === 'object' ? (v.type === 'volume' ? v.source : null) : String(v).split(':')[0];
			if (src && !/^[./~$]/.test(src) && String(v).includes(':') && !declared.has(src)) m.push(err(`${S}: named volume "${src}" is not declared under the top-level "volumes:".`));
		}
		const deps = s.depends_on;
		if (deps) {
			const list = Array.isArray(deps) ? deps.map((x) => [x, null]) : Object.entries(deps);
			for (const [dep, cond] of list) {
				if (!svcs[dep]) { m.push(err(`${S} depends on "${dep}", which is not a service in this file.`)); continue; }
				const c = cond?.condition;
				if (args.healthy && svcs[dep]?.healthcheck && !realHealthcheck(svcs[dep].healthcheck)) m.push(err(`"${dep}" has a healthcheck that is switched off (test: ["NONE"] or disable): ${S} would wait for nothing.`));
				if (c === 'service_healthy' && !svcs[dep]?.healthcheck) m.push(warn(`${S} waits for "${dep}" to be healthy, but "${dep}" has no healthcheck here; it only works if its image defines one.`));
				if (!c && svcs[dep]?.healthcheck) m.push(warn(`${S}: depends_on "${dep}" only waits for it to start, not to be ready. Use condition: service_healthy.`));
				if (args.healthy && c !== 'service_healthy') m.push(err(`${S} must wait for "${dep}" with condition: service_healthy.`));
				if (args.healthy && c === 'service_healthy') waits++;
				if (args.healthy && c === 'service_healthy' && !svcs[dep]?.healthcheck) m.push(err(`"${dep}" needs a healthcheck, or ${S} has nothing to wait for.`));
			}
		}
		if (s.healthcheck && !s.healthcheck.disable && !s.healthcheck.test) m.push(err(`${S}: healthcheck needs "test".`));
		if (s.privileged) m.push(warn(`${S}: privileged: true turns off most isolation.`));
	}
	for (const n of args.services || []) if (!svcs[n]) m.push(err(`Missing service "${n}".`));
	if (args.healthy && !waits) m.push(err('No service waits for another one to be healthy: use depends_on with condition: service_healthy.'));
	for (const [kind, list] of [['require', args.require], ['forbid', args.forbid]]) for (const q of list || []) {
		const sv = q.service ? svcs[q.service] : null;
		let v = q.service ? (q.path ? at(sv, q.path) : sv ? text : undefined) : q.path ? undefined : text;
		// test: ["NONE"] (or disable: true) is not a health check, wherever one is required
		if (q.service && sv && /^healthcheck(\.test)?$/.test(q.path || '') && !realHealthcheck(sv.healthcheck)) v = undefined;
		const hit = v !== undefined && (!q.re || q.re.test(v));
		const where = q.service ? `Service "${q.service}"${q.path ? `: ${q.path}` : ''}` : 'The file';
		if (kind === 'require' && !hit) m.push(err(q.msg || `${where} is missing a required setting.`));
		if (kind === 'forbid' && hit) m.push(err(q.msg || `${where} has something that is not allowed.`));
	}
	if (!m.some((x) => x.level === 'error')) m.unshift(good(`A valid Compose file: ${Object.keys(svcs).length} service${Object.keys(svcs).length === 1 ? '' : 's'}.`));
	return result(m);
}

// ---------- YAML and workflows (same as the Git course) ----------
export function yaml(text) {
	const doc = parseDocument(text, { prettyErrors: true });
	const m = [];
	for (const e of doc.errors) m.push(err(`Line ${e.linePos?.[0]?.line ?? '?'}: ${e.message.split('\n')[0]}`));
	for (const w of doc.warnings) m.push(warn(`Line ${w.linePos?.[0]?.line ?? '?'}: ${w.message.split('\n')[0]}`));
	if (/^\t/m.test(text)) m.push(err('YAML does not allow tabs for indentation; use spaces.'));
	const r = result(m);
	r.data = m.some((x) => x.level === 'error') ? null : doc.toJS();
	if (r.ok) r.messages.unshift(good('Valid YAML.'));
	return r;
}

const CRON = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 7]];
export function cron(expr) {
	const f = expr.trim().split(/\s+/);
	if (f.length !== 5) return `has ${f.length} fields; GitHub expects 5 (minute hour day month weekday)`;
	for (let i = 0; i < 5; i++) {
		for (const part of f[i].split(',')) {
			const [range, step] = part.split('/');
			if (step !== undefined && !/^\d+$/.test(step)) return `field ${i + 1} has a bad step "${step}"`;
			if (range === '*') continue;
			const nums = range.split('-');
			if (!nums.every((x) => /^\d+$/.test(x))) return `field ${i + 1} ("${f[i]}") is not a number, range or *`;
			if (nums.some((x) => +x < CRON[i][0] || +x > CRON[i][1])) return `field ${i + 1} must be between ${CRON[i][0]} and ${CRON[i][1]}`;
		}
	}
	return null;
}

// every value at a dotted path of a parsed workflow, as text. "on" also finds the key YAML 1.1 reads as true;
// "*" stands for every key of a mapping (jobs.*.permissions). A key with no value is found with the text "".
function wfAt(d, path) {
	let cur = [d];
	for (const k of String(path).split('.')) {
		const next = [];
		for (const v of cur) {
			if (!v || typeof v !== 'object') continue;
			if (k === '*') next.push(...Object.values(v));
			else if (k in v) next.push(v[k]);
			else if (k === 'on' && 'true' in v) next.push(v.true);
		}
		cur = next;
		if (!cur.length) return [];
	}
	return cur.map((x) => (x == null ? '' : typeof x === 'object' ? JSON.stringify(x) : String(x)));
}
/**
 * args: {
 *   require: [{ path, re, msg }], forbid: [{ path, re, msg }]
 *       path is dotted into the workflow ('on', 'on.push.branches', 'permissions', 'jobs.*.permissions'); an object or
 *       list is tested as its JSON text. Without re, only presence counts. Without path, re is matched on the file text.
 *       require fails when no value matches, forbid fails when any value matches.
 * }
 */
export function workflow(text, args = {}) {
	const y = yaml(text);
	if (!y.ok) return y;
	const m = [];
	const d = y.data;
	if (!d || typeof d !== 'object') return result([err('A workflow is a YAML mapping with "on" and "jobs".')]);
	const on = d.on ?? d.true; // YAML 1.1 parsers read "on" as true
	if (on == null) m.push(err('Missing "on": what starts this workflow (push, pull_request, schedule, workflow_dispatch...).'));
	const sched = on && typeof on === 'object' && !Array.isArray(on) ? on.schedule : null;
	if (sched) for (const s of Array.isArray(sched) ? sched : []) { const e = s && s.cron ? cron(String(s.cron)) : 'is missing "cron"'; if (e) m.push(err(`Schedule "${s?.cron ?? ''}" ${e}.`)); }
	if (!d.jobs || typeof d.jobs !== 'object' || !Object.keys(d.jobs).length) m.push(err('Missing "jobs": at least one job.'));
	else for (const [id, job] of Object.entries(d.jobs)) {
		if (!/^[A-Za-z_][\w-]*$/.test(id)) m.push(err(`Job id "${id}" must start with a letter or _ and use only letters, digits, - and _.`));
		if (!job || typeof job !== 'object') { m.push(err(`Job "${id}" is empty.`)); continue; }
		if (job.uses) continue; // reusable workflow call
		if (!job['runs-on']) m.push(err(`Job "${id}" needs "runs-on" (for example ubuntu-latest).`));
		if (!Array.isArray(job.steps) || !job.steps.length) { m.push(err(`Job "${id}" needs a list of "steps".`)); continue; }
		job.steps.forEach((s, i) => {
			const where = `Job "${id}", step ${i + 1}`;
			if (!s || (!s.uses && !s.run)) return m.push(err(`${where} needs "uses" or "run".`));
			if (s.uses && s.run) m.push(err(`${where} has both "uses" and "run"; split it into two steps.`));
			if (s.uses && !s.uses.startsWith('./') && !s.uses.startsWith('docker://')) {
				if (!s.uses.includes('@')) m.push(err(`${where}: "${s.uses}" needs a version, for example @v5.`));
				else {
					const [name, ref] = s.uses.split('@');
					if (/^(main|master|HEAD)$/.test(ref)) m.push(warn(`${where}: "${s.uses}" follows a moving branch; pin a version or a commit SHA.`));
					else if (!/^[0-9a-f]{40}$/.test(ref) && !/^(actions|github)\//.test(name)) m.push(warn(`${where}: "${name}" is a third-party action; pinning to a full commit SHA is safer than "@${ref}".`));
				}
			}
		});
	}
	for (const [kind, list] of [['require', args.require], ['forbid', args.forbid]]) for (const q of list || []) {
		const vals = q.path ? wfAt(d, q.path) : [text];
		const hit = q.re ? vals.some((v) => q.re.test(v)) : vals.length > 0;
		if (kind === 'require' && !hit) m.push(err(q.msg || `The workflow is missing a required setting${q.path ? ` (${q.path})` : ''}.`));
		if (kind === 'forbid' && hit) m.push(err(q.msg || `The workflow has something that is not allowed${q.path ? ` (${q.path})` : ''}.`));
	}
	if (/\$\{\{\s*secrets\.[A-Z_]+\s*\}\}/.test(text) && /echo .*\$\{\{\s*secrets\./.test(text)) m.push(warn('Avoid echoing secrets; GitHub masks known secrets but derived values can leak.'));
	if (!m.some((x) => x.level === 'error')) m.unshift(good('The workflow has a valid shape.'));
	return result(m);
}


export const VALIDATORS = { dockerfile, dockerignore, dockerRun, dockerCommand, classify, shellScript, compose, yaml, workflow };
