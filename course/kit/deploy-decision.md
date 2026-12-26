# Deploy decision record

Where does our service run, why that platform, who may deploy and how do we go back? Module 15 builds this tool. It
lands in the [service container record](container-record.md) as section 15 (or as its own page in your service
repository, for example `docs/deploy-decision.md`), and fills section 15 of the record.

The table is the same one the practice setup writes as `deploy-decision.md` in Lesson 15.5. Fill it with the people
who will own the answer. Reasons matter more than the choice: a choice with a reason can be reviewed and changed.
Prices and limits are not written here from memory: take them from the provider's page on the day, and date them.

## The record

| # | Question | Our answer | Decided, guess (?) or open | Who to ask |
|---|---|---|---|---|
| 1 | What exactly do we deploy (image, how it is named, where its settings and secrets come from)? | | | |
| 2 | How many copies run, and how much memory and CPU does each get? | | | |
| 3 | Where does it run: one host with Compose, a platform as a service (PaaS), Kubernetes, Swarm or Nomad? | | | |
| 4 | Why that platform? Give the reasons: how many services and copies, who runs the platform, and what we give up by choosing something simpler. | | | |
| 5 | How do we know a deploy worked (health check, readiness, who looks)? | | | |
| 6 | Who may deploy, and how (which button, command or pipeline)? | | | |
| 7 | How do we roll back, and how long does it take? | | | |
| 8 | What would make us choose again (the signs that we outgrew this choice)? | | | |

## Rules for a good deploy, on any platform

| # | Rule | Why | Lesson | Our answer: follow, or exception and reason | Decided, guess (?) or open |
|---|---|---|---|---|---|
| 1 | The image is named by a digest (or at least a version tag), never `latest`. | You know exactly what runs, and what to go back to. | 15.1, 4.2, 12.5 | | |
| 2 | The previous digest is written down at every deploy. | Rolling back is the same deploy with an older digest. | 15.1 | | |
| 3 | A health check, and the deploy waits for it. | Started is not working. | 15.1, 6.7 | | |
| 4 | A restart policy or the platform's equivalent. | A dead process comes back. | 15.1, 3.5 | | |
| 5 | Memory limit (and CPU where it matters), measured. | One copy cannot take the host. | 15.1, 3.6 | | |
| 6 | The container listens on the port it is given, logs to standard output, keeps no state inside and stops on SIGTERM. | It runs on any platform. | 15.2 | | |
| 7 | Manifests and stack files: replicas of at least two for a service that must stay up, a readiness probe or health check, requests and limits, non-root, not privileged. | The five lines that decide whether an update is safe. | 15.3, 15.4 | | |
| 8 | The choice has reasons from the three questions, and a line about what would change it. | A choice you can review. | 15.5 | | |

## Example files

Ready examples for the practice service, with a made-up digest that you replace with your own, in
[`files/deploy/`](files/deploy/): [`deployment.yaml`](files/deploy/deployment.yaml) (Kubernetes),
[`stack.yaml`](files/deploy/stack.yaml) (Swarm) and [`notes.nomad.hcl`](files/deploy/notes.nomad.hcl) (Nomad).
They are for reading and for file checks; this course never applies them. Do not copy one into a real environment
without the team that owns it.

## Done when

The same checks as the [Module 15 milestone](../modules/m15-deploying-containers/README.md#milestone-use-it-at-work).
