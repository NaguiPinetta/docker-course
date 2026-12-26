# Lesson 15.5 · Choosing for your service

**Covers:** how to choose where a service runs with three questions (how many services and copies, who runs the platform, what you give up by choosing something simpler); the options in order of weight (one host with Compose, a platform as a service, Swarm or Nomad, Kubernetes); writing the choice and its reasons in a decision record that others can challenge; when to choose again. **Does not cover:** how any platform works inside (Lessons [15.2](15-2-platform-as-a-service-options.md) to [15.4](15-4-docker-swarm-and-nomad.md)), prices (they change; get them from the provider on the day), or how to migrate.

## 1 · The idea

Think of getting to work. A walk needs nothing. A bicycle needs a lock and a bit of upkeep. A car needs insurance, fuel and parking. A bus line you run yourself needs drivers and a depot. Nobody sensible buys a bus line to get one person to an office two streets away, and nobody commutes a hundred kilometres on foot. The right choice depends on the trip.

Choosing where a container runs is the same. Every option works. Each one costs something, and the cost grows with weight. From light to heavy:

- **One host with Compose.** A server or a virtual machine you manage, running `docker compose up -d` (Module 10) with a restart policy and a health check. Cheap and simple. You patch the host, and a host failure is an outage. Updates have a short gap (Lesson 15.1).
- **A platform as a service (PaaS).** You hand over an image; the provider runs it (Lesson 15.2). No servers to patch. You give up fine control and depend on one provider.
- **Swarm or Nomad.** A small cluster you run (Lesson 15.4). Rolling updates and several machines, with the cluster to look after.
- **Kubernetes.** The largest ecosystem and the most features (Lesson 15.3). Best when many services and teams share it, and someone runs it well.

**Three questions decide most of it.**

1. **How many services and copies?** One service with two copies is a different problem from forty services owned by eight teams. Count today's services and the ones you expect within a year, not the ones you hope for.
2. **Who runs the platform, and who is called at night?** Every option except a PaaS needs people to patch, upgrade and watch it. If nobody owns that, the answer is not Kubernetes. A managed cluster from a cloud provider removes the machines; someone still owns the manifests, the upgrades and the incidents.
3. **What do we give up by choosing something simpler, and can we live with it?** Say it in numbers: "a deploy has a gap of about two seconds", "we cannot place copies in another country". If you can live with it, choose the simpler option.

**Reasons are the point.** "Everyone uses Kubernetes" and "it is on job adverts" are not reasons about your service. A reason names a fact: the number of services, the person who is on call, a requirement the simpler option cannot meet. A choice with a reason can be reviewed and changed. A choice without one is a habit.

**Write it down, with the exit.** A **decision record** is a short page: what we chose, why, what we gave up, how we deploy and roll back, and what would make us choose again. The last line matters: choices are right for a time. A service that outgrows a PaaS or a single host moves up one step; the container is the same, which is what Modules 6 to 14 prepared.

**Do the basics first.** Whatever you choose, the same work applies: an image named by a digest, a health check, limits, a non-root user, settings from outside, a written way back. A good deploy on a simple platform beats a bad one on a grand platform.

## 2 · Why it matters

- **Heavier is not better.** Each step up adds people, time and things that can break.
- **A recorded reason ends repeated arguments.** The next person reads why, and can see whether the reasons still hold.
- **Choosing the lightest option that fits keeps the exit open.** A well-built container moves between all of them.
- **It makes the team own the answer.** The record names who may deploy and who to ask.

## 3 · Try it

About twenty minutes. This is the final exercise of the course: you fill in the decision record for your service. Use the practice service if you have not chosen yet, or your own service's real answers.

1. Open the record the setup script made, and look at the answers you already have from this module (the digest and limits of Lesson 15.1, the contract of Lesson 15.2):

```bash
cd ~/docker-practice/deploy
cat deploy-decision.md
cat out/1-digest.txt out/1-config.txt
```

2. Fill the **Our answer** column of all eight rows in `deploy-decision.md`, in your editor. Keep each answer to one or two sentences. Row 3 names one option only. Row 4 gives the reasons: how many services and copies, who runs the platform, and what you give up by choosing something simpler. Row 7 says how you roll back (for example "deploy the previous digest again").

3. Mark each row **decided**, **guess (?)** or **open** in the next column, and name someone in the last one. Honest "open" and "guess (?)" are fine. An empty cell is not.

