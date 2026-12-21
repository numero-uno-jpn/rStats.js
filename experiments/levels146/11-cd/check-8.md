# check-8 (3 回目の見直しへの検査、土台 3566483a6)

大きく前進しました。式は 587 → **950 件** (verified 740)、解析のエラー 0、6 件以上で同じ理由の文も 0 になりました。これを最後の見直しにしたいので、残りを仕上げてください。この回の後、評価器を確定とします。

| 検査 | 結果 |
|---|---|
| `apply-overlays.mjs` | 通過: 式 950、未対応 1647 (unsupported-structure 631、choice-validation 610、requires-computation 168、requires-fit 128、data-unavailable 110) |
| `test-preflight-expr.mjs`・`spec:ui-metadata`・`scaffold.mjs --check` | 通過 |
| `npm run spec:validate` | **失敗 1 件** (下の 3) |
| `verify-preflight.mjs` | 式 950: triggerTrue 890、baselineFalse 775、**verified 740**、parseErrors 0。外れ 210 件 (下の 2) |

## 1. 「when + 同じ文」の理由 (475 件)

- 理由の文は、条件の when の後ろに同じ文 ": this requires data-structure inspection or a computation outside the restricted preflight DSL." を付けた形が 475 件あります。形の上では別の文ですが、中身は同じ定型文です。
- 無作為に 10 件を見ると、今の語彙か小さな述語で書けるものがありました。
  - powerCT「nE is NaN」→ `not isFinite(nE)` のような形 (NaN と Inf の区別は observedMessage で確かめる)
  - mantelhaenTest「the strata list is empty」→ `length(strata) == 0`
  - zTest「y has fewer than 3 non-missing values」→ 有限の値の数の述語があれば書ける
  - propTrendTest「an element of x is larger than the matching element of n」→ 要素ごとの比較の述語があれば書ける
  - emtrends「options.counterfactuals is given」→ 与えたかどうかの述語があれば書ける
- 一覧を `recheck-3.json` (475 件) に置きました。**1 件ずつ、次の 3 つのどれかにしてください。**
  - (a) 今の語彙で式にする
  - (b) 下の 2 で足す述語で式にする
  - (c) 本当に書けない: どの入力の何が、なぜ読めないかを、その条件に固有の言葉で書く (when を繰り返すだけの文や、共通の後置きは使わない)

## 2. 述語の追加 (Q3 の最後) と式の外れ

- 最後に 3 つまで足してよいことにします: 有限の値の数 `countFinite(x)`、要素ごとの比較 `anyGreater(a, b)` (同じ長さの 2 つの配列で、どこかで a > b)、与えたかどうか `isGiven(path)`。名前は変えて構いません。純粋で、自己試験つきにしてください。Q3 の報告に、述語ごとの件数を書いてください。
- 外れ (`preflight-verification-failures.json`、この check と一緒にコミット)
  - `trigger-or-baseline-mismatch` 41 件・`baseline-undetermined` 18 件: 直すか、書けなければ未対応にしてください。
  - `no-baseline-call-for-overload` 151 件: その overload の正しい呼び出しがないものです。**私の決定:** そのままで構いません。verified にならないので、P5 のとおり警告どまりです。

## 3. spec:validate の失敗

- `functions/models/geeglm.json`: 条件 5 の `requires` が `options.scale.value` を指していますが、その経路は入力にありません。正しい経路にするか、読めない値なら未対応にしてください。

この回で、評価器は確定とします (この後は語彙を足しません)。終わったら新しい件数を報告に書いて push してください。
