#!/bin/sh
# $T/NAME.R in R 4.6.2 without a network, the output in $T/NAME.out (check the script first)
: "${T:?}"; docker run --rm -i --network none --memory 1200m --platform linux/amd64 --entrypoint sh rstats-oracle-amd64:4.6.2-w147b -c 'cat > /tmp/s.R; exec Rscript --vanilla /tmp/s.R 2>&1' < "$T/$1.R" > "$T/$1.out"
