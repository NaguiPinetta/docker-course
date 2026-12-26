#!/usr/bin/env bash
# University publish guard (TASK-54). Blocks secrets, personal or business data, and risky file types
# from public course repos.
#   guard.sh range <rev-list args...>   check commits about to be pushed (pre-push)
#   guard.sh tree                        check the whole repo and its history (CI)
# Private terms: $PUBLISH_GUARD_TERMS (one regex per line, # comments). Local only; never committed.
set -uo pipefail
mode=${1:-tree}; shift || true
root=$(git rev-parse --show-toplevel) || exit 2
cd "$root"
fail=0
say() { printf 'publish-guard: %s\n' "$*" >&2; }

# 1 · files that never go public (a repo may allow a path in .publish-allow, one glob per line)
BLOCKED='\.(wav|mp3|m4a|aac|flac|ogg|aiff?|env|pem|key|p12|pfx|jks|keystore|sqlite3?|db|dump|bak)$|(^|/)\.env(\..*)?$|(^|/)id_(rsa|ed25519|ecdsa)'
allowed() { [ -f .publish-allow ] || return 1; while IFS= read -r g; do [ -z "$g" ] || [ "${g#\#}" != "$g" ] && continue; case "$1" in $g) return 0;; esac; done < .publish-allow; return 1; }
if [ "$mode" = range ]; then
  files=$(git log --format= --name-only --diff-filter=AMR "$@" | sort -u)
  content=$(git log -p --format= --unified=0 --no-ext-diff "$@" | grep '^+' | grep -v '^+++' | cut -c2-)
else
  files=$(git ls-files --cached --others --exclude-standard)      # tracked, staged and not-yet-added files
  content=$(git grep -I -h --untracked -e '' -- . 2>/dev/null)
  [ -z "$files" ] && { say "nothing to check: no tracked or new files"; exit 1; }
fi
while IFS= read -r f; do
  [ -z "$f" ] && continue
  if printf '%s\n' "$f" | grep -qiE "$BLOCKED" && ! allowed "$f"; then say "blocked file type: $f"; fail=1; fi
done <<< "$files"

# 2 · generic personal data: home-directory paths and real email addresses
hits=$(printf '%s\n' "$content" | grep -nE '/Users/[a-z][a-z0-9_-]+/|/home/[a-z][a-z0-9_-]+/|[Cc]:\\Users\\' | grep -vE '/(Users|home)/(you|me|user|username|name|learner|alex)/|[Cc]:\\Users\\(<you>|you|user|username)\\' | head -5)
[ -n "$hits" ] && { say "home-directory path in content:"; printf '%s\n' "$hits" | cut -c1-160 >&2; fail=1; }
hits=$(printf '%s\n' "$content" | grep -oE '[A-Za-z0-9][A-Za-z0-9._%+-]*@[A-Za-z0-9.-]+\.[A-Za-z]{2,}' | grep -viE '\.(example|test|invalid|localhost)$|@(example\.(com|org|net)|users\.noreply\.github\.com|noreply\.github\.com|anthropic\.com|localhost)$|@[0-9.]+$|^git@|\.(service|socket|timer|target|mount|automount|path|slice|scope|swap|device)$' | sort -u | head -5)
[ -n "$hits" ] && { say "email address in content: $(echo $hits)"; fail=1; }

hits=$(printf '%s\n' "$content" | grep -nE '(~|\$HOME|\$\{HOME\})/[D]esktop|[D]esktop/git/' | head -5)
[ -n "$hits" ] && { say "local machine path in content (use a placeholder such as {workspace}):"; printf '%s\n' "$hits" | cut -c1-160 >&2; fail=1; }

# 3 · private terms (local only)
terms=${PUBLISH_GUARD_TERMS:-$(dirname "$0")/private-terms.txt}
if [ -f "$terms" ]; then
  pat=$(grep -vE '^\s*(#|$)' "$terms" | paste -sd'|' -)
  if [ -n "$pat" ]; then
    hits=$(printf '%s\n' "$content" | grep -ciE "$pat")
    [ "$hits" -gt 0 ] && { say "$hits line(s) match a private term (run: guard.sh $mode ... | see PUBLISH_GUARD_SHOW=1)"; [ "${PUBLISH_GUARD_SHOW:-0}" = 1 ] && printf '%s\n' "$content" | grep -iE "$pat" | cut -c1-160 >&2; fail=1; }
    hits=$(printf '%s\n' "$files" | grep -ciE "$pat"); [ "$hits" -gt 0 ] && { say "$hits file name(s) match a private term"; fail=1; }
  fi
elif [ "${CI:-}" != true ]; then say "no private-terms file at $terms (personal terms not checked)"; fi

# 4 · secrets
if command -v gitleaks >/dev/null; then
  if [ "$mode" = range ]; then gitleaks git --redact --no-banner -l warn --log-opts="$*" . >&2 || { say "gitleaks found a possible secret"; fail=1; }
  else gitleaks git --redact --no-banner -l warn . >&2 || { say "gitleaks found a possible secret"; fail=1; }; fi
else say "gitleaks is not installed: secrets not checked"; [ "${CI:-}" = true ] && fail=1; fi

[ $fail = 0 ] && say "ok ($mode)" || say "BLOCKED. Fix the items above; to allow a file on purpose, add it to .publish-allow."
exit $fail
