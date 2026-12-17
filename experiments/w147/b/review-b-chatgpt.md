# 1.47.0 B (report) / C1・C2・C3・C5 独立コードレビュー

- 対象ブランチ: `chatgpt/w147-review-b`
- 実装基準: `d3e9c6f701f994de41556c74b3197a71efa95cd6` (レビュー資料を加えた土台コミット `dcd0e66bcf734100b2224201e259c1a19f4b0ce7` の親)
- 差分: `experiments/w147/review-b.diff` (src のみ)
- 範囲: B、C1、C2、C3、C5。C4 は対象外。
- 方法: 差分全体、関連する実装ファイル、設計書、既存テスト、実装報告と検査記録、指定された print reference を静的に照合した。コードは変更していない。

## 1. 所見一覧

| ID | 重さ | 対象 | 要約 |
|---|---|---|---|
| RB1 | medium | B | 相関係数・η²の CI で APA の先頭ゼロ省略が適用されない |
| RB2 | medium | B | repeated-measures の効果量対応付けで `groups` を無視し、重複 term の効果量をすべて落とす |
| RB3 | medium | B | `Eta2_generalized`・`Omega2_partial`・`Epsilon2_partial` を認識せず、効果量を表示しない |
| RB4 | medium | B | 実際の二自由度名 `num df` / `denom df` を認識せず、F 検定の df を落とす |
| RB5 | medium | B | `pDigits: 2` で実値 .001 が `p = .00` になる |
| RB6 | medium | B | 任意の信頼水準を整数パーセントに丸め、異なる水準を誤表示する |
| RB7 | medium | C3 | 有効研究数 `k=0` が1行でもあると、表全体の k と heterogeneity を誤って省略する |
| RB8 | low | B / ja | 日本語の平均差・効果量 CI に設計書の期待と異なる空白が入る |
| RB9 | low | B / es, fr, pt | Welch の語順が「de Welch t」となり、各言語で不自然 |

以下、再現条件と期待・実際を示す。

---

## 2. B — report の数値・対応付け

### RB1 — medium — 相関係数・η²の CI で先頭ゼロが残る

- **場所:** `src/format/report.ts:75, 144, 208-210`
- **要約:** 点推定値では先頭ゼロを省く相関係数・η²について、CI の上下限には通常の数値 formatter を使っているため、CI だけ先頭ゼロが残る。
- **再現:**
  ```ts
  const x = {
    method: "Pearson's product-moment correlation",
    statistic: 2.5, statisticName: "t",
    parameter: 28, parameterName: "df",
    pValue: 0.024, estimate: 0.42, estimateNames: "cor",
    confInt: [0.08, 0.67], confLevel: 0.95,
  };
  report(x);
  ```
- **期待と実際:** 設計書の Pearson r fixture は `95% CI [.08, .67]`。実装は `95% CI [0.08, 0.67]` を出す。点推定値は `r = .42` なので同じ文の中でも不統一になる。ANOVA の `Eta2_partial` なども点推定値は `number(..., true)` で先頭ゼロを省く一方、CI の lower/upper は `number(...)` なので、例えば 0.10 / 0.55 が `[0.10, 0.55]` になる。
- **確かさ:** 確実。CI の共通 formatter と相関・ANOVA の呼び出しを確認した。APA 7 の leading-zero 規則および設計書 5 節・6 節の期待に反する。

### RB2 — medium — repeated-measures の効果量照合で groups を無視する

- **場所:** `src/format/report.ts:199-200`
- **要約:** 効果量表との対応付けを term 名だけで行い、`AnovaEffectSizeTable.groups` を参照しない。重複 term 名では `matches.length === 1` を満たさず、層を区別できる情報が効果量表にあっても効果量をすべて省略する。
- **再現 (shape fixture):**
  ```ts
  const a = {
    colNames: ["Df", "F value", "Pr(>F)"],
    rowNames: ["W", "W", "Residuals"],
    table: [[1, 2, 0.2], [1, 3, 0.1], [10, NaN, NaN]],
  };
  const es = {
    colNames: ["Eta2_partial"],
    rowNames: ["W", "W"],
    groups: ["id", "id:W"],
    table: [[0.2], [0.3]],
    warnings: [],
  };
  report(a, { effectSize: es });
  ```
