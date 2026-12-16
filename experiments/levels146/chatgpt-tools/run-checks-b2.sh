#!/bin/zsh
# Checks of the b2 branch in its temporary worktree; prints a compact summary.
cd "${CLAUDE_JOB_DIR:?}/tmp/b2-wt" || exit 1
O="${1:?outdir}"; mkdir -p "$O"
n() { fnm exec --using=v24.19.0 -- "$@"; }
n npx tsc --noEmit > "$O/tsc.txt" 2>&1; echo "typecheck: exit $? ($(grep -c 'error TS' "$O/tsc.txt") errors)"
files=(test/formatB2146-*.test.ts test/format*.test.ts test/demoRformat.test.ts $(ls test/*.test.ts | grep -iE 'meta|trimfill|cuminc|forecast|glm(Summary)?[0-9]*\.test|manova|kmeans|cmdscale|isoMDS|sammon|^test/ca' ))
n npx vitest run ${(u)files} > "$O/vitest.txt" 2>&1; echo "vitest (${#${(u)files}} files): exit $? $(grep -E 'Test Files|Tests  ' "$O/vitest.txt" | tr -s ' ' | tr '\n' ' ')"
n node scripts/api-ja-extract.mjs > "$O/apija.txt" 2>&1; echo "api-ja: $(grep total "$O/apija.txt" | tr -s ' ')"
git status --short | head -5
