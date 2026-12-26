# Module 7 · Image size and security

An image is shipped, stored, scanned and attacked, so what is in it matters. This module shows how to choose a small, maintained base, run as a non-root user, keep secrets out, pin what the build uses, scan the result, and keep a list of its contents and a record of how it was built.

| | Page | Time |
|---|---|---|
| 7.1 | [Choosing a small, maintained base image](7-1-choosing-a-small-maintained-base-image.md) | 20 min |
| 7.2 | [Running as a non-root user](7-2-running-as-a-non-root-user.md) | 20 min |
| 7.3 | [Keeping secrets out of images](7-3-keeping-secrets-out-of-images.md) | 20 min |
| 7.4 | [Pinning base images and dependencies](7-4-pinning-base-images-and-dependencies.md) | 20 min |
| 7.5 | [Scanning images and reading the report](7-5-scanning-images-and-reading-the-report.md) | 25 min |
| 7.6 | [SBOMs and provenance](7-6-sboms-and-provenance.md) | 25 min |

**By the end of this module** you can choose a base image and say why, find the layers that make an image bigger than it needs to be, run your service as a user with a fixed ID, find a secret in an image and keep it out of the next one, pin the base by tag and digest and a dependency list by version, scan an image without a registry and read the report, and produce an SBOM and build provenance.

**Adds to the work kit:** the [Image checklist](../../kit/image-checklist.md).

## Milestone: use it at work

- **At work you can now:** say what your service's image is made of, who it runs as, what is pinned, what a scan finds, and who decides what to do about it.
- **Tool:** [Image checklist](../../kit/image-checklist.md), filled for your service's image and kept in section 7 of the record.
- **Record section:** 7, which now holds the base image, the size today and the target, the user and its UID, the scanner and what blocks a release.
- **Done when:**
  - [ ] The checklist names your service's base image, its size today and a target size, marked decided, guess (?) or open.
  - [ ] You can show, with one `docker image inspect` command, the user your image runs as, and it is a number that is not 0.
  - [ ] `docker history --no-trunc` of your image shows no token, password or key, and `.dockerignore` lists `.env` and key files.
  - [ ] The base image is pinned by tag and digest in the Dockerfile, the dependency file is pinned, and the checklist says who moves the pins and how often.
  - [ ] A scan report of the image is saved with its date, every HIGH or CRITICAL finding has a decision (fix, wait or accept, with a reason and a date), and the checklist says what blocks a release.

**Team session (optional, about an hour):** pick one real image of your service. Run the Lesson 7.5 scan and the Lesson 7.6 SBOM build on it together, and go through the findings with the five questions of Lesson 7.5. Write down every decision in the checklist, with a name and a date next to anything open, and agree who moves the pins forward.
