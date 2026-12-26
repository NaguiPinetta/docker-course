# Checks component

Automatic checks for hands-on exercises, at three levels. Self-contained: nothing here imports the rest of the
app, so this folder can move into a shared engine for all courses. Same layout and interfaces as the Git
course's component; `docker.js` takes the place of `repo.js`.

| File | Level | What it does |
|---|---|---|
| `lint.js` | 1 · browser | Pure validators with no dependencies: Dockerfile (pinned bases, secrets in ENV/ARG, non-root USER, exec-form CMD, apt hygiene, HEALTHCHECK, cache order), `.dockerignore` (Docker's own matching rules) and `docker run` command shape. The local checker imports it without an npm install. |
| `text.js` | 1 · browser | Everything in `lint.js` plus Compose files, YAML and GitHub Actions workflows (needs the `yaml` package). `VALIDATORS` maps names to functions. Each returns `{ ok, messages }`. |
| `docker.js` | 2 · local | Facts about the learner's image and container over one function `docker(args) -> { code, out, err }`: build, rebuild after a change, run, inspect, history. Never pulls; builds with `--network=none`; removes only the container it started. |
| `modules/mNN.js` | both | The exercises of one module: `local` (checked by `practice/check.mjs`) and `browser` (cards in the app). |
| `index.js` | | Collects the modules and runs a local exercise (`runLocal`). |
| `../../../test/check.test.js` | 3 · tests | Builds each exercise's `good` and `bad` fixture with real Docker and proves the checks pass one and fail the other (skipped when no Docker daemon is reachable); every browser sample; unit tests for every validator. |

## A local exercise (`modules/mNN.js`)

```js
export const local = {
	'6.4': {
		title: 'Lesson 6.4 · Efficient layer caching',
		dir: 'caching',                                   // folder under ~/docker-practice/
		steps: { build: true, rebuild: 'app/server.py', run: { port: 8080, path: '/health' } },
		checks: [
			{ name: 'The image builds', test: (f) => f.build?.ok === true, hint: 'Run docker build ... and fix the first error.' },
			{ name: 'A code change reuses the cached index layer', test: (f, ctx) => ctx.facts.cached(f.rebuild, /build_index/), hint: '...' }
		],
		fixtures: {
			// shell commands run with the temp practice root as the working folder; $COURSE is the course repo
			good: ['bash "$COURSE/practice/m06-caching.sh"', 'cp "$COURSE/practice/solutions/6.4/Dockerfile" caching/Dockerfile'],
			bad:  ['bash "$COURSE/practice/m06-caching.sh"']
		}
	}
};
```

`steps` says what `collect()` in `docker.js` does before the checks run:

- `build: true` builds the folder as `dk-check:<lesson>`; facts `f.build` (`ok`, `log`, `steps`), `f.image`
  (`docker image inspect`), `f.history`.
- `rebuild: '<file>'` copies the folder to a temporary place, appends a comment to that file, builds again and
  records which build steps were cached: `f.rebuild.steps` (`[{ n, text, cached }]`).
- `run: { port, path, wait, args, healthy }` starts a container with the port published on `127.0.0.1`, waits
  until `path` answers 200 (and, with `healthy`, until Docker reports it healthy), then removes it: `f.run`
  (`started`, `http`, `health`, `state`, `logs`).
- `network: true` lets the build reach the network; say in the lesson why it is needed.

`test(f, ctx)` gets the facts and `ctx` with `lint` (the validators in `lint.js`) and `facts` (helpers:
`cached`, `user`, `isRoot`, `sizeMB`, `exposed`, `env`, `volumes`, `healthcheck`, `baseRef`). Keep each check
to one fact and give a hint that says which step to redo.

## A browser exercise

```js
export const browser = {
	'modules/m06-building-images/6-4-efficient-layer-caching': [
		{ after: '<text from the reading card it follows>', k: 'input', title: 'Check: reorder the Dockerfile',
		  prompt: 'Rewrite this Dockerfile so that a change in app/ never reruns the index step.',
		  validator: 'dockerfile', args: { skip: [...], order: { run: 'build_index', after: 'app/' } },
		  placeholder: '<the starting Dockerfile>', sample: '<a correct answer>', wrong: '<a typical mistake>' }
	]
};
```

`sample` must pass and `wrong` and `placeholder` must fail; the tests check all three. `validator` is a name in
`text.js` `VALIDATORS`; `args` is its second argument. Dockerfile `args`: `skip` (rule ids not taught yet:
`pin`, `user`, `secrets`, `apt`, `add`, `cmdForm`, `healthcheck`, `cacheOrder`, `workdir`), `order`, `expose`,
`from`, `digest`, `noCurl`.

## Exercises without a Dockerfile (added in TASK-02)

`steps` can also hold:

- `files: ['answers.md']`: reads files the learner saved in the practice folder into `f.files[path]`
  (`null` when missing).
- `probe: [{ id, args }]`: runs a **read-only** docker command (`version`, `info`, `image inspect`, `image ls`,
  `image history`, `container inspect`, `ps`, `volume`/`network inspect` and `ls`, `logs`, `system df`,
  `context show`) into `f.probe[id] = { code, out, err }`. Anything else throws.
- `runs: [{ id, image, cmd, args }]`: a one-shot `docker run --rm --network none` of `image` (a local image; the
  checker never pulls, missing ones come back as `blocked`) or, without `image`, of the image built by `build`.
  Output in `f.runs[id]`.

A Dockerfile is required only when the exercise uses `build`, `rebuild`, `run`, or `runs` without `image`.

More browser validators: `classify` (args `{ answers: { item: category } }`, the learner writes one
`item: category` per line), `dockerCommand` (args `want`, `any`, `has`, `not`, `run`) and `shellScript` (args
`exec`, `strict`, `shebang`, `posix`).

## Card options

Cards can now reject the mistake a lesson warns about, not only check the right shape. Full details are in the
header comments of `lint.js`.
- `dockerfile`: `require` (instructions or patterns that must appear), `forbid` (patterns that fail),
  `userNumeric` (`USER` must be a numeric UID), a rule object may add `final: true` to apply only to the last stage
  (`{ cmd: 'RUN', final: true }` forbids any `RUN` there, a `RUN` in an earlier stage is fine), `healthcheck: { maxInterval, flags, exec, forbid }`.
- `dockerRun`: `ref` (the image reference must match).
- `dockerCommand`: `match` with `matchHint` (a pattern the whole command must match), and
  `forbid: [{ re, msg }]` (patterns that fail, with their own message).
- A card may list `wrongs: [...]`: answers that must fail. `npm test` runs every one.
- **TASK-06, `compose`** (all optional, all combine with `services` and `healthy`):
  - `loopbackPorts: true`: every `ports:` entry, short or long form, must be bound to `127.0.0.1` (a bare
    `"4510:8080"`, `0.0.0.0:...` and `"8080"` fail).
  - `pinned: true`: the `image` tag is checked even when `build:` is set (no tag or `:latest` fails).
  - `labels: 'course'` (or `{ key: 'course', of: ['volumes', 'networks'] }`): every service, volume and network
    (or only the kinds listed) carries that label key, as a mapping or as `key=value` list items.
  - `require` / `forbid`: `[{ service, path, re, msg }]`. `path` is dotted into the service (`build.target`,
    `ports`, `healthcheck.test`, `develop.watch`; lists are one line per item, long-form ports read as
    `host_ip:published:target`). Without `re`, only presence counts. Without `service` and `path`, `re` is
    matched on the YAML text.
  - `healthy: true` is stricter: some service must wait with `condition: service_healthy`, every `depends_on`
    must use it, and every dependency it names must have a `healthcheck`.
  - Always on: a secret-named variable with a default in `${NAME:-value}` (or `${NAME-value}`) is an error.
- **TASK-06, `dockerCommand`**: `envPrefix: true` lets `VAR=value` words come before `docker`
  (`COMPOSE_PROFILES=tools docker compose up -d`); `forbid` patterns still see the whole line.
- **TASK-06, cards**: `alsoOk: [...]` lists extra answers that must pass (`npm test` runs them), next to
  `wrongs`.
- **Wave 5 review, `workflow`**: `require` / `forbid`: `[{ path, re, msg }]`, like `compose`. `path` is dotted into the
  parsed workflow (`on`, `on.push.branches`, `permissions.contents`, `jobs.*.permissions`; `*` means every key of a
  mapping, and `on` also finds the key YAML 1.1 reads as `true`). An object or list is tested as its JSON text; a key
  with no value is present with the text `""`. Without `re`, only presence counts; without `path`, `re` is matched on
  the file text (use it for `uses:` pinning or `push: true`). `require` fails when no value matches, `forbid` when any
  does. Without `args` nothing changes.
- **Wave 5 review, `compose`**: a health check that is switched off, `test: ["NONE"]` (or `NONE`, or `disable: true`),
  is not a health check. It counts as absent for a `require` on `healthcheck` or `healthcheck.test`, and with
  `healthy: true` a dependency whose check is switched off is an error.
