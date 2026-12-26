# Lesson 1.5 · Programming languages and their runtimes

**Covers:** what a language runtime is; the three families (interpreted, virtual machine, compiled to a binary) and what each needs inside an image; the standard library and third-party libraries; system libraries under the runtime; why the runtime version and the CPU type matter. **Does not cover:** installing system packages (Lesson [1.3](1-3-package-managers-apt-apk-and-dnf.md)), separate build and run stages (Lesson [6.5](../m06-building-images/6-5-multi-stage-builds.md)), choosing a base image (Lesson [7.1](../m07-image-size-and-security/7-1-choosing-a-small-maintained-base-image.md)), pinning dependencies (Lesson [7.4](../m07-image-size-and-security/7-4-pinning-base-images-and-dependencies.md)), or images for several CPU types (Lesson [12.4](../m12-container-registries/12-4-multi-platform-images-with-buildx.md)).

## 1 · The idea

Think of sheet music. The page alone makes no sound: you need a musician who can read it, and an instrument. A recording is different: press play and it sounds the same anywhere, with no musician at all.

Code is like that. Some code is a page that needs a reader on the machine where it runs; some is turned into a ready recording before it ships. A **runtime** is the reader: the program that runs your code, plus the **standard library**, the ready-made modules the language comes with (files, networking, dates, JSON). An image for your service must hold whatever its code needs to run, and nothing it does not.

**Languages fall into a few families**, and each puts different things in the image:

| Family | Examples | What the image must hold |
|---|---|---|
| Interpreted | Python, Ruby, PHP, Node.js (JavaScript) | the interpreter, its standard library, your source files and the third-party libraries they use |
| Virtual machine | Java, Kotlin, Scala (the JVM); C# (.NET) | the virtual machine and its libraries, plus your compiled package, such as a `.jar` file |
| Compiled to a binary | Go, Rust, C, C++ | one compiled program, and sometimes the system C library it was linked against |

The lines blur at the edges: .NET and Java can also produce a self-contained program, and a Go binary built with `CGO_ENABLED=0` needs no C library at all. But the table explains most images you will meet. A Python image holds a full Python install; a Go image can be little more than one file.

**Third-party libraries come from the language's own package manager**: `pip` for Python, `npm` for Node.js, Maven or Gradle for Java, Go modules, Cargo for Rust. These are not the system packages of Lesson 1.3; they live inside the runtime's folders or next to your code. The list a project needs sits in a file such as `requirements.txt`, `package.json` or `pom.xml`, ideally with a **lock file** that pins exact versions. In the image they are installed at build time, never at start.

**Under the runtime there are system libraries.** A runtime is itself a compiled program, and parts of it call C libraries of the operating system. Python's `sqlite3` module, for example, uses the SQLite library from the Debian base. Some third-party libraries ship compiled code too, which is why a library that installs fine on Debian may need a different build on Alpine, whose C library is different.

**The version is part of the contract.** Code written for one runtime version may not run on another. The image tag pins it: `python:3.15-slim-trixie` names the Python version and the Debian release under it. "It works on my laptop" often means "my laptop has a different runtime version than the server"; an image ends that argument by carrying the version with the code.

**So does the CPU.** A runtime or a binary is compiled for one kind of processor: `arm64` (Apple silicon, many cloud servers) or `amd64` (most Intel and AMD machines). Docker picks the matching variant of an image when it pulls. Code in an interpreted language usually does not care, but the interpreter and any compiled libraries do.

**The practice service is the simplest case.** notes-api uses only Python's standard library, so its image needs the Python runtime, the code and nothing else. Your service will usually need more, and the next lesson writes it all down.

## 2 · Why it matters

- **The language decides the shape of the image.** Knowing the family tells you what must be inside, and what can be left out.
- **Mismatched versions cause quiet bugs.** Pinning the runtime in the image tag makes every laptop, CI run and server use the same one.
- **Hidden system libraries break builds.** A compiled library that needs something the base image lacks is a common first failure on a slimmer base.

## 3 · Try it

About fifteen minutes. You look inside the Python runtime the practice service uses and list what the code asks of it.

1. Get a fresh copy of the practice service:

```bash
bash ~/docker-course/practice/m01-runtime.sh
cd ~/docker-practice/runtime
```

2. Ask the image which runtime it holds, and save the answer:

```bash
docker run --rm --label course=docker python:3.15-slim-trixie python --version > python-version.txt
cat python-version.txt
```

3. Look at what the runtime brings:

```bash
docker run --rm --label course=docker python:3.15-slim-trixie which python
docker run --rm --label course=docker python:3.15-slim-trixie du -sh /usr/local/lib/python3.15
docker run --rm --label course=docker python:3.15-slim-trixie pip list
```

4. List every module the service's code imports, each once, and save it:

```bash
grep -h -E "^(import|from)" app/server.py tools/build_index.py | sort -u > imports.txt
cat imports.txt
```

