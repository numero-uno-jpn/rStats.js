#!/bin/sh
# run.sh file [args]: with a 75 s limit
cd /private/tmp/claude-501/s/026722924481/scratchpad/r4/distdesc
exec perl -e 'alarm 75; exec @ARGV' fnm exec --using=v24.19.0 -- node "$@"
