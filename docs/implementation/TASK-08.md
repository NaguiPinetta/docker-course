# TASK-08 · Final video scripts for Modules 0 to 11

**Why:** the owner (22 Dec, relayed by the master session): "take each session to the point of being ready for videos."
No videos, narration or rendering now. Lessons were corrected after their scripts were written, and TASK-06 gave
Modules 9 to 11 a wrong length.
**Mode:** two independent Opus reviewers who did not write the scripts correct them directly, Modules 0–5 and 6–11;
Claude checks a sample. Modules 12 to 15 were done in TASK-07.

## A script is final when
- it has 350 to 550 words, counted on the script text;
- everything it says agrees with the final lesson, its measured numbers and its key points;
- it makes sense when only heard: no commands, paths, tags, IDs or code read out character by character, no lists,
  tables, links or "as you see above", and the numbers read naturally;
- it does not present something untested as tried, and names no private person, machine or path;
- it opens with the lesson's everyday picture and ends with what the learner does next, as in Lesson 6.4;
- someone other than its writer has checked it.

## Rules
- Reviewers edit only the text inside `<summary>Video script</summary>` blocks. Mistakes in the lesson itself are
  reported, not changed; Claude decides.
- No Docker use needed, no commits by reviewers.

## Done when
- 87 scripts pass the length and wording check; `npm test` and the build pass; a clean export of the commit passes the
  same checks; publish guard ok; commit; REPORT-08; the master session is told the course is complete.
