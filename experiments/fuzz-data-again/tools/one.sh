#!/bin/sh
# one case (function#seed, with or without the p of ordinary data) in R and in $T/next.mjs; the whole answer is in $T/<case>.txt
: "${T:?}"; cd /Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz || exit 1
export FUZZ_R_IMAGE=rstats-oracle-amd64:4.6.2-w147b
o="$T/$(echo "$1" | tr '#' '-').txt"; node fuzz.mjs show "$1" --lib "$T/next.mjs" > "$o" 2>&1
{ echo "### $1"; grep -E '^ +"(step|field|cls|js|r|signature)":|no unexplained|Error' "$o" | tr -s ' \n' ' ' | cut -c1-700; echo; }
