# Tagging policy

How does our team name, publish and deploy images, so that anyone can say which image runs in production and go back to the one before? Module 12 builds this tool. It lands in section 12 of the [service container record](container-record.md) (and can be copied into your repository as `docs/tagging.md`).

There is no file to copy: the tool is a short set of rules and a fill-in table. The names below use the practice registry on `127.0.0.1:4530` and the practice service; replace the host and the repository with your own.

## The rules

| # | Rule | Why | Lesson | Our answer: follow, or exception and reason | Decided, guess (?) or open |
|---|---|---|---|---|---|
| 1 | Every image name starts with the host of our registry, for example `registry.example/team/service:0.1.1`; no bare names that mean Docker Hub. | A push or pull goes where the host says. | 12.1, 12.2 | | |
| 2 | Every release has a full version tag, MAJOR.MINOR.PATCH (`0.1.1`). | Anyone can say what a name means. | 12.3 | | |
| 3 | A release tag is written once. A fix is a new version. Where the registry can refuse a second push to a tag, it is turned on. | Two machines with one tag run one image. | 12.3 | | |
| 4 | Every image also gets a commit tag, `sha-` and the short Git id (the form CI writes, Lesson 14.4). | A running image leads to its code. | 12.3, 14.4 | | |
| 5 | Moving tags are on a short list (for example `0.1`, `stable`). Only the release step moves them. | People know which names change. | 12.3 | | |
| 6 | No `latest`: we do not push it, and no deployment file names it or leaves the tag out. | `latest` is the default name, not a version. | 12.3, 4.2 | | |
| 7 | A tag uses only letters, digits, `_`, `.` and `-`, does not start with `.` or `-`, and is at most 128 characters. | The registry rejects the rest. | 12.3 | | |
| 8 | An image is built once and promoted by adding names or copying its digest forward; it is never rebuilt for production. | The tested image is the deployed image. | 12.3, 12.5 | | |
| 9 | The platforms we support are listed here, and each release is one tag with an index that has all of them. | One name for every laptop and server. | 12.4 | | |
| 10 | Production names the image as `host/repo:tag@sha256:...`. | Exactly the tested image, or an error. | 12.5 | | |
| 11 | The digest of each release is recorded in the deploy record. A change to the production digest goes through a pull request. | A second person sees it, and a rollback has an address. | 12.5 | | |
| 12 | Someone owns moving pinned digests forward when the base image is patched. | A pin without an owner ages. | 12.5, 7.4, 13.5 | | |
| 13 | Every deployed digest also has a tag in the registry, and we know the registry's retention rules. | Untagged images may be deleted. | 12.5 | | |
| 14 | Who may push to the registry is a short list; the credential lives in the CI settings, not in the repository or on laptops. | A push is a release. | 12.1, 14.5 | | |

## Fill in the record

| Question | Our answer | Decided, guess (?) or open |
|---|---|---|
| Registry host and who owns it | | |
| Repository name(s), and private or public | | |
| Release tag form | | |
| Commit tag form | | |
| Moving tags we keep, and who moves them | | |
| What each environment names (test, staging, production) | | |
| Platforms we support | | |
| Where the current production digest is recorded | | |
| Who moves the digest forward, and how often | | |
| Who may push, and where the credential is kept | | |

## Check it

- The cards of Lessons 12.1 to 12.5 check the exercise of their own lesson (a name, a push command, a build command, a production file with a tag or a digest). They are not a review of your policy: go through the rules above line by line.
- Read the `image:` lines of your production files. Each must carry a host, a full release tag and a digest. `docker inspect --format '{{.Config.Image}}' <container>` shows what a container was started from.
- `docker buildx imagetools inspect <name>` lists the platforms and the digest of a tag, without downloading the image.

## Done when

The same checks as the [Module 12 milestone](../modules/m12-container-registries/README.md#milestone-use-it-at-work).
