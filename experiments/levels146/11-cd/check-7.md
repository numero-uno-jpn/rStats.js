# check-7 (2 回目の見直しへの検査、土台 a1cc6af98)

前進しました。式は 256 → **587 件**、定型文は 876 → 549 件になりました。自己試験・UI のメタデータ・scaffold の検査は通ります。ただ、まだ式にできる条件が多く残っているので、もう 1 回お願いします。

| 検査 | 結果 |
|---|---|
| `apply-overlays.mjs` | 通過: 式 587、unsupported 2010 (unsupported-structure 1040、choice-validation 498、data-unavailable 172、requires-computation 158、requires-fit 142) |
| `test-preflight-expr.mjs`・`spec:ui-metadata`・`scaffold.mjs --check` | 通過 |
| `npm run spec:validate` | **失敗 1 件** (下の 4) |
| `verify-preflight.mjs` | **途中で落ちる**: 式の解析のエラーで止まる (下の 4・5) |

## 1. 残った定型文 (unsupported-structure)

- 同じ文 "The condition requires domain-specific semantic or structural inspection…" がまだ 549 件あります。無作為に 14 件を見ると、9 件は書けました。
  - nextn「n is a non-integer number」→ `not isInteger(n)`
  - runsTest「x contains a NaN number」→ `not allFinite(x)` (Inf も含めてよいかは when と observedMessage で確かめる)
  - timeROC「iid is true while weighting is not "marginal"」→ `options.iid == true and options.weighting != "marginal"`
  - seContrast「contrast is an empty list」→ `length(contrast) == 0`
  - sampleInt「size exceeds n when sampling without replacement」→ `options.replace == false and size > n`
  - smoothSpline「x has fewer than four unique values」→ `countDistinct(x) < 4`
  - ccf「naAction is "fail" and xInput contains a missing value」→ 欠測があるかの述語で書ける (下の 3)
  - adfTest「the number of observations minus k is less than 4」・fourier「K > frequency / 2」→ 四則演算で書ける (下の 2)
- **選択肢の検査 (choice-validation) 以外で、同じ理由の文を 6 件以上に使わないでください。** 今その状態の条件を `recheck-2.json` (907 件: overlay・関数・index・when・code) に置きました。これを全件見直し、式にするか、条件ごとの具体的な理由を書いてください。

## 2. 四則演算 (Choice Q4)

- `+ - * /` と単項の `-` を、評価器に足してください。数どうしだけ、0 で割るときや数でないときは未定 (unknown) です。純粋で、`eval` を使わず、自己試験つきにします。rstats-ui にも移すので、これ以上の演算 (べき乗・関数呼び出しの追加など) は足さないでください。
- これで書ける条件 (上の adfTest・fourier など) を式にしてください。

## 3. 述語 (Q3 の続き)

- 欠測があるか (`anyMissing(x)`) を足してください。足した述語の一覧と、述語ごとの件数を Q3 に書いてください (全体で 6 つまで)。

## 4. 誤り 3 件

- 解析できない式 2 件 (私が全 587 件を解析して見つけたもの):
  - `timeseries-1.json` acf2Ar #2: `acf[0] <= 0` (添字は語彙にない → 未対応にして具体的な理由を書く)
  - `timeseries-1.json` fourier #4: `options.K > options.frequency / 2` (2 の四則演算で書ける)
- spec:validate: `functions/timeseries/tsoutliers.json` の条件 0 (「frequency is zero or negative」) が `requires` に `frequency` を持ちますが、その overload の引数は `x` と `options` だけです。正しい経路 (選択肢なら `options.frequency`) にするか、読めない値なら未対応にしてください。

## 5. verify-preflight.mjs

- 式の解析のエラーで全体が止まります。解析のエラーは、その条件の失敗 (`reason: "parse-error"`) として数え、ほかの条件の確かめは続けてください。

終わったら、新しい件数 (式・理由の種類ごと・6 件以上で同じ文の件数 = 0) を報告に書いて push してください。
