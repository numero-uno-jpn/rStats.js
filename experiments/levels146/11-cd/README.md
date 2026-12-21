# (c)・(d) の仕様の側の入力 (私がスクリプトで作ったもの)

土台のコミット (dev/levels-1.46 の 536b5e85a) の仕様から作った。ChatGPT への指示書は `briefs/levels/chatgpt-spec-cd.ja.md`。

- `inputs/<分野>-<n>.json`: 関数ごと (`function`・契約のファイル `file`) に、overload ごとの引数 (`arguments`: id・type・tsType・
  required・description、選択肢は `options` に同じ形、levels の鍵は `keys`・`typeParameters`)。合わせて 5992 欄。
- `conditions/<分野>-<n>.json`: 関数ごとに、overload の id の一覧と、エラーの条件 (`conditions`: 契約の `errors.conditions` の中の位置
  `index`・`when`・`message`・`kind`、確かめ済みの呼び出し例 `trigger` (長いものは 600 字で切った。元は契約にある)、そのとき出た文
  `observedMessage`、`triggerStatus` (provenance の trigger: verified など))。合わせて 2597 件。
- 分野の大きいもの (hypothesis-tests など) は、関数の切れ目で 100KB ほどに分けた (`-1`、`-2`、…)。
- `base-calls.json`: `scripts/rstats-cs/export-base-calls.mjs --fuzz --max 3` の出力 (923 関数のうち 814 関数・1225 の呼び出し)。
  `functions` は配列で、各要素は `name`・`contractId`・`calls` (`args`: 引数の配列、`source`、`deterministic`)。どの overload の
  呼び出しかは書いていない (引数の形から決める)。値の符号化は先頭の `encoding` のとおり (`{ $call, args }` は当てはめの結果など)。
- `extract.py`: inputs と conditions を作ったスクリプト (`python3 extract.py spec/rstats-cs <outdir>`)。
