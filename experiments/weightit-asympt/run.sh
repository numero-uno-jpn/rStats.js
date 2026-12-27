#!/bin/sh
# run.sh r1  : checks experiments/weightit-asympt/r1.R and runs it in the oracle image (from the repository's root)
node scripts/r-experiment-check.mjs experiments/weightit-asympt/$1.R || exit 1
docker run -i --rm --network none --platform linux/amd64 --entrypoint Rscript -e LANGUAGE=en -e LC_ALL=C.UTF-8 rstats-oracle-amd64:4.6.2 --vanilla - < experiments/weightit-asympt/$1.R > experiments/weightit-asympt/$1.json
