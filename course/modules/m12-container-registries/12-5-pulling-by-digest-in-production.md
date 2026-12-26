# Lesson 12.5 · Pulling by digest in production

**Covers:** why a production file should name the exact image and not only a tag; reading the digest of a pushed image from the registry; writing the reference as `host/repository:tag@digest`; what a digest does and does not promise; showing that a moved tag changes what a tag-based deployment gets while the digest stays; how a team records and changes the digest; cleaning up the module's containers, volume and image names. **Does not cover:** what tags and digests are (Lesson [4.2](../m04-using-third-party-images/4-2-tags-and-digests.md)), pinning the base image of a Dockerfile (Lesson [7.4](../m07-image-size-and-security/7-4-pinning-base-images-and-dependencies.md)), the tag policy itself (Lesson [12.3](12-3-image-tagging-best-practices.md)), keeping pinned images patched (Lesson [13.5](../m13-container-security-at-runtime/13-5-keeping-images-patched.md)), or capturing the digest in a pipeline (Lesson [14.5](../m14-continuous-integration/14-5-pushing-to-a-registry-safely.md)).

## 1 · The idea

Think of two ways to ask a courier for a parcel. "The parcel at the counter marked FRAGILE" gets you whatever is on that shelf when the courier arrives; someone may have swapped it an hour ago. "Parcel number 7731-A, sealed, weight 2.4 kg" gets you exactly one parcel or nothing at all. A tag is the first kind of request. A **digest** is the second: a fingerprint computed from the image's content (Lesson 4.2), `sha256:` and 64 hexadecimal characters.

Read the digest from the registry. When you push, the last line of the output already shows it (`0.1.0: digest: sha256:… size: 856`). You can ask for it again at any time without downloading anything: `docker buildx imagetools inspect --format '{{json .Manifest.Digest}}' 127.0.0.1:4530/notes/api:0.1.0`. For an image with several platforms (Lesson 12.4) this is the digest of the index, so the same digest works on every processor.

The production file carries the digest. In a Compose file the image line becomes one word with three parts: `image: 127.0.0.1:4530/notes/api:0.1.0@sha256:3a1a…`. Docker uses the digest and ignores the tag; the tag stays for people to read. If the registry no longer has that digest, the pull fails loudly with "manifest unknown". That is the point: you get exactly that image or an error, never a different image.

What a digest promises, and what it does not. It promises that the bytes are the ones you tested. It does not promise that they are good: a pinned image with a flaw keeps the flaw, and it never gets the base image's security fixes by itself (Lessons 7.4 and 13.5). It does not say who built it either; a signature would (Lesson 7.6).

