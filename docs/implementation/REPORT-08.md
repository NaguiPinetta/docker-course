# REPORT-08 · Final video scripts, one image name, publishing tests

**Status:** done, committed locally on `main`. Not pushed. The course is complete: 16 modules, 87 lessons, each with a
final, reviewed video script. No videos were made.

## Video scripts (TASK-08)
- Modules 0–11: two independent Opus reviewers read all 67 lessons and corrected 66 scripts (0.5 was already final).
  Modules 12–15 were finished in TASK-07.
- Most common fault: commands, paths and file names read out character by character. Also corrected: scripts that no
  longer matched their lesson (6.7 said four failed checks, it is three; 0.6 said every build works offline).
- Mechanical check over all 87: 350 to 550 words each; no code, links, lists or image names. Claude read 4.2, 8.4 and
  9.4 in full and corrected 8.4.

## Lesson mistakes found on the way, all fixed
- 8.4: a stopped container does not block `docker network rm`. Tested: the network goes, and the container then fails to
  start (`network ... not found`). Lesson, key, question and script corrected.
- 8.2: the preview now lists created containers too, as the prune removes them. Tested.
- 5.3: a bind mount source may be relative (`./data`). Tested with `-v` and `--mount`.
- 4.2: `19-trixie` follows 19.x releases; `19.0-trixie` names one release.
- 5.5 sent readers to 4.3 for database dumps, which 4.3 does not show; it now names `pg_dump`.
- 0.6 ("every build works offline"), 1.3 (10 MB to download, 21 MB on disk), 3.4 (four options, not three), and wording
  in 6.3, 9.3, 10.3, 10.4 and 11.4.

## One image name for the whole course
The plain name `notes-api:<tag>` clashed with the production course (REPORT-07). It is now `dockercourse/notes-api:<tag>`
everywhere: 384 mentions in 79 files, with checks, cards and expected output. Images named `dk-mNN-…` already carried a
course prefix and stay. Rule from now on: the course builds images only under `dockercourse/` or `dk-mNN-`.

## Two problems the last test runs exposed
- 10.3 failed now and then ("connection refused"): it contacted PostgreSQL before it was ready. An earlier writer had
  seen this failure without looking into it. The lesson and its test now wait with `pg_isready`; five passes in a row.
- The Pages workflow would have run the Docker tests on GitHub's runner, which has Docker but not the course's images.
  `SKIP_DOCKER=1` now leaves them out there (343 app tests run, 171 are skipped). They must pass on the author's machine
  before each commit.

## Evidence (Docker 29.8.2 Desktop, macOS arm64, Node 22)
On a clean export of the tree to be committed (this report was added afterwards):
- `npm ci`, then `SKIP_DOCKER=1 npm test`: 343 pass, 0 fail, 171 skipped; `npm run build`: done.
- `npm test` with Docker: 514 pass, 0 fail, 0 skipped.
Publish guard and gitleaks: ok. No containers, volumes or networks of the course left.

## Known limits
- The Pages workflow itself has not run on GitHub; its steps ran here on macOS, not on Ubuntu.
- `MEDIA_URL` in that workflow points at a `videos-v1` release that does not exist until the videos are made.
- The course clones from `NaguiPinetta/docker-course`: Lesson 0.6 works for learners only once the repository is public.
- Limits of Modules 0–15 as listed in REPORT-02 to REPORT-07.

## Left on this Mac
Images labelled `course=docker` from lessons and tests, and the public images listed in earlier reports. Older plain
`notes-api:*` images of this course (such as `persist`, `caching`) were left alone, as the master session asked.

## Next
The master session runs the full safety check and publishes. Videos later, with the owner.
