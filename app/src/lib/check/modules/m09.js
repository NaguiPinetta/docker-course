// Module 9 · Networking. Lessons 9.1 to 9.4 work in ~/docker-practice/net (made by practice/m09-net.sh), Lesson 9.5 in
// ~/docker-practice/debug (practice/m09-debug.sh). Each Try it saves the output of its commands there; the local
// checks read those files. Good fixtures run the Try it for real (practice/solutions/9.N/try.sh: containers, networks
// and images named dk-m09-test-<pid>-*, all labelled course=docker, ports 4500 to 4507 on 127.0.0.1; the scripts
// remove what they start). Bad fixtures only write the files a learner would have after a typical mistake (9.5 also
// leaves the code unfixed): no docker command runs there.

const NET = 'bash "$COURSE/practice/m09-net.sh"';
const DEBUG = 'bash "$COURSE/practice/m09-debug.sh"';
const TRY = (n) => `bash "$COURSE/practice/solutions/${n}/try.sh"`;
// printf-based file writer for bad fixtures: put('net', 'ip.txt', 'line one', 'line two')
const put = (d, p, ...lines) => `printf '%s\\n' ${lines.map((l) => `'${l}'`).join(' ')} > ${d}/${p}`;
const file = (f, p) => f.files?.[p] || '';
const lines = (f, p) => file(f, p).split('\n').map((l) => l.trim()).filter(Boolean);
const OK = /"status": "ok"/;
const exitCode = (s) => { const m = s.match(/^exit (\d+)$/m); return m ? Number(m[1]) : null; };
const failed = (s) => { const c = exitCode(s); return c !== null && c !== 0 && !OK.test(s); };

