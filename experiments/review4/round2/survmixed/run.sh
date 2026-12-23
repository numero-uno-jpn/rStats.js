#!/bin/zsh
# run.sh seconds script args
t=$1; shift
fnm exec --using=v24.19.0 -- perl -e 'alarm shift; exec @ARGV' $t node "$@"
