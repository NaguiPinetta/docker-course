# TASK-09: Placeholders instead of local machine paths

The owner's rule (22 Dec): public repos never name folders on the owner's machine. Placeholders always.
Replace every local path and private folder name with a placeholder: {workspace}, {voice-tool}, {ops-notes},
{course-hub} or {private-source}. Scripts read such locations from the environment (VOICE_PY, VOICE_TOOL_DIR).
Sync .github/publish-guard.sh, which now blocks local machine paths. Script: {course-hub}/guard/placeholders.py.
