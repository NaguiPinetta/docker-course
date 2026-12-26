// Module 5 · Data persistence. Every lesson works in ~/docker-practice/persist (made by practice/m05-data.sh) and
// saves what it saw there; the local checks read those files. Good fixtures run the Try it for real
// (practice/solutions/5.N/try.sh: labelled dk-m05-test-* containers and volumes that the script removes again,
// no published ports); bad fixtures run the same script with the typical mistake.
// The checker itself starts no container here: a container started with a volume would leave that volume behind.

const SETUP = 'bash "$COURSE/practice/m05-data.sh"';
const TRY = (n, mistake = '') => `bash "$COURSE/practice/solutions/${n}/try.sh"${mistake ? ' ' + mistake : ''}`;
const file = (f, p) => f.files?.[p] || '';
const json = (s) => { try { return JSON.parse(s); } catch { return null; } };
// a saved GET /notes answer: the list of notes, or null when the file is missing or not a JSON list
const notes = (f, p) => { const j = json(file(f, p).trim()); return Array.isArray(j) ? j : null; };
const mounts = (f, p) => { const j = json(file(f, p).trim()); return Array.isArray(j) ? j : []; };
const volume = (f) => { const j = json(file(f, 'volume.json')); return Array.isArray(j) ? j[0] : null; };

