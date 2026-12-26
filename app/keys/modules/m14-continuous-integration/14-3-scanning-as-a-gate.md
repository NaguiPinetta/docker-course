# Key points · 14.3 Scanning as a gate

## What this lesson covers
at: turning the scan of Lesson 7.5 into a gate that stops a pipeline
What fails the build, why the scan sits between build and push, the exit code, and accepting a finding with a reason and a date.

## A guard with a list
at: Think of the gate at a building site
A guard who only writes names down is a notebook, not a gate.

## A gate fails the step
at: A **gate** is the same scan with one change
When the scan finds something on the list, the step fails with a non-zero exit code, the job stops, and nothing after it runs.

## --exit-code
at: Trivy has an option for it
Without --exit-code 1, Trivy prints findings and exits 0, so the pipeline stays green. That is how a gate becomes a notebook.

## The list is a decision
at: Three questions set it
Which severities fail? Do findings without a fix count? Who may accept a finding, and for how long, in .trivyignore with a reason and a date?

## Where the gate sits
at: The order is
Build, scan, push. A failing scan means the image never reaches a registry. A scan after the push is a notebook again.

## Pinned scanner
at: The runner has Docker, so the scanner can be a pinned container
aquasec/trivy:0.77.0, never latest. Save the image by its tag with docker save and use --input, so the scanner needs no Docker socket. The publish job pushes that same file.

## Honest limits
at: The vulnerability database is downloaded on each run
A build green yesterday can be red today with no code change. If the download fails, the gate should fail closed.

## Why it matters
at: The cheapest moment to refuse a vulnerable image
A known flaw stops before it is published, a written rule ends arguments, and ignored findings stay visible.

## On your service
at: A scan only reads the image.
Check whether a pipeline already fails on findings, scan your last image with the gate, and check the scanner is pinned.
