#!/bin/zsh
# seeds in $1, libs $2, shifts $3
for s in ${=1}; do for L in ${=2}; do for A in ${=3}; do ./run.sh ${T:-15} prof.mjs $L $s $A 2>/dev/null || echo "$L $s $A TIMEOUT"; done; done; done
