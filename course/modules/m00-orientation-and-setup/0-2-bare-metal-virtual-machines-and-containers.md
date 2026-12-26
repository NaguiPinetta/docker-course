# Lesson 0.2 · Bare metal, virtual machines and containers

**Covers:** the three ways to run a service on a computer (straight on the hardware, in a virtual machine, in a container); what a hypervisor does; why a container has no kernel of its own; what each way costs in speed, size and isolation; how they stack, including the small Linux virtual machine Docker Desktop runs on a Mac or Windows laptop. **Does not cover:** the kernel features that isolate containers (Lessons [2.2](../m02-under-the-hood/2-2-namespaces-what-a-container-can-see.md) and [2.3](../m02-under-the-hood/2-3-control-groups-what-a-container-can-use.md)), installing Docker (Lesson [0.4](0-4-installing-docker-desktop.md)), or choosing where to deploy (Lesson [15.5](../m15-deploying-containers/15-5-choosing-for-your-service.md)).

## 1 · The idea

Think of three ways to house people. A detached house has one household and the whole plot to itself. A building of separate flats gives each household its own front door, kitchen and boiler, all inside one building. A shared flat gives each person a room that locks, while everyone uses the same kitchen and the same boiler. Each one costs a different amount and gives a different amount of privacy. Computers offer the same three choices.

**Bare metal** means an operating system installed straight on a physical machine, with the applications running on it. Nothing sits between the operating system and the hardware, so nothing is lost to extra layers. The cost: all applications share one operating system and one set of installed software, so two services that need different versions of something get in each other's way, and moving a service to another machine means setting it all up again.

**A virtual machine** (a **VM**) is a pretend computer made by software. A **hypervisor**, the program that splits one physical machine into several virtual ones, gives each VM its own share of CPU, memory and disk. Each VM boots a complete operating system with its own **kernel**, the core of the system that runs every program. Examples of hypervisors are KVM on Linux, Hyper-V on Windows and the virtualisation built into macOS. The walls between VMs are strong, and a VM can run a different operating system from its host, Windows on a Linux server for example. The cost: every VM carries a whole operating system, needs memory for it, and boots like a computer, in seconds to minutes.

**A container** has no kernel of its own. It is a group of ordinary processes on the host, started from an image, and the host's kernel keeps them apart from everything else: it limits what they can see (namespaces, Lesson 2.2) and how much they can use (control groups, Lesson 2.3). Because nothing has to boot, a container starts about as fast as a normal program, and its image holds only the application and the files it needs, not a whole system. The cost: all containers on a host share its kernel. A kernel bug or a careless setting can reach every container, so the walls are thinner than a VM's. And a container needs a kernel of the right kind: Linux containers need a Linux kernel.

| | Bare metal | Virtual machine | Container |
|---|---|---|---|
| Kernel | The one operating system's | Its own | The host's, shared |
| Carries | Everything installed on the machine | A whole operating system | The application and its files |
| Starts | When the machine boots | Like a computer: seconds to minutes | Like a program |
| Walls between services | None | Strong | Good, but thinner than a VM's |

**They stack.** These are not rivals; most real systems combine them. Cloud servers are usually VMs on someone else's bare metal, and most containers in the cloud run inside those VMs. Your laptop does the same: a Mac or a Windows laptop has no Linux kernel, so Docker Desktop starts one small Linux VM and runs every container inside it. You can see it once Docker is installed. On a Mac, the laptop reports its own kernel, while Docker reports the VM's:

```
Darwin 27.2.0
Docker Desktop · kernel 7.0.14-linuxkit · 24 CPUs
```

On a Linux server there is no extra VM: Docker runs containers on the server's own kernel (Lesson [0.5](0-5-docker-engine-on-a-linux-server.md)).

**Choosing.** Containers are the usual way to package and run a service today, because they start fast, pack tightly and run the same everywhere. A VM is still the right choice when you need another operating system, a different kernel, or strong walls between people who do not trust each other. Bare metal is for work that needs every bit of the hardware, such as some databases and graphics workloads.

## 2 · Why it matters

- **Problems land in different places.** A slow container may be a slow VM underneath. Knowing the layers tells you where to look.
- **"Container" does not mean "secure by default".** Shared kernels mean thinner walls; Module 13 shows how to make them thicker.
- **Your laptop is not the server.** On a Mac or Windows laptop there is a hidden VM with its own CPU and memory limits; on a Linux server there is not.

## 3 · Try it

About ten minutes. Steps 1 and 3 need no Docker. If Docker is not installed yet, do step 2 after Lesson 0.4.

