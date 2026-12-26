// Module 2 · Under the hood. Every lesson saves what it saw in ~/docker-practice/hood (made by
// practice/m02-hood.sh); the local checks read those files, and Lesson 2.4 builds the folder's Dockerfile.
// Good fixtures run the Try it for real (practice/solutions/2.N/try.sh, labelled dk-m02-test-* containers that
// the script removes again); bad fixtures write a typical mistake.

const SETUP = 'bash "$COURSE/practice/m02-hood.sh"';
const file = (f, p) => f.files?.[p] || '';
const lines = (s) => s.split('\n').map((l) => l.trim()).filter(Boolean);
// busybox ps: "  PID USER  TIME  COMMAND"; returns [{ pid, cmd }]
const procs = (s) => lines(s).map((l) => l.match(/^(\d+)\s+\S+\s+\S+\s+(.*)$/)).filter(Boolean).map((m) => ({ pid: +m[1], cmd: m[2] }));
const SLEEP = /^sleep 600$/;
const count = (s, word) => lines(s).filter((l) => l === word).length;

export const local = {
	'2.1': {
		title: 'Lesson 2.1 · Images and containers',
		dir: 'hood',
		steps: { files: ['diff-one.txt', 'diff-two.txt'] },
		checks: [
			{ name: 'diff-one.txt shows the note added in the first container', test: (f) => /^A \/tmp\/note\.txt$/m.test(file(f, 'diff-one.txt')), hint: 'Step 5: run docker diff m02-one > diff-one.txt while m02-one still exists (before step 7).' },
			{ name: 'diff-two.txt shows the file deleted in the second container', test: (f) => /^D \/usr\/local\/bin\/pydoc3$/m.test(file(f, 'diff-two.txt')), hint: 'Steps 4 and 5: delete /usr/local/bin/pydoc3 in m02-two, then run docker diff m02-two > diff-two.txt.' },
			{ name: 'Each container kept only its own change', test: (f) => !!file(f, 'diff-one.txt') && !!file(f, 'diff-two.txt') && !/pydoc3/.test(file(f, 'diff-one.txt')) && !/note\.txt/.test(file(f, 'diff-two.txt')), hint: 'Each file must come from its own container: diff-one.txt from m02-one, diff-two.txt from m02-two.' }
		],
		fixtures: {
			good: [SETUP, 'bash "$COURSE/practice/solutions/2.1/try.sh"'],
			bad: [SETUP, 'bash "$COURSE/practice/solutions/2.1/try.sh"', 'cp hood/diff-one.txt hood/diff-two.txt']
		}
	},
	'2.2': {
		title: 'Lesson 2.2 · Namespaces: what a container can see',
		dir: 'hood',
		steps: { files: ['ps-inside.txt', 'ps-host.txt'] },
		checks: [
			{ name: 'Inside the container, sleep 600 is process 1', test: (f) => procs(file(f, 'ps-inside.txt')).some((p) => p.pid === 1 && SLEEP.test(p.cmd)), hint: 'Step 3: with m02-sleeper running, run docker exec m02-sleeper ps > ps-inside.txt.' },
			{ name: 'Inside, the container sees only its own processes', test: (f) => { const p = procs(file(f, 'ps-inside.txt')); return p.length > 0 && p.length <= 3; }, hint: 'Step 3: ps-inside.txt must come from docker exec m02-sleeper ps, not from a run with --pid=host.' },
			{ name: 'With --pid=host the same sleep shows up under another number', test: (f) => { const p = procs(file(f, 'ps-host.txt')); return p.length > 10 && p.some((x) => x.pid !== 1 && SLEEP.test(x.cmd)); }, hint: 'Step 5: while m02-sleeper still runs, save docker run --rm --label course=docker --pid=host alpine:3.22 ps > ps-host.txt.' }
		],
		fixtures: {
			good: [SETUP, 'bash "$COURSE/practice/solutions/2.2/try.sh"'],
			// forgot --pid=host: the second list is just another container's own view
			bad: [SETUP, 'bash "$COURSE/practice/solutions/2.2/try.sh"', 'printf "PID   USER     TIME  COMMAND\\n    1 root      0:00 ps\\n" > hood/ps-host.txt']
		}
	},
	'2.3': {
		title: 'Lesson 2.3 · Control groups: what a container can use',
		dir: 'hood',
		steps: {
			files: ['memory-max.txt', 'oom.txt'],
			runs: [{ id: 'limit', image: 'python:3.15-slim-trixie', cmd: ['cat', '/sys/fs/cgroup/memory.max'], args: ['--memory', '64m'] }]
		},
		checks: [
			{ name: 'Docker on this computer writes the limit into memory.max', test: (f) => f.runs.limit?.code === 0 && f.runs.limit.out.trim() === '67108864', hint: 'The checker ran a container with --memory 64m and could not read 67108864 from /sys/fs/cgroup/memory.max. Is Docker running, and is python:3.15-slim-trixie on this computer (docker image ls)?' },
			{ name: 'memory-max.txt holds the 64 MB limit, in bytes', test: (f) => file(f, 'memory-max.txt').trim() === '67108864', hint: 'Step 2: the run that saves memory-max.txt needs --memory 64m; without it the file says max.' },
			{ name: 'oom.txt shows the kernel stopped the container (true 137)', test: (f) => /^true 137$/.test(file(f, 'oom.txt').trim()), hint: 'Step 4: run the container that fills 300 MB with --memory 64m, then save docker inspect --format \'{{.State.OOMKilled}} {{.State.ExitCode}}\' m02-oom > oom.txt before removing it.' }
		],
		fixtures: {
			good: [SETUP, 'bash "$COURSE/practice/solutions/2.3/try.sh"'],
			// ran without --memory: no limit, and nothing was killed
			bad: [SETUP, 'printf "max\\n" > hood/memory-max.txt', 'printf "false 0\\n" > hood/oom.txt']
		}
	},
	'2.4': {
		title: 'Lesson 2.4 · Union filesystems and layers',
		dir: 'hood',
		steps: { build: true, probe: [{ id: 'base', args: ['image', 'inspect', 'python:3.15-slim-trixie'] }] },
		checks: [
			{ name: 'The image builds', test: (f) => f.build?.ok === true, hint: 'Run docker build --label course=docker -t dockercourse/notes-api:layers . in ~/docker-practice/hood and fix the first error it prints.' },
			{ name: 'The download step is still in the Dockerfile', test: (f) => /download\.bin/.test(f.dockerfile), hint: 'Step 5: keep the download; make it and remove it in the same RUN instruction, joined with &&.' },
			{ name: 'The image is at most 20 MB bigger than its base image', test: (f) => { const base = JSON.parse(f.probe.base.out)[0].Size; return f.image.Size - base < 20e6; }, hint: 'Steps 5 and 6: a file deleted in a later RUN still sits in the layer that added it. Create and delete /tmp/download.bin in one RUN, then rebuild.' }
		],
		fixtures: {
			good: [SETUP, 'cp "$COURSE/practice/solutions/2.4/Dockerfile" hood/Dockerfile'],
			bad: [SETUP]
		}
	},
	'2.5': {
		title: 'Lesson 2.5 · What happens on docker run',
		dir: 'hood',
		steps: { files: ['events.txt'] },
		checks: [
			{ name: 'events.txt starts with the create event', test: (f) => lines(file(f, 'events.txt'))[0] === 'create', hint: 'Step 5: save docker events --since 30m --until 0s --filter container=m02-steps --format \'{{.Action}}\' > events.txt.' },
			{ name: 'The container was created once and started twice', test: (f) => { const s = file(f, 'events.txt'); return count(s, 'create') === 1 && count(s, 'start') >= 2; }, hint: 'Steps 2 to 4: docker create once, then docker start -a m02-steps twice, before you save the events.' },
			{ name: 'Every start ended with a die event', test: (f) => { const s = file(f, 'events.txt'); return count(s, 'start') > 0 && count(s, 'die') === count(s, 'start'); }, hint: 'Each docker start -a waits until the program ends. Save the events after the second start has printed its line.' }
		],
		fixtures: {
			good: [SETUP, 'bash "$COURSE/practice/solutions/2.5/try.sh"'],
			// one plain docker run: create and start happen once, together
			bad: [SETUP, 'printf "create\\nattach\\nstart\\ndie\\n" > hood/events.txt']
		}
	}
};

