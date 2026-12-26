// Module 8 · Docker CLI and housekeeping. Every lesson works in ~/docker-practice/cli (made by practice/m08-cli.sh)
// and saves the output of its commands there; the local checks read those files. Good fixtures run the Try it
// for real (practice/solutions/8.N/try.sh: objects named dk-m08-test-<pid>-* and labelled
// practice=m08-test-<pid>, which every filter and the script's own cleanup use, so nothing else on the computer
// is touched; the scripts remove what they start). Bad fixtures only write the files a learner would have after a
// typical mistake: no destructive command runs there.

const SETUP = 'bash "$COURSE/practice/m08-cli.sh"';
const TRY = (n) => `bash "$COURSE/practice/solutions/${n}/try.sh"`;
// printf-based file writer for bad fixtures: put('images.txt', 'line one', 'line two')
const put = (p, ...lines) => `printf '%s\\n' ${lines.map((l) => `'${l}'`).join(' ')} > cli/${p}`;
const file = (f, p) => f.files?.[p] || '';
const lines = (f, p) => file(f, p).split('\n').map((l) => l.trim()).filter(Boolean);
// rows of a docker listing: everything except the header line
const rows = (f, p) => lines(f, p).slice(1);
const mine = (s) => /dk-m08-/.test(s);

export const local = {
	'8.1': {
		title: 'Lesson 8.1 · Working with images',
		dir: 'cli',
		steps: { files: ['images.txt', 'ids.txt', 'untag.txt', 'dangling.txt', 'image-prune.txt', 'after-prune.txt'] },
		checks: [
			{ name: 'images.txt lists version 1, version 2 and the extra name stable', test: (f) => { const r = rows(f, 'images.txt').filter(mine); return r.some((l) => /\s1\s/.test(l)) && r.some((l) => /\s2\s/.test(l)) && r.some((l) => /\sstable\s/.test(l)); }, hint: 'Steps 2 and 3: build dk-m08-notes:1 and :2, add dk-m08-notes:stable with docker image tag, then save the filtered docker image ls output to images.txt.' },
			{ name: 'ids.txt shows two names with the same image ID', test: (f) => { const l = lines(f, 'ids.txt'); return l.length === 2 && l[0] === l[1] && /^sha256:[0-9a-f]{64}$/.test(l[0]); }, hint: 'Step 4: docker image inspect --format \'{{.Id}}\' dk-m08-notes:2 dk-m08-notes:stable > ids.txt. Two lines, the same ID: a tag is a name, not a copy.' },
			{ name: 'Removing the extra name only untagged it', test: (f) => /^Untagged: .*stable/m.test(file(f, 'untag.txt')) && !/Deleted:/.test(file(f, 'untag.txt')), hint: 'Step 5: docker image rm dk-m08-notes:stable 2>&1 | tee untag.txt must print Untagged: and nothing else. If it printed Deleted:, you removed the last name of an image; build it again (step 2).' },
			{ name: 'dangling.txt shows an image with no name before the prune', test: (f) => rows(f, 'dangling.txt').some((l) => /^(<untagged>|<none>)/.test(l)), hint: 'Step 6: build once without -t (docker build --label course=docker --label practice=m08 .), then list with --filter dangling=true --filter label=practice=m08 and save it to dangling.txt.' },
			{ name: 'The filtered prune removed that image', test: (f) => /Deleted Images:/.test(file(f, 'image-prune.txt')) && /^deleted: sha256:/m.test(file(f, 'image-prune.txt')), hint: 'Step 7: docker image prune --filter label=course=docker --filter label=practice=m08, answer y, and save its output to image-prune.txt.' },
			{ name: 'No dangling image of this lesson is left', test: (f) => file(f, 'after-prune.txt') !== '' && rows(f, 'after-prune.txt').length === 0, hint: 'Step 7: list the dangling images again and save the output to after-prune.txt; only the header line should be there.' }
		],
		fixtures: {
			good: [SETUP, TRY('8.1')],
			// removed the only name of version 2 (so the image was deleted, not just untagged), no dangling image made
			bad: [SETUP, put('images.txt', 'REPOSITORY TAG IMAGE ID SIZE', 'dk-m08-notes 1 a3b72c60bd9b 258MB'), put('ids.txt', 'sha256:03479efa869845223ec000bc00cdbf94c20ec2fae04a6cecd398362a5554a462', 'sha256:a3b72c60bd9b0000000000000000000000000000000000000000000000000000'), put('untag.txt', 'Untagged: dk-m08-notes:2', 'Deleted: sha256:03479efa869845223ec000bc00cdbf94c20ec2fae04a6cecd398362a5554a462'), put('dangling.txt', 'IMAGE ID DISK USAGE CONTENT SIZE EXTRA'), put('image-prune.txt', 'Total reclaimed space: 0B'), put('after-prune.txt', 'IMAGE ID DISK USAGE CONTENT SIZE EXTRA')]
		}
	},
	'8.2': {
		title: 'Lesson 8.2 · Working with containers',
		dir: 'cli',
		steps: { files: ['containers.txt', 'failed.txt', 'seed-copy.json', 'image-rm.txt', 'containers-after.txt'] },
		checks: [
			{ name: 'containers.txt shows one running and two exited containers, one with exit code 3', test: (f) => { const r = rows(f, 'containers.txt').filter(mine); return r.length === 3 && r.some((l) => /\bUp\b/.test(l)) && r.some((l) => /Exited \(0\)/.test(l)) && r.some((l) => /Exited \(3\)/.test(l)); }, hint: 'Steps 2 and 3: start three containers (web in the background, once, failed), then docker container ls -a with the label filters and --format \'table {{.Names}}\\t{{.Status}}\' > containers.txt.' },
			{ name: 'failed.txt names only the container that exited with 3', test: (f) => { const l = lines(f, 'failed.txt'); return l.length === 1 && /-failed$/.test(l[0]); }, hint: 'Step 4: add --filter exited=3 to the listing and --format \'{{.Names}}\'; one name should come out.' },
			{ name: 'seed-copy.json is the file copied out of the container', test: (f) => { try { return Object.keys(JSON.parse(file(f, 'seed-copy.json'))).length > 0; } catch { return false; } }, hint: 'Step 6: docker container cp dk-m08-web:/srv/seed/notes.json seed-copy.json (container first, then the path inside it, then where to put it on your computer).' },
			{ name: 'Docker refused to remove an image a container still uses', test: (f) => /conflict|being used|is using/i.test(file(f, 'image-rm.txt')) && !/^Deleted:/m.test(file(f, 'image-rm.txt')), hint: 'Step 7: with the containers still there (even stopped), docker image rm dk-m08-notes:2 2>&1 | tee image-rm.txt must print an error. Do not use -f.' },
			{ name: 'The containers of this lesson are gone', test: (f) => file(f, 'containers-after.txt') !== '' && rows(f, 'containers-after.txt').filter(mine).length === 0, hint: 'Step 8: docker container rm dk-m08-web dk-m08-once dk-m08-failed (by name), then list again and save it to containers-after.txt.' }
		],
		fixtures: {
			good: [SETUP, TRY('8.2')],
			// listed every container (no exited=3 filter), copied the file the wrong way round, removed the image with -f
			bad: [SETUP, put('containers.txt', 'NAMES STATUS', 'dk-m08-web Up 5 seconds', 'dk-m08-once Exited (0) 4 seconds ago'), put('failed.txt', 'dk-m08-web', 'dk-m08-once', 'dk-m08-failed'), put('seed-copy.json', 'invalid: no such container'), put('image-rm.txt', 'Untagged: dk-m08-notes:2', 'Deleted: sha256:03479efa8698'), put('containers-after.txt', 'NAMES STATUS', 'dk-m08-web Exited (137) 1 second ago')]
		}
	},
	'8.3': {
		title: 'Lesson 8.3 · Working with volumes',
		dir: 'cli',
		steps: { files: ['volumes.txt', 'unused.txt', 'volume-rm.txt', 'anon-labels.txt', 'prune-default.txt', 'prune-all.txt', 'anon-gone.txt'] },
		checks: [
			{ name: 'volumes.txt lists the two volumes you created', test: (f) => rows(f, 'volumes.txt').filter(mine).length === 2, hint: 'Steps 1 to 3: create dk-m08-keep and dk-m08-spare with both labels, then docker volume ls with the label filters > volumes.txt.' },
			{ name: 'unused.txt lists only the volume no container uses', test: (f) => { const r = rows(f, 'unused.txt').filter(mine); return r.length === 1 && /spare/.test(r[0]) && !/keep/.test(r[0]); }, hint: 'Step 4: start dk-m08-db on dk-m08-keep first, then list with --filter dangling=true: only dk-m08-spare is unused.' },
			{ name: 'Docker refused to remove the volume in use', test: (f) => /in use/i.test(file(f, 'volume-rm.txt')), hint: 'Step 5: docker volume rm dk-m08-keep 2>&1 | tee volume-rm.txt while dk-m08-db is still there. Do not stop the container first.' },
			{ name: 'The anonymous volume has no course label', test: (f) => /anonymous/.test(file(f, 'anon-labels.txt')) && !/course/.test(file(f, 'anon-labels.txt')), hint: 'Step 6: start a container with -v /data (no name), find the volume name with docker container inspect, then docker volume inspect --format \'{{json .Labels}}\' <name> > anon-labels.txt.' },
			{ name: 'A plain filtered prune removed no named volume', test: (f) => file(f, 'prune-default.txt') !== '' && !/Deleted Volumes/.test(file(f, 'prune-default.txt')), hint: 'Step 7: docker volume prune --filter ... without -a removes only anonymous volumes, and the anonymous one is not labelled. Save its output to prune-default.txt.' },
			{ name: 'prune -a removed the unused volume and kept the one in use', test: (f) => { const t = file(f, 'prune-all.txt'); return /Deleted Volumes/.test(t) && /spare/.test(t) && !/keep/.test(t); }, hint: 'Step 7: docker volume prune -a with both label filters removes dk-m08-spare only, because dk-m08-keep is in use. Save its output to prune-all.txt.' },
			{ name: 'Removing the container with -v took the anonymous volume with it', test: (f) => file(f, 'anon-gone.txt').trim() === '0', hint: 'Step 8: docker container rm -fv dk-m08-anon (the -v matters), then count the volume with docker volume ls --quiet --filter name=<the 64-character name> | wc -l > anon-gone.txt.' }
		],
		fixtures: {
			good: [SETUP, TRY('8.3')],
			// ran prune without -a and went on, and removed the container without -v (the anonymous volume stayed)
			bad: [SETUP, put('volumes.txt', 'DRIVER VOLUME NAME', 'local dk-m08-keep', 'local dk-m08-spare'), put('unused.txt', 'DRIVER VOLUME NAME', 'local dk-m08-keep', 'local dk-m08-spare'), put('volume-rm.txt', 'dk-m08-keep'), put('anon-labels.txt', '{"course":"docker"}'), put('prune-default.txt', 'Total reclaimed space: 0B'), put('prune-all.txt', 'Total reclaimed space: 0B'), put('anon-gone.txt', '1')]
		}
	},
	'8.4': {
		title: 'Lesson 8.4 · Working with networks',
		dir: 'cli',
		steps: { files: ['networks.txt', 'members.txt', 'reach.txt', 'network-rm.txt', 'members-after.txt', 'network-prune.txt'] },
		checks: [
			{ name: 'networks.txt lists the network you created, a bridge', test: (f) => rows(f, 'networks.txt').some((l) => mine(l) && /\bbridge\b/.test(l)), hint: 'Step 1: docker network create --label course=docker --label practice=m08 dk-m08-net, then docker network ls with both label filters > networks.txt.' },
			{ name: 'members.txt lists both containers on the network', test: (f) => file(f, 'members.txt').split(/\s+/).filter(mine).length === 2, hint: 'Steps 2 and 3: start dk-m08-a and dk-m08-b with --network dk-m08-net, then docker network inspect --format \'{{range .Containers}}{{.Name}} {{end}}\' dk-m08-net > members.txt.' },
			{ name: 'One container reached the other by its name', test: (f) => /"status": "ok"/.test(file(f, 'reach.txt')), hint: 'Step 4: docker exec dk-m08-a python -c "..." with http://dk-m08-b:8080/health, saved to reach.txt. Both containers must be on dk-m08-net.' },
			{ name: 'Docker refused to remove a network that has containers on it', test: (f) => /active endpoints/.test(file(f, 'network-rm.txt')), hint: 'Step 5: docker network rm dk-m08-net 2>&1 | tee network-rm.txt while both containers are still running.' },
			{ name: 'After disconnect only one container is left on it', test: (f) => file(f, 'members-after.txt').split(/\s+/).filter(mine).length === 1, hint: 'Step 6: docker network disconnect dk-m08-net dk-m08-b, then inspect the members again > members-after.txt.' },
			{ name: 'The filtered prune removed the empty network', test: (f) => /Deleted Networks:/.test(file(f, 'network-prune.txt')) && /dk-m08-/.test(file(f, 'network-prune.txt')), hint: 'Step 7: remove both containers by name, then docker network prune --filter label=course=docker --filter label=practice=m08 and save the output to network-prune.txt.' }
		],
		fixtures: {
			good: [SETUP, TRY('8.4')],
			// the second container was started on the default network, so it cannot be reached by name
			bad: [SETUP, put('networks.txt', 'NETWORK ID NAME DRIVER SCOPE', 'a3c515d0d541 dk-m08-net bridge local'), put('members.txt', 'dk-m08-a'), put('reach.txt', 'urllib.error.URLError: Name or service not known'), put('network-rm.txt', 'dk-m08-net'), put('members-after.txt', 'dk-m08-a'), put('network-prune.txt', 'Total reclaimed space: 0B')]
		}
	},
	'8.5': {
		title: 'Lesson 8.5 · inspect, --format and cleaning up safely',
		dir: 'cli',
		steps: { files: ['facts.txt', 'ports.txt', 'df.txt', 'preview.txt', 'bystander.txt', 'after.txt'] },
		checks: [
			{ name: 'facts.txt holds the state, restart policy and label of dk-m08-web', test: (f) => /^running unless-stopped \S+$/.test(lines(f, 'facts.txt')[0] || ''), hint: 'Step 2: docker inspect --format \'{{.State.Status}} {{.HostConfig.RestartPolicy.Name}} {{index .Config.Labels "practice"}}\' dk-m08-web > facts.txt, with the container started --restart unless-stopped.' },
			{ name: 'ports.txt shows port 8080 published on 127.0.0.1 only', test: (f) => { try { const p = JSON.parse(file(f, 'ports.txt'))['8080/tcp']; return p.length > 0 && p.every((x) => x.HostIp === '127.0.0.1'); } catch { return false; } }, hint: 'Step 3: docker inspect --format \'{{json .NetworkSettings.Ports}}\' dk-m08-web > ports.txt; the container must be started with -p 127.0.0.1:4490:8080.' },
			{ name: 'df.txt lists images, containers, volumes and build cache', test: (f) => ['Images', 'Containers', 'Local Volumes', 'Build Cache'].every((w) => new RegExp('^' + w, 'm').test(file(f, 'df.txt'))), hint: 'Step 4: docker system df > df.txt. It only reads; it removes nothing.' },
			{ name: 'The preview listed all four kinds of leftover before anything was removed', test: (f) => { const t = file(f, 'preview.txt'); return /dk-m08-\S*old\b/.test(t) && /<untagged>|<none>/.test(t) && /dk-m08-\S*old-data/.test(t) && /dk-m08-\S*old-net/.test(t) && /Preview only/.test(t); }, hint: 'Steps 5 and 6: make the four leftovers, then run the kit script without --yes and save it: LABELS="course=docker practice=m08" bash ~/docker-course/course/kit/files/cleanup.sh > preview.txt.' },
			{ name: 'The preview used a label filter', test: (f) => /Filters: .*label=course=docker/.test(file(f, 'preview.txt')), hint: 'The first line of the preview shows the filters it used. Run the script as in step 6 and do not edit it.' },
			{ name: 'The container that is not the course\'s survived', test: (f) => /^dk-m08-\S*bystander$/m.test(file(f, 'bystander.txt')), hint: 'Step 5 creates dk-m08-bystander from alpine:3.22 with no labels; step 8 lists it again with --filter name=dk-m08-bystander. If it is gone, it carried a label: check step 5.' },
			{ name: 'The second preview no longer lists the leftovers', test: (f) => { const t = file(f, 'after.txt'); return t !== '' && !/dk-m08-\S*old/.test(t) && !/<untagged>/.test(t); }, hint: 'Step 7: run the script with --yes --volumes, then the preview again > after.txt. The old container, volume and network should be gone.' }
		],
		fixtures: {
			good: [SETUP, TRY('8.5')],
			// restart policy missing, port published on every address, and the cleanup never ran
			bad: [SETUP, put('facts.txt', 'running no m08'), put('ports.txt', '{"8080/tcp":[{"HostIp":"0.0.0.0","HostPort":"4490"}]}'), put('df.txt', 'TYPE TOTAL ACTIVE SIZE RECLAIMABLE'), put('preview.txt', '== containers', 'dk-m08-old Exited (0)'), put('bystander.txt', 'dk-m08-bystander'), put('after.txt', '== containers', 'dk-m08-old Exited (0)', 'dk-m08-old-data', 'dk-m08-old-net')]
		}
	}
};

