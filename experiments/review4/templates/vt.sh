#!/bin/sh
# One vitest at a time on this Mac, with 3 workers: sh vt.sh <vitest arguments>, from the worktree.
L=/private/tmp/claude-501/s/026722924481/scratchpad/lock/vitest.lock
until mkdir "$L" 2>/dev/null; do
  p=$(cat "$L/pid" 2>/dev/null); if [ -n "$p" ] && ! kill -0 "$p" 2>/dev/null; then rm -f "$L/pid"; rmdir "$L" 2>/dev/null; fi
  sleep 5
done
echo $$ > "$L/pid"; trap 'rm -f "$L/pid"; rmdir "$L" 2>/dev/null' EXIT; trap 'exit 130' INT TERM HUP
fnm exec --using=v24.19.0 -- node node_modules/vitest/vitest.mjs run --maxWorkers=3 "$@"