export const local = {
	'5.1': {
		title: 'Lesson 5.1 · The container filesystem is ephemeral',
		dir: 'persist',
		steps: { files: ['notes-before.txt', 'diff.txt', 'notes-after.txt'] },
		checks: [
			{ name: 'notes-before.txt holds the note you added', test: (f) => notes(f, 'notes-before.txt')?.length > 0, hint: 'Step 4: after the POST, save curl -s http://127.0.0.1:4460/notes > notes-before.txt while m05-notes still runs.' },
			{ name: 'diff.txt shows the database in the writable layer', test: (f) => /^A \/data\/notes\.db$/m.test(file(f, 'diff.txt')), hint: 'Step 5: run docker diff m05-notes > diff.txt before you remove the container.' },
			{ name: 'notes-after.txt, from a new container, is an empty list', test: (f) => notes(f, 'notes-after.txt')?.length === 0, hint: 'Step 7: remove the container with docker rm -f m05-notes and start a new one with docker run; docker stop and docker start keep the old writable layer. Then save the notes again.' }
		],
		fixtures: {
			good: [SETUP, TRY('5.1')],
			// stopped and started the same container: the note is still there
			bad: [SETUP, TRY('5.1', 'restart')]
		}
	},
	'5.2': {
		title: 'Lesson 5.2 · Volumes',
		dir: 'persist',
		steps: { files: ['volume.json', 'volume-mounts.json', 'notes-after.txt'] },
		checks: [
			{ name: 'volume.json describes a volume labelled course=docker', test: (f) => volume(f)?.Labels?.course === 'docker', hint: 'Steps 1 and 6: create the volume with docker volume create --label course=docker m05-notes-data, then save docker volume inspect m05-notes-data > volume.json.' },
			{ name: 'The new container has that volume mounted at /data', test: (f) => { const v = volume(f); return mounts(f, 'volume-mounts.json').some((m) => m.Type === 'volume' && m.Destination === '/data' && (!v || m.Name === v.Name)); }, hint: 'Steps 5 and 6: start the second container with --mount type=volume,source=m05-notes-data,target=/data (or -v m05-notes-data:/data) and save docker inspect --format \'{{json .Mounts}}\' m05-notes > volume-mounts.json.' },
			{ name: 'The note survived into the new container', test: (f) => notes(f, 'notes-after.txt')?.length > 0, hint: 'Step 5: with the volume mounted, curl -s http://127.0.0.1:4460/notes > notes-after.txt must list the note you added in step 3.' }
		],
		fixtures: {
			good: [SETUP, TRY('5.2')],
			// the second container was started without the volume
			bad: [SETUP, TRY('5.2', 'no-volume')]
		}
	},
	'5.3': {
		title: 'Lesson 5.3 · Bind mounts',
		dir: 'persist',
		steps: { files: ['host-ls.txt', 'hello.txt', 'dev-mounts.json', 'ro-error.txt'] },
		checks: [
			{ name: 'The database shows up in host-data on your computer', test: (f) => /notes\.db/.test(file(f, 'host-ls.txt')), hint: 'Steps 1 and 2: mkdir host-data, start m05-bind with -v "$PWD/host-data":/data, add a note, then ls -l host-data > host-ls.txt.' },
			{ name: 'The container ran a file you had just written on your computer', test: (f) => /hello from the host/.test(file(f, 'hello.txt')), hint: 'Step 4: write app/hello.py on your computer, then docker exec m05-dev python app/hello.py > hello.txt.' },
			{ name: 'The code folder is mounted read-only at /srv/app', test: (f) => mounts(f, 'dev-mounts.json').some((m) => m.Type === 'bind' && m.Destination === '/srv/app' && m.RW === false), hint: 'Steps 3 and 5: start m05-dev with -v "$PWD/app":/srv/app:ro (the :ro matters), and save docker inspect --format \'{{json .Mounts}}\' m05-dev > dev-mounts.json.' },
			{ name: 'Even root could not write to the read-only mount', test: (f) => /Read-only file system/.test(file(f, 'ro-error.txt')), hint: 'Step 5: docker exec -u 0 m05-dev touch /srv/app/new.py 2>&1 | tee ro-error.txt must fail with "Read-only file system". If it worked, the mount has no :ro.' }
		],
		fixtures: {
			good: [SETUP, TRY('5.3')],
			// shared the code folder without :ro
			bad: [SETUP, TRY('5.3', 'no-ro')]
		}
	},
	'5.4': {
		title: 'Lesson 5.4 · tmpfs mounts',
		dir: 'persist',
		steps: { files: ['tmpfs-df.txt', 'readonly-error.txt', 'ro-notes.txt', 'ro-diff.txt'] },
		checks: [
			{ name: 'tmpfs-df.txt shows a 16 MB tmpfs at /tmp', test: (f) => /^tmpfs\s+16M\s.*\/tmp\s*$/m.test(file(f, 'tmpfs-df.txt')), hint: 'Step 1: docker run --rm --label course=docker --tmpfs /tmp:size=16m dockercourse/notes-api:persist df -h /tmp > tmpfs-df.txt.' },
			{ name: 'readonly-error.txt shows that --read-only blocks writes', test: (f) => /Read-only file system/.test(file(f, 'readonly-error.txt')), hint: 'Step 3: run touch /tmp/x in a container started with --read-only and no tmpfs, and save the error with 2>&1 | tee readonly-error.txt.' },
			{ name: 'The service worked with a read-only root filesystem', test: (f) => notes(f, 'ro-notes.txt')?.length > 0, hint: 'Step 5: start m05-ro with --read-only, --tmpfs /tmp:size=16m and -v m05-notes-data:/data, add a note, and save curl -s http://127.0.0.1:4463/notes > ro-notes.txt.' },
			{ name: 'Nothing was written to its writable layer', test: (f) => f.files['ro-diff.txt'] !== null && file(f, 'ro-diff.txt').trim() === '', hint: 'Step 6: save docker diff m05-ro > ro-diff.txt while m05-ro still exists. With --read-only it must be empty.' }
		],
		fixtures: {
			good: [SETUP, TRY('5.4')],
			// forgot the tmpfs: /tmp is part of the (read-only) image filesystem
			bad: [SETUP, TRY('5.4', 'no-tmpfs')]
		}
	},
	'5.5': {
		title: 'Lesson 5.5 · Backing up and restoring a volume',
		dir: 'persist',
		steps: { files: ['backup/notes-data.tar', 'backup-list.txt', 'notes-restored.txt'] },
		checks: [
			{ name: 'backup/notes-data.tar exists and holds notes.db', test: (f) => /notes\.db/.test(file(f, 'backup/notes-data.tar')), hint: 'Step 2: the throwaway container needs -v m05-notes-data:/from:ro and -v "$PWD/backup":/backup, and runs tar cf /backup/notes-data.tar -C /from . Check the volume name: a typo makes Docker create a new, empty volume.' },
			{ name: 'backup-list.txt shows notes.db owned by UID 10001', test: (f) => /10001\/10001\s.*\.\/notes\.db/.test(file(f, 'backup-list.txt')), hint: 'Step 3: list the archive with alpine\'s tar tvf and save it as backup-list.txt; notes.db must be in it, owned by 10001/10001.' },
			{ name: 'The restored volume serves your notes', test: (f) => notes(f, 'notes-restored.txt')?.length > 0, hint: 'Steps 4 to 6: create m05-restored, extract the archive into it with tar xf ... -C /to, start the service on it and save curl -s http://127.0.0.1:4464/notes > notes-restored.txt.' }
		],
		fixtures: {
			good: [SETUP, TRY('5.5')],
			// a typo in the volume name: Docker created an empty volume and the backup holds nothing
			bad: [SETUP, TRY('5.5', 'typo')]
		}
	}
};