const M = 'modules/m08-docker-cli-and-housekeeping/';

export const browser = {
	[M + '8-1-working-with-images']: [
		{
			after: 'Most listings can be narrowed with',
			k: 'input',
			title: 'Check: list only the course\'s images',
			prompt: 'Write one command that lists only the images labelled course=docker.',
			validator: 'dockerCommand',
			args: { any: [['image', 'ls'], ['images']], has: ['--filter'], values: { '--filter': 'label=course=docker' } },
			placeholder: 'docker image ls',
			sample: 'docker image ls --filter label=course=docker',
			wrong: 'docker image ls --filter dangling=true'
		}
	],
	[M + '8-2-working-with-containers']: [
		{
			after: 'The cleanup command for containers is',
			k: 'input',
			title: 'Check: remove only the course\'s stopped containers',
			prompt: 'Write the command that removes the stopped containers labelled course=docker and no others. Leave out the confirmation question with -f.',
			validator: 'dockerCommand',
			args: { want: ['container', 'prune'], has: ['--filter', ['-f', '--force']], values: { '--filter': 'label=course=docker' } },
			prefill: true,
			placeholder: 'docker container prune -f',
			sample: 'docker container prune --filter label=course=docker -f',
			wrong: 'docker system prune --filter label=course=docker -f'
		}
	],
	[M + '8-3-working-with-volumes']: [
		{
			after: 'Which volumes does a prune remove?',
			k: 'input',
			title: 'Check: what does docker volume prune remove',
			prompt: 'Each line says which volume is there and which command runs, always with --filter label=course=docker. Write removed or kept for each.',
			validator: 'classify',
			args: { answers: { 'A named volume nobody uses, docker volume prune': 'kept', 'A named volume nobody uses, docker volume prune -a': 'removed', 'An unused anonymous volume with no course label, docker volume prune -a': 'kept', 'A named volume a running container uses, docker volume prune -a': 'kept' }, categories: ['removed', 'kept'] },
			prefill: true,
			placeholder: 'A named volume nobody uses, docker volume prune:\nA named volume nobody uses, docker volume prune -a:\nAn unused anonymous volume with no course label, docker volume prune -a:\nA named volume a running container uses, docker volume prune -a:',
			sample: 'A named volume nobody uses, docker volume prune: kept\nA named volume nobody uses, docker volume prune -a: removed\nAn unused anonymous volume with no course label, docker volume prune -a: kept\nA named volume a running container uses, docker volume prune -a: kept',
			wrong: 'A named volume nobody uses, docker volume prune: removed\nA named volume nobody uses, docker volume prune -a: removed\nAn unused anonymous volume with no course label, docker volume prune -a: removed\nA named volume a running container uses, docker volume prune -a: kept'
		}
	],
	[M + '8-4-working-with-networks']: [
		{
			after: 'Put a container on a network when you start it with',
			k: 'input',
			title: 'Check: start a container on your network',
			prompt: 'Start dk-m08-b in the background from the image dk-m08-notes:2 on the network dk-m08-net, labelled course=docker.',
			validator: 'dockerCommand',
			args: { want: ['run'], has: ['-d', ['--network', '--net'], '--label'], values: { '--network|--net': 'dk-m08-net', '--label': 'course=docker' }, match: { '-p|--publish': /^127\.0\.0\.1:/ }, matchHint: { '-p|--publish': 'publish on 127.0.0.1 only' }, run: { image: 'dk-m08-notes', name: 'dk-m08-b' } },
			prefill: true,
			placeholder: 'docker run -d --name dk-m08-b dk-m08-notes:2',
			sample: 'docker run -d --label course=docker --name dk-m08-b --network dk-m08-net dk-m08-notes:2',
			wrong: 'docker run -d --label course=docker --name dk-m08-b dk-m08-net dk-m08-notes:2 --network dk-m08-net',
			wrongs: [
				'docker run -d --label course=docker --name dk-m08-b --network dk-m08-net -p 0.0.0.0:8080:8080 dk-m08-notes:2',
				'docker run -d --label course=docker --name dk-m08-b --network dk-m08-net -p 8080:8080 dk-m08-notes:2'
			]
		}
	],
	[M + '8-5-inspect-format-and-cleaning-up-safely']: [
		{
			after: 'Preview first, then remove with the same filters.',
			k: 'input',
			title: 'Check: a safe image prune',
			prompt: 'Write the command that removes the dangling images labelled course=docker and no other image. Do not use -a, which would also remove every unused image with a name. Leave out the question with -f.',
			validator: 'dockerCommand',
			args: { want: ['image', 'prune'], has: ['--filter', ['-f', '--force']], not: ['-a', '--all'], values: { '--filter': 'label=course=docker' } },
			prefill: true,
			placeholder: 'docker image prune -a -f',
			sample: 'docker image prune --filter label=course=docker -f',
			wrong: 'docker image prune -a --filter label=course=docker -f'
		}
	]
};