**Check your work:** run `node ~/docker-course/practice/check.mjs 15.5`. It reads `deploy-decision.md` and checks that every row has an answer and a mark, that row 3 names one platform, that the reasons in row 4 cover enough of the three questions, and that the record says how you roll back. It cannot say whether your choice is right; that is for your team. Then use the Check it card after this one.

**What you should see:** (1) The record with eight rows and empty answer cells, then the digest line and the config line you saved in Lesson 15.1, such as `unless-stopped 134217728 {…}`. (2) and (3) No output: you edit the file. The check then lists each point with a tick, and tells you which row to complete when one is missing. If you choose Kubernetes, it asks for all three kinds of reason; a row 4 such as "everyone uses it" fails.

## 4 · At work

Do the same on paper for your real service, with the people who will own it. Reading and asking change nothing; the decision itself is a team decision.

- Count: how many services, copies and teams are involved now, and expected in a year?
- Ask who is on call for infrastructure today, and whether they would take on a platform.
- Fill the kit's [deploy decision record](../../kit/deploy-decision.md) as a draft, mark guesses honestly, and put it in front of the team before any platform is bought or installed.

Questions to bring to the team:

- Which reason in our row 4 would change first if the service grew, and what would we do then?
- Who may deploy, and who has actually rolled back once?

## 5 · Check yourself

1. Name the three questions that decide most of the choice. **How many services and copies, who runs the platform and is on call, and what we give up by choosing something simpler.**
2. A single small service, a team of four and nobody who wants to run servers: which option fits first? **A platform as a service, or one host with Compose; a cluster is more than it needs.**
3. Why is "everyone uses Kubernetes" not a reason? **It is not about your service; a reason names a fact such as the number of services, the person on call or a requirement the simpler option cannot meet.**
4. Why does the record ask what would make you choose again? **Choices are right for a time; naming the signs of outgrowing it makes the next move a plan.**
5. What stays the same whatever you choose? **The basics: an image by digest, a health check, limits, a non-root user, outside settings and a written way back.**

## 6 · Container note

In section 15 of your service container record, write where your service runs (or will run), the reasons in a line, and how you roll back. Mark each decided, guess (?) or open. This is the last container note of the course: next, read the whole record from the top, and fix any row that is still empty.

<details>

<summary>Sources and further reading</summary>

- Documentation read for Lessons 15.2 to 15.4 (docs.docker.com, kubernetes.io, developer.hashicorp.com, and the PaaS providers' own pages), December 2026. No prices are quoted: take them from the provider on the day.
- Michael Nygard, "Documenting Architecture Decisions" (2011): the short decision-record format this lesson's record is based on.
- roadmap.sh, "Docker": the topic names "Deploying Containers" and its sub-topics (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of getting to work. A walk needs nothing. A bicycle needs a lock. A car needs insurance, fuel and parking. A bus line you run yourself needs drivers and a depot. Nobody buys a bus line to get one person to an office two streets away, and nobody commutes a hundred kilometres on foot. The right choice depends on the trip.

Choosing where a container runs is the same. Every option works, and each costs something that grows with its weight. From light to heavy, there is one host with Compose, then a platform as a service, then Swarm or Nomad, and then Kubernetes.

Three questions decide most of it.

The first question is how many services and copies you have. One service with two copies is a different problem from forty services owned by eight teams. Count what you have today, and what you really expect within a year, not what you hope for.

The second question is who runs the platform, and who is called at night. Every option except a platform as a service needs people to patch, upgrade and watch it. If nobody owns that, the answer is not Kubernetes. Even a managed cluster leaves you the manifests, the upgrades and the incidents.

The third question is what we give up by choosing something simpler, and whether we can live with it. Say it in numbers. A deploy has a gap of about two seconds. We cannot place copies in another country. If you can live with it, take the simpler option.

Everyone uses it is not a reason, and neither is that it appears in job adverts. A reason names a fact about your service: the number of services, the person on call, a requirement the simpler option cannot meet. A choice with a reason can be reviewed and changed. A choice without one is only a habit.

Then write the decision down, in a short record that others can challenge. It says what we chose, why, what we gave up, how we deploy, how we roll back, and what would make us choose again. That last line matters. Choices are right for a time. When a service outgrows its home, it moves up one step, and because it is a container, it moves easily. That is what the whole course prepared.

And whatever you choose, the basics are the same. An image named by digest, a health check, limits, a user that is not root, settings from outside, and a written way back. A good deploy on a simple platform beats a bad one on a grand platform.

Your turn. Fill in the decision record for your service, mark every guess honestly, and put it in front of your team before anything is bought or installed.

</details>
