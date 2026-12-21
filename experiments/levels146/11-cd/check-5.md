# check-5 (区切り B の完了と区切り C の途中への検査、土台 308276d94)

| 検査 | 結果 |
|---|---|
| `apply-overlays.mjs` | 通過: roleFields 728、columnRoles 96、keyRoles 38、conditions (式) 247、unsupported 857、missing なし |
| `test-preflight-expr.mjs`・`spec:ui-metadata` | 通過 |
| `scaffold.mjs --check` | **通過 (差なし)**。鍵の順の件は解決 |
| `npm run spec:validate` | **失敗 2 件** (下の 1) |
| `verify-preflight.mjs` | 1104 条件: 式 247・未対応 857。triggerTrue 229・baselineFalse 235・**verified 217**。外れ 30 件 (下の 2)。出力は `preflight-verification-summary.md`・`preflight-verification-failures.json` (この check と一緒にコミット) |

## 直してほしいこと

1. **spec:validate の失敗 2 件:** "columnRoles requires a formula argument"
   - `functions/multivariate/naive-bayes.json/sig-01`: 式の引数は `id: "formula"`・`type: "string"` で、説明に "formula" の語がないため、検査が式の引数と認めません。**検査の判定を直してください**: 「`id` が `formula` の引数と、`type: "data-frame"` の引数が同じ overload にある」も式の overload と認める。
   - `functions/plot/emmip-data.json/sig-01`: この式 (`"trace ~ x | by"`) が名指すのは、参照グリッドの因子です。データの列ではありません (データの引数もありません)。**columnRoles を外してください** (役割と尺度は、データの列を選ぶ欄のためのものです)。報告の未判定の emmipData の `by` も、対象外としてください。
2. **判定式の外れ 30 件** (`preflight-verification-failures.json`)
   - `trigger-or-baseline-mismatch` 22 件: 呼び出し例で真にならないか、正しい呼び出しで偽にならない式です。条件の `when`・`observedMessage`・trigger を読み直し、式を直すか、表せなければ未対応にしてください。
   - `baseline-undetermined` 4 件: 正しい呼び出しで未定になる式です。Q2 の規則 (与えていない選択肢は既定値、なければ偽) で決まらない理由を見て、直してください。
   - `no-baseline-call-for-overload` 4 件: その overload の正しい呼び出しがありません。式はそのままで構いません。私が後で呼び出しを足すか、扱いを決めます。
3. **未対応の多さ** (ここまで 857 件、うち unsupported-structure が最多)
   - 未対応は「判定できない理由を書いた」ので P10 の条件は満たしています。ただ、少ない語彙の追加で式にできる型が多いなら、足す価値があります。
   - unsupported-structure の条件を型ごとに数え (例: 2 つの配列の長さが違う、行ごとの start < stop、群の数が 2 未満、すべて欠測、重複がある、など)、件数の多い型を最大 5 つ、評価器に述語として足してください (例: `sameLength(a, b)`、`allLess(a, b)`、`countDistinct(x)`、`allMissing(x)`、`anyDuplicated(x)`)。
   - 足す述語は、純粋で、`eval` を使わず、自己試験つきにしてください。足した述語と、それで式にできた件数を Choice Q3 として報告に書きます (ユーザーが後で決めます。rstats-ui にも移すので、数は少なく)。
   - 足した後、すでに未対応にした条件のうち、その述語で表せるものを式に書き直してください。

続けて区切り C を最後まで進めてください (全 2597 件)。分野ごとに push し、チャットには SHA だけを書いてください。
