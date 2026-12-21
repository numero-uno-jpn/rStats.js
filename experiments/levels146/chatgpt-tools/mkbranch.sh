#!/bin/sh
# Usage: mkbranch.sh <branch> <parent-commit> <message> <src>:<dest> ...   (run in the worktree; does not touch its index)
# Each <src> is a file or a directory (copied recursively under <dest>).
set -e
BR=$1; PARENT=$2; MSG=$3; shift 3
IDX="${CLAUDE_JOB_DIR:?}/tmp/chatgpt/index.$$"
GIT_INDEX_FILE="$IDX" git read-tree "$PARENT"
for pair in "$@"; do
  src=${pair%%:*}; dest=${pair#*:}
  if [ -d "$src" ]; then
    (cd "$src" && find . -type f) | while read -r f; do
      f=${f#./}; b=$(git hash-object -w "$src/$f")
      GIT_INDEX_FILE="$IDX" git update-index --add --cacheinfo 100644,"$b","$dest/$f"
    done
  else
    b=$(git hash-object -w "$src"); GIT_INDEX_FILE="$IDX" git update-index --add --cacheinfo 100644,"$b","$dest"
  fi
done
T=$(GIT_INDEX_FILE="$IDX" git write-tree); rm -f "$IDX"
C=$(git commit-tree "$T" -p "$PARENT" -m "$MSG")
git update-ref "refs/heads/$BR" "$C"
echo "$C"
