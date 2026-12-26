// Browser-level checks with no dependencies: Dockerfile, .dockerignore and docker run. Pure functions.
// The local checker (practice/check.mjs) imports this file directly, so it runs without an npm install.
// Every validator returns { ok, messages: [{ level: 'error' | 'warn' | 'ok', text }] }.

export const result = (messages) => ({ ok: !messages.some((m) => m.level === 'error'), messages });
export const err = (text) => ({ level: 'error', text });
export const warn = (text) => ({ level: 'warn', text });
export const good = (text) => ({ level: 'ok', text });

// ---------- shell words ----------
export function words(line) {
	const out = [];
	let cur = '', q = null, any = false;
	for (let i = 0; i < line.length; i++) {
		const c = line[i];
		if (q) { if (c === q) q = null; else if (c === '\\' && q === '"' && i + 1 < line.length) cur += line[++i]; else cur += c; continue; }
		if (c === '"' || c === "'") { q = c; any = true; continue; }
		if (c === '\\' && i + 1 < line.length) { cur += line[++i]; any = true; continue; }
		if (/\s/.test(c)) { if (cur || any) out.push(cur); cur = ''; any = false; continue; }
		cur += c;
	}
	if (q) return { words: out, open: q };
	if (cur || any) out.push(cur);
	return { words: out, open: null };
}


// ---------- Dockerfile ----------
const INSTRUCTIONS = ['FROM', 'RUN', 'CMD', 'LABEL', 'EXPOSE', 'ENV', 'ADD', 'COPY', 'ENTRYPOINT', 'VOLUME', 'USER', 'WORKDIR', 'ARG', 'ONBUILD', 'STOPSIGNAL', 'HEALTHCHECK', 'SHELL', 'MAINTAINER'];
// Names that usually hold a secret. Matched against ENV and ARG keys and docker run -e keys.
export const SECRET_NAME = /(^|_)(PASS(WORD|WD)?|SECRET|TOKEN|API_?KEY|ACCESS_?KEY|PRIVATE_?KEY|CREDENTIALS?|AUTH)($|_)/i;

