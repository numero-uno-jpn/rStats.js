# sh run4.sh bundle.mjs : the four scans side by side
for m in "int s 1 1000" "int m 1 500" "slope s 1 300" "slope m 1 100"; do sh ../P8/lim.sh 550 scan1.mjs $1 $m & done; wait