- **期待と実際:** 設計書 B 4 節は、repeated-measures で rowNames が重複する場合に groups も照合し、一意に対応する行へ効果量を付けるとしている。実装は term 名の一致が2件ある時点で両方を捨て、`groups` は一度も読まないため、どちらの F 文にも η²p を追加しない。
- **確かさ:** 確実。コード上の分岐は明確。なお、`AnovaTable` 自体には groups がないため、実際の strata 付き入力をどの adapter で渡すかも設計上の確認点だが、少なくとも実装は effect-size table の groups を利用していない。

### RB3 — medium — 実際の ANOVA 効果量列名を一部認識しない

- **場所:** `src/format/report.ts:202-203`
- **要約:** 認識する列名が `Eta2_partial`、`Eta2`、`Omega2`、`Epsilon2` に限られ、効果量 API が実際に返す `Eta2_generalized`、`Omega2_partial`、`Epsilon2_partial` を無視する。
- **再現:**
  ```ts
  const a = {
    colNames: ["Df", "F value", "Pr(>F)"],
    rowNames: ["A", "B", "Residuals"],
    table: [[1, 2, 0.2], [1, 3, 0.1], [10, NaN, NaN]],
  };
  const es = {
    colNames: ["Omega2_partial", "CI", "CI_low", "CI_high"],
    rowNames: ["A"],
    table: [[0.2, 0.95, 0.05, 0.4]],
    warnings: [],
  };
  report(a, { effectSize: es });
  ```
- **期待と実際:** `omegaSquared()` の複数 term・既定 partial 設定では `Omega2_partial`、`epsilonSquared()` では `Epsilon2_partial` が列名になる。generalized eta squared は `Eta2_generalized` になる (単一 term と strata の場合も含む)。これらは設計書が「実在する列だけを追加」とした対象だが、report は列名を見つけられず効果量を出さない。上記 fixture では F 文だけが返り、ω²とその CI が欠落する。
- **確かさ:** 確実。`src/htest/effectSize.ts:490, 557` の列名生成と report の許可リストを照合した。

### RB4 — medium — 実際の二自由度名を認識せず F 検定の df を落とす

- **場所:** `src/format/report.ts:150-152`
- **要約:** df 名の正規表現は `numerator df` / `denominator df` を許すが、公開 API が実際に返す `num df` / `denom df` を許さない。
- **再現:**
  ```ts
  report(varTest([1, 3, 2, 5, 4], [2, 9, 4, 12, 7, 1]));
  ```
- **期待と実際:** `varTest()` は `parameter: [4, 5]`、`parameterName: ["num df", "denom df"]`、`statisticName: "F"` を返す。設計書 3・4 節の規則なら `F(4, 5) = 0.14, ...` と df を表示する。実装の正規表現は名前を拒否するため、`F = 0.14, ...` となり df が消える。同じ短縮名を使う `onewayTest()` と Quade test の二自由度も同じ問題になる。
- **確かさ:** 確実。`varTest.ts` の公開 result shape と `report.ts` の照合名を直接確認した。

### RB5 — medium — pDigits=2 で p=.001 が .00 になる

- **場所:** `src/format/report.ts:72`
- **要約:** 実値が .001 以上なら常に指定桁数へ丸めるため、`pDigits: 2` では .001 が `.00` になり、ゼロの p 値のように見える。
- **再現:**
  ```ts
  report({
    method: "t test", statistic: 2.1, statisticName: "t",
    parameter: 9, parameterName: "df", pValue: 0.001,
  }, { pDigits: 2 });
  ```
- **期待と実際:** 設計書 5 節は .001 ちょうどを `p = .001` と明記し、`p = .000` を禁止している。実装は `p < .001` の分岐に入らず、2桁の `toFixed` によって `p = .00` を出す。.0014 も同様に `.00` となる。pDigits=2 と .001 境界の優先規則を定め、ゼロ表示を避ける必要がある。
- **確かさ:** 確実。数値の丸め経路から再現できる。既存テストは .0095 を2桁に丸めるケースを検査するが、.001 境界との組み合わせを検査していない。

### RB6 — medium — 信頼水準を整数パーセントに丸める

