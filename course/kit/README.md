# How the kit works

The course builds two things beside the lessons.

- **Your [service container record](container-record.md):** one document about how your service is built,
  shipped and run in containers, one section per module. Each lesson's container note adds a line to it.
- **One tool per module:** a checklist, a decision sheet or a ready file. Most tools are files that land in your
  service's repository, such as a Dockerfile, a `.dockerignore`, a Compose file or a CI workflow. Ready-to-copy
  versions are in [`files/`](files/), at the path they take in a repository.

Mark every answer **decided**, **guess (?)** or **open**, and put a name next to every open item.

| Module | Tool | Lands in your service repo as | Record section |
|---|---|---|---|
| 0 | [Workstation setup checklist](setup-checklist.md) | record section 0 | 0 |
| 1 | [Service profile](service-profile.md) | record section 1 | 1 |
| 2 | [Container-or-host debug card](debug-card.md) | record section 2 | 2 |
| 3 | [Run recipe for your service](run-recipe.md) | docs/run.md | 3 |
| 4 | [Third-party image vetting checklist](image-vetting.md) | record section 4 | 4 |
| 5 | [Data plan](data-plan.md) | record section 5 | 5 |
| 6 | [Dockerfile standard and template](dockerfile-standard.md) | Dockerfile and .dockerignore | 6 |
| 7 | [Image checklist](image-checklist.md) | record section 7 | 7 |
| 8 | [CLI card and cleanup routine](cli-card.md) | record section 8 | 8 |
| 9 | [Network map](network-map.md) | record section 9 | 9 |
| 10 | [Compose file for local development](compose-standard.md) | compose.yaml | 10 |
| 11 | [Dev override and dev container](dev-setup.md) | compose.override.yaml and .devcontainer/ | 11 |
| 12 | [Tagging policy](tagging-policy.md) | record section 12 | 12 |
| 13 | [Runtime hardening baseline](runtime-baseline.md) | compose.yaml security keys | 13 |
| 14 | [CI build-and-push workflow](ci-image-workflow.md) | .github/workflows/image.yml | 14 |
| 15 | [Deploy decision record](deploy-decision.md) | record section 15 | 15 |
