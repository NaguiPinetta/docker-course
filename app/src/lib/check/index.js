// The checks component: browser checks (lint.js, text.js), local Docker checks (docker.js) and the
// per-module exercise registry (modules/mNN.js). Self-contained: imports nothing from the rest of the app.
import * as m00 from './modules/m00.js';
import * as m01 from './modules/m01.js';
import * as m02 from './modules/m02.js';
import * as m03 from './modules/m03.js';
import * as m04 from './modules/m04.js';
import * as m05 from './modules/m05.js';
import * as m06 from './modules/m06.js';
import * as m07 from './modules/m07.js';
import * as m08 from './modules/m08.js';
import * as m09 from './modules/m09.js';
import * as m10 from './modules/m10.js';
import * as m11 from './modules/m11.js';
import * as m12 from './modules/m12.js';
import * as m13 from './modules/m13.js';
import * as m14 from './modules/m14.js';
import * as m15 from './modules/m15.js';
import * as lint from './lint.js';
import { collect, facts } from './docker.js';

const ALL = [m00, m01, m02, m03, m04, m05, m06, m07, m08, m09, m10, m11, m12, m13, m14, m15];

/** Local exercises: id ("6.4") -> { title, dir, steps, checks: [{ name, test(f, ctx), hint }], fixtures: { good, bad } } */
export const LOCAL = Object.assign({}, ...ALL.map((m) => m.local));

/** Browser exercises: lesson slug -> [{ after, k: 'input', title, prompt, validator, args, placeholder, sample, wrong }] */
export const BROWSER = Object.assign({}, ...ALL.map((m) => m.browser));

export { collect, facts };
// text.js (Compose and workflow validators) is imported separately: it needs the yaml package, and the local
// checker must run without an npm install. lint.js (Dockerfile, .dockerignore, docker run) has no dependencies.

/**
 * Run one local exercise: collect facts with Docker, then run its checks over them.
 * Returns { facts, results: [{ name, pass, hint, error }], blocked: string|null }.
 */
export async function runLocal(id, env, extra = {}) {
	const ex = LOCAL[id];
	if (!ex) return null;
	const f = await collect(ex, env);
	if (f.notes.length) return { facts: f, results: [], blocked: f.notes.join(' ') };
	if (f.missingBases?.length) return { facts: f, results: [], blocked: `The base image is not on this computer. The checker never downloads anything; run this once, then check again:\n  ${f.missingBases.map((b) => 'docker pull ' + b).join('\n  ')}` };
	const ctx = { lint, facts, ...extra };
	const results = ex.checks.map((c) => {
		let pass = false, error = null;
		try { pass = !!c.test(f, ctx); } catch (e) { error = e.message; }
		return { name: c.name, pass, hint: c.hint, error };
	});
	return { facts: f, results, blocked: null };
}
