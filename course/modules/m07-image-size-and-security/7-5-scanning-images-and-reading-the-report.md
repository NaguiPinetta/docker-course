# Lesson 7.5 · Scanning images and reading the report

**Covers:** what an image scanner does and what it cannot know; scanning a saved image with Trivy; severity, fixed and unfixed findings; a routine for reading a report; accepting a finding with a reason and a date; why the numbers differ between bases and days. **Does not cover:** keeping images patched over time (Lesson [13.5](../m13-container-security-at-runtime/13-5-keeping-images-patched.md)), blocking a release in CI when a scan fails (Lesson [14.3](../m14-continuous-integration/14-3-scanning-as-a-gate.md)), or listing what is in an image as a document (Lesson [7.6](7-6-sboms-and-provenance.md)).

## 1 · The idea

Think of a safety inspector with a notebook of recalls. The inspector writes down every appliance in your kitchen and checks each against the notebook. They do not test whether your toaster burns anyone; they only know the notebook.

An **image scanner** does exactly this. It opens the image, lists the software inside (operating-system packages and language libraries) and looks each one up in a **vulnerability database**: a list of known flaws, each with an ID, a severity and, when there is one, the fixed version. IDs look like `CVE-2026-150246` (CVE is a public numbering scheme for known flaws).

**What a scanner cannot know.** It reports flaws that someone has published. A flaw nobody has reported is invisible. And it cannot tell whether your service uses the vulnerable part. A flaw in a tool that nothing ever calls is still listed. So a scan is a good question, never a verdict.

**Reading a report: five questions.**

1. **What was scanned?** Trivy lists operating-system and language packages as separate targets.
2. **How bad?** Severity runs from LOW through MEDIUM and HIGH to CRITICAL, plus UNKNOWN when nobody rated it. Start with HIGH and CRITICAL.
3. **Is there a fix?** The report shows the installed version, a **status** and a fixed version. `fixed` means a newer version exists: usually rebuild on a newer base or update the package. `affected` means no fixed version exists yet: you decide.
4. **Can it reach our service?** Is the vulnerable package used on the path a request takes?
5. **What did we decide?** Fix, wait, or accept, and write it down.

**Accepting on purpose.** Some findings you cannot fix today and need not fear: no fixed version, and the package is not used. Do not just ignore them: put the ID in an **ignore file** (Trivy reads `.trivyignore`, one ID per line) with a comment above it saying why and until when. A reader can tell a decision from a mistake, and the date makes someone look again.

**Why the numbers move.** The database learns new flaws daily, so an image that was clean yesterday can have findings today. And the more packages a base has, the more there is to match: the same service on Debian slim and on Alpine gives very different totals. A low number is not a promise of safety.

**Which scanner.** Trivy is one of several; others have their own databases and results. The course uses it because it runs as a container, needs no sign-in and reads a saved image. Docker Scout is another; as of December 2026 some of its features need a Docker account, so it is not used here (from the documentation, not run).

## 2 · Why it matters

- **You hear about known flaws before an attacker uses them.** A scan is cheap.
- **The report tells you what to do next.** Fixed means rebuild; affected means decide; no fix and not used means accept it in writing.
- **It tells you when to move a pin.** Findings with a fix go away when you rebuild on a newer base; most in the report below have no fix and need a decision (Lesson 7.4 pins the base).
- **Noise needs a policy.** Without a rule for what blocks a release, people stop reading.

## 3 · Try it

About twenty minutes. You download two things once: the scanner image (about 259 MB on disk) and its vulnerability database (about 150 MB), both public, with no sign-in.

1. Get the starting point, build the image and save it to a file. The scanner reads the file, so it needs no access to Docker:

```bash
bash ~/docker-course/practice/m07-scan.sh
cd ~/docker-practice/scan
docker build --label course=docker -t dockercourse/notes-api:scan .
docker save -o image.tar dockercourse/notes-api:scan
```

2. Pull the pinned scanner and make a volume for its database, so the next scan does not download it again:

```bash
docker pull aquasec/trivy:0.77.0
docker volume create --label course=docker dk-m07-trivy-cache
```

3. Scan the saved image and write the full report to `scan.json`. The first run downloads the database:

```bash
docker run --rm --label course=docker -v dk-m07-trivy-cache:/root/.cache -v "$PWD":/work aquasec/trivy:0.77.0 image --input /work/image.tar --format json --output /work/scan.json
```

4. Read the report as a table of HIGH and CRITICAL findings. `convert` reads the JSON file and needs no database:

```bash
docker run --rm --label course=docker -v "$PWD":/work aquasec/trivy:0.77.0 convert --format table --severity HIGH,CRITICAL /work/scan.json
```

5. Scan again, showing only findings that have a fix:

```bash
docker run --rm --label course=docker -v dk-m07-trivy-cache:/root/.cache -v "$PWD":/work aquasec/trivy:0.77.0 image --input /work/image.tar --severity HIGH,CRITICAL --ignore-unfixed
```

6. Pick one `affected` finding from step 4 and accept it on purpose. Make `.trivyignore`, with a comment above the ID giving the reason and a date. Use an ID from your own report:

```
# No fix from Debian yet and the service never runs this tool; accepted 2026-12-18, review by 2027-01-18.
CVE-2026-76642
```

