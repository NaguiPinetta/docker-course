# Key points · 7.5 Scanning images and reading the report

## What this lesson covers
at: what an image scanner does and what it cannot know
A scanner compares what is in an image with a database of known flaws. Learn to read its report, accept a finding on purpose, and know why numbers move.

## An inspector with a recall notebook
at: Think of a safety inspector with a notebook of recalls.
The inspector writes down every appliance and checks it against the notebook. They only know what is in the notebook.

## What a scanner does
at: An **image scanner** does exactly this.
It lists the packages and libraries in the image and looks each one up in a vulnerability database: ID, severity and, if there is one, the fixing version.

## Its limits
at: What a scanner cannot know.
It cannot see unpublished flaws, and it cannot tell whether your service uses the vulnerable part. A scan is a question, not a verdict.

## Five questions
at: Reading a report: five questions.
What was scanned, how bad, is there a fix, can it reach our service, and what did we decide. Fixed means rebuild; affected means decide.

## Accepting on purpose
at: Accepting on purpose.
Put the ID in an ignore file with a comment saying why and until when, so a decision is not mistaken for a mistake.

## Why numbers move
at: Why the numbers move.
The database learns new flaws daily, and an image with more packages has more to match. A low number is not a promise of safety.

## Which scanner
at: Which scanner.
Trivy runs as a container, needs no sign-in and reads a saved image. Other scanners have their own databases and results.

## Why it matters
at: You hear about known flaws before an attacker uses them.
A scan is cheap, tells you what to do next, makes updates routine, and needs a rule so that people keep reading it.

## On your service
at: Scan a built image of your service.
Save it with docker save, scan it, count HIGH and CRITICAL findings and the ones with a fix, and ask the five questions about one finding.

## Questions for the team
at: Which scanner do we trust, and what fails a release
Agree on the scanner, what fails a release, and who may accept a finding and until when.

## Reading the report in order
at: Trivy lists operating-system and language packages
Operating-system and language packages are separate targets. Severity runs LOW to CRITICAL. Status fixed has a newer version; affected has none yet.
