# Lesson 7.6 · SBOMs and provenance

**Covers:** what a software bill of materials (SBOM) is and what it is for; the two common formats (SPDX and CycloneDX); what build provenance records; making both with `docker buildx build`, and an SBOM with Trivy; reading them; what `max` provenance records that you may not want to share; what an unsigned record proves. **Does not cover:** scanning for flaws and reading the report (Lesson [7.5](7-5-scanning-images-and-reading-the-report.md)), pushing images with their attestations to a registry (Lesson [14.5](../m14-continuous-integration/14-5-pushing-to-a-registry-safely.md)), or signing images (not covered in this course).

## 1 · The idea

Think of the label on a packet of biscuits. One part is the **ingredient list**: flour, sugar, butter. Another is the **batch record** in the factory's files: this packet was made on this day, from these batches of flour. When a supplier recalls a batch, the ingredient list tells you which products contain flour, and the batch record tells you which packets came from the bad batch.

For images these are two documents.

**An SBOM** (software bill of materials) lists what is inside the image: every package and library, with its version, and often where it came from and its license. Two formats are common, **SPDX** and **CycloneDX**, both files that tools can read. An SBOM answers the question that follows every big news story about a flaw in some library: "Do any of our images contain it, and which version?" With SBOMs you search files; without them you open every image.

**Provenance** (here, from the SLSA standard) records how the image was made: which Dockerfile, which builder, when, and which base images it started from, with their digests. It answers "what exactly was this built on?"

**Both can travel with the image.** BuildKit, the engine behind `docker build`, can create them during the build and attach them to the image as **attestations**: extra documents stored next to the image in a registry. The practice here keeps everything on your computer: `--output type=local,dest=out` writes the image's files into a folder, with `sbom.spdx.json` and `provenance.json` beside them. The flags are `--sbom=true` and `--provenance=mode=max`.

**Defaults.** On Docker Desktop with the containerd image store, a plain `docker build` already attached a small (`min`) provenance record and no SBOM. Other setups may differ.

**`min` and `max`.** `max` records far more: the build arguments and the steps of the build. That is useful to you and risky to share: a build argument holding a secret would be written into the file (Lesson [7.3](7-3-keeping-secrets-out-of-images.md)). The Try it shows it with a fake value.

**An SBOM is a tool's best list, not the truth.** Different tools find different things. The BuildKit scanner found 116 packages in the practice image, including the Python interpreter; Trivy found 108 components and no interpreter. Name the tool when you keep an SBOM.

**Scanning an SBOM.** Because an SBOM lists the versions, a scanner can check it against its database without the image. In the Try it, scanning the SBOM gives the same count as scanning the image. That helps when the image is not at hand, or when you re-check old releases.

**What unsigned records prove.** An attestation made by the build that made the image is the builder's own statement about itself. It is useful to find out what you shipped. A signature adds two things: it shows who made the record, and that it was not changed afterwards. Without one, anyone who can edit the file can change it. Even a signed record does not help if the builder itself is compromised. Signing is a further step this course does not practise (from the documentation, not run here).

## 2 · Why it matters

- **A fast answer to "are we affected?"** Search SBOMs instead of opening images, and re-scan old releases against today's flaws.
- **You can show what you shipped.** Provenance ties an image to its Dockerfile, builder and bases.
- **It checks your pins.** The base digest from Lesson 7.4 appears in the provenance.
- **It can leak.** `max` provenance can contain build arguments: review it before you publish it.

## 3 · Try it

About twenty minutes. Step 2 may download BuildKit's SBOM scanner image the first time (network, no sign-in). Steps 5 and 6 use Trivy and its database volume from Lesson 7.5; if you removed the volume, `docker volume create --label course=docker dk-m07-trivy-cache` makes it again.

1. Get the starting point. It also has a one-file `Dockerfile.tiny`, used in step 4:

