#!/usr/bin/env bash
# Module 4: notes-api in ~/docker-practice/images, a folder for the module's notes about third-party images
# and the answers you save. It adds three things to the copy:
#   trust.md         vetting notes to fill in (Lesson 4.1)
#   reading.md       what an image says about itself, to fill in (Lesson 4.5)
#   scripts/report.sh  a small report script that needs bash 4 or later (Lesson 4.4)
. "$(dirname "$0")/lib.sh"
new_practice_dir images
cat > trust.md <<'NOTES'
# Vetting notes (Lesson 4.1)
# Fill in each line after the colon, one answer per line. Lines that start with # are ignored.

image: postgres:19-trixie
badge:
source:
last updated:
docs:
verdict:

# One more result from the search that has no Docker Official Image badge:
other image:
other badge:
NOTES
cat > reading.md <<'NOTES'
# Reading an image (Lesson 4.5)
# Fill in each line after the colon with what docker image inspect says. Write "root" for an empty user.

image: postgres:19-trixie
user:
entrypoint:
cmd:
ports:
volumes:
stop signal:
PGDATA:
NOTES
mkdir -p scripts
cat > scripts/report.sh <<'SCRIPT'
#!/usr/bin/env bash
# Counts the words in each list of seed/notes.json and writes them to a file (report.txt unless you name
# another). Needs bash 4 or later: it uses an associative array (declare -A) and ${name^^}.
set -eu
out=${1:-report.txt}
declare -A count
list=""
while IFS= read -r line; do
  if [[ $line =~ \"([a-z]+)\":\ \[ ]]; then
    list=${BASH_REMATCH[1]}
    count[$list]=0
  elif [[ -n $list && $line =~ ^\ +\" ]]; then
    count[$list]=$(( ${count[$list]} + 1 ))
  fi
done < seed/notes.json
{
  for name in subjects verbs objects; do
    echo "${name^^}: ${count[$name]}"
  done
  echo "made by user $(id -u) with bash ${BASH_VERSION}"
} > "$out"
echo "wrote $out"
SCRIPT
done_msg