/** Split a Dockerfile into instructions: [{ line, cmd, args, raw }]. Handles comments, \ continuations and heredocs. */
export function parseDockerfile(text) {
	const lines = text.replace(/\r\n/g, '\n').split('\n');
	const out = [];
	let escape = '\\';
	for (let i = 0; i < lines.length; i++) {
		const l = lines[i];
		const dir = l.match(/^#\s*escape\s*=\s*(\S)/i);
		if (dir && !out.length) { escape = dir[1]; continue; }
		if (!l.trim() || /^\s*#/.test(l)) continue;
		const start = i;
		let raw = l;
		while (raw.trimEnd().endsWith(escape) && i + 1 < lines.length) {
			raw = raw.trimEnd().slice(0, -1) + ' ';
			i++;
			while (i < lines.length && /^\s*#/.test(lines[i])) i++; // comments inside a continued instruction are skipped
			raw += (lines[i] ?? '').trim();
		}
		const hd = raw.match(/<<-?(["']?)(\w+)\1/); // heredoc: RUN <<EOF ... EOF
		if (hd) { const end = lines.findIndex((x, k) => k > i && x.trim() === hd[2]); if (end > 0) { raw += '\n' + lines.slice(i + 1, end).join('\n'); i = end; } }
		const m = raw.trim().match(/^(\S+)\s*([\s\S]*)$/);
		out.push({ line: start + 1, cmd: m[1].toUpperCase(), args: m[2].trim(), raw: raw.trim(), word: m[1] });
	}
	return out;
}

const isExec = (args) => /^\[/.test(args.trim());
const execList = (args) => { try { const a = JSON.parse(args); return Array.isArray(a) && a.every((x) => typeof x === 'string') ? a : null; } catch { return null; } };
const flags = (args) => { const f = {}; let rest = args; let m; while ((m = rest.match(/^--([\w-]+)(?:=(\S+))?\s*/))) { f[m[1]] = m[2] ?? true; rest = rest.slice(m[0].length); } return { f, rest }; };

/** Read an image reference: name, tag, digest. */
export function imageRef(ref) {
	const at = ref.indexOf('@');
	const digest = at >= 0 ? ref.slice(at + 1) : '';
	const nameTag = at >= 0 ? ref.slice(0, at) : ref;
	const slash = nameTag.lastIndexOf('/');
	const colon = nameTag.lastIndexOf(':');
	const hasTag = colon > slash;
	return { name: hasTag ? nameTag.slice(0, colon) : nameTag, tag: hasTag ? nameTag.slice(colon + 1) : '', digest };
}

// KEY=value pairs of ENV/ARG/LABEL (also the old "ENV KEY value" form).
function pairs(args) {
	const { words: w } = words(args);
	if (w.length >= 2 && !w[0].includes('=')) return [[w[0], w.slice(1).join(' ')]];
	return w.map((x) => { const i = x.indexOf('='); return i < 0 ? [x, undefined] : [x.slice(0, i), x.slice(i + 1)]; });
}

// Sources of a COPY/ADD, normalised ("./app/" -> "app", "./" -> ".").
function srcList(ins) {
	const { rest } = flags(ins.args);
	const list = isExec(rest) ? execList(rest) || [] : words(rest).words;
	return list.slice(0, -1).map((s) => s.replace(/^\.\//, '').replace(/\/$/, '') || '.');
}

// Does a COPY/ADD bring in this path (or the whole context)?
function copiesPath(ins, path) {
	if (!['COPY', 'ADD'].includes(ins.cmd)) return false;
	const { f, rest } = flags(ins.args);
	if (f.from) return false; // from another stage or image, not the build context
	const list = isExec(rest) ? execList(rest) || [] : words(rest).words;
	const srcs = list.slice(0, -1).map((s) => s.replace(/^\.\//, '').replace(/\/$/, ''));
	const p = path.replace(/^\.\//, '').replace(/\/$/, '');
	return srcs.some((s) => s === '.' || s === '' || s === '*' || s === p || p.startsWith(s + '/') || s.startsWith(p + '/') || (s.includes('*') && new RegExp('^' + s.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*') + '($|/)').test(p)));
}

/**
 * Lint a Dockerfile. args:
 *   skip: rule ids not taught yet (pin, user, secrets, apt, add, cmdForm, healthcheck, cacheOrder, workdir)
 *   order: { run: 'build_index', after: 'app/' } the RUN containing `run` must come before any COPY of `after`
 *   expose: 8080  the port the image must EXPOSE
 *   from: 'python:3.15-slim-trixie'  the base the exercise uses
 *   require / forbid: instructions that must / must not be there: ['CMD'] or [{ cmd: 'RUN', has: /chown\s.*\/data/, msg }];
 *     add final: true to apply a rule only to the last stage ({ cmd: 'RUN', final: true } forbids any RUN there)
 *   userNumeric: true  the last USER must be a number (USER 10001), not a name
 *   healthcheck: { maxInterval: 10, flags: ['interval', 'start-period'], exec: true, forbid: ['curl', 'wget'] }
 */
export function dockerfile(text, args = {}) {
	const skip = new Set(args.skip || []);
	const on = (id) => !skip.has(id);
	const m = [];
	if (!text.trim()) return result([err('The Dockerfile is empty. Paste the whole file.')]);
	const ins = parseDockerfile(text);
	const L = (i) => `Line ${i.line}: `;
	for (const i of ins) if (!INSTRUCTIONS.includes(i.cmd)) m.push(err(`${L(i)}"${i.word}" is not a Dockerfile instruction. Known ones: ${INSTRUCTIONS.slice(0, -1).join(', ')}.`));
	const first = ins.find((i) => i.cmd !== 'ARG');
	if (!first || first.cmd !== 'FROM') m.push(err('A Dockerfile starts with FROM (only ARG may come before it).'));

	// stages
	const stages = [];
	ins.forEach((i, k) => {
		if (i.cmd !== 'FROM') return;
		const { f, rest } = flags(i.args);
		const w = words(rest).words;
		const ref = w[0] || '';
		const as = /^as$/i.test(w[1] || '') ? w[2] : null;
		stages.push({ ref, as, at: k, platform: f.platform });
		if (!ref) return m.push(err(`${L(i)}FROM needs an image, for example python:3.15-slim-trixie.`));
		if (on('pin') && ref !== 'scratch' && !stages.slice(0, -1).some((s) => s.as === ref) && !ref.includes('$')) {
			const r = imageRef(ref);
			if (!r.tag && !r.digest) m.push(err(`${L(i)}"${ref}" has no tag, so Docker uses "latest", which changes under you. Pin a version, for example ${r.name}:3.15-slim-trixie.`));
			else if (r.tag === 'latest' && !r.digest) m.push(err(`${L(i)}"${ref}" uses the "latest" tag, which changes under you. Pin a version.`));
			else if (args.digest && !r.digest) m.push(warn(`${L(i)}"${ref}" is pinned to a tag; for production, pin the digest too (${ref}@sha256:...).`));
		}
		if (args.from && k === ins.findIndex((x) => x.cmd === 'FROM') && imageRef(ref).name !== imageRef(args.from).name) m.push(warn(`${L(i)}The exercise uses ${args.from}; your base is ${ref}.`));
	});

	// secrets in ENV and ARG
	if (on('secrets')) for (const i of ins) {
		if (i.cmd !== 'ENV' && i.cmd !== 'ARG') continue;
		for (const [k, v] of pairs(i.args)) {
			if (!SECRET_NAME.test(k)) continue;
			if (i.cmd === 'ENV' && v !== undefined && v !== '' && !/^\$\{?\w+\}?$/.test(v)) m.push(err(`${L(i)}ENV ${k} puts a secret into the image: anyone who pulls it can read it with docker inspect. Pass it when the container starts, or use a build secret.`));
			else if (i.cmd === 'ENV') m.push(warn(`${L(i)}ENV ${k} looks like a secret; set it at run time, never in the image.`));
			else if (v !== undefined && v !== '') m.push(err(`${L(i)}ARG ${k} has a secret default; build arguments are saved in the image history. Use RUN --mount=type=secret instead.`));
			else m.push(warn(`${L(i)}ARG ${k} looks like a secret; build arguments show in docker history. Use RUN --mount=type=secret instead.`));
		}
	}

	// RUN hygiene
	for (const i of ins) {
		if (i.cmd !== 'RUN') continue;
		const a = i.args;
		if (on('apt') && /apt-get\s+update/.test(a) && !/apt-get\s+(-\S+\s+)*install/.test(a)) m.push(warn(`${L(i)}apt-get update on its own line gets cached and goes stale; join it to the install: RUN apt-get update && apt-get install -y ...`));
		if (on('apt') && /apt-get\s+(-\S+\s+)*install/.test(a)) {
			if (!/--no-install-recommends/.test(a)) m.push(warn(`${L(i)}Add --no-install-recommends to apt-get install to keep the image small.`));
			if (!/rm\s+-rf\s+\/var\/lib\/apt\/lists/.test(a)) m.push(warn(`${L(i)}Clean the package lists in the same RUN: && rm -rf /var/lib/apt/lists/*`));
		}
		if (on('workdir') && /^cd\s+\S+\s*&&/.test(a)) m.push(warn(`${L(i)}Use WORKDIR instead of "cd ... &&"; it is clearer and lasts for the next instructions.`));
		if (/curl[^|]*\|\s*(ba)?sh/.test(a)) m.push(warn(`${L(i)}Piping a download into a shell runs code you have not checked. Download, verify a checksum, then run.`));
	}

	// ADD vs COPY
	if (on('add')) for (const i of ins) if (i.cmd === 'ADD' && !/https?:\/\/|\.tar(\.\w+)?\b|\.tgz\b|git@|\.git\b/.test(i.args)) m.push(warn(`${L(i)}Use COPY for files from your folder; ADD also downloads URLs and unpacks archives, which surprises readers.`));

	// CMD / ENTRYPOINT
	const cmds = ins.filter((i) => i.cmd === 'CMD');
	const eps = ins.filter((i) => i.cmd === 'ENTRYPOINT');
	const lastStage = stages.length ? stages[stages.length - 1].at : 0;
	if (cmds.filter((c) => ins.indexOf(c) > lastStage).length > 1) m.push(warn(`Line ${cmds[cmds.length - 1].line}: only the last CMD counts; remove the others.`));
	if (on('cmdForm')) for (const i of [...cmds, ...eps]) {
		if (!isExec(i.args)) m.push(warn(`${L(i)}${i.cmd} in shell form runs under /bin/sh, so your program does not get SIGTERM and docker stop waits 10 seconds. Use the exec form: ${i.cmd} ["python", "app/server.py"].`));
		else if (!execList(i.args)) m.push(err(`${L(i)}${i.cmd} looks like the exec form but is not valid JSON. Use double quotes: ["python", "app/server.py"].`));
	}
	if (!cmds.length && !eps.length && stages.length) m.push(warn('No CMD or ENTRYPOINT: the image will run whatever its base image runs.'));

	// USER
	if (on('user')) {
		const users = ins.filter((i, k) => i.cmd === 'USER' && k > lastStage);
		const u = users.length ? users[users.length - 1].args.split(':')[0].trim() : '';
		if (!users.length) m.push(err('No USER: the container runs as root. Create a user and switch to it before CMD (USER 10001 or USER app).'));
		else if (u === 'root' || u === '0') m.push(err(`Line ${users[users.length - 1].line}: the last USER is root. Switch to a non-root user before CMD.`));
		else if (args.userNumeric && !/^\d+$/.test(u)) m.push(err(`Line ${users[users.length - 1].line}: USER ${u} is a name. Use the numeric ID (USER 10001), so an orchestrator can check that it is not root.`));
	}

	// HEALTHCHECK
	if (on('healthcheck') && !ins.some((i) => i.cmd === 'HEALTHCHECK')) m.push(warn('No HEALTHCHECK: Docker cannot tell a running but broken service from a working one.'));
	for (const i of ins.filter((x) => x.cmd === 'HEALTHCHECK')) if (/\bcurl\b/.test(i.args) && args.noCurl) m.push(err(`${L(i)}The base image has no curl. Check health with the language you already ship, for example python -c "import urllib.request; urllib.request.urlopen('http://localhost:8080/health')".`));

	// HEALTHCHECK options: { maxInterval: seconds, flags: ['interval', ...] (must be written), exec: true (list form), forbid: ['curl', 'wget'] }
	if (args.healthcheck) {
		const hc = args.healthcheck;
		for (const i of ins.filter((x) => x.cmd === 'HEALTHCHECK' && !/^NONE\b/i.test(x.args))) {
			const { f, rest } = flags(i.args);
			for (const n of hc.flags || []) if (f[n] === undefined) m.push(err(`${L(i)}HEALTHCHECK needs --${n} (the default is not what this exercise asks for).`));
			if (hc.maxInterval && f.interval !== undefined) {
				const d = String(f.interval).match(/^(\d+(?:\.\d+)?)(ms|s|m|h)$/);
				const sec = d ? +d[1] * { ms: 0.001, s: 1, m: 60, h: 3600 }[d[2]] : NaN;
				if (!(sec > 0 && sec <= hc.maxInterval)) m.push(err(`${L(i)}--interval=${f.interval} is too slow here: use ${hc.maxInterval} seconds or less, for example --interval=5s.`));
			}
			if (hc.exec && !/^CMD\s+\[/.test(rest.trim())) m.push(err(`${L(i)}Write the check in the list form: CMD ["python", "-c", "..."], so no shell runs it.`));
			for (const t of hc.forbid || []) if (new RegExp(`\\b${t}\\b`).test(rest)) m.push(err(`${L(i)}The slim image has no ${t}. Check health with the language you already ship, for example python -c "import urllib.request; ..."`));
		}
	}

	// require / forbid: [{ cmd: 'CMD', has: 'text or RegExp' (optional), msg }] or just 'CMD'
	const pat = (x) => (x instanceof RegExp ? x : new RegExp(String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
	const rule = (r) => (typeof r === 'string' ? { cmd: r } : r);
	// final: true limits a rule to the instructions of the last stage (after the last FROM)
	const found = (q) => (q.final && stages.length ? ins.slice(lastStage + 1) : ins).some((i) => i.cmd === q.cmd.toUpperCase() && (!q.has || pat(q.has).test(i.args)));
	for (const q of (args.require || []).map(rule)) if (!found(q)) m.push(err(q.msg || `The Dockerfile needs ${q.cmd.toUpperCase()}${q.has ? ` with ${q.has}` : ''}.`));
	for (const q of (args.forbid || []).map(rule)) if (found(q)) m.push(err(q.msg || `Remove the ${q.cmd.toUpperCase()}${q.has ? ` with ${q.has}` : ''}.`));

	// EXPOSE
	if (args.expose) {
		const ports = ins.filter((i) => i.cmd === 'EXPOSE').flatMap((i) => i.args.split(/\s+/)).map((p) => p.split('/')[0]);
		if (!ports.includes(String(args.expose))) m.push(err(`EXPOSE ${args.expose} is missing: say which port the service listens on.`));
	}

	// cache order
	const copies = ins.map((i, k) => ({ i, k })).filter(({ i, k }) => k > lastStage && (i.cmd === 'COPY' || i.cmd === 'ADD'));
	const runsAfter = (k) => ins.slice(k + 1).some((x) => x.cmd === 'RUN');
	if (on('cacheOrder')) {
		const whole = copies.find(({ i }) => srcList(i).includes('.'));
		if (whole && runsAfter(whole.k) && !args.order) m.push(warn(`Line ${whole.i.line}: COPY . . comes before a RUN, so any change to any file reruns that RUN. Copy the files the slow step needs first, and the rest after it.`));
	}
	if (args.order) {
		const run = ins.findIndex((i, k) => k > lastStage && i.cmd === 'RUN' && i.args.includes(args.order.run));
		const early = copies.find(({ i, k }) => k < run && copiesPath(i, args.order.after));
		if (run < 0) m.push(err(`No RUN with ${args.order.run}: keep the step that builds it.`));
		else if (early) m.push(err(`Line ${early.i.line} copies ${args.order.after} before the slow step on line ${ins[run].line}, so every code change reruns it. Copy ${args.order.after} after that RUN.`));
		else if (!copies.some(({ i, k }) => k > run && copiesPath(i, args.order.after))) m.push(err(`Nothing copies ${args.order.after} into the image after line ${ins[run].line}; the service code is missing.`));
		else m.push(good(`The slow step (line ${ins[run].line}) comes before ${args.order.after} is copied, so code changes reuse its cached layer.`));
	}
	if (!m.some((x) => x.level === 'error')) m.unshift(good(`A valid Dockerfile: ${ins.length} instructions, ${stages.length} stage${stages.length === 1 ? '' : 's'}.`));
	return result(m);
}

// ---------- .dockerignore ----------
// Docker matches each pattern against the whole path from the context root (Go filepath.Match plus **).
// Unlike .gitignore, "foo" matches only ./foo, not sub/foo. Later lines win; "!" re-includes.
function ignoreRe(p) {
	let s = p.replace(/^\/+/, '').replace(/\/+$/, '');
	let re = '';
	for (let i = 0; i < s.length; i++) {
		const c = s[i];
		if (c === '*' && s[i + 1] === '*') { re += '.*'; i++; if (s[i + 1] === '/') i++; }
		else if (c === '*') re += '[^/]*';
		else if (c === '?') re += '[^/]';
		else if ('.+^${}()|[]\\'.includes(c)) re += '\\' + c;
		else re += c;
	}
	return new RegExp('^' + re + '(/.*)?$');
}
export function parseDockerignore(text) {
	return text.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => ({ neg: l.startsWith('!'), re: ignoreRe(l.replace(/^!/, '')), src: l }));
}
export function isDockerIgnored(rules, path) {
	let ig = false;
	for (const r of rules) if (r.re.test(path)) ig = !r.neg;
	return ig;
}
/** args: { ignore: [paths that must stay out], keep: [paths the build needs] } */
export function dockerignore(text, args = {}) {
	const rules = parseDockerignore(text);
	const m = [];
	if (!rules.length) return result([err('No patterns yet: one per line, for example .git or **/__pycache__.')]);
	for (const p of args.ignore || []) if (!isDockerIgnored(rules, p)) m.push(err(`${p} is still sent to the build${/^[^/*]+$/.test(p) ? '' : ''}. ${p.includes('/') && !text.includes('**') ? 'Patterns match from the context root; use **/ to match in any folder.' : ''}`.trim()));
	for (const p of args.keep || []) if (isDockerIgnored(rules, p)) m.push(err(`${p} is ignored, but the build needs it.`));
	if (rules.some((r) => r.src === 'Dockerfile' || r.src === '.dockerignore')) m.push(warn('Ignoring the Dockerfile or .dockerignore is allowed (Docker still reads them) but only hides them from COPY; usually not needed.'));
	if (!m.some((x) => x.level === 'error')) m.unshift(good(`${rules.length} pattern${rules.length === 1 ? '' : 's'}; the build gets what it needs and nothing else.`));
	return result(m);
}

// ---------- docker run ----------
// Options of docker run that take a value (the others are switches).
const RUN_VALUE = new Set(['-p', '--publish', '-e', '--env', '--env-file', '-v', '--volume', '--mount', '--name', '-w', '--workdir', '-u', '--user', '--network', '--net', '--restart', '-m', '--memory', '--cpus', '--entrypoint', '-l', '--label', '-h', '--hostname', '--health-cmd', '--health-interval', '--health-retries', '--health-timeout', '--health-start-period', '--cap-add', '--cap-drop', '--security-opt', '--tmpfs', '--platform', '--pull', '--stop-signal', '--stop-timeout', '--add-host', '--ulimit', '--pids-limit', '--memory-swap', '--log-driver', '--log-opt', '--network-alias', '--expose', '--device', '--gpus', '--cidfile', '--ip', '--dns', '--shm-size', '--userns', '--cgroupns', '--pid', '--ipc', '--uts', '-a', '--attach', '--detach-keys']);
const RUN_SWITCH = new Set(['-d', '--detach', '-i', '--interactive', '-t', '--tty', '--rm', '-P', '--publish-all', '--read-only', '--init', '--privileged', '-q', '--quiet', '--no-healthcheck', '--sig-proxy', '--oom-kill-disable']);
/** args: { has: ['-d', '-p'], image: 'dockercourse/notes-api', ref: 'aquasec/trivy:0.77.0' (exact reference), publish: '8080', name: 'notes' } */
export function dockerRun(line, args = {}) {
	const w0 = words(line.trim().replace(/\\\n\s*/g, ' '));
	if (w0.open) return result([err(`A ${w0.open} quote is not closed.`)]);
	const w = w0.words;
	const m = [];
	if (w[0] !== 'docker') return result([err('Start with docker.')]);
	let k = 1;
	if (w[1] === 'container' && w[2] === 'run') k = 3;
	else if (w[1] === 'run') k = 2;
	else return result([err(`This exercise needs docker run, not docker ${w[1] || ''}.`.trim())]);
	const opts = [];
	let image = null;
	for (; k < w.length; k++) {
		const a = w[k];
		if (!a.startsWith('-') || a === '-') { image = a; k++; break; }
		let [name, val] = a.startsWith('--') ? a.split(/=(.*)/s) : [a, undefined];
		// short options can be grouped: -it, -dp 8080:8080, -e KEY=v as -eKEY=v
		if (!a.startsWith('--') && a.length > 2 && !RUN_SWITCH.has(a)) {
			let j = 1;
			while (j < a.length && RUN_SWITCH.has('-' + a[j])) { opts.push(['-' + a[j], true]); j++; }
			if (j === a.length) continue;
			name = '-' + a[j];
			val = a.slice(j + 1) || undefined;
			if (!RUN_VALUE.has(name)) { m.push(err(`Unknown option ${name} in ${a}. Check docker run --help.`)); continue; }
		}
		if (RUN_VALUE.has(name)) { if (val === undefined) { val = w[++k]; if (val === undefined || val.startsWith('-')) { m.push(err(`${name} needs a value.`)); continue; } } opts.push([name, val]); }
		else if (RUN_SWITCH.has(name)) opts.push([name, true]);
		else m.push(err(`Unknown option ${name}. Check docker run --help.`));
	}
	const cmd = w.slice(k);
	if (!image) return result([...m, err('Name the image to run, after the options: docker run [options] IMAGE [command].')]);
	const has = (n) => opts.some(([o]) => o === n || (n === '-d' && o === '--detach') || (n === '-i' && o === '--interactive') || (n === '-t' && o === '--tty') || (n === '-p' && o === '--publish'));
	const vals = (...names) => opts.filter(([o]) => names.includes(o)).map(([, v]) => v);
	for (const p of vals('-p', '--publish')) {
		const mm = p.match(/^(?:(\[[^\]]+\]|\d+\.\d+\.\d+\.\d+):)?(?:(\d*)(?:-\d+)?:)?(\d+)(?:-\d+)?(\/(tcp|udp|sctp))?$/);
		if (!mm) m.push(err(`-p ${p}: use HOST_PORT:CONTAINER_PORT (8080:8080), or 127.0.0.1:8080:8080 to keep it on this computer.`));
		else if (args.publish && mm[3] !== String(args.publish)) m.push(err(`-p ${p} maps container port ${mm[3]}; the service listens on ${args.publish}.`));
	}
	for (const v of vals('-v', '--volume')) {
		const parts = v.split(':');
		if (parts.length < 2 || !parts[1].startsWith('/')) m.push(err(`-v ${v}: use SOURCE:/path/in/container, where SOURCE is a volume name or a path on your computer.`));
		if (/^\/var\/run\/docker\.sock/.test(v)) m.push(warn('Mounting the Docker socket gives the container full control of Docker on this computer, which is the same as root.'));
	}
	for (const e of vals('-e', '--env')) { const key = e.split('=')[0]; if (SECRET_NAME.test(key) && e.includes('=')) m.push(warn(`-e ${key}=... puts the secret in your shell history and in docker inspect. Prefer --env-file with a file kept out of Git.`)); }
	if (has('--privileged')) m.push(warn('--privileged turns off most isolation. Add only the capability you need with --cap-add.'));
	const r = vals('--restart')[0];
	if (r && !/^(no|always|unless-stopped|on-failure(:\d+)?)$/.test(r)) m.push(err(`--restart ${r}: use no, on-failure, unless-stopped or always.`));
	if (has('--rm') && r && r !== 'no') m.push(err('--rm and --restart do not go together: a container cannot be removed on exit and also restarted.'));
	for (const h of args.has || []) if (!has(h)) m.push(err(`Missing ${h}.`));
	if (args.ref && image !== args.ref) m.push(err(`The image is ${image}; this exercise needs exactly ${args.ref} (pinned, not latest).`));
	if (args.image && imageRef(image).name !== args.image) m.push(err(`The image is ${image}; this exercise runs ${args.image}.`));
	if (args.name && vals('--name')[0] !== args.name) m.push(err(`Name the container ${args.name} with --name ${args.name}.`));
	if (!m.some((x) => x.level === 'error')) m.unshift(good(`A valid docker run: image ${image}${cmd.length ? `, command "${cmd.join(' ')}"` : ''}.`));
	return result(m);
}


// ---------- classify: sort items into categories, one "item: category" per line ----------
// args: { answers: { item: category | [categories] }, categories: [...] (optional, for messages) }
const norm = (s) => s.toLowerCase().replace(/[`*_]/g, '').replace(/\s+/g, ' ').trim();
export function classify(text, args = {}) {
	const answers = Object.fromEntries(Object.entries(args.answers || {}).map(([k, v]) => [norm(k), [].concat(v).map(norm)]));
	const cats = (args.categories || [...new Set(Object.values(answers).flat())]).map(norm);
	const m = [];
	const seen = new Set();
	for (const raw of text.split('\n')) {
		const line = raw.replace(/^\s*(?:[-*]|\d+[.)])\s*/, '').trim();
		if (!line || line.startsWith('#')) continue;
		const i = line.lastIndexOf(':');
		if (i < 0) { m.push(err(`"${line}" has no category: write it as item: category.`)); continue; }
		const item = norm(line.slice(0, i)), cat = norm(line.slice(i + 1));
		if (!(item in answers)) { m.push(err(`"${line.slice(0, i).trim()}" is not one of the items.`)); continue; }
		seen.add(item);
		if (!cat) m.push(err(`"${line.slice(0, i).trim()}" has no category yet.`));
		else if (!cats.includes(cat)) m.push(err(`"${line.slice(i + 1).trim()}" is not a category. Use one of: ${cats.join(', ')}.`));
		else if (!answers[item].includes(cat)) m.push(err(`"${line.slice(0, i).trim()}" is not ${cat}. Think again about this one.`));
	}
	const missing = Object.keys(answers).filter((k) => !seen.has(k));
	if (missing.length) m.push(err(`Still to sort: ${missing.join(', ')}.`));
	if (!m.length) m.push(good(`All ${seen.size} sorted correctly.`));
	return result(m);
}

// ---------- dockerCommand: one docker CLI command, any subcommand ----------
// args: { want: ['image', 'ls'] (the command words it must start with), has: ['-a'] (options it must use),
//         not: ['-f'] (options it must not use), any: [[...], [...]] (accept any of several command word lists),
//         values: { '-t|--tag': 'x' } (an option's value must equal this), match: { '-p': /^127\./ } (every value must match),
//         forbid: [{ re: /docker\.sock/, msg }] (patterns that must not appear), run: { ... } (see dockerRun),
//         envPrefix: true (VAR=value words may come before docker; forbid patterns still see the whole line) }
const DOCKER_TOP = new Set(['run', 'exec', 'ps', 'build', 'pull', 'push', 'images', 'login', 'logout', 'search', 'version', 'info', 'inspect', 'logs', 'stop', 'start', 'restart', 'rm', 'rmi', 'kill', 'pause', 'unpause', 'cp', 'create', 'diff', 'events', 'export', 'history', 'import', 'load', 'save', 'port', 'rename', 'stats', 'tag', 'top', 'update', 'wait', 'attach', 'commit', 'container', 'image', 'volume', 'network', 'system', 'builder', 'buildx', 'compose', 'context', 'manifest', 'plugin', 'scout', 'trust', 'init', 'debug', 'swarm', 'node', 'service', 'stack', 'secret', 'config']);
const DOCKER_SUB = {
	container: ['ls', 'list', 'ps', 'run', 'create', 'start', 'stop', 'restart', 'rm', 'remove', 'kill', 'logs', 'inspect', 'exec', 'attach', 'cp', 'diff', 'export', 'pause', 'unpause', 'port', 'prune', 'rename', 'stats', 'top', 'update', 'wait', 'commit'],
	image: ['ls', 'list', 'build', 'pull', 'push', 'rm', 'remove', 'inspect', 'history', 'tag', 'prune', 'save', 'load', 'import'],
	volume: ['ls', 'list', 'create', 'rm', 'remove', 'inspect', 'prune'],
	network: ['ls', 'list', 'create', 'rm', 'remove', 'inspect', 'prune', 'connect', 'disconnect'],
	system: ['df', 'info', 'prune', 'events'],
	builder: ['prune', 'ls', 'du', 'build'],
	context: ['ls', 'use', 'show', 'inspect', 'create', 'rm']
};
export function dockerCommand(line, args = {}) {
	const one = line.trim().replace(/\\\n\s*/g, ' ');
	if (!one) return result([err('Type a docker command.')]);
	if (one.includes('\n')) return result([err('One command on one line, please.')]);
	const w0 = words(one);
	if (w0.open) return result([err(`A ${w0.open} quote is not closed.`)]);
	let w = w0.words;
	// envPrefix: true lets VAR=value words come before docker (COMPOSE_PROFILES=tools docker compose up -d)
	if (args.envPrefix) while (w.length > 1 && /^[A-Za-z_][A-Za-z0-9_]*=/.test(w[0])) w = w.slice(1);
	if (w[0] !== 'docker') return result([err('Start with docker.')]);
	if (!DOCKER_TOP.has(w[1])) return result([err(`docker ${w[1] || ''} is not a docker command. Check docker --help.`.trim())]);
	if (DOCKER_SUB[w[1]] && !DOCKER_SUB[w[1]].includes(w[2])) return result([err(`docker ${w[1]} ${w[2] || ''} is not a command. Check docker ${w[1]} --help.`.trim())]);
	const m = [];
	// command words: leading words up to the first option (values of options are not command words)
	const cmdWords = [];
	for (const x of w.slice(1)) { if (x.startsWith('-')) break; cmdWords.push(x); }
	const wants = args.any || (args.want ? [args.want] : []);
	if (wants.length && !wants.some((want) => want.every((x, i) => cmdWords[i] === x))) m.push(err(`This needs ${wants.map((x) => 'docker ' + x.join(' ')).join(' or ')}.`));
	const opts = w.filter((x) => x.startsWith('-'));
	const hasOpt = (o) => opts.some((x) => x === o || x.startsWith(o + '=') || (/^-[a-zA-Z]$/.test(o) && /^-[a-zA-Z]{2,}$/.test(x) && x.includes(o[1])));
	for (const o of args.has || []) if (![].concat(o).some(hasOpt)) m.push(err(`Use ${[].concat(o).join(' or ')}.`));
	for (const o of args.not || []) if (hasOpt(o)) m.push(err(`Leave out ${o} here.`));
	// values: { '--pids-limit': '64', '-m|--memory': '256m' } — the option's value must equal this (case-insensitive)
	const optValue = (names) => { for (let i = 0; i < w.length; i++) for (const n of names) { if (w[i] === n) return w[i + 1]; if (w[i].startsWith(n + '=')) return w[i].slice(n.length + 1); } return undefined; };
	for (const [k, want] of Object.entries(args.values || {})) {
		const names = k.split('|');
		const got = optValue(names);
		const ok = [].concat(want).map((x) => String(x).toLowerCase());
		if (got !== undefined && !ok.includes(String(got).toLowerCase())) m.push(err(`${names[names.length - 1]} should be ${[].concat(want)[0]} here, not ${got}.`));
	}
	// match: { '-p|--publish': /^127\.0\.0\.1:/ } — every use of the option must match the pattern (no use is fine; add it to has to require it)
	for (const [k, re] of Object.entries(args.match || {})) {
		const names = k.split('|');
		for (let i = 0; i < w.length; i++) for (const n of names) {
			const got = w[i] === n ? w[i + 1] : w[i].startsWith(n + '=') ? w[i].slice(n.length + 1) : undefined;
			if (got !== undefined && !re.test(got)) m.push(err(`${names[names.length - 1]} ${got} is not what this exercise asks for${args.matchHint?.[k] ? ': ' + args.matchHint[k] : ''}.`));
		}
	}
	// forbid: [{ re: /docker\.sock/, msg }] — patterns that must not appear anywhere in the command
	for (const q of args.forbid || []) if (q.re.test(one)) m.push(err(q.msg));
	if (w[1] === 'run' || (w[1] === 'container' && w[2] === 'run')) {
		const r = dockerRun(one, args.run || {});
		if (!r.ok) return result([...r.messages.filter((x) => x.level === 'error'), ...m]);
	}
	if (!m.length) m.push(good(`A valid command: docker ${cmdWords.slice(0, 2).join(' ')}.`));
	return result(m);
}

// ---------- shellScript: a container entrypoint script ----------
// args: { exec: true (must end by exec-ing the main process), strict: true (set -e or -eu), shebang: '/bin/sh' }
export function shellScript(text, args = {}) {
	const lines = text.split('\n');
	const m = [];
	const code = lines.map((l) => l.replace(/(^|\s)#.*$/, '').trim()).filter(Boolean);
	if (!lines[0]?.startsWith('#!')) m.push(err('The first line must be a shebang, for example #!/bin/sh.'));
	else if (args.shebang && !lines[0].includes(args.shebang)) m.push(err(`Use ${args.shebang} on the first line: the image may not have another shell.`));
	if (lines[0]?.startsWith('#!') && /bash/.test(lines[0]) && args.posix) m.push(err('Slim and Alpine images may have no bash. Use #!/bin/sh and plain POSIX shell.'));
	if (args.strict !== false && !code.some((l) => /^set\s+-[a-z]*e/.test(l))) m.push(err('Add set -e near the top, so a failing step stops the script instead of starting a broken service.'));
	const quotes = (text.match(/"/g) || []).length;
	if (quotes % 2) m.push(err('A " quote is not closed.'));
	if (args.exec !== false) {
		const last = code[code.length - 1] || '';
		if (!/^exec\s/.test(last)) m.push(err('End with exec "$@" (or exec your program), so it replaces the shell and gets the stop signal.'));
		else if (/^exec\s+\$@/.test(last) || /^exec\s+\$\*/.test(last) || /"\$\*"/.test(last)) m.push(err('Write exec "$@" with the quotes, so arguments with spaces stay whole.'));
	}
	if (code.some((l) => { const a = l.match(/^(?:export\s+)?(\w+)=(\S+)/); return a && SECRET_NAME.test(a[1]) && !/^["']?\$/.test(a[2]); })) m.push(err('A secret is written in the script. Read it from the environment instead.'));
	if (code.some((l) => /^cd\s/.test(l)) && !code.some((l) => /^cd\s.*\|\|/.test(l)) && !code.some((l) => /^set\s+-[a-z]*e/.test(l))) m.push(warn('A cd that fails would keep going in the wrong folder; set -e stops that.'));
	if (!m.some((x) => x.level === 'error')) m.push(good(`A valid entrypoint script: ${code.length} lines.`));
	return result(m);
}
