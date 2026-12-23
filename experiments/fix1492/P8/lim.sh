#!/bin/sh
# lim.sh SECS script args
s=$1; shift
fnm exec --using=v24.19.0 -- sh -c 'node "$@" & p=$!; (sleep '$s'; kill -9 $p 2>/dev/null && echo KILLED) & w=$!; wait $p; kill $w 2>/dev/null' x "$@"