```bash
bash ~/docker-course/practice/m07-sbom.sh
cd ~/docker-practice/sbom
cat Dockerfile
```

2. Build with an SBOM and full provenance, write the result to a folder, and copy the two documents next to your Dockerfile:

```bash
docker buildx build --sbom=true --provenance=mode=max --label course=docker --output type=local,dest=out .
ls out
cp out/sbom.spdx.json out/provenance.json .
```

3. Read the SBOM with Node. The documents are wrapped in an envelope, so the SBOM itself is under `predicate`:

```bash
node -e 'const s=require("./sbom.spdx.json"); console.log(s.predicate.spdxVersion, s.predicate.packages.length); console.log(s.predicate.packages.filter(p=>["python","openssl"].includes(p.name)).map(p=>p.name+" "+p.versionInfo).join("\n"))'
node -e 'console.log(require("./sbom.spdx.json").predicate.packages.length)' > count.txt
```

4. Read the provenance, save the digest of the Python base image, and see what `max` records about a build argument. The loop builds `Dockerfile.tiny` twice with a fake argument:

```bash
node -e 'const p=require("./provenance.json").predicate; console.log(p.buildDefinition.buildType); console.log(p.buildDefinition.resolvedDependencies.map(d=>d.uri+" "+d.digest.sha256.slice(0,12)).join("\n"))'
node -e 'console.log(require("./provenance.json").predicate.buildDefinition.resolvedDependencies.find(d=>d.uri.includes("python")).digest.sha256)' > base.txt
for m in max min; do docker buildx build -f Dockerfile.tiny --provenance=mode=$m --build-arg DEMO=example-not-a-secret --output type=local,dest=tiny-$m . ; node -e 'console.log("'$m':", JSON.stringify(require("./tiny-'$m'/provenance.json").predicate.buildDefinition.externalParameters.request.args ?? null))'; done
```

5. Make a second SBOM, in the other format, with Trivy:

```bash
docker build --label course=docker -t dockercourse/notes-api:sbom .
docker save -o image.tar dockercourse/notes-api:sbom
docker run --rm --label course=docker -v dk-m07-trivy-cache:/root/.cache -v "$PWD":/work aquasec/trivy:0.77.0 image --input /work/image.tar --format cyclonedx --output /work/sbom.cdx.json
node -e 'const c=require("./sbom.cdx.json"); console.log(c.bomFormat, c.specVersion, c.components.length)'
```

6. Scan the SBOM instead of the image:

```bash
docker run --rm --label course=docker -v dk-m07-trivy-cache:/root/.cache -v "$PWD":/work aquasec/trivy:0.77.0 sbom /work/sbom.cdx.json --severity HIGH,CRITICAL
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 7.6`. It reads your five files and compares what you saved with what is in the documents. It starts no container and needs no network.

**What you should see:** (2) The build takes a few seconds. `ls out` shows the image's files (`bin`, `etc`, `srv`, and so on) and the two documents. (3) `SPDX-2.3 116`, then `openssl 3.5.10-1~deb13u1` and `python 3.15.3` (versions as of 2026-12-18; yours may differ). (4) The `buildType` is a link to BuildKit's SLSA definition. The dependencies are the SBOM scanner (`pkg:docker/docker/buildkit-syft-scanner@stable-1…`) and the base (`pkg:docker/python@3.15-slim-trixie…`) with the first 12 characters of its digest, `b70a7fb3e60c` on the Mac that made this lesson. The loop prints `max: {"build-arg:DEMO":"example-not-a-secret"}` and `min: null`: only `max` wrote the argument. (5) `CycloneDX 1.7 108` (Trivy's list has no `python` interpreter entry; BuildKit's has). (6) The same two blocks as in Lesson 7.5, from the file alone: 51 HIGH findings for `debian 13.8` and 1 for Python.

When you are done, the `out` and `tiny-` folders are copies you can delete, and `docker volume rm dk-m07-trivy-cache` removes the scanner database.

