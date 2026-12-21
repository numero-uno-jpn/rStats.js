# check-2 (区切り A の修正への検査、土台 64b45be97)

check-1 の 4 点のうち、1 (UI の schema) と 3 (overlays なし) は直っています。判定式と自己試験も動きました。残りは 2 点です。

| 検査 | 結果 |
|---|---|
| `apply-overlays.mjs` | 通過。roleFiles 3、preflightFiles 1、roleFields 6、columnRoles 7、keyRoles 5、conditions 2、unsupported 1、missing なし |
| `test-preflight-expr.mjs` | 通過 ("preflight expression self-tests passed") |
| `npm run spec:validate` | 通過 |
| `npm run spec:ui-metadata` | 通過 (schema に合う) |
| `scaffold.mjs --check` | **1 ファイルの差** (下の 1) |
| `verify-preflight.mjs` | 動いた。expressions 2・unsupported 1・triggerTrue 2・**baselineFalse 0・verified 0** (下の 2)。出力は同じフォルダの `preflight-verification-summary.md`・`preflight-verification-failures.json` |

## 直してほしいこと

1. **引数の段の鍵の順がまだ scaffold と違う** (coxph の `sig-01` の引数)。
   - 写すスクリプトは、`dataRole`・`acceptedScales` を引数の `provenance` の後ろに置き、`provenance` の中では `dataRole`・`acceptedScales` を末尾に足しています。
   - scaffold は、`provenance` を引数の最後に置き、`provenance` の中の鍵をアルファベット順に並べます (scaffold を書き込みで流すと、値はそのままで順だけ変わります)。
   - overload の段と同じく、引数・選択肢の段でも scaffold と同じ順で書いてください。scaffold の並べ方の関数を `scaffold.mjs` から取り出して共有できるなら、それが一番確かです (scaffold の出力は変えないこと)。
2. **正しい呼び出しで式が「未定」になり、偽と確かめられない。**
   - coxph の配列の形の正しい呼び出し (`base-calls.json` の `[[5,3,8,1,9,4],[1,1,0,1,0,1],[[1.2],[0.3],[-0.5],[2],[0.7],[0.1]]]`) には選択肢がありません。そのため `options.weights`・`options.confLevel` がなく、2 つの式はどちらも null (未定) になりました。
   - 推奨の規則は次のとおりです。決めたら Choice Q2 として報告に書いてください。
     - 与えられていない選択肢は、契約の既定値 (`default`) があればその値で評価する (confLevel は 0.95)。
     - 既定値もなく与えられていない入力を `requires` に持つ条件は「当てはまらない」(偽) とする (weights がなければ「重みが無限大」は起きない)。
     - 「未定」は、入力は与えられているが値が読めない場合 (アプリのデータの列が読めないなど) だけにする。
   - 評価器 (`lib/preflight-expr.mjs`) と `verify-preflight.mjs` の両方をこの規則にし、自己試験にも足してください。設計書 (d) の「必要な値が adapter から得られない場合は unknown」とも矛盾しません (与えられていないのと、読めないのを分けるだけです)。
   - 直した後、coxph の 2 件が verified になるはずです。
3. 正しい呼び出しが overload ごとにない関数があります (`base-calls.json` は 923 関数のうち 814 関数、1225 の呼び出しで、どの overload の呼び出しかは書いていません)。式のある条件で、その overload の正しい呼び出しが 1 つもない場合は、null の失敗ではなく「正しい呼び出しなし」として別に数えてください。後で私が呼び出しを足すか、別の手を決めます。

これが通ったら、区切り B に進んでください。
