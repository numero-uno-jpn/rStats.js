# rStats-CS 統計的意味の追加 desk review（2026-12-14）

対象 branch: `docs/rstats-common-spec-plan`
対象: 初期監査後に追加された38 draft contracts（distribution 33、hypothesis tests 5）
方式: 38仕様 JSON 全件の静的読解。発見した不整合と選択した関数について、対応する TypeScript 宣言・TSDoc・実装記述を追加照合
実行検証: 未実施。Vitest、Ajv、TypeScript Compiler API、R oracle、CI は実行していない。

## 1. 対象

### Distribution（33）
`dcauchy` / `pcauchy` / `qcauchy`、
`dlnorm` / `plnorm` / `qlnorm`、
`dweibull` / `pweibull` / `qweibull`、
`dpareto` / `ppareto` / `qpareto`、
`dtriang` / `ptriang` / `qtriang`、
`dlaplace` / `plaplace` / `qlaplace`、
`df` / `pf` / `qf`、
`dlogis` / `plogis` / `qlogis`、
`darcsine` / `parcsine` / `qarcsine`、
`dinvgamma` / `pinvgamma` / `qinvgamma`、
`dkumar` / `pkumar` / `qkumar`。

### Hypothesis tests（5）
`corTest`、`fisherTest`、`chisqTest`、`ksTest`、`wilcoxTest`。

## 2. 修正した仕様上の不整合

以下は runtime behavior の変更ではなく、仕様記述と現行実装の対応を正したもの。

1. **Log-normal CDF**: `plnorm` の説明に density の記述が混入していたため、非正の評価点に対する CDF の境界記述に修正。
2. **Weibull CDF / quantile**: `pweibull` と `qweibull` に density の端点説明が混入していたため、CDF の端点と quantile の非負性・確率端点処理に修正。
3. **Pareto CDF / quantile**: `ppareto` と `qpareto` に density の支持域説明が混入していたため、それぞれ CDF の境界と quantile の下限に修正。
4. **Laplace quantile**: `qlaplace` に density / CDF の無限 scale の説明が混入していたため、実装の極限に対応する quantile の振る舞いに修正。
5. **F distribution option defaults**: `df` に CDF 用の `lowerTail` / `logP` が、`pf` / `qf` に density 用の `log` が既定値として誤記されていたため、各関数の実際の options に合わせて修正。
6. **Triangular mode**: `dtriang` の `c` が「nullish なら既定値」とされていたが、数値 option の null は欠損値として NaN に正規化される。既定値が使われるのは省略時であることを明記。

## 3. 統計的意味の確認メモ

- Cauchy、log-normal、Weibull、Pareto、triangular、Laplace、F、logistic、arcsine、inverse-gamma、Kumaraswamy の各 density / CDF / quantile の役割、支持域、主要パラメータ、tail / logP の役割を仕様単位で確認した。
- 非標準・プロジェクト提供分布（arcsine、inverse-gamma、Kumaraswamy 等）は、R base の関数名から存在を推測せず、仕様に記載された公開実装との対応として扱う。R oracle がないものを R 互換検証済みとは扱わない。
- `corTest` は Pearson / Kendall / Spearman、formula overload、exact 条件、片側仮説、Pearson 区間の適用範囲を確認。
- `fisherTest` は固定周辺度数、2×2 と r×c の違い、mid-p、Monte Carlo、オッズ比・区間の条件を確認。
- `chisqTest` は goodness-of-fit / independence、Yates、Monte Carlo、N−1 option、期待度数警告を確認。
- `ksTest` は one-sample / two-sample / formula overload、exact の既定条件、ties と警告を確認。
- `wilcoxTest` は signed-rank / rank-sum、exact の既定条件、ties / zeros の条件付き分布、continuity / Edgeworth、Hodges–Lehmann 区間の条件を確認。

## 4. 残る限界

- これは first-pass desk review であり、全38仕様の全条項を実装・テスト・fixture・oracle に一行ずつ突合した完全監査ではない。
- 分布33件の verification metadata は主に共通の property / fuzz test への参照であり、個別の oracle fixture がない仕様が多い。参照先の存在・実行・各境界の網羅は今回確認していない。
- 仮説検定5件はテスト・fixture の参照を持つが、すべての数式・警告・例外・境界値を oracle 出力で再照合したものではない。
- 全88仕様の schema validity、宣言整合性、数値的正しさ、R との一致は未検証。すべて draft のままとする。
- 見つけた修正は仕様 JSON のみ。統計計算コードや runtime API は変更していない。
