# Deploy decision record for notes-api (Lesson 15.5)

Fill every answer, then mark it decided, guess (?) or open.

| # | Question | Our answer | Decided, guess (?) or open | Who to ask |
|---|---|---|---|---|
| 1 | What exactly do we deploy (image, how it is named, where its settings and secrets come from)? | The notes-api image from our registry, by digest; settings from the platform's environment variables; secrets from the platform's secret store. | decided | Team lead |
| 2 | How many copies run, and how much memory and CPU does each get? | Two copies, 128 MB and half a CPU each (measured in Lesson 3.6). | decided | Service owner |
| 3 | Where does it run: one host with Compose, a platform as a service (PaaS), Kubernetes, Swarm or Nomad? | A platform as a service (PaaS). | guess (?) | Platform contact |
| 4 | Why that platform? Give the reasons: how many services and copies, who runs the platform, and what we give up by choosing something simpler. | One small service with two copies, so a cluster is more than we need; nobody on the team wants to be on call for servers, and the provider runs the platform; we give up fine control of networking and depend on the provider's limits. | decided | Team lead |
| 5 | How do we know a deploy worked (health check, readiness, who looks)? | The platform waits for /health before sending traffic; the person who deploys watches the logs for five minutes. | decided | Service owner |
| 6 | Who may deploy, and how (which button, command or pipeline)? | Two named people, from the CI pipeline after review (Module 14). | open | Team lead |
| 7 | How do we roll back, and how long does it take? | Deploy the previous digest again; about two minutes. | decided | Service owner |
| 8 | What would make us choose again (the signs that we outgrew this choice)? | More than a handful of services, or a need the PaaS cannot meet (private networking, special hardware). | guess (?) | Team lead |
