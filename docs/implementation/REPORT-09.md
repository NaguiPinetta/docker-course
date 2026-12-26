# REPORT-09: Placeholders instead of local machine paths

- 5 tracked files edited: local paths and private folder names replaced with {workspace}, {voice-tool},
  {ops-notes}, {course-hub} or {private-source}. Video kit scripts now read VOICE_PY / VOICE_TOOL_DIR from the
  environment instead of a fixed folder (they are only used in the later video phase).
- .github/publish-guard.sh synced: it now blocks local machine paths, and reads private terms from a file next to
  the guard (none in CI).
- Checks: no local path or private folder name left in the tracked files; guard tree ok; edited Python and shell
  scripts compile. Older commits still contain the old text; this commit fixes the current files only.
