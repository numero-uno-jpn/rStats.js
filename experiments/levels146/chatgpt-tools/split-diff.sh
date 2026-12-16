#!/bin/sh
# Usage: split-diff.sh <from> <to> <outdir>  (run in the worktree)
set -e
FROM=$1; TO=$2; OUT=$3; mkdir -p "$OUT"
files=$(git diff --name-only "$FROM" "$TO" -- src)
part() { # name, then grep -E pattern on paths
  name=$1; pat=$2
  sel=$(printf '%s\n' $files | grep -E "$pat" || true)
  [ -z "$sel" ] && return 0
  git diff "$FROM" "$TO" -- $sel > "$OUT/$name.diff"
  printf '%s\n' $sel > "$OUT/$name.files"
}
part 1-core '^src/(internal/|models/modelFrame|models/formula|index\.ts|entries/)'
part 2-htest '^src/htest/'
part 3-models '^src/models/' 
part 4-meta '^src/meta/'
part 5-format '^src/format/'
rest=$(printf '%s\n' $files | grep -vE '^src/(internal/|models/|index\.ts|entries/|htest/|meta/|format/)' || true)
[ -n "$rest" ] && { git diff "$FROM" "$TO" -- $rest > "$OUT/6-other.diff"; printf '%s\n' $rest > "$OUT/6-other.files"; }
# models part must not repeat the core files
if [ -f "$OUT/3-models.files" ]; then
  sel=$(grep -vE '^src/models/(modelFrame|formula)' "$OUT/3-models.files" || true)
  git diff "$FROM" "$TO" -- $sel > "$OUT/3-models.diff"; printf '%s\n' $sel > "$OUT/3-models.files"
fi
wc -c "$OUT"/*.diff
