# REPORT-04 · Template changes 1–3

**Status:** done, committed locally on `main`. Not pushed.

## What changed
A Sonnet subagent applied the three template changes from `{course-hub}/template-changes/`
(owner, relayed by the master session); Claude (Opus) reviewed and checked them in the browser.
- **03 Part strip:** patch applied as is (`.strip span{flex:none}`; the strip wraps at 900px and up).
- **01 Back to module:** the `Deck.svelte` and `learn/[...slug]/+page.server.js` hunks applied as is, with the
  `<span class="bt">` ellipsis fix; the home page `+page.svelte` hunks were made by hand with the same content
  (`tick` import, open and scroll on `#mN` at load and on `hashchange`, `id="m{n}"` on module buttons,
  `scroll-margin-top`).
- **02 Header title:** made by hand in `+layout.svelte`, because this app prints `{config.title}` where the
  reference has a fixed title: `<span class="lt">` with ellipsis, `.logo{min-width:0}`, `.logo svg{flex:none}`,
  `.seg{flex:none}`.
Files: `app/src/routes/+layout.svelte`, `app/src/routes/+page.svelte`,
`app/src/routes/learn/[...slug]/+page.server.js`, `app/src/lib/components/Deck.svelte`. No content changes.

## Evidence
- `cd app && npm test`: 199 pass, 0 fail. `npm run build`: done.
- Preview (`docker-course`, port 4333), checked by reading the page's layout values:
  - 375px: Lesson 3.6 shows "← Module 3 · Running containers" linking to `/#m3`; clicking it lands with
    Module 3 open at the top (`aria-expanded="true"`); the Part labels keep their full width (133–281px);
    no sideways page scroll.
  - 320px: the header title "Docker" fits; with a long test title put in its place, it ends at 190px,
    before the theme buttons at 206px, clipped with `text-overflow: ellipsis`; no sideways page scroll.
  - Desktop (1024px): Lesson 5.2's back link lands on `/#m5` with Module 5 open; the Part strip does not
    overflow; no sideways page scroll.
- Publish guard: ok.
