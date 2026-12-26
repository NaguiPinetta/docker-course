// Copies diagrams and labs into static/, links lesson videos, and lists what it found.
// Nothing in ../course, ../labs or ../video is changed.
import { readFileSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, symlinkSync, writeFileSync, lstatSync } from 'node:fs';
import { join, resolve } from 'node:path';

const app = resolve(import.meta.dirname, '..');
const root = resolve(app, '..');
const out = (...p) => join(app, ...p);

// diagrams
const dsrc = join(root, 'course/.gitbook/assets/diagrams');
rmSync(out('static/diagrams'), { recursive: true, force: true });
mkdirSync(out('static/diagrams'), { recursive: true });
if (existsSync(dsrc)) cpSync(dsrc, out('static/diagrams'), { recursive: true });

// labs: each lab folder is a single offline page
rmSync(out('static/labs'), { recursive: true, force: true });
mkdirSync(out('static/labs'), { recursive: true });
const ldir = join(root, 'labs');
if (existsSync(ldir)) cpSync(ldir, out('static/labs'), { recursive: true });
const labs = existsSync(ldir) ? readdirSync(ldir).filter((d) => d.startsWith('lab-')) : [];

// videos: link, never copy (1.8 GB)
rmSync(out('static/media'), { recursive: true, force: true });
mkdirSync(out('static/media'), { recursive: true });
const media = {};
const vdir = join(root, 'video');
if (existsSync(vdir)) {
	for (const d of readdirSync(vdir)) {
		const m = d.match(/^l(\d+)-(\d+)-/);
		const f = join(vdir, d, 'out/final.mp4');
		if (!m || !existsSync(f)) continue;
		const id = `${m[1]}-${m[2]}`;
		const link = out('static/media', `l${id}.mp4`);
		if (existsSync(link) || (() => { try { return lstatSync(link); } catch { return false; } })()) continue;
		symlinkSync(f, link);
		media[id] = `media/l${id}.mp4`;
	}
}

// online build (GitHub Pages): no local videos, so play them from the release
if (!Object.keys(media).length && process.env.MEDIA_URL && existsSync(out('media-online.json'))) {
	for (const id of JSON.parse(readFileSync(out('media-online.json'), 'utf8'))) media[id] = process.env.MEDIA_URL + `l${id}.mp4`;
}

// these are served by the site itself; the Pages workflow puts the files in place (TASK-12)
if (process.env.MEDIA_URL && existsSync(out('media-pages.json')) && !existsSync(out('static/media/l0-1.mp4'))) {
	for (const id of Object.keys(JSON.parse(readFileSync(out('media-pages.json'), 'utf8')))) media[id] = `media/l${id}.mp4`;
}

mkdirSync(out('src/lib/generated'), { recursive: true });
writeFileSync(out('src/lib/generated/assets.json'), JSON.stringify({ labs, media }, null, 1));
console.log(`sync: ${readdirSync(out('static/diagrams')).length} diagrams, ${labs.length} labs, ${Object.keys(media).length} videos`);
