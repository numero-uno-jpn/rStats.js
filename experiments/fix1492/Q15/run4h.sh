# sh run4h.sh bundle.mjs : harsher data (few groups, integer covariates, outliers in x)
for m in "int h 1 ${A:-6000}" "int hm 1 ${B:-3000}" "slope h 1 ${C:-500}" "slope hm 1 ${D:-300}"; do sh ../P8/lim.sh 570 scan1.mjs $1 $m & done; wait
