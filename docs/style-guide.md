# Style guide

Read this before writing any page. The exemplar is
[Lesson 6.4](../course/modules/m06-building-images/6-4-efficient-layer-caching.md) and its keys file
`app/keys/modules/m06-building-images/6-4-efficient-layer-caching.md`. Copy their shape.

## Voice
- Plain English. Short sentences. Define every technical word the first time it appears in a lesson.
- The learners are a mixed team who took the Git course: some never ran a container, some use Docker daily
  from copied commands. Assume no prior Docker or Linux; a terminal and Git are known.
- One idea per lesson. Concrete before abstract: show what happens, then give it a name.
- Honest about choices: say what each option costs. Never "always" or "never" unless it is true.
- No invented facts. Example names and numbers say "for example". The learner's service at work is never
  described as if we knew it: say "your service", "your team", and ask questions instead.
- Text is original. roadmap.sh "Docker" gave the topic list only; never copy its text or any other source.
  Credit sources in the Sources block.

## Lesson page template
```
# Lesson N.M · Title

**Covers:** ... **Does not cover:** ... (each pointer names the lesson that does, as a relative link)

## 1 · The idea
## 2 · Why it matters
## 3 · Try it
## 4 · At work
## 5 · Check yourself
## 6 · Container note

<details>

<summary>Sources and further reading</summary>

- ...

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

...

</details>
```
- Length: sections 1 to 6 together about 900 to 1,400 words. Video script 350 to 550 words.
- **1 · The idea**: an everyday picture first, then the real mechanics. Bold the terms being defined. Real
  terminal output in a code block is welcome where it shows the point (a build log, `docker history`). Never
  raw Mermaid.
- **2 · Why it matters**: 2 to 4 bullets, each starting with a bold short claim.
- **3 · Try it**: 10 to 20 minutes on the practice service (see below). Numbered steps, commands in fenced
  `bash` blocks, one command per line, no `$` prompt. Then the check paragraph (see Hands-on checks), then a
  paragraph that starts exactly with `**What you should see:**` and gives the expected output for each step,
  numbered to match. Every command was run for real by the writer (Docker 29.8 on macOS with Docker Desktop,
  Apple silicon) and the output is copied from that run, trimmed, with IDs and digests shown as `3f2a…`-style
  placeholders and a note that the learner's differ. Timings are said as "about", since machines differ.
- **4 · At work**: the same idea applied safely to the learner's own service. Read-only commands first
  (`docker image ls`, `docker history`, reading the Dockerfile). Anything that changes shared state (pushing an
  image, changing a shared Compose file, CI settings) is phrased as "agree with your team first". End with 1 to 3
  "Questions to bring to the team".
- **5 · Check yourself**: 4 or 5 numbered questions, each on one line, each followed on the same line by its
  answer in bold: `1. Question? **Answer.**` (the app parses exactly this shape).
- **6 · Container note**: one instruction telling the learner what to write in which section of the
  [service container record](../course/kit/container-record.md) (section number = module number). One decision,
  in their own words, marked decided, guess (?) or open.
- The heading words "Try it", "Check yourself" and "Container note" are exact: the app turns them into special cards.

## Module README template
```
# Module N · Title

One or two sentences: what this module is about.

| | Page | Time |
|---|---|---|
| N.1 | [Title](N-1-slug.md) | 20 min |
...

**By the end of this module** you can ...

**Adds to the work kit:** the [tool](../../kit/<stem>.md).

## Milestone: use it at work

- **At work you can now:** one line.
- **Tool:** [name](../../kit/<stem>.md), copied into your service repo as `<path>` (or into the record).
- **Record section:** N, what it now holds.
- **Done when:** a check a lead can do in 15 minutes, written as 3 to 5 checkboxes (`- [ ] ...`).

**Team session (optional, about an hour):** what to do together.
```

## Kit tool page template (`course/kit/<stem>.md`)
- Title, one paragraph: the question it answers, which module builds it, where it lands in the service repo,
  which record section it fills.
- Then the tool itself: a checklist, a fill-in table (answer column plus "decided, guess (?) or open"), or a
  ready file in a fenced block. Real files are also saved under `course/kit/files/` at the path they take in a
  repo (for example `course/kit/files/Dockerfile`), so the learner can copy them as they are.
- "Done when" (the same checks as the module milestone).

