# Module 12 · Container registries

An image only helps your team when it can be fetched from one agreed place under a name everybody understands. This module is about that place, the registry, and about the names: what Docker Hub is, how other registries differ, how to tag releases, how to publish for more than one processor, and how to make production run exactly the image you tested.

| | Page | Time |
|---|---|---|
| 12.1 | [Docker Hub](12-1-docker-hub.md) | 15 min |
| 12.2 | [Other registries](12-2-other-registries.md) | 20 min |
| 12.3 | [Image tagging best practices](12-3-image-tagging-best-practices.md) | 20 min |
| 12.4 | [Multi-platform images with buildx](12-4-multi-platform-images-with-buildx.md) | 20 min |
| 12.5 | [Pulling by digest in production](12-5-pulling-by-digest-in-production.md) | 20 min |

**By the end of this module** you can read an image name part by part (registry, namespace, repository, tag); say where a `docker push` will go from the name alone; start a registry on your own computer, push to it and look inside; give one image a release tag, a commit tag and a moving tag and show they are one image; explain why a release tag is written once; build one tag for `linux/amd64` and `linux/arm64`; and write a production file that names the image by host, tag and digest, then show that a moved tag does not move it.

**Adds to the work kit:** the [Tagging policy](../../kit/tagging-policy.md).

## Milestone: use it at work

- **At work you can now:** say which registry your releases live in, how they are named, and which exact image production runs.
- **Tool:** [Tagging policy](../../kit/tagging-policy.md), filled in with your team and kept in section 12 of your service container record (a short `docs/tagging.md` in the repository is a good home for it).
- **Record section:** 12, which now holds the registry host and who owns it, the release, commit and moving tags, what production names (tag and digest), the platforms, and who may push.
- **Done when:**
  - [ ] The record names the registry your releases are published to, its owner, and whether the repository is private.
  - [ ] Every image name in your production files starts with that registry's host, and none of them uses `latest` or a bare name.
  - [ ] The tag scheme is written down: the form of a release tag, whether there is a commit tag, which moving tags exist and who moves them; and the team agrees that a release tag is never pushed twice.
  - [ ] The platforms your image must support are listed, and a pushed tag shows them all in `docker buildx imagetools inspect`.
  - [ ] Production names the digest (`tag@sha256:...`), the digest is recorded where a rollback can find it, and someone owns moving it forward.

**Team session (optional, about an hour):** pick one image your team ships. Open its repository in the registry and list the tags. Together, sort every tag into release, commit, moving or avoid. Find one tag that was pushed twice, if the registry keeps a history, and ask what the second push changed. Then read the `image:` line of the production file and decide whether a digest belongs on it, who writes it, and where the previous one is kept. Fill in the tagging policy while you talk.
