#!/bin/zsh
# Checks a ChatGPT branch of rstats-ui (1.47.0's completion, W6) and pushes the result to it, as check-branch.sh does
# for rStats.js:
#
#   zsh experiments/w147/tools/check-ui-branch.sh <branch> [--browser]
#
# In a temporary worktree ($CLAUDE_JOB_DIR/tmp/cbui-<branch>) at origin/<branch> of ~/repos/EMUYN/rstats-ui:
# npm run typecheck, npm test (vitest, JSON reporter) and with --browser npm run test:browser. Writes
# experiments/ui-147/check-<n>.md (counts), check-<n>-failures.json and check-<n>-typecheck.txt, commits and pushes
# them to origin/<branch>. Prints one line. Node: fnm exec --using=v24.19.0.
set -u
branch=${1:?branch}; shift
browser=0; [[ ${1:-} == --browser ]] && browser=1
repo=/Users/umetaninaoyuki/repos/EMUYN/rstats-ui
wt="${CLAUDE_JOB_DIR:?}/tmp/cbui-${branch//\//-}"
n() { fnm exec --using=v24.19.0 -- "$@"; }
git -C "$repo" fetch -q origin "$branch" || exit 1
if [[ ! -d $wt ]]; then
  git -C "$repo" worktree add -q --detach "$wt" "origin/$branch" || exit 1
  ln -s "$repo/node_modules" "$wt/node_modules"
else
  git -C "$wt" checkout -q --detach "origin/$branch" || exit 1
fi
cd "$wt" || exit 1
head=$(git rev-parse --short HEAD)
dir=experiments/ui-147
mkdir -p "$dir"
k=1; while [[ -e $dir/check-$k.md ]]; do k=$((k + 1)); done
out=$dir/check-$k
n npm run -s typecheck > "$out-typecheck.txt" 2>&1; tcErrors=$(grep -c "error TS" "$out-typecheck.txt")
n npx vitest run --reporter=json --outputFile="$out-vitest.json" > /dev/null 2>&1
python3 - "$out" <<'PY'
import json, re, sys
out = sys.argv[1]
try: d = json.load(open(out + "-vitest.json"))
except Exception as e: d = {"numTotalTests": 0, "testResults": [], "error": str(e)}
fails = []
for f in d.get("testResults", []):
    name = re.sub(r"^.*?/(test/)", r"\1", f.get("name", ""))
    if f.get("status") == "failed" and not f.get("assertionResults"):
        fails.append({"test": name, "message": re.sub(r"\x1b\[[0-9;]*m", "", f.get("message", ""))[:3000]})
    for t in f.get("assertionResults", []):
        if t.get("status") == "failed":
            msg = re.sub(r"\x1b\[[0-9;]*m", "", "\n".join(t.get("failureMessages", [])))
            msg = "\n".join(l for l in msg.splitlines() if not l.strip().startswith("at "))
            fails.append({"test": name + " > " + t.get("fullName", ""), "message": msg[:3000]})
json.dump(fails, open(out + "-failures.json", "w"), ensure_ascii=False, indent=1)
open(out + "-counts.txt", "w").write(f"{d.get('numTotalTests', 0)} {len(fails)}\n")
PY
rm -f "$out-vitest.json"
read total failed < "$out-counts.txt"; rm -f "$out-counts.txt"
br="(not run)"
if (( browser )); then n npm run -s test:browser > "$out-browser.txt" 2>&1 && br="passed" || br="failed (check-$k-browser.txt)"; fi
cat > "$out.md" <<MD
# check-$k (土台 $head)

Claude がこのブランチの先端で流した検査の結果です (rStats.js の experiments/w147/tools/check-ui-branch.sh)。

| 検査 | 結果 |
|---|---|
| \`npm run typecheck\` | エラー $tcErrors 件 (\`check-$k-typecheck.txt\`) |
| 試験 (vitest) | $total 件のうち失敗 $failed 件 (\`check-$k-failures.json\`) |
| ブラウザの試験 | $br |

失敗があれば、それぞれのファイルを読んで直し、push してください。
MD
git add -A "$dir" > /dev/null 2>&1
git commit -q -m "check-$k: typecheck $tcErrors, tests $failed of $total failed, browser $br" && git push -q origin "HEAD:refs/heads/$branch" 2>&1 | grep -v '^remote:'
echo "check-$k on $branch@$head: typecheck $tcErrors, tests $failed/$total failed, browser $br -> pushed $(git rev-parse --short HEAD)"