export const browser = {
	'modules/m05-data-persistence/5-1-the-container-filesystem-is-ephemeral': [
		{
			after: 'Treat every container as something that can be thrown away at any time.',
			k: 'input',
			title: 'Check: kept or lost?',
			prompt: 'A note sits in the writable layer of a container (no mounts). After each of these, is it kept or lost? Write one "action: kept" or "action: lost" per line.',
			validator: 'classify',
			args: { answers: { 'docker stop then docker start': 'kept', 'docker restart': 'kept', 'docker rm -f then docker run from the same image': 'lost', 'Deploying a new version of the image': 'lost', 'The container exits on its own and is started again': 'kept', 'docker run --rm, then the program ends': 'lost' } },
			prefill: true,
			placeholder: 'docker stop then docker start:\ndocker restart:\ndocker rm -f then docker run from the same image:\nDeploying a new version of the image:\nThe container exits on its own and is started again:\ndocker run --rm, then the program ends:',
			sample: 'docker stop then docker start: kept\ndocker restart: kept\ndocker rm -f then docker run from the same image: lost\nDeploying a new version of the image: lost\nThe container exits on its own and is started again: kept\ndocker run --rm, then the program ends: lost',
			wrong: 'docker stop then docker start: lost\ndocker restart: kept\ndocker rm -f then docker run from the same image: kept\nDeploying a new version of the image: lost\nThe container exits on its own and is started again: kept\ndocker run --rm, then the program ends: lost'
		}
	],
	'modules/m05-data-persistence/5-2-volumes': [
		{
			after: 'Mistype the name and the service starts with no data and no error.',
			k: 'input',
			title: 'Check: mount the volume',
			prompt: 'Change this command so that the service keeps its data in the named volume m05-notes-data, mounted at /data. Use -v or --mount.',
			validator: 'dockerCommand',
			args: { want: ['run'], has: [['-v', '--volume', '--mount']], run: { image: 'dockercourse/notes-api', publish: '8080' } },
			prefill: true,
			placeholder: 'docker run -d --label course=docker --name m05-notes -p 127.0.0.1:4460:8080 dockercourse/notes-api:persist',
			sample: 'docker run -d --label course=docker --name m05-notes -p 127.0.0.1:4460:8080 --mount type=volume,source=m05-notes-data,target=/data dockercourse/notes-api:persist',
			wrong: 'docker run -d --label course=docker --name m05-notes -p 127.0.0.1:4460:8080 -e DATA_DIR=m05-notes-data dockercourse/notes-api:persist'
		}
	],
	'modules/m05-data-persistence/5-3-bind-mounts': [
		{
			after: 'A named volume is the safer default for data.',
			k: 'input',
			title: 'Check: volume, bind or tmpfs?',
			prompt: 'Pick the best kind of mount for each need. Write one "need: volume", "need: bind" or "need: tmpfs" per line.',
			validator: 'classify',
			args: { answers: { 'The database of the service in production': 'volume', 'Source code you edit on your laptop while the container runs': 'bind', 'A settings file the container only reads': 'bind', 'Thumbnails the service makes and throws away within a second': 'tmpfs', 'Test reports you want to open on your computer afterwards': 'bind', 'Uploaded files users expect to find next week': 'volume' } },
			prefill: true,
			placeholder: 'The database of the service in production:\nSource code you edit on your laptop while the container runs:\nA settings file the container only reads:\nThumbnails the service makes and throws away within a second:\nTest reports you want to open on your computer afterwards:\nUploaded files users expect to find next week:',
			sample: 'The database of the service in production: volume\nSource code you edit on your laptop while the container runs: bind\nA settings file the container only reads: bind\nThumbnails the service makes and throws away within a second: tmpfs\nTest reports you want to open on your computer afterwards: bind\nUploaded files users expect to find next week: volume',
			wrong: 'The database of the service in production: bind\nSource code you edit on your laptop while the container runs: bind\nA settings file the container only reads: volume\nThumbnails the service makes and throws away within a second: tmpfs\nTest reports you want to open on your computer afterwards: bind\nUploaded files users expect to find next week: tmpfs'
		}
	],
	'modules/m05-data-persistence/5-4-tmpfs-mounts': [
		{
			after: 'Lesson 13.2 treats read-only containers as a security control.',
			k: 'input',
			title: 'Check: run it read-only',
			prompt: 'Change this command so that the container\'s root filesystem is read-only and /tmp is a 16 MB tmpfs. Keep the volume.',
			validator: 'dockerCommand',
			args: { want: ['run'], has: ['--read-only', ['--tmpfs', '--mount'], ['-v', '--volume', '--mount']], run: { image: 'dockercourse/notes-api' } },
			prefill: true,
			placeholder: 'docker run -d --label course=docker --name m05-ro -p 127.0.0.1:4463:8080 -v m05-notes-data:/data dockercourse/notes-api:persist',
			sample: 'docker run -d --label course=docker --name m05-ro -p 127.0.0.1:4463:8080 --read-only --tmpfs /tmp:size=16m -v m05-notes-data:/data dockercourse/notes-api:persist',
			wrong: 'docker run -d --label course=docker --name m05-ro -p 127.0.0.1:4463:8080 --tmpfs /tmp:size=16m -v m05-notes-data:/data dockercourse/notes-api:persist'
		}
	],
	'modules/m05-data-persistence/5-5-backing-up-and-restoring-a-volume': [
		{
			after: 'Always list the archive after a backup.',
			k: 'input',
			title: 'Check: a throwaway backup container',
			prompt: 'Write one docker run that backs up the volume m05-notes-data into backup/notes-data.tar in the current folder, with a container that removes itself when it is done.',
			validator: 'dockerCommand',
			args: { want: ['run'], has: ['--rm', ['-v', '--volume', '--mount']], run: { image: 'alpine' } },
			placeholder: 'docker run alpine:3.22 tar cf /backup/notes-data.tar -C /from .',
			sample: 'docker run --rm --label course=docker -v m05-notes-data:/from:ro -v "$PWD/backup":/backup alpine:3.22 tar cf /backup/notes-data.tar -C /from .',
			wrong: 'docker run -v m05-notes-data:/from:ro -v "$PWD/backup":/backup alpine:3.22 tar cf /backup/notes-data.tar -C /from .'
		}
	]
};