export const browser = {
	'modules/m02-under-the-hood/2-1-images-and-containers': [
		{
			after: 'That is why a second container starts in about a second',
			k: 'input',
			title: 'Check: image or container?',
			prompt: 'Sort each statement: does it describe an image or a container? Write one "statement: image" or "statement: container" per line.',
			validator: 'classify',
			args: { answers: { 'Read-only once it exists': 'image', 'Has its own writable layer': 'container', 'Has a state such as running or exited': 'container', 'Can be the starting point of many others': 'image', 'Loses its changes when it is removed': 'container', 'Is identified by a digest and can be pulled': 'image' } },
			prefill: true,
			placeholder: 'Read-only once it exists:\nHas its own writable layer:\nHas a state such as running or exited:\nCan be the starting point of many others:\nLoses its changes when it is removed:\nIs identified by a digest and can be pulled:',
			sample: 'Read-only once it exists: image\nHas its own writable layer: container\nHas a state such as running or exited: container\nCan be the starting point of many others: image\nLoses its changes when it is removed: container\nIs identified by a digest and can be pulled: image',
			wrong: 'Read-only once it exists: container\nHas its own writable layer: image\nHas a state such as running or exited: container\nCan be the starting point of many others: image\nLoses its changes when it is removed: container\nIs identified by a digest and can be pulled: image'
		}
	],
	'modules/m02-under-the-hood/2-2-namespaces-what-a-container-can-see': [
		{
			after: 'Debugging tools use this.',
			k: 'input',
			title: 'Check: share one namespace on purpose',
			prompt: 'Write one docker run command that runs ps in alpine:3.22, removes the container afterwards, and lets it see every process of the host.',
			validator: 'dockerCommand',
			args: { want: ['run'], has: ['--pid', '--rm'] },
			placeholder: 'docker run alpine:3.22 ps',
			sample: 'docker run --rm --label course=docker --pid=host alpine:3.22 ps',
			wrong: 'docker run --rm alpine:3.22 ps'
		}
	],
	'modules/m02-under-the-hood/2-3-control-groups-what-a-container-can-use': [
		{
			after: 'A CPU limit never kills anything.',
			k: 'input',
			title: 'Check: namespace or cgroup?',
			prompt: 'Sort each fact: is it the work of a namespace (what a container can see) or a cgroup (what it can use)? One "fact: namespace" or "fact: cgroup" per line.',
			validator: 'classify',
			args: { answers: { 'The main program is process 1': 'namespace', 'The container is stopped with exit code 137': 'cgroup', 'Two containers both listen on port 8080': 'namespace', 'A job takes twice as long with --cpus 0.5': 'cgroup', 'The host name is the short container ID': 'namespace', 'memory.max says 67108864': 'cgroup' } },
			prefill: true,
			placeholder: 'The main program is process 1:\nThe container is stopped with exit code 137:\nTwo containers both listen on port 8080:\nA job takes twice as long with --cpus 0.5:\nThe host name is the short container ID:\nmemory.max says 67108864:',
			sample: 'The main program is process 1: namespace\nThe container is stopped with exit code 137: cgroup\nTwo containers both listen on port 8080: namespace\nA job takes twice as long with --cpus 0.5: cgroup\nThe host name is the short container ID: namespace\nmemory.max says 67108864: cgroup',
			wrong: 'The main program is process 1: cgroup\nThe container is stopped with exit code 137: namespace\nTwo containers both listen on port 8080: namespace\nA job takes twice as long with --cpus 0.5: cgroup\nThe host name is the short container ID: namespace\nmemory.max says 67108864: cgroup'
		}
	],
	'modules/m02-under-the-hood/2-4-union-filesystems-and-layers': [
		{
			after: 'lists one row per instruction, newest first',
			k: 'input',
			title: 'Check: read the stack',
			prompt: 'Write the command that lists the layers of dockercourse/notes-api:layers, one row per instruction with the size it added.',
			validator: 'dockerCommand',
			args: { any: [['history'], ['image', 'history']] },
			placeholder: 'docker image ls dockercourse/notes-api:layers',
			sample: 'docker history dockercourse/notes-api:layers',
			wrong: 'docker image inspect dockercourse/notes-api:layers'
		}
	],
	'modules/m02-under-the-hood/2-5-what-happens-on-docker-run': [
		{
			after: 'is create plus start in one command',
			k: 'input',
			title: 'Check: create without starting',
			prompt: 'Write the command that prepares a container named web from dockercourse/notes-api:layers without starting it.',
			validator: 'dockerCommand',
			args: { any: [['create'], ['container', 'create']], has: ['--name'] },
			placeholder: 'docker run --name web dockercourse/notes-api:layers',
			sample: 'docker create --label course=docker --name web dockercourse/notes-api:layers',
			wrong: 'docker start web'
		}
	]
};
