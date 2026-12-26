# Lesson 14.3 · Scanning as a gate

**Covers:** turning the scan of Lesson 7.5 into a gate that stops a pipeline; choosing what fails the build (severity, fixed or not); why the scan sits between the build and the push; the exit code that makes a step fail; accepting a finding on purpose with an ignore file that has a reason and a date; running the scanner as a pinned container. **Does not cover:** reading a scan report in depth (Lesson [7.5](../m07-image-size-and-security/7-5-scanning-images-and-reading-the-report.md)), keeping images patched over time (Lesson [13.5](../m13-container-security-at-runtime/13-5-keeping-images-patched.md)), or pushing (Lesson [14.5](14-5-pushing-to-a-registry-safely.md)).

## 1 · The idea

Think of the gate at a building site. A guard checks a list before anyone comes in. The guard does not discuss: the barrier stays down for everyone not on the list. A guard who only writes names down and lets everybody through is not a gate, just a notebook.

In Lesson 7.5 you scanned an image and read the report. That was a notebook. A **gate** is the same scan with one change: when it finds something on your list, the step **fails**, the job stops, and nothing after it runs. In a pipeline "fail" means a non-zero **exit code**: every command ends with a number, 0 for success, anything else for failure, and Actions stops the job at that step.

Trivy has an option for it, `--exit-code`:

```bash
docker run --rm -v "$PWD":/work -w /work aquasec/trivy:0.77.0 \
  image --input image.tar --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1
```

Without `--exit-code 1`, Trivy prints findings and still exits 0, so the pipeline stays green: the most common way a "gate" becomes a notebook.

**The list is a decision.** Three questions set it:

1. **Which severities fail?** `CRITICAL` only is a low bar; `HIGH,CRITICAL` is common.
2. **Do findings without a fix count?** `--ignore-unfixed` skips findings that no released version fixes. Nobody can act on those today, so many teams let only fixable ones stop the build.
3. **Who may accept a finding, and for how long?** Put the ID in `.trivyignore` with a comment: why, the date, and when to look again.

**Where the gate sits.** The order is **build, scan, push**. The scan reads the image the build made, and the push comes last, so a failing scan means the image never reaches a registry. A scan after the push is a notebook again: the image is already out. Scan the image you will ship, not the Dockerfile.

**How the scanner runs.** The runner has Docker, so the scanner can be a pinned container, exactly as in Lesson 7.5: `aquasec/trivy:0.77.0`, never `latest`. Save the built image to a file with `docker save`, **by its tag**, and give the file to Trivy with `--input`, so the scanner needs no access to the Docker socket. The same file is what the publish job loads and pushes in Lesson 14.5, so the image that passed the gate is the image that ships. Ready-made Trivy actions exist; each is more code to pin and trust (Lesson 14.1), so this course uses the container.

**Honest limits.** The vulnerability database is downloaded on each run, so a build that was green yesterday can be red today with no code change (Lesson 7.5). That is the gate working. If the download fails, the step fails too: a gate should fail closed. Decide who looks at a red build on a day when nothing changed.

## 2 · Why it matters

- **A known flaw stops at the door.** The cheapest moment to refuse a vulnerable image is before it is published.
- **Nobody has to remember.** The step runs on every build.
- **A written rule ends arguments.** "HIGH or CRITICAL with a fix fails" beats a feeling.
- **Ignored findings stay visible.** An ID with a reason and a date in the repository is a decision someone can review.

## 3 · Try it

About twenty minutes. You scan the practice image with the pinned Trivy of Lesson 7.5. If you did Lesson 7.5, the Trivy image and the practice image may already be on your computer. The database is not: this lesson has its own cache volume, `dk-m14-trivy-cache` (Lesson 7.5 used another), so the first scan downloads about 150 MB. Everything is public and needs no sign-in. Nothing is pushed.

1. Build the image, save it to a file, and get the scanner:

```bash
cd ~/docker-practice/ci
docker build --label course=docker -t dk-m14-notes-api:ci .
docker save -o out/image.tar dk-m14-notes-api:ci
docker pull aquasec/trivy:0.77.0
docker volume create --label course=docker dk-m14-trivy-cache
```

2. Run the gate with a low bar: only `CRITICAL` fails. Save the exit code:

```bash
docker run --rm --label course=docker -v dk-m14-trivy-cache:/root/.cache -v "$PWD":/work -w /work aquasec/trivy:0.77.0 image --input out/image.tar --severity CRITICAL --exit-code 1 --quiet
echo $? > out/3-critical.txt
```

3. Run the gate with the bar of the course workflow: `HIGH` and `CRITICAL`, fixed findings only. Save the report and the exit code:

```bash
docker run --rm --label course=docker -v dk-m14-trivy-cache:/root/.cache -v "$PWD":/work -w /work aquasec/trivy:0.77.0 image --input out/image.tar --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 --quiet > out/3-high-report.txt
echo $? > out/3-high.txt
cat out/3-high-report.txt
```

4. If step 3 failed, read the IDs in the report and decide, as in Lesson 7.5, which you accept for now. Write them in `.trivyignore` with a comment above that has the reason and a date such as `2026-12-22` (one comment may cover a group of IDs). Use the IDs of your own report:

```
# Fixed in newer releases; we rebuild on a newer base next sprint. Accepted 2026-12-22, review by 2027-01-22.
CVE-2026-150246
```

