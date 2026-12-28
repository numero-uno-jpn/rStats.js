#!/bin/sh
# sh experiments/speed/run.sh <dir> <area ...>: the times of R (native on this machine: rstats-oracle:4.6.2). Nothing runs unless the check passes
set -eu
dir="$1"; shift
node scripts/r-experiment-check.mjs experiments/speed/cases.R
for area in "$@"; do
  cat "oracle/_r-code-$area.R" experiments/speed/cases.R > "$dir/run-$area.R"
  docker run --rm --network none -e AREA="$area" -e LANGUAGE=en -v "$PWD/$dir:/w" --entrypoint Rscript rstats-oracle:4.6.2 --vanilla "/w/run-$area.R" > "$dir/r-$area.log" 2>&1 || echo "$area: failed, see $dir/r-$area.log"
done