Read the report with the ignore file; the total drops:

```bash
docker run --rm --label course=docker -v "$PWD":/work aquasec/trivy:0.77.0 convert --format table --severity HIGH,CRITICAL --ignorefile /work/.trivyignore /work/scan.json
```

7. Write two numbers in `triage.txt`. `high-critical` is the sum of the `Total:` lines of step 4 (before the ignore file); `fixable` is the sum of those of step 5:

```
high-critical: 52
fixable: 3
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 7.5`. It reads your three files, counts the findings itself, and compares. It starts no container and needs no network.

**What you should see:** (3) `scan.json` of about 1 MB. On 2026-12-18 the first run took about 25 seconds, with `Downloading vulnerability DB` and a progress bar of about 149 MiB; the second took about one second. (4) Two blocks: `/work/image.tar (debian 13.8)` with `Total: 51 (HIGH: 51, CRITICAL: 0)` and `Python (python-pkg)` with `Total: 1 (HIGH: 1, CRITICAL: 0)`. Each row has a library, an ID, a severity, a **Status**, the installed and fixed versions and a title. Most rows are `affected`, with no fixed version. (5) `Total: 2` for the operating system (`login.defs` and `passwd`, the same ID `CVE-2026-150246`, `fixed`) and `Total: 1` for Python (`setuptools`, fix `78.1.1`). Your numbers will differ. (6) The operating-system total drops from 51 to 42: one ID can appear in many packages, and the ignore file removes it from all. On `python:3.15-alpine3.25` the same service gave 5 HIGH findings in all, against 52 on slim.

When you are done, run `docker volume rm dk-m07-trivy-cache`, or keep it for Lesson 7.6.

## 4 · At work

Scan a built image of your service. A scan only reads it.

- Save it with `docker save`, as in step 1, and run steps 3 and 4. Write down how many HIGH and CRITICAL findings there are, how many have a fix, and which packages they are in.
- Is the main source the base image or your own dependencies? That tells you whether to move the pin or update a library.
- Take one `affected` finding and ask the five questions.
- Check whether the team already scans anywhere (CI, a registry, a cloud console), and with which tool.

Questions to bring to the team (what blocks a release, and who may accept a finding, is a policy to agree, not a setting to change alone):

- Which scanner do we trust, and what fails a release: any HIGH, any CRITICAL, or only findings with a fix?
- Who decides to accept a finding, where is it written down, and when does it expire?

## 5 · Check yourself

1. What does a scanner compare an image against? **A database of known, published flaws, looking up each package and its version.**
2. Name something a scanner cannot tell you. **Whether your service uses the vulnerable code, and anything not yet published.**
3. A finding has status `fixed`. What is the usual next step? **Rebuild on a newer base or update the package, then scan again.**
4. How do you accept a finding responsibly? **Put its ID in an ignore file with a comment saying why and until when.**
5. Why can an image have more findings today than yesterday? **The database learns new flaws every day.**

## 6 · Container note

In section 7 of your service container record, write which scanner your team uses, what blocks a release, and the date of the last scan. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Trivy documentation (trivy.dev): scanning container images, `--input`, `--severity`, `--ignore-unfixed`, ignore files, and the `convert` command.
- The CVE programme (cve.org) and the National Vulnerability Database, for how IDs and severities are assigned.
- Docker documentation: Docker Scout, for what needs an account (read it on the day).
- roadmap.sh, "Docker": topic name "Image Size and Security" (used as a topic list only).

Trivy 0.77.0 and its database were run on Docker Desktop (Apple silicon) on 2026-12-18. All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Picture a safety inspector with a notebook of recalls. They walk through your kitchen, write down the make and model of every appliance, and check each against the notebook. "This toaster was recalled in June." They do not test whether your toaster actually burns anyone. They only know what is in the notebook.

An image scanner does exactly that. It opens the image, lists every package inside, and looks each one up in a database of known flaws. Each flaw has an ID, a severity, and sometimes the version that fixes it.

So know its limits. It cannot see a flaw nobody has published. And it cannot tell whether your service ever uses the vulnerable part. A flaw in a tool is listed even if nothing ever calls it. A scan is a good question, not a verdict.

Read a report with five questions. What was scanned: operating system packages, or language libraries? How bad: start with high and critical. Is there a fix: status fixed means a newer version exists, so rebuild on a newer base or update the package. Status affected means no fix yet, so you decide. Can it reach our service? And what did we decide?

If you accept a finding, do it on purpose. Put its ID in an ignore file, with a comment above it that says why and until when. Then a reader can tell a decision from a mistake, and the date makes someone look again.

In the Try it, you save the image to a file and scan it with a pinned Trivy container. The scanner needs no access to Docker itself, and no sign-in. On the day we ran it, we got fifty-two high findings on the Debian slim base, three with a fix. The same service on Alpine, the same day, had five. Fewer packages, fewer findings. But a low number is not a promise of safety.

Notice that most of those fifty-two findings had no fix at all. That is normal for a general-purpose base image: the report is long, the useful part is short. Read the fixable ones first, rebuild on a newer base when one exists, and write down the rest.

The numbers change daily, because the database learns new flaws every day.

Your turn: save your own image and scan it. How many have a fix?

</details>
