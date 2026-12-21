#!/bin/zsh
# Runs the checks of the spec branch in the temporary worktree and prints a compact summary; leaves the contracts as before.
cd "${CLAUDE_JOB_DIR:?}/tmp/spec-wt" || exit 1
O="${1:?outdir}"; mkdir -p "$O"
n() { fnm exec --using=v24.19.0 -- "$@"; }
n node scripts/rstats-cs/apply-overlays.mjs > "$O/apply.txt" 2>&1; echo "apply: exit $? $(tr -d '\n ' < "$O/apply.txt" | cut -c1-300)"
n node scripts/rstats-cs/test-preflight-expr.mjs > "$O/selftest.txt" 2>&1; echo "selftest: exit $? $(tail -1 "$O/selftest.txt")"
n npm run -s spec:validate > "$O/validate.txt" 2>&1; echo "validate: exit $? $(grep -icE 'fail' "$O/validate.txt") lines with fail"
n npm run -s spec:ui-metadata > "$O/ui.txt" 2>&1; echo "ui-metadata: exit $? $(tail -1 "$O/ui.txt")"
n node scripts/rstats-cs/scaffold.mjs --check > "$O/scaffold.txt" 2>&1; echo "scaffold --check: exit $? $(grep -E 'would change' "$O/scaffold.txt")"
n node scripts/rstats-cs/verify-preflight.mjs > "$O/verify.txt" 2>&1; echo "verify: exit $? $(tr -d '\n ' < "$O/verify.txt" | cut -c1-300)"
git checkout -q -- spec
git status --short
