#!/usr/bin/env node
// Check a hands-on exercise: builds, rebuilds and runs your image with Docker and checks the result.
//
//   node ~/docker-course/practice/check.mjs 6.4            checks ~/docker-practice/<the exercise's folder>
//   node ~/docker-course/practice/check.mjs 6.4 --dir path  checks another folder
//   node ~/docker-course/practice/check.mjs --list         lists the exercises
//
// Offline: it never pulls an image (it tells you to, when a base image is missing), builds with
// --network=none, and only talks to the container it started, on 127.0.0.1. Images it builds are tagged
// dk-check:<exercise> and labelled course=docker; the container it starts is removed when it is done.
// Needs Node 18 or later and a running Docker. Exit code 0 when every check passes, 1 otherwise.
import { spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { LOCAL, runLocal } from '../app/src/lib/check/index.js';

const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); return i >= 0 ? args.splice(i, 2)[1] : null; };
const dirArg = flag('--dir');
const color = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (c, s) => (color ? `\x1b[${c}m${s}\x1b[0m` : s);

if (!args.length || args[0] === '--list' || args[0] === '-h' || args[0] === '--help') {
	console.log('Usage: node check.mjs <exercise> [--dir <folder>]\n\nExercises:');
	for (const [id, ex] of Object.entries(LOCAL).sort((a, b) => a[0].localeCompare(b[0], 'en', { numeric: true }))) console.log(`  ${id.padEnd(6)} ${ex.title}  (~/docker-practice/${ex.dir})`);
	process.exit(args.length ? 0 : 1);
}

const id = args[0];
const ex = LOCAL[id];
if (!ex) { console.error(`No check called "${id}". Run with --list to see them.`); process.exit(1); }

const root = process.env.PRACTICE_ROOT || join(homedir(), 'docker-practice');
const dir = resolve(dirArg || join(root, ex.dir));
if (!existsSync(dir)) { console.error(`${dir} does not exist. Do the lesson's Try it first, or pass --dir.`); process.exit(1); }

export function makeEnv(dir, tag, name) {
	const docker = (a) => { const r = spawnSync('docker', a, { encoding: 'utf8', maxBuffer: 64 << 20 }); return { code: r.status ?? 1, out: r.stdout || '', err: r.stderr || (r.error ? r.error.message : '') }; };
	return {
		dir, tag, name, docker,
		readFile: (p) => readFileSync(join(dir, p), 'utf8'),
		exists: (p) => existsSync(join(dir, p)),
		copyToTemp: () => { const t = mkdtempSync(join(tmpdir(), 'dk-check-')); cpSync(dir, t, { recursive: true, filter: (s) => !/\/\.git(\/|$)/.test(s) }); return t; },
		append: (d, p, text) => appendFileSync(join(d, p), text),
		http: async (url) => { if (!url.startsWith('http://127.0.0.1:')) throw new Error('local addresses only'); const r = await fetch(url, { signal: AbortSignal.timeout(2000) }); return { status: r.status, body: await r.text() }; },
		sleep: (ms) => new Promise((r) => setTimeout(r, ms))
	};
}

const env = makeEnv(dir, `dk-check:${id}`, `dk-check-${id}-${process.pid}`);
if (env.docker(['version', '--format', '{{.Server.Version}}']).code !== 0) { console.error('Docker is not running. Start Docker Desktop (or the Docker service) and try again.'); process.exit(1); }

console.log(paint('1', ex.title));
console.log(paint('2', dir) + '\n');
const { results, blocked } = await runLocal(id, env);
if (blocked) { console.log(paint('33', '! ') + blocked); process.exit(1); }
for (const r of results) {
	console.log(`${r.pass ? paint('32', '✓') : paint('31', '✗')} ${r.name}`);
	if (!r.pass) console.log(paint('2', `  ${r.error ? r.error : 'Hint: ' + r.hint}`));
}
const passed = results.filter((r) => r.pass).length;
console.log(`\n${passed} of ${results.length} checks pass.${passed === results.length ? ' Well done.' : ''}`);
process.exit(passed === results.length ? 0 : 1);
