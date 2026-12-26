// Everything a learner does stays in this browser.
import config from '../../course.config.js';
const P = config.storage + ':';
export const store = {
	get(k, d = null) { try { const v = localStorage.getItem(P + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
	set(k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch {} }
};
export const withBase = (s, base) => (s || '').replaceAll('"@/', `"${base}/`).replace(/^@\//, base + '/');
