#!/bin/bash
# run.sh <night> <fn> <regexp> <out>
cd ~/repos/rstats-fuzz-more
rm -f ~/fuzz/tri/$4.*.jsonl
for i in $(seq 0 15); do
 ~/.local/share/fnm/fnm exec --using=24 node ~/fuzz/tri/dump.mjs ~/fuzz/tri/fixed.mjs ~/fuzz/$1/all/state.json $i 16 "$2" "$3" > ~/fuzz/tri/$4.$i.jsonl 2> ~/fuzz/tri/$4.$i.err &
done; wait
cat ~/fuzz/tri/$4.*.jsonl > ~/fuzz/tri/$4.jsonl; wc ~/fuzz/tri/$4.jsonl; cat ~/fuzz/tri/$4.*.err | head -c 600
