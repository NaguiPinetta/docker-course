# REPORT-10: Safer build steps

Done on 23 Dec 2026, as planned in TASK-10.

- Every action is pinned to a full commit ID, looked up on GitHub the same day.
- The gitleaks download is checked against the SHA-256 that GitHub lists for the 8.30.1 release.
- Only the deploy job can publish the site. The build job can only read the repo.
- upload-pages-artifact is now v4.0.0, which pins the action it calls. It leaves out hidden files; the site has none.

Checks on the Mac: 343 tests passed, 171 skipped, 0 failed; the workflow files parse. The skipped tests need Docker
and do not touch the changed files.
Not checked: the Pages workflow has not run on GitHub, because this repo is private and has no Pages site.
