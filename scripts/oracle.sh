#!/bin/sh
# Regenerate fixtures (test/fixtures/<function>.json) from R's output.
#
#   npm run oracle -- pnorm qnorm   only the named functions
#   npm run oracle                  every oracle/*.R
#
# R runs in a throwaway container from the image rstats-oracle:4.6.2 (R 4.6.2 with the
# packages listed in oracle/Dockerfile.r46); override with RSTATS_ORACLE_IMAGE.
# The random-number oracles use the x86_64 build of the same image instead (see below):
#   docker build -f oracle/Dockerfile.r46 -t rstats-oracle:4.6.2 oracle
#   docker build --platform linux/amd64 -f oracle/Dockerfile.r46 -t rstats-oracle-amd64:4.6.2 oracle
# --network none keeps the container offline. demo/ is mounted read-write as /demo because
# oracle/demo.R reads demo/examples.R and writes demo/r-results.json there; datasets/ is mounted read-only as
# /datasets for the demo's examples of the sample datasets (oracle/demo.R reads their published URLs from there).
# FUZZ1351_ONLY (a regular expression), when set, goes into the container: oracle/fuzz1351.R then runs only the
# experiments it matches. RSTATS_ORACLE_NAME, when set, names the container (docker run --name).
# DEMO_ONLY, when set, goes in too: oracle/demo.R then computes only the named examples (comma-separated ids) or, with
# "missing", those without a result yet, and keeps the other results (DEMO_ONLY=format-locales npm run demo:r).
set -eu

cd "$(dirname "$0")/.."
IMAGE="${RSTATS_ORACLE_IMAGE:-rstats-oracle:4.6.2}"
# x86_64 R (for the random-number fixtures); runs under emulation on arm64 hosts
AMD64_IMAGE="${RSTATS_ORACLE_AMD64_IMAGE:-rstats-oracle-amd64:4.6.2}"
MEMORY="${RSTATS_ORACLE_MEMORY:-1536m}"

if [ "$#" -eq 0 ]; then
  set -- $(ls oracle/*.R | xargs -n1 basename | sed 's/\.R$//' | grep -v '^_')
fi

for name in "$@"; do
  if [ ! -f "oracle/$name.R" ]; then
    echo "oracle/$name.R not found" >&2
    exit 1
  fi
  # The container's memory is capped (RSTATS_ORACLE_MEMORY, default 1536m) so that a runaway high-precision
  # computation is killed alone instead of exhausting the Docker VM, which other containers may share
  # An oracle may raise its cap with a line "# oracle-memory: 3g" (fisher's gmp references need more)
  MEM="$MEMORY"
  if grep -q '^# oracle-memory:' "oracle/$name.R"; then MEM=$(sed -n 's/^# oracle-memory: *//p' "oracle/$name.R" | head -1); fi
  # An oracle may name its own x86_64 image with a line "# oracle-image: <image>" (with "# oracle-platform: amd64"):
  # the fixtures of a package newer than the 4.6.2 image's, e.g. forecast 9.1.0 on rstats-oracle-amd64:4.6.2-w147b
  # (1.48.0 A1), while the other fixtures keep their tag. RSTATS_ORACLE_AMD64_IMAGE does not override it.
  OWN_IMAGE=""
  if grep -q '^# oracle-image:' "oracle/$name.R"; then OWN_IMAGE=$(sed -n 's/^# oracle-image: *//p' "oracle/$name.R" | head -1); fi
  # Oracles starting with "# oracle-platform: amd64" run on x86_64 R
  # (random-number fixtures: arm64 R differs from x86_64 R in the last digit
  # because of FMA contraction; see oracle/_random.R)
  if [ -n "$OWN_IMAGE" ] && ! grep -q '^# oracle-platform: amd64' "oracle/$name.R"; then
    echo "oracle/$name.R: '# oracle-image:' needs '# oracle-platform: amd64' (the tagged images are x86_64)" >&2
    exit 1
  fi
  if grep -q '^# oracle-platform: amd64' "oracle/$name.R"; then
    docker run --rm ${RSTATS_ORACLE_NAME:+--name "$RSTATS_ORACLE_NAME"} --network none --memory "$MEM" --memory-swap "$MEM" --platform linux/amd64 --entrypoint Rscript \
      -e LANGUAGE=en -e LC_ALL=C.UTF-8 -e FUZZ1351_ONLY -e DEMO_ONLY \
      -v "$PWD/oracle:/oracle:ro" \
      -v "$PWD/test/fixtures:/out" \
      -v "$PWD/demo:/demo" \
      -v "$PWD/datasets:/datasets:ro" \
      "${OWN_IMAGE:-$AMD64_IMAGE}" --vanilla "/oracle/$name.R"
  else
    docker run --rm ${RSTATS_ORACLE_NAME:+--name "$RSTATS_ORACLE_NAME"} --network none --memory "$MEM" --memory-swap "$MEM" --entrypoint Rscript \
      -e LANGUAGE=en -e LC_ALL=C.UTF-8 -e FUZZ1351_ONLY -e DEMO_ONLY \
      -v "$PWD/oracle:/oracle:ro" \
      -v "$PWD/test/fixtures:/out" \
      -v "$PWD/demo:/demo" \
      -v "$PWD/datasets:/datasets:ro" \
      "$IMAGE" --vanilla "/oracle/$name.R"
  fi
done