## 4 · At work

Check what already exists for your service before you make anything.

- Does your CI or registry already produce SBOMs or provenance? Where are they kept, and which tool made them?
- Pick one image and run steps 2 and 3. How many packages does the SBOM list, and are the five most important ones there?
- Look at the provenance for build arguments. If your build passes anything private with `--build-arg`, that is a Lesson 7.3 problem, and `max` provenance would publish it.

Where documents are stored and who may read them is a team decision; do not publish provenance from a real build before somebody has read it. Questions to bring to the team:

- If a flaw like the next big one is announced tomorrow, how long would it take us to say which of our images contain it?
- Where would we keep an SBOM and provenance for each release, and for how long?

## 5 · Check yourself

1. What does an SBOM list? **The packages and libraries inside an image, with their versions.**
2. Name the two common SBOM formats. **SPDX and CycloneDX.**
3. What does provenance record that an SBOM does not? **How the image was built: the Dockerfile, the builder, the time and the base images with their digests.**
4. Why be careful with `--provenance=mode=max`? **It records build arguments and build steps, so a secret passed as a build argument would be written into the file.**
5. Is an unsigned attestation proof of where an image came from? **No. It is the builder's own record, useful for finding out what you shipped. A signature shows who made it and that it was not changed afterwards, but it does not help if the builder itself is compromised.**

## 6 · Container note

In section 7 of your service container record, write whether your releases come with an SBOM and provenance today, which tool makes them and where they are kept. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Build attestations", "SBOM attestations" and "Provenance attestations", in the Build section of docs.docker.com.
- The SPDX specification (spdx.dev) and the CycloneDX specification (cyclonedx.org).
- The SLSA provenance specification (slsa.dev) and the in-toto attestation format.
- Trivy documentation (trivy.dev): `--format cyclonedx`, and scanning an SBOM with `trivy sbom`.
- roadmap.sh, "Docker": topic name "Image Size and Security" (used as a topic list only).

Everything was run on Docker Desktop (Apple silicon) on 2026-12-18 with BuildKit's scanner and Trivy 0.77.0. Reading attestations from a registry (`docker buildx imagetools inspect`) needs a push, so it was not run. All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of the label on a packet of biscuits. One part is the ingredient list: flour, sugar, butter. Another is the batch record in the factory: made on this day, from these batches of flour. When a supplier recalls a batch of flour, the ingredient list tells you which products contain flour. The batch record tells you which packets came from the bad batch.

Images have both. An SBOM, a software bill of materials, lists every package and library inside, with versions. Two formats are common, SPDX and CycloneDX. It answers the question that follows every big flaw in the news: do any of our images contain it? With SBOMs, you search files. Without them, you pull and open every image.

Provenance records how the image was made: the Dockerfile, the builder, the time, and the base images with their digests.

BuildKit can write both during the build. You ask for them with two options on the build command. In the Try it we write both to a folder on our own computer, and read them there.

Two cautions. First, provenance comes in two sizes, min and max, and max records the build arguments. We built a tiny image with a fake argument, and the file contained it. The min version did not. So if a secret goes through a build argument, max provenance publishes it.

Second, an SBOM is a tool's best list, not the truth. BuildKit's scanner found one hundred and sixteen packages, including the Python interpreter. Trivy found one hundred and eight, and no interpreter. So when you keep an SBOM, write down which tool made it.

And an unsigned record is the builder's own story. A signature shows who told it and that it was not changed. It does not help if the builder is compromised.

One last nice trick: scan the SBOM instead of the image. We got the same count, without the image.

Keep one more thing in mind: these files describe the build that made them. If you rebuild, you get new documents. So store them with each release, next to the image's tag and digest, and you can answer questions about last month's release without rebuilding anything.

Your turn: if a flaw is announced tomorrow, how long would it take you to say which images contain it?

</details>
