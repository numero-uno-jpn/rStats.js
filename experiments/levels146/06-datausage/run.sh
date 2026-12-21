#!/bin/sh
# Runs a TypeScript snippet against src (bundled by esbuild): sh experiments/levels146/06-datausage/run.sh file.ts
cd "$(dirname "$0")/../../.." && fnm exec --using=v24.19.0 -- node_modules/.bin/esbuild "$1" --bundle --platform=node --format=esm --log-level=error --outfile=/tmp/du-run.mjs && fnm exec --using=v24.19.0 -- node /tmp/du-run.mjs