## Keys files (`app/keys/<same path as the lesson>.md`)
The app shows each lesson as short key-point cards. Format, exactly:
```
# Key points · N.M Title

## What this lesson covers
at: <a phrase copied word for word from the Covers line>
One to three short lines, max 60 words.

## <Key title>
at: <a phrase copied word for word from the passage this key summarises>
...
```
Rules (checked by `npm test`): every reading card of the lesson must contain the `at:` phrase of at least one
key; each `at:` phrase must appear in exactly one reading card; max 60 words per key; at least 3 keys. Reading
cards are the lesson split at `##` headings and then into pieces of about 150 words, so a long section needs a
key for each piece. "Try it", "Check yourself" and "Container note" are not reading cards and need no keys.
Pick `at:` phrases of 5 to 12 words from the start of a paragraph or list item; avoid phrases with Markdown
links or code inside. Typically 8 to 16 keys per lesson. Run `cd app && npm test` (not `node --test test/`, which Node 22 rejects) and fix until it passes.

## Fact rules (accurate as of December 2026)
- Docker: teach `docker build` with BuildKit (the default builder), `docker compose` (the plugin, two words), and
  the Compose file name `compose.yaml` without a `version:` key. Show `docker-compose` (one word) and
  `docker-compose.yml` only as older names the learner will still meet.
- Base images in examples are pinned: the practice service uses `python:3.15-slim-trixie`. Never `latest`, never
  an untagged image, except in a lesson that shows why that is a problem.
- Do not quote Docker version numbers, prices, plan limits, image sizes of third-party images or launch dates
  in prose. Where a fact depends on the date, write one line "As of December 2026, ..." and keep it general.
  Sizes and timings measured on the practice service may be quoted with "about" and the machine they came from.
- Docker Desktop interface steps name the area ("Docker Desktop's Settings, then Resources") rather than exact
  button labels, which change.
- Commands are checked against `docker <command> --help` on Docker 29.8.
- Registries: no lesson pushes to a real registry or signs in anywhere. Push steps use a local registry
  container (`registry:3` on `127.0.0.1:5000`) or are shown without running.
- Secrets: never show a real-looking token. Use `example-not-a-secret`-style values and say they are fake.

## Practice service rules
- All Try it work happens under `~/docker-practice/` on the learner's computer. Lesson 0.6 creates it and has the
  learner clone or download this course to `~/docker-course`.
- A lesson that needs a ready-made state ships a script `practice/mNN-<name>.sh` that copies
  `practice/notes-api/` into `~/docker-practice/<name>` and writes that lesson's starting Dockerfile (and any
  other files), using `practice/lib.sh`. Scripts never delete anything, never run Docker, and refuse to run if
  the folder exists. The lesson tells the learner how to run it:
  ```bash
  bash ~/docker-course/practice/m06-caching.sh
  ```
- Solutions used by the tests live in `practice/solutions/<lesson>/`. Lessons show the fix in the text; they do
  not tell the learner to copy the solution file.
- Every image and container a lesson creates is labelled `course=docker` (`--label course=docker`), so Module 8
  can clean up the course's images without touching anything else.

## Hands-on checks (every Try it)
Owner rule: every hands-on exercise gets an automatic check. Read `app/src/lib/check/README.md` and the example in
`app/src/lib/check/modules/m06.js` (Lesson 6.4), then for each lesson of your module:
- **Local check** (when the Try it builds or runs something): add an entry to `local` in
  `app/src/lib/check/modules/mNN.js`, keyed by the lesson number (`'3.2'`), with `steps` (build, rebuild, run),
  one fact per check, a hint that names the step to redo, and two fixtures: `good` (must pass every check) and
  `bad` (a typical mistake, must fail at least one). Fixtures are shell commands run in a temporary practice
  root; they may call `bash "$COURSE/practice/<script>.sh"`.
- **Browser check** (when the lesson asks the learner to write something that can be validated: a Dockerfile,
  a `.dockerignore`, a `docker run` command, a Compose file, a workflow): add an entry to `browser`, keyed by the
  lesson slug, with `after` (text copied exactly from the reading card it should follow), `validator`, `args`,
  `placeholder` (the starting text, which must fail), `sample` (a correct answer) and `wrong`.
- In the lesson, the paragraph right before `**What you should see:**` is
  `**Check your work:** run \`node ~/docker-course/practice/check.mjs N.M\`. ...` (one sentence on what it does).
  Lessons with only a browser check say "Use the Check it card after this one." instead.
- `cd app && npm test` (not `node --test test/`, which Node 22 rejects) runs every fixture with real Docker and every sample; it must pass.

## Diagrams
Not in this first build. Where a picture would help, real terminal output (a build log, `docker history`,
`docker ps`) is used. Image diagrams come later with the course-diagrams skill.