Who records it, and where. Take the digest once, at release time, from the push. Write it in the release notes or the deploy record, and in the production file, changed by a pull request so a second person sees it. Test and staging run the same digest that production will run: you promote an image by copying its digest forward, not by rebuilding. To roll back, put the previous digest back. Keep the tag on the image in the registry, too: some registries delete images with no tag after a time (ask about your registry's retention rules), and an image that only exists by digest may be one of them.

Some lines in a production file are safe, and some only look it. `latest`, no tag at all, a moving tag such as `0.1` and even a release tag such as `0.1.1` can all end up pointing to another image, because anyone with push rights can move a tag unless the registry forbids it (Lesson 12.3). Only a digest cannot move.

One more fact from the Try it: `docker ps` shows only the tag of a container's image. To see the digest a container was started from, ask `docker inspect --format '{{.Config.Image}}'`.

## 2 · Why it matters

- **Exactly what you tested.** The image in production is the one that passed your checks, not "whatever the tag is today".
- **A swapped tag cannot reach production.** A mistaken push, or an attacker who gets push rights, changes a tag but not a digest.
- **Rollback is exact.** The previous digest is a precise address, not a hope that the old tag was left alone.
- **It has a price.** Somebody has to move the digest forward on purpose, and that is also how fixes arrive.

## 3 · Try it

About twenty minutes, in `~/docker-practice/registry` with the registry running and `0.1.0` pushed (Lessons 12.2 and 12.3). Port 4534 on 127.0.0.1 is used for a small Compose project. The last step removes everything this module started.

1. Read the digest of `0.1.0` from the registry and save it:

```bash
cd ~/docker-practice/registry
digest() { docker buildx imagetools inspect --format '{{json .Manifest.Digest}}' "$1" | tr -d '"'; echo; }
digest 127.0.0.1:4530/notes/api:0.1.0 | tee out/5-digest.txt
```

2. Write the production file with the host, the tag and the digest, and let Compose show what it understood:

```bash
cat > compose.prod.yaml <<YAML
name: dk-m12-prod
services:
  api:
    image: 127.0.0.1:4530/notes/api:0.1.0@$(cat out/5-digest.txt)
    ports:
      - "127.0.0.1:4534:8080"
    labels:
      course: docker
networks:
  default:
    labels:
      course: docker
YAML
docker compose -f compose.prod.yaml config | tee out/5-config.txt
```

3. Start it, ask it for `/health`, and read the image reference the container was started from:

```bash
docker compose -f compose.prod.yaml up -d
sleep 2
curl -s http://127.0.0.1:4534/health
docker inspect --format '{{.Config.Image}}' dk-m12-prod-api-1 | tee out/5-running.txt
```

4. Move a tag. Push `stable` pointing at `0.1.0`, save its digest, change the code, build `0.1.2`, push `stable` again, and save its digest again:

```bash
docker tag dk-m12-notes-api:0.1.0 127.0.0.1:4530/notes/api:stable
docker push -q 127.0.0.1:4530/notes/api:stable
digest 127.0.0.1:4530/notes/api:stable | tee out/5-stable-1.txt
echo "# a different build" >> app/server.py
docker build --label course=docker -t dk-m12-notes-api:0.1.2 .
docker tag dk-m12-notes-api:0.1.2 127.0.0.1:4530/notes/api:stable
docker push -q 127.0.0.1:4530/notes/api:stable
digest 127.0.0.1:4530/notes/api:stable | tee out/5-stable-2.txt
```

5. Apply the file again and see what the container runs now:

```bash
docker compose -f compose.prod.yaml up -d
docker inspect --format '{{.Config.Image}}' dk-m12-prod-api-1 | tee out/5-running-after.txt
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 12.5`. It reads `compose.prod.yaml` and the files you saved in `out/`; it does not touch the container.

**What you should see:** (1) One line, `sha256:` and 64 characters; yours differs; it matches the push of Lesson 12.2. (2) `docker compose config` prints the file in full; the image line ends in `@sha256:…` and the port shows `host_ip: 127.0.0.1` and `published: "4534"`. (3) `{"status": "ok"}` and then the full reference with host, tag and digest. (4) Two different digests: the tag `stable` moved from the `0.1.0` image to the `0.1.2` image. (5) The compose command says the container is `Running`, not recreated, and the reference is the same as in Step 3. A deployment that followed `stable` would start the other image; yours stays put.

**Clean up the module.** Run these when you are done with Module 12. Nothing here is a prune: each command names what it removes.

```bash
docker compose -f compose.prod.yaml down
docker rm -f dk-m12-registry
docker volume rm dk-m12-registry-data
docker image ls --format '{{.Repository}}:{{.Tag}}' | grep '^127.0.0.1:4530/' | xargs docker image rm
docker image ls --digests --format '{{.Repository}}@{{.Digest}} {{.Tag}}' | grep '^127.0.0.1:4530/.* <none>$' | cut -d' ' -f1 | xargs docker image rm
docker image rm dk-m12-notes-api:0.1.0 dk-m12-notes-api:0.1.1 dk-m12-notes-api:0.1.2 acme/notes-api:0.1.0
```

## 4 · At work

Find out what your production environment really runs. These steps only read.

- On a server (ask the people who run it): `docker inspect --format '{{.Config.Image}}' <container>`. Is there an `@sha256:` in it, or only a tag?
- Compare the deployment file in Git with what runs. Do they name the same image?
- Find where a release's digest would be recorded today: release notes, a deploy record, nowhere.

Changing a deployment file is a change to shared state: agree with your team first.

Questions to bring to the team:

- If someone pushed a different image under the tag that production uses, how long would it take us to notice?
- Who moves the digest forward when the base image gets a security fix, and how often?

## 5 · Check yourself

1. What is the difference between `repo:0.1.1` and `repo@sha256:…`? **The tag is a name that can be moved; the digest is a fingerprint of the content and always means one image.**
2. Which of `latest`, `0.1`, `0.1.1` and a digest can end up as another image? **The first three, because a tag can be moved; the digest cannot.**
3. What happens if a pinned digest is no longer in the registry? **The pull fails with "manifest unknown"; you never get a different image.**
4. Which command shows the digest a container was started from? **`docker inspect --format '{{.Config.Image}}'` on the container; `docker ps` shows only the tag.**
5. What does pinning a digest not give you? **Security fixes (it is a frozen image), and proof of who built it.**

## 6 · Container note

In section 12 of your service container record, write whether production names the image by digest, where the current digest is recorded, and who moves it forward. Mark it decided, guess (?) or open. Then check the [tagging policy](../../kit/tagging-policy.md) against what you have written in this module.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Image digests" and the `docker image pull` reference (pull by digest); Compose file reference, `image`.
- Open Container Initiative: Image Format Specification, "Image Index" and "Descriptor".
- Distribution (`registry`) project documentation: the manifest API and `Docker-Content-Digest`.
- roadmap.sh, "Docker": topic name "Pulling by digest in production" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

There are two ways to ask a courier for a parcel. The first: bring me the parcel at the counter marked fragile. You get whatever is on that shelf today, and somebody may have swapped it an hour ago. The second: bring me the parcel with this exact sealed number. You get exactly that parcel, or nothing at all.

A tag is the first kind of request. A digest is the second: a fingerprint computed from the image's content, the word sha two fifty-six followed by a long string of letters and digits.

Where do you get it? The push prints it on its last line. Or you ask the registry later, without downloading anything, using the inspect command of buildx with a format option. For an image with several platforms it is the digest of the index, so the same digest works on every processor.

Now the production file. The image line is one word with three parts: the registry host and repository, then the tag, then an at sign and the digest. Docker uses the digest and ignores the tag. The tag stays for people to read. And if the registry no longer has that digest, the pull fails and says manifest unknown. You never get a different image.

We start it. The list of running containers shows only the tag, so we ask the inspect command for the image the container was started from. There is the digest.

Now the demonstration. We push a tag called stable, then push it again with another build. Two different digests for one tag. A deployment that followed stable would start the new image next time. Our container? We apply the file again. It is still running the first digest.

What a digest does not give you: security fixes. A pinned image is a frozen image, and somebody has to move it forward on purpose, in a pull request, with the new digest written in the deploy record. Test and staging run the same digest that production will run: you promote an image by copying its digest forward, not by rebuilding. A rollback is putting the previous digest back. And keep a tag on the image in the registry too, because some registries delete images that have no tag after a while. A digest also does not tell you who built the image. A signature would.

At the end of the lesson we clean up the whole module. The lesson names each container, volume and image name it removes, and it never uses a prune.

Your turn: on a server, ask a running container which image reference it was started from. Is there an at sign in it, or only a tag?

</details>