export const local = {
	'9.1': {
		title: 'Lesson 9.1 · Bridge networks and publishing ports',
		dir: 'net',
		steps: { files: ['ip.txt', 'before.txt', 'by-ip.txt', 'after.txt', 'port.txt', 'clash.txt'] },
		checks: [
			{ name: 'ip.txt holds the container\'s private address on the default bridge', test: (f) => /^\d{1,3}(\.\d{1,3}){3}$/.test(lines(f, 'ip.txt')[0] || ''), hint: 'Step 2: start dk-m09-web with nothing published, then docker inspect --format \'{{.NetworkSettings.Networks.bridge.IPAddress}}\' dk-m09-web | tee ip.txt.' },
			{ name: 'Nothing answered on your computer before the port was published', test: (f) => failed(file(f, 'before.txt')), hint: 'Step 3: while dk-m09-web has no -p, curl -sS --max-time 3 http://127.0.0.1:4500/health > before.txt 2>&1, then echo "exit $?" >> before.txt. A failure is the right answer here.' },
			{ name: 'Another container reached it by its private address', test: (f) => OK.test(file(f, 'by-ip.txt')), hint: 'Step 4: docker run --rm alpine:3.22 wget -qO- -T 3 http://$(cat ip.txt):8080/health | tee by-ip.txt, while dk-m09-web is still running and has had a second to start.' },
			{ name: 'After publishing, your computer reached the service on port 4500', test: (f) => OK.test(file(f, 'after.txt')), hint: 'Steps 5 and 6: remove dk-m09-web, start it again with -p 127.0.0.1:4500:8080, wait a second, then curl http://127.0.0.1:4500/health | tee after.txt.' },
			{ name: 'The port is published on 127.0.0.1 only', test: (f) => lines(f, 'port.txt').length > 0 && lines(f, 'port.txt').every((l) => /^8080\/tcp -> 127\.0\.0\.1:4500$/.test(l)), hint: 'Step 6: docker port dk-m09-web | tee port.txt must say 8080/tcp -> 127.0.0.1:4500. If it says 0.0.0.0, you left the address out of -p in step 5: start the container again.' },
			{ name: 'A second container on the same host port was refused', test: (f) => /port is already allocated/.test(file(f, 'clash.txt')), hint: 'Step 7: start dk-m09-web2 with the same -p 127.0.0.1:4500:8080 while dk-m09-web is still running, and keep the error with 2>&1 | tee clash.txt.' }
		],
		fixtures: {
			good: [NET, TRY('9.1')],
			// published on every address, never looked at the unpublished case, no second container
			bad: [NET, put('net', 'ip.txt', 'no address yet'), put('net', 'before.txt', '{"status": "ok"}', 'exit 0'), put('net', 'by-ip.txt', 'wget: download timed out'), put('net', 'after.txt', '{"status": "ok"}'), put('net', 'port.txt', '8080/tcp -> 0.0.0.0:4500', '8080/tcp -> [::]:4500'), put('net', 'clash.txt', 'c813e312124f')]
		}
	},
	'9.2': {
		title: 'Lesson 9.2 · User-defined networks and DNS by name',
		dir: 'net',
		steps: { files: ['by-name.txt', 'by-alias.txt', 'resolver.txt', 'lookup.txt', 'default.txt', 'isolated.txt', 'both.txt', 'networks.txt'] },
		checks: [
			{ name: 'A client reached the service by its container name', test: (f) => OK.test(file(f, 'by-name.txt')), hint: 'Steps 1 and 2: start dk-m09-api on dk-m09-net, wait a second, then run the alpine client with --network dk-m09-net and wget http://dk-m09-api:8080/health | tee by-name.txt.' },
			{ name: 'A client reached it by its alias', test: (f) => OK.test(file(f, 'by-alias.txt')), hint: 'Step 2: the api container needs --network-alias notes in step 1; then wget http://notes:8080/health from a client on the same network | tee by-alias.txt.' },
			{ name: 'The name server is Docker\'s own, 127.0.0.11', test: (f) => /^nameserver 127\.0\.0\.11$/m.test(file(f, 'resolver.txt')), hint: 'Step 3: run cat /etc/resolv.conf in a container on dk-m09-net, with | grep nameserver | tee resolver.txt. A container on the default bridge shows another server.' },
			{ name: 'lookup.txt shows the container name resolved to an address', test: (f) => /Name:\s+\S*api\s+Address:\s+\d{1,3}(\.\d{1,3}){3}/.test(file(f, 'lookup.txt')), hint: 'Step 3: nslookup dk-m09-api from a container on dk-m09-net | tee lookup.txt.' },
			{ name: 'On the default bridge the name was not found', test: (f) => /bad address/.test(file(f, 'default.txt')) && !OK.test(file(f, 'default.txt')), hint: 'Step 4: start the client without --network, so it joins the default bridge, and ask for http://dk-m09-plain:8080/health with 2>&1 | tee default.txt. The error is the right answer.' },
			{ name: 'From a different network the name was not found either', test: (f) => /bad address/.test(file(f, 'isolated.txt')) && !OK.test(file(f, 'isolated.txt')), hint: 'Step 5: create dk-m09-other, run the client with --network dk-m09-other (not dk-m09-net) and ask for dk-m09-api; keep the error with 2>&1 | tee isolated.txt.' },
			{ name: 'After docker network connect, the second network reached the service', test: (f) => OK.test(file(f, 'both.txt')), hint: 'Step 6: docker network connect dk-m09-other dk-m09-api, then repeat the request from the client on dk-m09-other | tee both.txt.' },
			{ name: 'The service is on two networks', test: (f) => { const w = file(f, 'networks.txt').split(/\s+/).filter(Boolean); return w.length === 2 && w.some((n) => /net$/.test(n)) && w.some((n) => /other$/.test(n)); }, hint: 'Step 6: docker inspect --format \'{{range $name, $net := .NetworkSettings.Networks}}{{$name}} {{end}}\' dk-m09-api | tee networks.txt must list dk-m09-net and dk-m09-other.' }
		],
		fixtures: {
			good: [NET, TRY('9.2')],
			// everything on the default bridge: names fail, no alias, never connected a second network
			bad: [NET, put('net', 'by-name.txt', "wget: bad address 'dk-m09-api:8080'"), put('net', 'by-alias.txt', "wget: bad address 'notes:8080'"), put('net', 'resolver.txt', 'nameserver 192.168.65.7'), put('net', 'lookup.txt', 'nslookup: can not resolve dk-m09-api'), put('net', 'default.txt', '{"status": "ok"}'), put('net', 'isolated.txt', '{"status": "ok"}'), put('net', 'both.txt', "wget: bad address 'dk-m09-api:8080'"), put('net', 'networks.txt', 'bridge')]
		}
	},
	'9.3': {
		title: 'Lesson 9.3 · Host and none networks',
		dir: 'net',
		steps: { files: ['none-ip.txt', 'none-inside.txt', 'none-mode.txt', 'none-publish.txt', 'host-run.txt', 'host-mode.txt', 'host-curl.txt', 'host-ip.txt'] },
		checks: [
			{ name: 'A container on none has only the loopback interface', test: (f) => { const l = lines(f, 'none-ip.txt'); return l.length === 1 && /\blo\b/.test(l[0]) && /127\.0\.0\.1/.test(l[0]); }, hint: 'Step 1: docker run --rm --network none alpine:3.22 ip -o -4 addr show | tee none-ip.txt. One line, lo. More lines mean the container was on a network.' },
			{ name: 'The service ran on none and answered from inside', test: (f) => OK.test(file(f, 'none-inside.txt')), hint: 'Step 2: start dk-m09-batch with --network none, wait a second, then docker exec it and call http://127.0.0.1:8080/health from inside.' },
			{ name: 'The network mode of that container is none', test: (f) => file(f, 'none-mode.txt').trim() === 'none', hint: 'Step 2: docker inspect --format \'{{.HostConfig.NetworkMode}}\' dk-m09-batch | tee none-mode.txt must print none.' },
			{ name: 'A published port on none answered nobody', test: (f) => failed(file(f, 'none-publish.txt')), hint: 'Step 3: start dk-m09-batch2 with --network none and -p 127.0.0.1:4502:8080, then curl --max-time 3 http://127.0.0.1:4502/health > none-publish.txt 2>&1 and echo "exit $?" >> none-publish.txt.' },
			{ name: 'Docker warned that published ports are discarded on host', test: (f) => /Published ports are discarded when using host network mode/.test(file(f, 'host-run.txt')), hint: 'Step 4: start dk-m09-host with --network host AND -p 127.0.0.1:4503:8080 -e PORT=4503, with 2>&1 | tee host-run.txt, to see the warning.' },
			{ name: 'The network mode of that container is host', test: (f) => file(f, 'host-mode.txt').trim() === 'host', hint: 'Step 4: docker inspect --format \'{{.HostConfig.NetworkMode}}\' dk-m09-host | tee host-mode.txt must print host.' },
			{ name: 'host-curl.txt records what your computer saw on port 4503', test: (f) => exitCode(file(f, 'host-curl.txt')) !== null && (OK.test(file(f, 'host-curl.txt')) || /Failed to connect|refused/.test(file(f, 'host-curl.txt'))), hint: 'Step 5: curl -sS --max-time 3 http://127.0.0.1:4503/health > host-curl.txt 2>&1, then echo "exit $?" >> host-curl.txt. On Docker Desktop it fails; on a Linux server it answers.' },
			{ name: 'A host-network container sees more than the loopback interface', test: (f) => lines(f, 'host-ip.txt').length > 1, hint: 'Step 5: docker run --rm --network host alpine:3.22 ip -o -4 addr show | tee host-ip.txt lists the machine\'s interfaces, several lines.' }
		],
		fixtures: {
			good: [NET, TRY('9.3')],
			// ran on the default bridge instead of none and host, so nothing was warned about
			bad: [NET, put('net', 'none-ip.txt', '11: eth0 inet 172.17.0.2/16 scope global eth0', '1: lo inet 127.0.0.1/8 scope host lo'), put('net', 'none-inside.txt', '{"status": "ok"}'), put('net', 'none-mode.txt', 'bridge'), put('net', 'none-publish.txt', '{"status": "ok"}', 'exit 0'), put('net', 'host-run.txt', '2c5f9f58f93b'), put('net', 'host-mode.txt', 'bridge'), put('net', 'host-curl.txt', '{"status": "ok"}'), put('net', 'host-ip.txt', '1: lo inet 127.0.0.1/8 scope host lo')]
		}
	},
	'9.4': {
		title: 'Lesson 9.4 · Reaching the host and other services',
		dir: 'net',
		steps: { files: ['host-ok.txt', 'localhost.txt', 'via-host.txt', 'add-host.txt', 'via-name.txt'] },
		checks: [
			{ name: 'The server on your computer answered you', test: (f) => /hello from the host/.test(file(f, 'host-ok.txt')), hint: 'Steps 1 and 2: keep the node server running in terminal A, then curl http://127.0.0.1:4504 | tee host-ok.txt in terminal B.' },
			{ name: 'From a container, localhost did not reach it', test: (f) => /refused|can't connect/i.test(file(f, 'localhost.txt')) && !/hello from the host/.test(file(f, 'localhost.txt')), hint: 'Step 3: run alpine:3.22 wget -qO- -T 3 http://127.0.0.1:4504 2>&1 | tee localhost.txt. The refusal is the right answer: localhost is the container itself.' },
			{ name: 'host.docker.internal reached the server on your computer', test: (f) => /hello from the host/.test(file(f, 'via-host.txt')), hint: 'Step 4: the same wget, with http://host.docker.internal:4504 as the address | tee via-host.txt. The server from step 1 must still be running.' },
			{ name: '--add-host host.docker.internal:host-gateway worked too', test: (f) => /hello from the host/.test(file(f, 'add-host.txt')), hint: 'Step 5: add --add-host host.docker.internal:host-gateway before the image name in the step 4 command | tee add-host.txt.' },
			{ name: 'A client reached the service by alias, with the address in an environment variable', test: (f) => OK.test(file(f, 'via-name.txt')), hint: 'Step 6: start dk-m09-api on dk-m09-net with --network-alias notes, wait a second, then run the client with -e NOTES_URL=http://notes:8080 and sh -c \'wget -qO- "$NOTES_URL/health"\' | tee via-name.txt.' }
		],
		fixtures: {
			good: [NET, TRY('9.4')],
			// localhost answered (the server was run inside a container's network by mistake), the alias was never used
			bad: [NET, put('net', 'host-ok.txt', 'hello from the host'), put('net', 'localhost.txt', 'hello from the host'), put('net', 'via-host.txt', "wget: bad address 'host.docker.internal:4504'"), put('net', 'add-host.txt', 'wget: connection refused'), put('net', 'via-name.txt', "wget: bad address 'notes:8080'")]
		}
	},
	'9.5': {
		title: 'Lesson 9.5 · Debugging a connection',
		dir: 'debug',
		steps: { build: true, run: { port: 8080, path: '/health' }, files: ['symptom.txt', 'ps.txt', 'inside.txt', 'listen.txt', 'fixed.txt', 'wrongport.txt'] },
		checks: [
			{ name: 'The image builds', test: (f) => f.build?.ok === true, hint: 'Step 6: fix app/server.py, then docker build --label course=docker -t dk-m09-debug:2 . and read the first error.' },
			{ name: 'The service in this folder answers from outside its container', test: (f) => f.run?.http?.status === 200, hint: 'Step 6: in app/server.py the server must listen on ("0.0.0.0", PORT), not ("127.0.0.1", PORT). A published port cannot reach a service that listens on the loopback address.' },
			{ name: 'The symptom: a published port that answered nothing', test: (f) => failed(file(f, 'symptom.txt')), hint: 'Step 2: with the broken code, curl --max-time 3 http://127.0.0.1:4506/health > symptom.txt 2>&1, then echo "exit $?" >> symptom.txt. Do this before the fix in step 6.' },
			{ name: 'ps.txt shows the container Up with 4506 forwarded to 8080', test: (f) => /\bUp\b/.test(file(f, 'ps.txt')) && /127\.0\.0\.1:4506->8080\/tcp/.test(file(f, 'ps.txt')) && /^8080\/tcp -> 127\.0\.0\.1:4506$/m.test(file(f, 'ps.txt')), hint: 'Step 3: docker ps --filter name=dk-m09-svc --format \'{{.Names}} {{.Status}} {{.Ports}}\' | tee ps.txt, then docker port dk-m09-svc | tee -a ps.txt.' },
			{ name: 'The service answered from inside the container', test: (f) => OK.test(file(f, 'inside.txt')), hint: 'Step 4: docker exec dk-m09-svc python -c "..." with http://127.0.0.1:8080/health | tee inside.txt.' },
			{ name: 'listen.txt shows the service on 127.0.0.1 only: the cause', test: (f) => /127\.0\.0\.1:8080\s+\S+\s+LISTEN/.test(file(f, 'listen.txt')), hint: 'Step 5: run netstat -tln in a container started with --network container:dk-m09-svc, on the broken image from step 2, | tee listen.txt.' },
			{ name: 'After the fix the published port answered', test: (f) => OK.test(file(f, 'fixed.txt')), hint: 'Step 6: rebuild as dk-m09-debug:2, remove dk-m09-svc, start it again on 127.0.0.1:4506:8080 and curl | tee fixed.txt.' },
			{ name: 'wrongport.txt shows port 80 forwarded while the service listens on 8080', test: (f) => /^80\/tcp -> 127\.0\.0\.1:4507$/m.test(file(f, 'wrongport.txt')) && /0\.0\.0\.0:8080\s+\S+\s+LISTEN/.test(file(f, 'wrongport.txt')), hint: 'Step 7: start the fixed image with -p 127.0.0.1:4507:80, then docker port and netstat -tln (from a container with --network container:dk-m09-svc), both into wrongport.txt.' }
		],
		fixtures: {
			good: [DEBUG, TRY('9.5')],
			// the code was never fixed; the files only show the first symptom and a guess about the port
			bad: [DEBUG, put('debug', 'symptom.txt', 'curl: (52) Empty reply from server', 'exit 52'), put('debug', 'ps.txt', 'dk-m09-svc Up 5 seconds 127.0.0.1:4506->8080/tcp'), put('debug', 'inside.txt', '{"status": "ok"}'), put('debug', 'listen.txt', 'tcp 0 0 0.0.0.0:8080 0.0.0.0:* LISTEN'), put('debug', 'fixed.txt', 'curl: (52) Empty reply from server'), put('debug', 'wrongport.txt', '8080/tcp -> 127.0.0.1:4507')]
		}
	}
};

const M = 'modules/m09-networking/';
// Reject a command that does not name the program to run after the image (a lookahead that needs the word).
const needs = (word, msg) => ({ re: new RegExp('^(?!.*' + word + ')'), msg });

export const browser = {
	[M + '9-1-bridge-networks-and-publishing-ports']: [
		{
			after: 'Always name the host address in front of the ports',
			k: 'input',
			title: 'Check: publish on this computer only',
			prompt: 'Start dk-m09-web from the image dk-m09-notes:1 in the background, labelled course=docker, with the service\'s port 8080 published as port 4500 on this computer only.',
			validator: 'dockerCommand',
			args: {
				want: ['run'],
				has: ['-d', ['-p', '--publish'], '--label'],
				values: { '--label': 'course=docker' },
				match: { '-p|--publish': /^127\.0\.0\.1:4500:8080$/ },
				matchHint: { '-p|--publish': 'this computer only (127.0.0.1), host port 4500, container port 8080' },
				forbid: [{ re: /\s-[a-zA-Z]*P[a-zA-Z]*(?=\s)|--publish-all/, msg: '-P publishes every exposed port on every address. Name the port yourself with -p.' }],
				run: { image: 'dk-m09-notes', name: 'dk-m09-web', publish: '8080' }
			},
			prefill: true,
			placeholder: 'docker run -d --name dk-m09-web dk-m09-notes:1',
			sample: 'docker run -d --label course=docker --name dk-m09-web -p 127.0.0.1:4500:8080 dk-m09-notes:1',
			wrong: 'docker run -d --label course=docker --name dk-m09-web -p 4500:8080 dk-m09-notes:1',
			wrongs: [
				'docker run -d --label course=docker --name dk-m09-web -p 0.0.0.0:4500:8080 dk-m09-notes:1',
				'docker run -d --label course=docker --name dk-m09-web -p 127.0.0.1:8080:4500 dk-m09-notes:1',
				'docker run -d --label course=docker --name dk-m09-web -p 127.0.0.1:4500:80 dk-m09-notes:1',
				'docker run -d --label course=docker --name dk-m09-web -p 127.0.0.1:4501:8080 dk-m09-notes:1',
				'docker run -d --label course=docker --name dk-m09-web -P dk-m09-notes:1',
				'docker run -dP --label course=docker --name dk-m09-web dk-m09-notes:1',
				'docker run -d --label course=docker --name dk-m09-web -p [::]:4500:8080 dk-m09-notes:1',
				'docker run -d --name dk-m09-web -p 127.0.0.1:4500:8080 dk-m09-notes:1'
			]
		}
	],
	[M + '9-2-user-defined-networks-and-dns-by-name']: [
		{
			after: 'Give a service an alias when the name other containers use',
			k: 'input',
			title: 'Check: a service others can call by a stable name',
			prompt: 'Start dk-m09-api from the image dk-m09-notes:1 in the background on the network dk-m09-net, labelled course=docker. Other containers must reach it as notes. Publish nothing.',
			validator: 'dockerCommand',
			args: {
				want: ['run'],
				has: ['-d', ['--network', '--net'], '--network-alias', '--label'],
				not: ['-p', '--publish', '-P', '--publish-all'],
				values: { '--network|--net': 'dk-m09-net', '--network-alias': 'notes', '--label': 'course=docker' },
				forbid: [{ re: /--link\b/, msg: '--link is the old way and works only on the default bridge. Use the network and an alias.' }],
				run: { image: 'dk-m09-notes', name: 'dk-m09-api' }
			},
			prefill: true,
			placeholder: 'docker run -d --name dk-m09-api dk-m09-notes:1',
			sample: 'docker run -d --label course=docker --name dk-m09-api --network dk-m09-net --network-alias notes dk-m09-notes:1',
			wrong: 'docker run -d --label course=docker --name dk-m09-api --network dk-m09-net dk-m09-notes:1',
			wrongs: [
				'docker run -d --label course=docker --name dk-m09-api --network-alias notes dk-m09-notes:1',
				'docker run -d --label course=docker --name dk-m09-api --network bridge --network-alias notes dk-m09-notes:1',
				'docker run -d --label course=docker --name dk-m09-api --network dk-m09-net --network-alias dk-m09-api dk-m09-notes:1',
				'docker run -d --label course=docker --name dk-m09-api --network dk-m09-net --network-alias notes -p 127.0.0.1:4508:8080 dk-m09-notes:1',
				'docker run -d --label course=docker --name dk-m09-api --network dk-m09-net --network-alias notes -P dk-m09-notes:1',
				'docker run -d --label course=docker --name dk-m09-api --link dk-m09-db --network dk-m09-net --network-alias notes dk-m09-notes:1',
				'docker run -d --name dk-m09-api --network dk-m09-net --network-alias notes dk-m09-notes:1'
			]
		}
	],
	[M + '9-3-host-and-none-networks']: [
		{
			after: 'Use it for work that needs no network',
			k: 'input',
			title: 'Check: a job with no network at all',
			prompt: 'Start dk-m09-batch from the image dk-m09-notes:1 in the background, labelled course=docker, with no network access at all. Publish nothing.',
			validator: 'dockerCommand',
			args: {
				want: ['run'],
				has: ['-d', ['--network', '--net'], '--label'],
				not: ['-p', '--publish', '-P', '--publish-all'],
				values: { '--network|--net': 'none', '--label': 'course=docker' },
				run: { image: 'dk-m09-notes', name: 'dk-m09-batch' }
			},
			prefill: true,
			placeholder: 'docker run -d --name dk-m09-batch dk-m09-notes:1',
			sample: 'docker run -d --label course=docker --name dk-m09-batch --network none dk-m09-notes:1',
			wrong: 'docker run -d --label course=docker --name dk-m09-batch dk-m09-notes:1',
			wrongs: [
				'docker run -d --label course=docker --name dk-m09-batch --network host dk-m09-notes:1',
				'docker run -d --label course=docker --name dk-m09-batch --network bridge dk-m09-notes:1',
				'docker run -d --label course=docker --name dk-m09-batch --network none -p 127.0.0.1:4502:8080 dk-m09-notes:1',
				'docker run -d --label course=docker --name dk-m09-batch --network dk-m09-net dk-m09-notes:1',
				'docker run -d --name dk-m09-batch --network none dk-m09-notes:1'
			]
		}
	],
	[M + '9-4-reaching-the-host-and-other-services']: [
		{
			after: 'Pass the address as a setting, not in the code',
			k: 'input',
			title: 'Check: a container that calls a program on your computer',
			prompt: 'Run alpine:3.22 once as dk-m09-client (removed when it ends, labelled course=docker) with the command env. It must have a setting NOTES_URL=http://HOST:4504 that reaches the program on your computer\'s port 4504, and the name must also work on a Linux server.',
			validator: 'dockerCommand',
			args: {
				want: ['run'],
				has: ['--rm', '--label', '--add-host', ['-e', '--env']],
				values: { '--label': 'course=docker' },
				match: { '-e|--env': /^NOTES_URL=http:\/\/host\.docker\.internal:4504$/, '--add-host': /^host\.docker\.internal:host-gateway$/ },
				matchHint: { '-e|--env': 'NOTES_URL=http://host.docker.internal:4504', '--add-host': 'host.docker.internal:host-gateway' },
				forbid: [
					{ re: /localhost|127\.0\.0\.1/, msg: 'Inside a container, localhost and 127.0.0.1 are the container itself. Use host.docker.internal.' },
					{ re: /--(network|net)[ =]host\b/, msg: '--network host is not the way here: on Docker Desktop it is the virtual machine, not your computer (Lesson 9.3).' },
					needs('\\senv$', 'End the command with env, so the container prints its settings.')
				],
				run: { image: 'alpine', name: 'dk-m09-client' }
			},
			prefill: true,
			placeholder: 'docker run --rm --name dk-m09-client alpine:3.22 env',
			sample: 'docker run --rm --label course=docker --name dk-m09-client --add-host host.docker.internal:host-gateway -e NOTES_URL=http://host.docker.internal:4504 alpine:3.22 env',
			wrong: 'docker run --rm --label course=docker --name dk-m09-client --add-host host.docker.internal:host-gateway -e NOTES_URL=http://localhost:4504 alpine:3.22 env',
			wrongs: [
				'docker run --rm --label course=docker --name dk-m09-client -e NOTES_URL=http://host.docker.internal:4504 alpine:3.22 env',
				'docker run --rm --label course=docker --name dk-m09-client --add-host host.docker.internal:host-gateway -e NOTES_URL=http://127.0.0.1:4504 alpine:3.22 env',
				'docker run --rm --label course=docker --name dk-m09-client --add-host host.docker.internal:host-gateway -e NOTES_URL=http://host.docker.internal:8080 alpine:3.22 env',
				'docker run --rm --label course=docker --name dk-m09-client --network host -e NOTES_URL=http://host.docker.internal:4504 alpine:3.22 env',
				'docker run --rm --label course=docker --name dk-m09-client --add-host host.docker.internal:host-gateway -e NOTES_URL=http://host-gateway:4504 alpine:3.22 env',
				'docker run --rm --label course=docker --name dk-m09-client --add-host host.docker.internal:host-gateway alpine:3.22 env',
				'docker run --rm --name dk-m09-client --add-host host.docker.internal:host-gateway -e NOTES_URL=http://host.docker.internal:4504 alpine:3.22 env'
			]
		}
	],
	[M + '9-5-debugging-a-connection']: [
		{
			after: 'Testing from inside, without installing anything',
			k: 'input',
			title: 'Check: look inside a container that has no tools',
			prompt: 'dk-m09-svc is running and its image has no netstat. Write one command that starts alpine:3.22 once (removed when it ends, labelled course=docker) in the network of dk-m09-svc and lists the listening TCP sockets with netstat -tln.',
			validator: 'dockerCommand',
			args: {
				want: ['run'],
				has: ['--rm', ['--network', '--net'], '--label'],
				not: ['-p', '--publish', '-P', '--publish-all'],
				values: { '--network|--net': 'container:dk-m09-svc', '--label': 'course=docker' },
				forbid: [needs('\\snetstat\\s+(?=-[a-z]*t)(?=-[a-z]*l)-[a-z]+\\s*$', 'End with netstat -tln, so the container lists its listening TCP sockets.')],
				run: { image: 'alpine' }
			},
			prefill: true,
			placeholder: 'docker run --rm alpine:3.22 netstat -tln',
			sample: 'docker run --rm --label course=docker --network container:dk-m09-svc alpine:3.22 netstat -tln',
			wrong: 'docker run --rm --label course=docker --network dk-m09-svc alpine:3.22 netstat -tln',
			wrongs: [
				'docker run --rm --label course=docker --network host alpine:3.22 netstat -tln',
				'docker run --rm --label course=docker alpine:3.22 netstat -tln',
				'docker run --label course=docker --network container:dk-m09-svc alpine:3.22 netstat -tln',
				'docker run --rm --label course=docker --network container:dk-m09-svc alpine:3.22',
				'docker run --rm --label course=docker --network container:dk-m09-svc alpine:3.22 sleep 60',
				'docker run --rm --network container:dk-m09-svc alpine:3.22 netstat -tln',
				'docker exec dk-m09-svc netstat -tln',
				'docker run --rm --label course=docker --network container:dk-m09-svc -p 127.0.0.1:4506:8080 alpine:3.22 netstat -tln'
			]
		}
	]
};
