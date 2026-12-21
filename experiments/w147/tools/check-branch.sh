#!/bin/zsh
# Checks a ChatGPT branch of 1.47.0 and pushes the result to it, so that Claude reads only the one-line summary.
#
#   zsh experiments/w147/tools/check-branch.sh <branch> <dir in the repo for the checks> [--full] [test files or globs...]
#
# In a temporary worktree ($CLAUDE_JOB_DIR/tmp/cb-<branch>) at origin/<branch>: tsc --noEmit, the given tests (vitest,
# JSON reporter; --full runs the whole suite), scripts/api-ja-extract.mjs (its updates of docs/ja/api are committed, so
# that new TSDoc entries reach ChatGPT to translate) and npm run spec:validate. Writes <dir>/check-<n>.md with the
# counts and <dir>/check-<n>-failures.json (failed tests: name, message without stack lines) and check-<n>-tsc.txt,
# commits them with the api-ja updates and the regenerated option-key checks (scripts/option-keys.mjs --write) and pushes
# to origin/<branch>. Prints one line: the check, the counts, the new
# HEAD. Node: fnm exec --using=v24.19.0.
set -u
branch=${1:?branch}; dir=${2:?dir}; shift 2
full=0
if [[ ${1:-} == --full ]]; then full=1; shift; fi
tests=("$@")
repo=$(git rev-parse --show-toplevel)
wt="${CLAUDE_JOB_DIR:?}/tmp/cb-${branch//\//-}"
n() { fnm exec --using=v24.19.0 -- "$@"; }
git -C "$repo" fetch -q origin "$branch" || exit 1
if [[ ! -d $wt ]]; then
  git -C "$repo" worktree add -q --detach "$wt" "origin/$branch" || exit 1
  ln -s /Users/umetaninaoyuki/repos/EMUYN/rStats.js/node_modules "$wt/node_modules"
else
  git -C "$wt" checkout -q --detach "origin/$branch" || exit 1
fi
cd "$wt" || exit 1
head=$(git rev-parse --short HEAD)
mkdir -p "$dir"
k=1; while [[ -e $dir/check-$k.md ]]; do k=$((k + 1)); done
out=$dir/check-$k
# the generated checks of option keys follow the option types (scripts/option-keys.mjs; ChatGPT cannot run it)
n node scripts/option-keys.mjs --write > /dev/null 2>&1
n npx tsc --noEmit > "$out-tsc.txt" 2>&1; tscErrors=$(grep -c "error TS" "$out-tsc.txt")
if (( full )); then n npx vitest run --reporter=json --outputFile="$out-vitest.json" > /dev/null 2>&1
elif (( ${#tests} )); then n npx vitest run ${=tests} --reporter=json --outputFile="$out-vitest.json" > /dev/null 2>&1
else echo '{"numTotalTests":0,"numFailedTests":0,"testResults":[]}' > "$out-vitest.json"; fi
python3 - "$out" <<'PY'
import json, re, sys
out = sys.argv[1]
try: d = json.load(open(out + "-vitest.json"))
except Exception as e: d = {"numTotalTests": 0, "numFailedTests": -1, "testResults": [], "error": str(e)}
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
apija=$(n node scripts/api-ja-extract.mjs 2>&1 | awk '/^total/ {print "untranslated " $3 ", stale " $4}')
# the contracts follow the TypeScript (Claude's part; ChatGPT does not write spec/): scaffold, then validate
n npm run -s spec:ui-metadata > /dev/null 2>&1; n node scripts/rstats-cs/scaffold.mjs > /dev/null 2>&1
n npm run -s spec:validate > "$out-spec.txt" 2>&1; specExit=$?
specFails=$(grep -ciE "fail|error" "$out-spec.txt")
cat > "$out.md" <<MD
# check-$k (土台 $head)

Claude がこのブランチの先端で流した検査の結果です (experiments/w147/tools/check-branch.sh)。

| 検査 | 結果 |
|---|---|
| \`tsc --noEmit\` | エラー $tscErrors 件 (\`check-$k-tsc.txt\`) |
| 試験 | $total 件のうち失敗 $failed 件 (\`check-$k-failures.json\`: 試験の名前と、期待と実際)$( (( full )) && echo "。全体の試験" || echo "。対象: ${tests[*]:-なし}" ) |
| 日本語の API (\`scripts/api-ja-extract.mjs\`) | ${apija:-不明}。新しい TSDoc の項目は、このコミットで \`docs/ja/api/*.json\` に入っています (訳して stale を外す) |
| \`npm run spec:validate\` | 終了コード $specExit (\`check-$k-spec.txt\` に fail・error の行が $specFails 行) |

失敗があれば、それぞれのファイルを読んで直し、push してください。直す必要のない失敗 (試験の期待が古いなど) は、報告に理由を書いてください。
MD
git add -A "$dir" docs/ja/api src spec > /dev/null 2>&1
git commit -q -m "check-$k: tsc $tscErrors, tests $failed of $total failed, api-ja ${apija:-?}, spec:validate $specExit" && git push -q origin "HEAD:refs/heads/$branch" 2>&1 | grep -v '^remote:'
echo "check-$k on $branch@$head: tsc $tscErrors, tests $failed/$total failed, api-ja ${apija:-?}, spec $specExit -> pushed $(git rev-parse --short HEAD)"