- **場所:** `src/format/report.ts:80, 114, 161, 209`
- **要約:** 信頼水準の百分率を常に小数0桁で表示するため、実際の水準と異なる数値を報告する。
- **再現:**
  ```ts
  report({
    method: "t test", statistic: 2.1, statisticName: "t",
    parameter: 9, parameterName: "df", pValue: 0.02,
    confInt: [0.1, 0.8], confLevel: 0.925,
  });
  ```
- **期待と実際:** 結果の実際の信頼水準は 92.5%。実装は `number(level * 100, 0)` を使うため `93% CI` と表示する。0.999 なら `100% CI` となる。HTest の通常 CI、平均差 CI、Cohen's d/g CI、ANOVA 効果量 CI の各経路に同じ整数丸めがある。設計書 5 節は実際の confidence level を表示するとしている。
- **確かさ:** 確実。各経路の formatter 呼び出しを確認した。

---

## 3. B — locale

### RB8 — low — 日本語の平均差・効果量 CI の空白が fixture と不一致

- **場所:** `src/format/report/ja.ts:7, 10`
- **要約:** `meanDiffCi` と `effectCi` の日本語文言に、設計書の期待文にはない空白が入る。
- **再現:** paired t-test と Cohen's d を `localeJa()` で report する。
- **期待と実際:** 設計書 6 節の期待は `平均差の95%信頼区間 [...]`、`d の95%信頼区間 [...]`。実装辞書はそれぞれ `平均差の95% 信頼区間 [...]`、`d の 95% 信頼区間 [...]` を生成する。日本語の他の句読点・数値の小数点は維持されているが、この2文言は fixture と一致しない。
- **確かさ:** 確実。辞書文字列と設計書の期待文の差。

### RB9 — low — Spanish/French/Portuguese の Welch 表現の語順

- **場所:** `src/format/report.ts:153`、`src/format/report/es.ts`、`fr.ts`、`pt.ts`
- **要約:** report は全 locale で `d.welch + symbol` の順に連結する一方、es/fr/pt の辞書は `"de Welch "` を前置するため、出力が「de Welch t」となる。
- **再現:** 設計書の Welch t fixture を `locale: { tag: "es" ... }`、`fr`、`pt` で report する。
- **期待と実際:** 各言語の自然な語順は `t de Welch`。実装は `de Welch t` を生成する。英語・日本語・ドイツ語・中国語・韓国語の Welch 表現はこの語順問題を起こさない。
- **確かさ:** 確実。文字列連結順と3辞書の値から判断した。

---

## 4. C1 — glmSummary

<badge color="success">所見なし</badge>

確認した範囲:

- `glmSummary()` は `family/nullDeviance/dfNull/deviance/aic/iter` を `given` からコピーしており、scaledView の値から再計算していない。
- 重み・offset は元の fit に反映済みの値をコピーする経路で、summary の `dispersion` オプションは係数表・分散関連の計算にのみ使われ、コピー対象の fit statistics を書き換えない。
- `statisticName` は dispersion が推定された場合に `"t value"`、固定または指定値の場合に `"z value"` となる実装と整合し、format の estimated/given/fixed 分岐も確認した。
- quasi family の NaN AIC は追加欄だけ `NA` に変換する。一般の NaN 表示には波及しない。
- 8 locale の GLM 追加 message、旧 serialized summary で追加欄を出さない fallback、係数表を一度だけ出す layout を確認した。

参照: `src/models/glm.ts` の `GlmSummary` / `glmSummary()`、`src/format/families.ts:498-530`、8 locale の追加 message、`test/format-w147.test.ts`、指定された binomial print reference。

## 5. C2 — timepoints

<badge color="success">所見なし</badge>

確認した範囲:

- family 判定は `curveNames` と `times` の配列、および `est/var` の行数・各行の列数が一致することを要求する。
- family は `cuminc` より前に登録され、generic array/matrix family に先取りされない。
- `est` と `var` を別々の表にし、curveNames を行名、times を列名として元の順序で使う。
- NaN だけをこの family のセル表示で `NA` に変換し、Infinity などは通常 formatter に委ねる。result の配列は変更しない。
- warningBlocks の保持、指定 print reference の曲線名・4×4 shape・時点20の NA を確認した。

参照: `src/format/families.ts:575-600`、`src/models/competingRisks.ts` の timepoints result、`test/format-w147.test.ts`、`experiments/w147/c-studio/print-reference.txt`。