5. Run the gate again; Trivy picks up `.trivyignore` in the folder it runs in. Save the exit code:

```bash
docker run --rm --label course=docker -v dk-m14-trivy-cache:/root/.cache -v "$PWD":/work -w /work aquasec/trivy:0.77.0 image --input out/image.tar --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 --quiet
echo $? > out/3-final.txt
```

6. Add the scan to `.github/workflows/image.yml` as a step after the build, using the step from the course kit's [ready file](../../kit/files/.github/workflows/image.yml): `docker save $TAGS -o image.tar` (the tags the build step made), then the pinned `docker run` with `--exit-code 1`. Do not add `continue-on-error` or `|| true`: they turn the gate back into a notebook.

**Check your work:** run `node ~/docker-course/practice/check.mjs 14.3`. It reads your three exit codes, your report, your ignore file and your workflow; it runs no scanner. Use the Check it cards to try the Trivy command and the order of the pipeline.

**What you should see:** (2) Exit code `0`: no CRITICAL findings on 2026-12-22. (3) Exit code `1` and two tables on the day of writing: `Total: 2 (HIGH: 2, CRITICAL: 0)` for the operating system (`login.defs` and `passwd`, the same ID, `CVE-2026-150246`, status `fixed`) and `Total: 1` for Python (`setuptools`, fixed in `78.1.1`, `CVE-2025-47273`). Your day will differ: with no fixable findings the exit code is `0` and you can skip step 4. The first scan, with the download, took over three minutes; later ones took seconds. (5) Exit code `0`, with no table. (6) A workflow with the scan step after the build and no push step before it.

## 4 · At work

A scan only reads the image.

- Does a pipeline already scan, and does it fail on findings or only print them? Look for `--exit-code` (or the equivalent) and for `continue-on-error`.
- Run steps 3 and 5 on the last image of your service. How many findings would block a build today?
- Is the scanner image pinned, or `latest`?

What blocks a release, and who may accept a finding, is a policy: agree it with your team and security contact before turning a gate on.

Questions to bring to the team:

- Which severities fail a build, and do findings without a fix count?
- Where do accepted findings live, who approves them, and when do they expire?

## 5 · Check yourself

1. What turns a scan into a gate? **A failing exit code: the step fails when it finds something on the list, so the job stops and nothing after it runs.**
2. Why does Trivy need `--exit-code 1`? **Without it Trivy prints findings and still exits 0, so the pipeline stays green.**
3. Where does the scan go relative to the push? **Between the build and the push: scan the image you would ship, and push only if the scan passes.**
4. Why use `--ignore-unfixed` in a gate? **A finding with no fixed version cannot be acted on today, so only fixable findings stop the build; the others are decided in writing.**
5. How do you accept a finding responsibly? **Put its ID in `.trivyignore` with a comment that has the reason, the date and when to review.**

## 6 · Container note

In section 14 of your service container record, write what fails your service's build (severities, fixed or unfixed), where accepted findings are written down, and who approves them. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Trivy documentation (trivy.dev): scanning container images, `--exit-code`, `--severity`, `--ignore-unfixed`, `--input` and ignore files.
- GitHub Docs: "Workflow syntax" (a step that fails stops its job) and "Secure use reference", read 2026-12-22.
- roadmap.sh, "Docker": topic name "Continuous Integration" (used as a topic list only).

Trivy 0.77.0 and its database were run on Docker Desktop (Apple silicon) on 2026-12-22. The scan step in the workflow was not run on GitHub. All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Picture the gate of a building site. A guard checks a list before anyone comes in. The guard does not discuss. If you are not on the list, the barrier stays down. A guard who only writes down names and lets everyone through is not a gate. That is a notebook.

In an earlier lesson you scanned an image and read the report. That was a notebook. A gate is the same scan with one change: when it finds something on your list, the step fails. The job stops, and nothing after it runs.

In a pipeline, failing means a result code that is not zero. The scanner, Trivy, has an option for that: ask it to return code one when it finds something. Without it, Trivy prints the findings and still returns zero, and the pipeline stays green. That is the most common way a gate turns back into a notebook.

Three questions set your list. Which severities fail the build? Do findings without a fix count? And who may accept a finding, and until when? Many teams fail on high and critical, ignore the findings that nobody has fixed yet, and keep accepted ones in an ignore file, each with a reason and a date.

Where does the gate sit? Build, scan, push, in that order. The scan reads the image you just built, and the push comes last. If the scan fails, the image never reaches a registry. A scan after the push is a notebook again, because the image is already out.

There is a detail that makes this real. The workflow saves the built image to a file, using the names the image carries, and gives that file to the scanner. Later, the publish job loads that very same file and pushes it. So the image that passed the gate is the image that ships. Nothing is rebuilt in between, and a base image that moved overnight cannot slip in.

Run the scanner as a container with a pinned version number, never the latest one. Giving it a file means it needs no access to the Docker socket on the runner.

One honest limit. The vulnerability database changes every day. A build that was green yesterday can be red today with no code change at all. That is the gate doing its job. If the database cannot be downloaded, the step should fail too. Decide in advance who looks at a red build on a day when nothing was changed.

In the Try it, you run two gates on the practice image. With only critical findings, it passes. With high and critical findings that have a fix, it fails. You accept those findings in writing, and it passes. Then you add the scan to the workflow.

Your turn. What should fail your service's build, and who may say a finding is acceptable?

</details>
