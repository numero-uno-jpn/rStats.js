#!/bin/sh
# sh rrun.sh file.R [image], from a worktree: runs an R script in the oracle image only if r-experiment-check passes.
[ -f "$1" ] || { echo "usage: rrun.sh file.R [image]" >&2; exit 2; }
fnm exec --using=v24.19.0 -- node scripts/r-experiment-check.mjs "$1" >&2 || { echo "NOT RUN: r-experiment-check refused $1; change the script" >&2; exit 1; }
exec docker run --rm -i --network none --memory 1200m --platform linux/amd64 --entrypoint Rscript -e LANGUAGE=en -e LC_ALL=C.UTF-8 "${2:-rstats-oracle-amd64:4.6.2}" --vanilla - < "$1"
