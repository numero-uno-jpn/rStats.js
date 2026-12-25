#!/bin/bash
# bundle.sh <directory>: the library of this checkout as one file, <directory>/fixed.mjs
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$HERE/../.." && pwd)
mkdir -p "$1" && cp "$HERE/entry2.mjs" "$1/" && sed "s#\"../../src/#\"$ROOT/src/#" "$HERE/entry.ts" > "$1/entry.ts" && cd "$1" || exit 1
E="$ROOT/node_modules/.bin/esbuild"
"$E" entry.ts --bundle --format=esm --platform=node --outfile=all.mjs --log-level=error
"$E" entry2.mjs --bundle --format=esm --platform=node --outfile=fixed.mjs --log-level=error
ls -la fixed.mjs
