#!/bin/bash
# show.sh 'fn#seed' ... : reduced examples from the working copy on the machine
ssh -T -o PasswordAuthentication=no -o BatchMode=yes -l "${FUZZ_USER:?the login name}" "${FUZZ_HOST:?the machine}" 'wsl -e bash -l' <<X 2>&1 | tr -d '\r'
cd ~/repos/rstats-fuzz-more; mkdir -p ~/fuzz/look2
for k in $*; do echo "\$k"; done | xargs -P 8 -I{} sh -c 'timeout 150 \$HOME/.local/share/fnm/fnm exec --using=24 node fuzz.mjs shrink "{}" --image rstats-oracle-amd64:4.6.2-w147b --lib @numero-uno-jpn/rstats --out ~/fuzz/look2/ex > "\$HOME/fuzz/look2/{}.txt" 2>&1'
for k in $*; do echo "=== \$k"; cut -c1-520 "\$HOME/fuzz/look2/\$k.txt" | grep -v '^$' | head -34; done
X
