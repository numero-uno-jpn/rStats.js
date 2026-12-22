#!/bin/zsh
# Runs a TypeScript scratch file against src/ (bundled by esbuild into the job's temp dir): run.sh file.mts [args]
# (as experiments/w147/w3/run.sh; run from the root of the worktree)
set -e
src=$1; shift
out=/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/b10a/run-$(basename $src .mts).mjs
fnm exec --using=v24.19.0 -- node_modules/.bin/esbuild $src --bundle --platform=node --format=esm --outfile=$out --log-level=error
exec fnm exec --using=v24.19.0 -- node $out "$@"
