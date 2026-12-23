#!/bin/sh
# lim.sh SECS script args
s=$1; shift
fnm exec --using=v24.19.0 -- sh -c 'node "$@" & p=$!; (sleep '$s' >/dev/null 2>&1; kill -9 $p 2>/dev/null && echo KILLED) >/dev/null 2>&1 & w=$!; wait $p; kill $w 2>/dev/null' x "$@"
