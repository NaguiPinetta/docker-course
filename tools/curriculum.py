#!/usr/bin/env python3
"""The course outline in one place. Writes course/SUMMARY.md and docs/outline.md.

Run from the repo root:  python3 tools/curriculum.py
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

PARTS = [
    ("Part 1 · Containers and your machine", [0, 1, 2]),
    ("Part 2 · Running containers", [3, 4, 5]),
    ("Part 3 · Building images", [6, 7, 8]),
    ("Part 4 · Connecting services", [9, 10, 11]),
    ("Part 5 · Shipping", [12, 13, 14, 15]),
]

# (module, title, lessons, kit tool title, kit file stem, what it lands as in the work repo)
MODULES = [
    (0, "Orientation and setup", [
        "What containers are and why we need them",
        "Bare metal, virtual machines and containers",
        "Docker and the OCI standards",
        "Installing Docker Desktop",
        "Docker Engine on a Linux server",
        "Meet the case: your service and notes-api",
    ], "Workstation setup checklist", "setup-checklist", "record section 0"),
    (1, "Linux and app basics for containers", [
        "Shell commands you will use daily",
        "Shell scripts for entrypoints",
        "Package managers: apt, apk and dnf",
        "Users, groups and file permissions",
        "Programming languages and their runtimes",
        "What a service needs to run",
    ], "Service profile", "service-profile", "record section 1"),
    (2, "Under the hood", [
        "Images and containers",
        "Namespaces: what a container can see",
        "Control groups: what a container can use",
        "Union filesystems and layers",
        "What happens on docker run",
    ], "Container-or-host debug card", "debug-card", "record section 2"),
    (3, "Running containers", [
        "docker run: the core flags",
        "Ports, environment variables and names",
        "Foreground, detached and interactive",
        "Logs, exec and attach",
        "Lifecycle and restart policies",
        "Resource limits",
    ], "Run recipe for your service", "run-recipe", "docs/run.md"),
    (4, "Using third-party images", [
        "Finding images you can trust",
        "Tags and digests",
        "Running databases",
        "Command-line tools in a container",
        "Reading an image before you run it",
    ], "Third-party image vetting checklist", "image-vetting", "record section 4"),
    (5, "Data persistence", [
        "The container filesystem is ephemeral",
        "Volumes",
        "Bind mounts",
        "tmpfs mounts",
        "Backing up and restoring a volume",
    ], "Data plan", "data-plan", "record section 5"),
    (6, "Building images", [
        "Your first Dockerfile",
        "The Dockerfile instructions",
        "Build context and .dockerignore",
        "Efficient layer caching",
        "Multi-stage builds",
        "ENTRYPOINT, CMD and signals",
        "Health checks",
    ], "Dockerfile standard and template", "dockerfile-standard", "Dockerfile and .dockerignore"),
    (7, "Image size and security", [
        "Choosing a small, maintained base image",
        "Running as a non-root user",
        "Keeping secrets out of images",
        "Pinning base images and dependencies",
        "Scanning images and reading the report",
        "SBOMs and provenance",
    ], "Image checklist", "image-checklist", "record section 7"),
    (8, "Docker CLI and housekeeping", [
        "Working with images",
        "Working with containers",
        "Working with volumes",
        "Working with networks",
        "inspect, --format and cleaning up safely",
    ], "CLI card and cleanup routine", "cli-card", "record section 8"),
    (9, "Networking", [
        "Bridge networks and publishing ports",
        "User-defined networks and DNS by name",
        "Host and none networks",
        "Reaching the host and other services",
        "Debugging a connection",
    ], "Network map", "network-map", "record section 9"),
    (10, "Docker Compose", [
        "The Compose file",
        "Services, ports and env files",
        "Volumes and networks in Compose",
        "Start order with health checks",
        "Profiles and override files",
        "docker compose, day to day",
    ], "Compose file for local development", "compose-standard", "compose.yaml"),
    (11, "Developer experience", [
        "Hot reloading with Compose watch",
        "Debuggers in a container",
        "Running tests in containers",
        "Dev containers",
        "When not to containerise the dev loop",
    ], "Dev override and dev container", "dev-setup", "compose.override.yaml and .devcontainer/"),
    (12, "Container registries", [
        "Docker Hub",
        "Other registries",
        "Image tagging best practices",
        "Multi-platform images with buildx",
        "Pulling by digest in production",
    ], "Tagging policy", "tagging-policy", "record section 12"),
    (13, "Container security at runtime", [
        "Least privilege: capabilities and no-new-privileges",
        "Read-only root filesystem",
        "Rootless mode and user namespaces",
        "Secrets at runtime",
        "Keeping images patched",
    ], "Runtime hardening baseline", "runtime-baseline", "compose.yaml security keys"),
    (14, "Continuous integration", [
        "Building images in CI",
        "Build cache in CI",
        "Scanning as a gate",
        "Tags from Git",
        "Pushing to a registry safely",
    ], "CI build-and-push workflow", "ci-image-workflow", ".github/workflows/image.yml"),
    (15, "Deploying containers", [
        "What deploying a container means",
        "Platform as a service options",
        "Kubernetes: the basic idea",
        "Docker Swarm and Nomad",
        "Choosing for your service",
    ], "Deploy decision record", "deploy-decision", "record section 15"),
]


def slug(s):
    s = s.lower().replace("'", "").replace(".dockerignore", "dockerignore")
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def mod_dir(n, title):
    return f"modules/m{n:02d}-{slug(title)}"


def lesson_path(n, i, title):
    return f"{mod_dir(n, MODULES[n][1])}/{n}-{i}-{slug(title)}.md"


def main():
    out = ["# Table of contents", "", "* [Docker](README.md)", ""]
    for part, mods in PARTS:
        out += [f"## {part}", ""]
        for n in mods:
            _, title, lessons, *_ = MODULES[n]
            out.append(f"* [Module {n} · {title}]({mod_dir(n, title)}/README.md)")
            for i, l in enumerate(lessons, 1):
                out.append(f"  * [Lesson {n}.{i} · {l}]({lesson_path(n, i, l)})")
        out.append("")
    out += ["## Capstone", "", "* [Capstone · Ship your service](capstone/README.md)", "",
            "## Work kit", "", "* [How the kit works](kit/README.md)", "* [Service container record](kit/container-record.md)"]
    for n, title, lessons, tool, stem, lands in MODULES:
        out.append(f"* [{tool}](kit/{stem}.md)")
    (ROOT / "course/SUMMARY.md").write_text("\n".join(out) + "\n")

    o = ["# Outline (generated by tools/curriculum.py; do not edit by hand)", "",
         "| Module | Lessons | Kit tool | Lands in your service repo as |", "|---|---|---|---|"]
    for n, title, lessons, tool, stem, lands in MODULES:
        o.append(f"| M{n} {title} | {len(lessons)} | [{tool}](../course/kit/{stem}.md) | {lands} |")
    o += ["", f"Total: {sum(len(m[2]) for m in MODULES)} lessons.", ""]
    for n, title, lessons, *_ in MODULES:
        o += [f"## Module {n} · {title}", f"Folder: `course/{mod_dir(n, title)}/`", ""]
        o += [f"- {n}.{i} {l} · `{lesson_path(n, i, l).split('/')[-1]}`" for i, l in enumerate(lessons, 1)]
        o.append("")
    (ROOT / "docs/outline.md").write_text("\n".join(o))
    print(f"{len(MODULES)} modules, {sum(len(m[2]) for m in MODULES)} lessons")


if __name__ == "__main__":
    main()
