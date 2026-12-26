// Module 0 · Orientation and setup. 0.1 to 0.3 are sorting exercises in the browser; 0.4 to 0.6 also have
// local checks over the learner's Docker: the saved outputs of the install check (0.4), the Debian facts that
// Docker's apt instructions use (0.5) and the first build and run of notes-api (0.6).

const BASE = 'python:3.15-slim-trixie';
const OS_LINE = '. /etc/os-release && echo "$ID $VERSION_CODENAME $(dpkg --print-architecture)"';
const words = (s) => (s || '').trim().split(/\s+/);

export const local = {
	'0.4': {
		title: 'Lesson 0.4 · Installing Docker Desktop',
		dir: 'setup',
		steps: {
			files: ['version.txt', 'hello.txt'],
			probe: [{ id: 'os', args: ['version', '--format', '{{.Server.Os}}'] }]
		},
		checks: [
			{ name: 'docker version is saved in setup/version.txt', test: (f) => /^Client/m.test(f.files['version.txt'] || ''), hint: 'Step 3: run docker version | tee ~/docker-practice/setup/version.txt (docker version, two words, not docker --version).' },
			{ name: 'The saved output has a Server part (the engine was running)', test: (f) => /^Server/m.test(f.files['version.txt'] || ''), hint: 'Start Docker Desktop, wait until it says it is running, then redo step 3.' },
			{ name: 'Docker is running Linux containers now', test: (f) => f.probe.os?.code === 0 && f.probe.os.out.trim() === 'linux', hint: 'Start Docker Desktop. On Windows, make sure it is set to Linux containers, not Windows containers.' },
			{ name: 'hello-world ran and its greeting is saved in setup/hello.txt', test: (f) => /Hello from Docker!/.test(f.files['hello.txt'] || ''), hint: 'Step 4: run docker run --rm --label course=docker hello-world | tee ~/docker-practice/setup/hello.txt' }
		],
		fixtures: {
			good: ['mkdir -p setup', 'docker version > setup/version.txt', 'docker run --rm --label course=docker hello-world > setup/hello.txt'],
			// a typical mistake: the client-only version, and no hello-world run
			bad: ['mkdir -p setup', "docker version --format '{{.Client.Version}}' > setup/version.txt"]
		}
	},
	'0.5': {
		title: 'Lesson 0.5 · Docker Engine on a Linux server',
		dir: 'setup',
		steps: {
			files: ['server.txt'],
			runs: [{ id: 'os', image: BASE, cmd: ['sh', '-c', OS_LINE] }]
		},
		checks: [
			{ name: 'The answer is saved in setup/server.txt', test: (f) => !!(f.files['server.txt'] || '').trim(), hint: 'Step 4: run the docker run ... sh -c line and save its output with | tee ~/docker-practice/setup/server.txt.' },
			{ name: 'It names the distribution and its codename, as the apt source line needs them', test: (f) => { const a = words(f.files['server.txt']), b = words(f.runs.os?.out); return !!b[1] && a[0] === b[0] && a[1] === b[1]; }, hint: 'Run the command inside the container (docker run ... python:3.15-slim-trixie sh -c ...), not on your own computer: the answer must start with debian and its codename.' },
			{ name: 'It names the architecture Docker packages are chosen for', test: (f) => { const a = words(f.files['server.txt']), b = words(f.runs.os?.out); return !!b[2] && a[2] === b[2]; }, hint: 'Keep $(dpkg --print-architecture) at the end of the line in step 4, inside the single quotes.' }
		],
		fixtures: {
			good: ['mkdir -p setup', `docker run --rm --label course=docker ${BASE} sh -c '${OS_LINE}' > setup/server.txt`],
			// a typical mistake: the facts of the laptop, not of the Debian system in the container
			bad: ['mkdir -p setup', 'uname -sm > setup/server.txt']
		}
	},
	'0.6': {
		title: 'Lesson 0.6 · Meet the case: your service and notes-api',
		dir: 'first-run',
		steps: { build: true, run: { port: 8080, path: '/health' } },
		checks: [
			{ name: 'The image builds', test: (f) => f.build?.ok === true, hint: 'Step 5: run docker build --label course=docker -t dockercourse/notes-api:first-run . inside ~/docker-practice/first-run and fix the first error it prints.' },
			{ name: `The base image is pinned to ${BASE}`, test: (f, ctx) => { const r = ctx.facts.baseRef(f); return r.name === 'python' && r.tag === '3.15-slim-trixie'; }, hint: `Keep the first line of the Dockerfile as FROM ${BASE}.` },
			{ name: 'The Dockerfile labels the image course=docker', test: (f, ctx) => ctx.lint.parseDockerfile(f.dockerfile).some((i) => i.cmd === 'LABEL' && /(^|\s)course=("?)docker\2(\s|$)/.test(i.args)), hint: 'Keep the line LABEL course=docker in the Dockerfile, or run the setup script again in a new folder.' },
			{ name: 'The service answers on /health', test: (f) => f.run?.http?.status === 200, hint: 'Keep EXPOSE 8080 and CMD ["python", "app/server.py"] as the script wrote them. Run the image without -d to see the error the service prints.' }
		],
		fixtures: {
			good: ['bash "$COURSE/practice/m00-first-run.sh"'],
			// a typical mistake: a typo in the CMD path, so the container stops at once
			bad: ['bash "$COURSE/practice/m00-first-run.sh"', "sed 's#app/server.py#app/main.py#' first-run/Dockerfile > first-run/Dockerfile.new", 'mv first-run/Dockerfile.new first-run/Dockerfile']
		}
	}
};

export const browser = {
	'modules/m00-orientation-and-setup/0-1-what-containers-are-and-why-we-need-them': [
		{
			after: 'Sort what notes-api needs into three places',
			k: 'input',
			title: 'Check: where does each need come from?',
			prompt: 'Write each item followed by a colon and image, host or outside.',
			validator: 'classify',
			args: {
				categories: ['image', 'host', 'outside'],
				answers: {
					'Python and its standard library': 'image',
					'The service code in app/server.py': 'image',
					'The search index built from seed/notes.json': 'image',
					'Debian system files such as /etc/os-release': 'image',
					'The Linux kernel': 'host',
					'CPU time and memory': 'host',
					'The notes people add while it runs': 'outside',
					'A database password': 'outside'
				}
			},
			prefill: true,
			placeholder: 'Python and its standard library: \nThe service code in app/server.py: \nThe search index built from seed/notes.json: \nDebian system files such as /etc/os-release: \nThe Linux kernel: \nCPU time and memory: \nThe notes people add while it runs: \nA database password: ',
			sample: 'Python and its standard library: image\nThe service code in app/server.py: image\nThe search index built from seed/notes.json: image\nDebian system files such as /etc/os-release: image\nThe Linux kernel: host\nCPU time and memory: host\nThe notes people add while it runs: outside\nA database password: outside',
			wrong: 'Python and its standard library: host\nThe service code in app/server.py: image\nThe search index built from seed/notes.json: image\nDebian system files such as /etc/os-release: image\nThe Linux kernel: image\nCPU time and memory: host\nThe notes people add while it runs: image\nA database password: image'
		}
	],
	'modules/m00-orientation-and-setup/0-2-bare-metal-virtual-machines-and-containers': [
		{
			after: 'Sort each statement under bare metal, vm or container',
			k: 'input',
			title: 'Check: bare metal, VM or container?',
			prompt: 'Write each statement followed by a colon and bare metal, vm or container.',
			validator: 'classify',
			args: {
				categories: ['bare metal', 'vm', 'container'],
				answers: {
					'One operating system runs straight on the hardware': 'bare metal',
					'Has its own kernel, started by a hypervisor': 'vm',
					'Shares the kernel of the system it runs on': 'container',
					'Can run Windows on a Linux host': 'vm',
					'Isolation comes from kernel features of the host': 'container',
					'Docker Desktop on a Mac starts one of these to host Linux': 'vm',
					'Starts about as fast as a normal process': 'container'
				}
			},
			prefill: true,
			placeholder: 'One operating system runs straight on the hardware: \nHas its own kernel, started by a hypervisor: \nShares the kernel of the system it runs on: \nCan run Windows on a Linux host: \nIsolation comes from kernel features of the host: \nDocker Desktop on a Mac starts one of these to host Linux: \nStarts about as fast as a normal process: ',
			sample: 'One operating system runs straight on the hardware: bare metal\nHas its own kernel, started by a hypervisor: vm\nShares the kernel of the system it runs on: container\nCan run Windows on a Linux host: vm\nIsolation comes from kernel features of the host: container\nDocker Desktop on a Mac starts one of these to host Linux: vm\nStarts about as fast as a normal process: container',
			wrong: 'One operating system runs straight on the hardware: bare metal\nHas its own kernel, started by a hypervisor: vm\nShares the kernel of the system it runs on: vm\nCan run Windows on a Linux host: container\nIsolation comes from kernel features of the host: container\nDocker Desktop on a Mac starts one of these to host Linux: container\nStarts about as fast as a normal process: container'
		}
	],
	'modules/m00-orientation-and-setup/0-3-docker-and-the-oci-standards': [
		{
			after: 'Sort each item under the OCI specification that covers it',
			k: 'input',
			title: 'Check: which standard covers it?',
			prompt: 'Write each item followed by a colon and image, runtime, distribution or none.',
			validator: 'classify',
			args: {
				categories: ['image', 'runtime', 'distribution', 'none'],
				answers: {
					'The layers and settings of the python base image': 'image',
					'A manifest that lists layers by digest': 'image',
					'An index that points to one manifest per platform': 'image',
					'runc starting a process from a filesystem bundle': 'runtime',
					'docker pull fetching a manifest over HTTP': 'distribution',
					'docker push sending layers to a registry': 'distribution',
					'The Dockerfile you write': 'none',
					'A compose.yaml file': 'none'
				}
			},
			prefill: true,
			placeholder: 'The layers and settings of the python base image: \nA manifest that lists layers by digest: \nAn index that points to one manifest per platform: \nrunc starting a process from a filesystem bundle: \ndocker pull fetching a manifest over HTTP: \ndocker push sending layers to a registry: \nThe Dockerfile you write: \nA compose.yaml file: ',
			sample: 'The layers and settings of the python base image: image\nA manifest that lists layers by digest: image\nAn index that points to one manifest per platform: image\nrunc starting a process from a filesystem bundle: runtime\ndocker pull fetching a manifest over HTTP: distribution\ndocker push sending layers to a registry: distribution\nThe Dockerfile you write: none\nA compose.yaml file: none',
			wrong: 'The layers and settings of the python base image: image\nA manifest that lists layers by digest: distribution\nAn index that points to one manifest per platform: image\nrunc starting a process from a filesystem bundle: runtime\ndocker pull fetching a manifest over HTTP: distribution\ndocker push sending layers to a registry: distribution\nThe Dockerfile you write: image\nA compose.yaml file: none'
		}
	],
	'modules/m00-orientation-and-setup/0-4-installing-docker-desktop': [
		{
			after: 'only prints the version of the client',
			k: 'input',
			title: 'Check: the install check command',
			prompt: 'This command prints only the client version. Change it so it shows the client and the engine (server).',
			validator: 'dockerCommand',
			args: { want: ['version'] },
			prefill: true,
			placeholder: 'docker --version',
			sample: 'docker version',
			wrong: 'docker --version'
		}
	],
	'modules/m00-orientation-and-setup/0-5-docker-engine-on-a-linux-server': [
		{
			after: 'Docker Desktop and Docker Engine share the same',
			k: 'input',
			title: 'Check: Desktop, Engine or both?',
			prompt: 'Write each statement followed by a colon and desktop, engine or both.',
			validator: 'classify',
			args: {
				categories: ['desktop', 'engine', 'both'],
				answers: {
					'Runs a small Linux virtual machine on a Mac': 'desktop',
					'Installed on Ubuntu from Docker\'s apt repository': 'engine',
					'You type docker commands in a terminal': 'both',
					'Has a graphical dashboard': 'desktop',
					'Larger companies may need a paid subscription': 'desktop',
					'Started and stopped with systemctl': 'engine',
					'Builds images with BuildKit': 'both'
				}
			},
			prefill: true,
			placeholder: 'Runs a small Linux virtual machine on a Mac: \nInstalled on Ubuntu from Docker\'s apt repository: \nYou type docker commands in a terminal: \nHas a graphical dashboard: \nLarger companies may need a paid subscription: \nStarted and stopped with systemctl: \nBuilds images with BuildKit: ',
			sample: 'Runs a small Linux virtual machine on a Mac: desktop\nInstalled on Ubuntu from Docker\'s apt repository: engine\nYou type docker commands in a terminal: both\nHas a graphical dashboard: desktop\nLarger companies may need a paid subscription: desktop\nStarted and stopped with systemctl: engine\nBuilds images with BuildKit: both',
			wrong: 'Runs a small Linux virtual machine on a Mac: both\nInstalled on Ubuntu from Docker\'s apt repository: engine\nYou type docker commands in a terminal: both\nHas a graphical dashboard: desktop\nLarger companies may need a paid subscription: engine\nStarted and stopped with systemctl: engine\nBuilds images with BuildKit: engine'
		}
	],
	'modules/m00-orientation-and-setup/0-6-meet-the-case-your-service-and-notes-api': [
		{
			after: 'publishes a port only on your own computer',
			k: 'input',
			title: 'Check: write the run command',
			prompt: 'Write the docker run command that starts dockercourse/notes-api:first-run in the background, names it notes-first-run, and publishes the service port 8080.',
			validator: 'dockerRun',
			args: { has: ['-d', '-p'], publish: 8080, name: 'notes-first-run', image: 'dockercourse/notes-api' },
			placeholder: 'docker run dockercourse/notes-api:first-run',
			sample: 'docker run -d --rm --label course=docker --name notes-first-run -p 127.0.0.1:8080:8080 dockercourse/notes-api:first-run',
			wrong: 'docker run -d --name notes-first-run -p 127.0.0.1:8080:80 dockercourse/notes-api:first-run'
		}
	]
};
