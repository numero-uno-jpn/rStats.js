#!/bin/sh
# Runs one experiment on x86_64 R 4.6.2 after the clean-room check: sh experiments/rx.sh <name> (no .R)
set -e
cd "$(dirname "$0")/.."
node scripts/r-experiment-check.mjs "experiments/$1.R"
docker run --rm --network none --platform linux/amd64 -v "$PWD/experiments:/e:ro" rstats-oracle-amd64:4.6.2 Rscript "/e/$1.R" > "experiments/$1.json"
