# Helpers for practice scripts. Source it:  . "$(dirname "$0")/lib.sh"
# Scripts copy the practice service into a fresh folder under ~/docker-practice/<name>. They never delete
# anything and never touch Docker: you run every docker command yourself.

set -eu

COURSE="$(cd "$(dirname "$0")/.." && pwd)"
PRACTICE_ROOT="${PRACTICE_ROOT:-$HOME/docker-practice}"

# new_practice_dir <name>: copy notes-api to ~/docker-practice/<name> and cd into it.
# Refuses if the folder already exists, so earlier work is never overwritten.
new_practice_dir() {
  dir="$PRACTICE_ROOT/$1"
  if [ -e "$dir" ]; then
    echo "$dir already exists. Rename or move it first, or pick another root:" >&2
    echo "  PRACTICE_ROOT=~/docker-practice/round2 bash $0" >&2
    exit 1
  fi
  mkdir -p "$PRACTICE_ROOT"
  cp -R "$COURSE/practice/notes-api" "$dir"
  cd "$dir"
}

done_msg() {
  echo "Ready: $PWD"
  echo "Next:  cd $PWD"
}
