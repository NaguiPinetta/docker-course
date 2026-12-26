# TASK-04 · Template changes 1–3

**Mode:** a Sonnet subagent makes the change; Claude (Opus) reviews and checks in the browser.
**Source:** the owner, relayed by the master session: "the navigation changes you applied to system design course
need to be passed onto the other courses". Spec: "Template changes" at the end of
`{course-hub}/COURSE-BRIEF.md`; patches `{course-hub}/template-changes/01–03`.

## Scope
1. Back to module link ("← Module N · name" above the lesson title, label in `<span class="bt">` with ellipsis,
   linking to `{base}/#mN`; home module buttons get `id="mN"` and open on load and hash change).
2. Long course title in the header (`<span class="lt">` with ellipsis; `.logo{min-width:0}`, `.logo svg{flex:none}`,
   `.seg{flex:none}`).
3. Part labels on the home page (`.strip span{flex:none}`; at 900px and up the strip wraps).

Adapted to this app's file names; no course content changes.

## Done when
- `cd app && npm test` and `npm run build` pass.
- Browser: desktop and 375px, the back link shows and lands with the module open; 320px, the header title ends
  before the theme buttons with no sideways scroll; 375px and desktop, Part labels full width, no page scroll.
- Publish guard passes; separate commit; REPORT-04.
