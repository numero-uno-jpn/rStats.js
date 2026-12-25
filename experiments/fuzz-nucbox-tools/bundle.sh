#!/bin/bash
# bundle.sh <directory>: the library of the worktree uispec (dev/fix-1.49.3) as one file, <directory>/fixed.mjs
HERE=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$1" && cp "$HERE/entry.ts" "$HERE/entry2.mjs" "$1/" && cd "$1" || exit 1
E=/Users/umetaninaoyuki/repos/EMUYN/rStats.js/.claude/worktrees/uispec/node_modules/.bin/esbuild
"$E" entry.ts --bundle --format=esm --platform=node --outfile=all.mjs --log-level=error
"$E" entry2.mjs --bundle --format=esm --platform=node --outfile=fixed.mjs --log-level=error
ls -la fixed.mjs