## 6. C3 — metacum / metainf

### RB7 — medium — k=0 があると全行の k と heterogeneity が消える

- **場所:** `src/format/families.ts:773-780`、`src/meta/metaextra.ts:405-406`
- **要約:** format 側の `hasK` が全ての k に `v >= 1` を要求する。ところが sequenceOf は `f.k` をそのまま格納し、metaCore は有効研究がない段階に `k=0` を返す。そのため k=0 の行が1つあるだけで、配列全体を「旧 object で k がない」と扱ってしまう。
- **再現 (format family の shape):**
  ```ts
  format({
    studlab: ["A", "B", "C"], action: "add",
    k: [0, 1, 2],
    TE: [0, 0.2, 0.3], seTE: [0.1, 0.1, 0.1],
    lower: [-0.2, 0.0, 0.1], upper: [0.2, 0.4, 0.5],
    pval: [1, 0.04, 0.01],
    tau2: [NaN, NaN, 0.02], I2: [NaN, NaN, 0.25],
    warnings: [],
  });
  ```
- **期待と実際:** k=0 は有効な「まだ有効研究がない」段階であり、k=0/1 の heterogeneity 3欄は `.`、k=2 の3欄は値を表示し、各行の label に `k=0/1/2` を表示する。実装は `hasK=false` となり、3行すべての label から k を省き、k=2 の heterogeneity まで `.` にする。実際の metacum でも、最初の study に weight がなく、後続 study に有効値がある場合に同じ形の k 配列が生じる。
- **確かさ:** 確実。metaCore の空配列時 `k=0`、sequenceOf の `out.k.push(f.k)`、format の `v>=1` 条件を照合した。

その他の C3: k を rows.length で代用せず refit の `f.k` を格納すること、k<2 で tau²/tau/I² の内部値を NaN のまま維持すること、旧 object で k がない場合に誤った i+1 を表示しないことは確認した。

## 7. C5 — exponentiate / backtransf

<badge color="success">所見なし</badge>

確認した範囲:

- `auto` は既存の ratio measure (OR/RR/HR/IRR/ROM) のみ変換、`always` は全 measure を変換、`never` は変換しない。
- 既知 non-ratio の `exp(sm)`、未知/欠落 measure の `exp(TE)`、ratio measure の label、`never` 時の `lnOR` 等を確認した。
- `backtransf:true/false` は auto/never に対応し、`exponentiate` と同時指定した場合は RangeError。
- `format/print/toBlocks` の option keys と runtime validation を確認した。
- meta summary (pooled / prediction / study-level)、metaInfluence、metaSubgroup、trimfill の各 layout で TE と lower/upper のみを指数変換し、SE・heterogeneity・Q・p・weights を変換しない。
- 8 locale の format message に追加 key があり、旧 backtransf 既定動作を維持する。

参照: `src/format/exponentiation.ts`、`src/format/index.ts`、`src/format/families.ts:664-795`、8 locale の format dictionaries、`test/format-w147.test.ts`。

## 8. 互換性・試験・レビュー範囲

- 既存 `backtransf` の true/false と既定 auto の意味、旧 serialized GlmSummary / MetaInfluenceResult の fallback、format の他 family に対する新しい option の影響、result 入力を mutate しない経路を静的に確認した。追加の互換性所見はない。
- `test/report-w147.test.ts` と `test/format-w147.test.ts` を読み、実装報告・check-1〜check-5 の記録と照合した。今回の所見は既存テストでカバーされていない境界・shape である。
- **ローカルの TypeScript compiler / Vitest はこの GitHub connector セッションから実行できないため、実行結果は未確認。** 既存の実装報告にも実行未確認と記録されている。したがって「全テスト通過」とは主張しない。上記は差分と関連コードの静的レビュー結果である。

## 9. クリーンルームの確認

R、R のパッケージ、GPL のソースコードは読んでいない。R 関数本体の表示・ミラー・引用も参照していない。関数本体を思い出して記述・転記していない。使用したのは、この repository の差分・実装・型・設計書・テスト・検査記録・指定された R print reference と、設計書に記載された公開 APA 7 書式規則のみ。今回、関数名だけのウェブ検索は行っておらず、外部検索結果のソース抜粋も使用していない。
