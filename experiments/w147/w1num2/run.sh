#!/bin/zsh
# Runs a TypeScript scratch file against src/ (bundled by esbuild into the job's temp dir): run.sh file.mts
set -e
src=$1; shift
out=${TMPDIR:-/tmp}/w1num2-$(basename $src .mts).mjs
node_modules/.bin/esbuild $src --bundle --platform=node --format=esm --outfile=$out --log-level=error
exec fnm exec --using=v24.19.0 -- node $out "$@"
