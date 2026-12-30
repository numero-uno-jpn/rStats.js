#!/bin/sh
# the current src (every entry) as one file, $T/next.mjs
: "${T:?}"; mkdir -p "$T"; W=$(cd "$(dirname "$0")/../../.." && pwd)
{ echo "export * from \"$W/src/index.ts\";"; for f in "$W"/src/entries/*.ts; do echo "export * from \"$f\";"; done; } > "$T/entry.ts"
cd "$W" && npx esbuild "$T/entry.ts" --bundle --format=esm --platform=node --outfile="$T/next.mjs" --log-level=error && ls -l "$T/next.mjs"