1. See which kernel and how many CPUs your computer has:

```bash
uname -sr
getconf _NPROCESSORS_ONLN
```

2. See which kernel and how many CPUs Docker has:

```bash
docker info --format '{{.OperatingSystem}} · kernel {{.KernelVersion}} · {{.NCPU}} CPUs'
```

3. Sort each statement under bare metal, vm or container in the Check it card after this one.

**Check your work:** Use the Check it card after this one. It tells you which statements you placed in the wrong group.

**What you should see:** (1) Your system's kernel and its CPU count, for example `Darwin 27.2.0` and `28` on the writer's Mac. On Linux it says `Linux` with a version; in Git Bash on Windows, `MINGW64_NT` with a version. (2) On a Mac or Windows laptop, something like `Docker Desktop · kernel 7.0.14-linuxkit · 24 CPUs`: a Linux kernel, not your laptop's, and often fewer CPUs than step 1, because the VM gets only what Docker Desktop's settings give it. On a Linux machine with Docker Engine, the kernel is the same one `uname -sr` showed. (3) One operating system on the hardware is bare metal; its own kernel, a hypervisor, Windows on a Linux host and the hidden Linux on a Mac are VM; a shared kernel, isolation from kernel features and starting like a normal program are container.

## 4 · At work

Find out how your service runs today. Asking and reading change nothing.

- Read the deployment notes or the infrastructure repository, or ask whoever deploys the service: does it run on physical servers, on VMs, in containers on VMs, or on a managed platform that runs containers for you?
- If it runs in containers, find out on what: one VM with Docker, a cluster, a cloud service.
- On your laptop, open Docker Desktop's settings, then the Resources area, and note how much CPU and memory its VM may use. Do not change it yet.

Questions to bring to the team:

- Where does the service run in production, and who manages that layer?
- Do test and production run the same way, or does one use VMs and the other containers?

## 5 · Check yourself

1. What does a hypervisor do? **It splits one physical machine into several virtual machines, each with its own share of CPU, memory and disk.**
2. Why does a container start faster than a VM? **Nothing has to boot: a container is a group of processes on a kernel that is already running.**
3. Why are the walls between containers thinner than those between VMs? **All containers on a host share its kernel, so a kernel problem can reach all of them.**
4. How does a Mac run Linux containers? **Docker Desktop runs a small Linux VM and starts the containers inside it.**
5. When is a VM still the better choice? **When you need another operating system or kernel, or strong walls between parties who do not trust each other.**

## 6 · Container note

In section 0 of your service container record, write where your service runs today: bare metal, VMs, containers on VMs, or a managed platform, and who manages that layer. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "What is a container?", in the Get started section of docs.docker.com, and the Docker Desktop pages on how it runs on Mac and Windows.
- Linux kernel documentation: namespaces(7) and cgroups(7) manual pages.
- roadmap.sh, "Docker": topic names "Bare Metal vs VMs vs Containers" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Three ways to house people. A detached house: one household, the whole plot. A building of flats: each household has its own front door, its own kitchen, its own boiler. A shared flat: everyone has a room that locks, but there is one kitchen and one boiler for all. Computers give you the same three choices.

Bare metal is the detached house. One operating system sits straight on the hardware, and every application runs on it. Nothing is lost to extra layers. But every application shares one set of installed software, and moving to another machine means setting everything up again.

A virtual machine is the flat with its own kitchen. A program called a hypervisor splits one physical machine into several pretend ones. Each gets its own share of CPU, memory and disk, and each boots a complete operating system, with its own kernel. The walls are strong, and you can even run Windows on a Linux server. The price: every VM carries a whole operating system, and boots like a computer.

A container is the room in the shared flat. There is no second kernel. A container is a group of ordinary processes on the host, and the host's kernel limits what they can see and how much they can use. Nothing has to boot, so a container starts like a program, and its image holds only the application and its files. The price: everyone shares the kernel, so the walls are thinner.

These three stack. Cloud servers are usually virtual machines, and most containers run inside them. Your laptop does the same. A Mac has no Linux kernel, so Docker Desktop starts a small Linux virtual machine and runs every container in there. Ask Docker which kernel it uses, and it names a Linux kernel, not your Mac's. On a Linux server there is no extra VM: containers run on the server's own kernel.

So which one should you use? Containers are the usual way to package and run a service today. Virtual machines still win when you need another operating system or strong walls. Bare metal is for work that needs every bit of the hardware.

Your turn: compare your computer's kernel with Docker's, once Docker is installed in Lesson 0.4. Then find out where your own service runs today.

</details>