5. Find a system library under the runtime:

```bash
docker run --rm --label course=docker python:3.15-slim-trixie python -c "import sqlite3; print(sqlite3.sqlite_version)"
docker run --rm --label course=docker python:3.15-slim-trixie sh -c 'ldd /usr/local/lib/python3.15/lib-dynload/_sqlite3*.so'
```

6. Check which CPU type the runtime was built for:

```bash
docker run --rm --label course=docker python:3.15-slim-trixie uname -m
docker image inspect --format '{{.Os}}/{{.Architecture}}' python:3.15-slim-trixie
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 1.5`. It compares `python-version.txt` with what the image reports and checks that `imports.txt` lists the modules the code uses, each once.

**What you should see:** (2) `Python 3.15.3` (or a later patch release, if your image is newer). (3) `/usr/local/bin/python`; about `34M` of standard library; and a `pip list` with a single package, `pip` itself. (4) Eleven lines, among them `from http.server import …`, `import hashlib`, `import json` and `import sqlite3`: all standard library, nothing to install. (5) A SQLite version starting with `3.`; then the list of libraries `_sqlite3` loads, including `libsqlite3.so.0 => /lib/aarch64-linux-gnu/libsqlite3.so.0`, a file that belongs to Debian, not to Python. (6) `aarch64` and `linux/arm64` on Apple silicon; `x86_64` and `linux/amd64` on an Intel or AMD machine, where the path in step 5 says `x86_64-linux-gnu`.

## 4 · At work

Find out what your service's language needs. Reading changes nothing.

- Which language and which runtime version? Look for `.python-version`, `pyproject.toml`, `.nvmrc`, the `engines` field in `package.json`, `go.mod`, `pom.xml`, or the `FROM` line of an existing Dockerfile.
- Where are the third-party libraries listed, and is there a lock file? `requirements.txt` without exact versions, or `package.json` without `package-lock.json`, means each build may get different versions.
- Do any libraries ship compiled code that needs system libraries? Database drivers, image processing and cryptography libraries often do.

Questions to bring to the team:

- Which runtime version do we run in production today, and is it the same on every laptop?
- Do we build for one CPU type or two, now that many laptops and servers are `arm64`?

## 5 · Check yourself

1. What does a runtime include besides the interpreter? **The standard library: the modules the language ships with.**
2. What must an image hold to run a Java service? **A Java virtual machine and its libraries, plus the compiled package such as a `.jar`.**
3. Why can a Go service's image be almost empty? **Go compiles to one binary; built without C, it needs no runtime or system library.**
4. Where do `pip` or `npm` packages come from, and when are they installed in an image? **From the language's own package manager, at build time, never at start.**
5. Why does `python:3.15-slim-trixie` name two versions? **The Python runtime and the Debian release under it, which supplies the system libraries.**

## 6 · Container note

In section 1 of your service container record, write your service's language, its runtime version, where the third-party library list lives, and whether there is a lock file. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Python documentation: "The Python Standard Library" and the `sqlite3` module.
- Docker Official Images: the `python`, `node`, `eclipse-temurin` and `golang` image pages on Docker Hub, for the variants they offer.
- Go documentation: `cgo`, on when a Go program needs the C library.
- Linux manual page `ldd(1)`.
- roadmap.sh, "Docker": topic name "Programming Languages" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

A page of sheet music makes no sound. You need a musician who can read it. A recording is different: press play, and it sounds the same anywhere, no musician needed.

Code is like that. Some code needs a reader on the machine where it runs. That reader is the runtime: the program that runs your code, plus the standard library that comes with the language. Other code is turned into a ready recording, one compiled program, before it ships.

So the language decides what goes in the image. Python, Ruby, PHP and Node need the interpreter, its library, your files and your third-party packages. Java and C sharp usually need a virtual machine plus your compiled package. Go and Rust produce one binary, and the image can be little more than that one file.

Let's look inside the Python image the practice service uses. We ask it for its exact version and save the answer to a file. The standard library alone is about thirty-four megabytes. And the list of installed packages shows just one: pip, Python's own package manager.

What does the practice service ask for? We pull every import line out of the code, sort them and drop the repeats. Eleven lines: a web server, JSON, a database module and a few more. All of it is standard library. That's why this image needs nothing but Python and the code.

But look one level down. Python's database module loads a system library, SQLite, and that file belongs to Debian, not to Python. The runtime stands on system libraries. That is why a library that installs fine on Debian may need a different build on Alpine.

Two more things travel with a runtime. The first is its version. Code for one version may break on another, so the image tag pins it: the Python version, and the Debian release under it. The second is the type of processor. Apple silicon needs one variant of the image, an Intel machine needs another, and Docker picks the right one when it downloads.

Third-party libraries come from the language's own package manager. Keep their list in a file, with a lock file that pins exact versions, and install them when the image is built, never when the container starts.

Your turn: find your service's language, its runtime version, and where its library list lives.

</details>
