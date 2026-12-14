# rStats-CS 統計的意味の静的監査記録（2026-12-14）

対象ブランチ: `docs/rstats-common-spec-plan`

## 監査対象

- 関数仕様: 現行88件（全件 draft）。本監査の対象は初期50件
- 共通型: 現行197件（本監査時点の初期 registry は153件）
- 仕様形式: rStats-CS 0.1.0
- 対象範囲: 50仕様の意味説明・overload・error/warning・verification metadata の一覧点検、既存 A.90–A.109 の設計記録確認、および chi-squared 3関数の重点的な実装・境界レビュー
- 監査の限界: 全50仕様の全条項を実装・テストと一行ずつ突合した完全監査ではない。分野別の統計的論点と不足の可能性を記録した静的 desk review である。
- 実行検証: 未実施。本記録は数値計算の正しさや R との数値一致を証明しない。

## 関数別の監査対象

| 分野 | 関数 |
|---|---|
| hypothesis-tests | tTest, pAdjust, shapiroTest, binomTest |
| distributions | dnorm, pnorm, qnorm, pt, qt, dt, dgamma, pgamma, qgamma, dexp, pexp, qexp, dunif, punif, qunif, dbinom, pbinom, qbinom, dpois, ppois, qpois, dbeta, pbeta, qbeta, dchisq, pchisq, qchisq |
| generalized-linear-models | glm |
| descriptive | sum, mean, variance, sd, median, range, prod, cumsum, diff, quantile, IQR, fivenum, rank, geometricMean, modes, meanAD, cov, cor |

## 監査観点と所見

監査対象の初期50仕様の metadata inventory では、全件に統計的意味の details と既存 test 参照があり、仮説検定3関数には hypotheses、GLM には条件付き warning 定義があることを確認した。fixture / oracle 参照のない仕様も多く、test path の存在だけで各条項の網羅性は保証されない。

### 分布関数（27関数）

- density / mass、CDF、quantile の役割を区別し、下側・上側 tail と log-probability の意味を個別仕様に記述している。
- Normal、Student t、Gamma、Exponential、Uniform、Binomial、Poisson、Beta、Chi-squared の各族を収録した。
- shape / rate / scale / df / ncp などのパラメータ制約、support、NaN、確率端点、退化境界を仕様の詳細に記録している。
- Chi-squared 3関数の追加レビューで、df = 0 の非心分布に原点の点質量 exp(−ncp/2) が存在することを明記した。density の値と点質量は別概念であることも dchisq の説明に加えた。
- qchisq について、ncp = +Infinity が一般に有効なパラメータではない一方、確率端点の処理が有限値チェックに先行する例外を記録した。
- ただし、各関数のすべての極限・subnormal 領域・丸め境界が prose だけで完全に網羅されているとはみなさない。数値的な確認は実行検証段階に残す。

### 記述統計（18関数）

- 欠損値除外、NaN 伝播、空入力、標本分母、trimmed mean、累積演算、差分 lag、確率定義、同順位処理、行列入力を関数別に記録している。
- quantile は Hyndman–Fan 9定義と既定 type、scalar / vector probability の違いを明示している。
- fivenum は Tukey hinges による五数要約であり、一般の分位点 type 7 と混同しない。
- rank は tie method、NaN の位置、random tie-breaking と乱数状態依存を区別している。
- cov / cor は vector と matrix の overload、Pearson / Spearman / Kendall、missing-value policy、pairwise-complete の制約を区別している。
- 未確認の実装差や極端値の丸めを推測で埋めない。oracle / fixture で裏付けられない事項は draft のままとする。

### 仮説検定（4関数）

- tTest は一標本・二標本・対応あり、等分散 / Welch、alternative、自由度、信頼区間を区別している。
- binomTest は exact binomial test、probability-ordering の両側 p 値、Clopper–Pearson interval、count の入力形を記録している。
- shapiroTest は Shapiro–Wilk の標本サイズ境界、欠損値処理、結果メタデータを記録している。
- pAdjust は各調整法、method alias、NaN preservation、比較数の境界を記録している。
- これらは関数名から推測したものではなく、既存の宣言・実装記述・テスト参照に基づく契約記述である。ただし実行による再確認は未実施。

### GLM（1関数）

- formula/data-frame と matrix の overload を分離し、family / link、naAction、weights / offset、IRLS の収束制御、警告、formula 専用 result fields を区別している。
- formula と matrix の引数・options・戻り値を同一視しない。
- family ごとの link の許容範囲や negative-binomial / quasi family の条件付き option を記録している。
- 収束・分離・境界推定などの数値挙動は、実行検証と追加のケース別監査が必要である。

## 監査で確認した文書・構造上の問題

1. README の冒頭 scope と Current coverage の件数が古かったため、50 draft / 4 hypothesis tests / 27 distributions / 18 descriptive / 1 GLM に更新した。
2. distribution の説明が beta と chi-squared に偏っていたため、収録する全9分布族を列挙する説明に修正した。
3. Chi-squared df = 0 の非心分布の原点点質量と qchisq の無限 ncp endpoint exception が仕様に不足していたため、dchisq / pchisq / qchisq の details を補った。
4. 仕様に参照されたテスト・fixture・oracle は traceability links であり、各条項の網羅的なテスト保証ではない。README の注意書きを維持する。

## 追加された38仕様の監査状態

本記録の初期監査後に、次の38仕様が追加された。これらは catalog 上すべて draft である。追加38仕様の first-pass desk review は別記録 `docs/design/rstats-cs-statistical-audit-followup.ja.md` に実施・記録した。

- 分布関数33件（既存分布族の density / CDF / quantile を拡張）
- 仮説検定5件: `corTest`、`fisherTest`、`chisqTest`、`ksTest`、`wilcoxTest`

追加仕様の first-pass review は統計的意味の完全監査や条項単位の実装照合を意味しない。追加仕様の存在や schema / declaration mapping の検査結果だけで verified とは扱わない。

## 残課題

- 全50仕様について、個々の数式・境界・エラー条件を実装本体とテストケースへ条項単位で再照合する作業は残る。今回の監査はその優先箇所を明確にする desk review であり、網羅的な独立監査を完了したという意味ではない。

- catalog は公開 API 全体を網羅していない。今回追加した `scripts/rstats-cs/report-coverage.mjs` と `npm run spec:coverage` により、package.json の公開 entry points に対する未収録 runtime function と common type の孤立を一覧化できるようにした。スクリプト自体はこのセッションでは実行していない。
- 共通型の direct-use / indirect-use / orphan 集計も同スクリプトで報告する。未使用型は直ちに削除せず、将来仕様用・共有型・不要型を人手で分類する。
- 全関数の R oracle 数値比較、境界値の実行、schema / TypeScript checker / Vitest / CI は未実施。
- すべての仕様は draft のまま。stable 化・main 統合・PR 作成は行わない。


## 2026-12-14 状態更新

- 現行 catalog は88 draft、common-types registry は197型。上記の詳細 desk review は初期50仕様と、別記録の追加38仕様 first-pass review からなる。
- 追加38仕様の JSON 全件について first-pass desk review は実施済み（別記録）。追加仕様の全条項を実装・テスト・oracle と照合する作業、および全88仕様の条項単位の完全監査は未完了。
- この更新では実行検証を行っていない。
