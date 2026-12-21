#!/bin/sh
# Runs test files on Linux x86_64 with a given Node in Docker, as the CI does (its last bits differ from macOS arm64:
# 1.35.1's CI found differences that never showed on macOS). The working tree is copied into the container without
# node_modules and .git, and `npm ci` installs the Linux packages. The x86_64 emulation is slow (a comparison test
# takes 3 to 12 minutes), so the tests' timeout is raised to an hour.
#
#   sh scripts/linux-test.sh <node major> [test files...]     e.g. sh scripts/linux-test.sh 22 test/fuzz1351-mixed-coxme.test.ts
set -eu
V=$1; shift
ROOT=$(cd "$(dirname "$0")/.." && pwd)
docker run --rm --platform linux/amd64 --memory 6g -v "$ROOT":/src:ro "node:$V" sh -c "
  mkdir /work && cd /src && tar --exclude=./node_modules --exclude=./.git -cf - . | (cd /work && tar -xf -) && cd /work &&
  npm ci --no-audit --no-fund > /tmp/npm.log 2>&1 || { tail -20 /tmp/npm.log; exit 2; };
  node --version; npx vitest run --testTimeout=3600000 $* 2>&1; echo vitest-exit \$?"
