# 1.35.0 emmeans: 比較の矢印 (`plot(emm, comparisons = TRUE)`) の報告

作業ブランチ dev/arrows-1.35 (土台 568b683c)。**実装した。** 前のエージェントが「R の重みが文書になく再現できない」として
止めた矢印の規則を、設計した入力の実験 2 回 (指示の上限) で出力から特定し、R の 3 つの実験のすべての矢印を 1e−13 で
再現した。記録は `experiments/feat135-arrows-log.md` (外れた候補も時系列で)。R・emmeans のソースは読んでいない
(`:::` も不使用)。読んだのは CRAN の vignette "xplanations" の "Comparison arrows" の節 (HTML を取得) だけ。

## 特定した R の規則

by の群ごとに、平均を昇順に並べ、e_ij = ペアごとの比較の信頼区間の半幅 (plot の `adjust`、既定 tukey、水準 1 − `alpha`、
線形予測子の尺度)、d_ij = m_j − m_i として:

1. 矢印の長さは次を最小にする: Σ_{i<j} w(d_ij/e_ij) (R_i + L_j − e_ij)² + Σ_i [(L_i − T_i)² + (R_i − T_i)²]。
   T_i = (平均 i が関わる e の最小値) / 2、w(x) = [x · max(3, 13 − 20 (x − 1)²)]² (w(0) = 0 なので同点の対は効かない)。
2. 先端が最低 (最高) の平均を越える矢印は、範囲を両端で 2% 広げた端まで**伸ばす・縮める** (単なる切り詰めではない)。
3. 最低と同点の平均の左の矢印、最高と同点の平均の右の矢印は NA (5e−16 の差も同点)。
4. 警告: 有意 (d > e) なのに R_i + L_j ≥ d、または有意でないのに R_i + L_j < d の対ごとに
   `Comparison discrepancy in group "g", A - B:\n    Target overlap = t, overlap on graph = o`。t = (e − d)/e、
   o = (R_i + L_j − d)/(R_i + L_j)、どちらも小数 4 桁に丸める (o の分母が e でないことは vignette の例でだけ分かった)。
5. 負の矢印: `Aborted -- Some comparison arrows have negative length!\n(in group "g")` で止まる。
6. 個々の平均の SE と水準の順序には依らない。e が等しいときの特別扱いはない (極限として e/2)。

見つけ方 (詳細は記録): emmobj で d と e を独立に決めた入力 (実験 1: 尺度・平行移動・e の摂動・中央や上端の平均の移動、
実験 2: 個々の SE・順序・e13 の細かい刻み・平均を e から遠ざけた場合・2% の端・tukey/alpha/df)。平均を e から遠ざけると
残差が消え、制約の解の直線上の選択が T_i = min_j e_ij/2 への引き寄せで 3 つの区間すべて正確に説明できた。k = 3 の各場合で
正規方程式 4 本から重み 3 つを解くと 4 本目が 1e−15 で成り立ち (形が正しい)、重みが d/e だけの関数になり、
w/x² が |x − 1| だけに依ること (0.8 と 1.2 で同じ) から式が出た。

## 足したもの

- `emmPlotData` のオプション `comparisons` (既定 false)、`comparisonAdjust` (R の plot の `adjust`、既定 tukey)、
  `alpha` (既定 0.05)。行に `lcmpl`・`rcmpl` (R の NA は NaN)。`meta.warnings` (新しいフィールド、R の警告の文。
  矢印を求めないときは空の配列)。負の矢印は R と同じ文のエラー。`type: "response"` では先端を逆変換。
- 内部の `comparisonArrows` (src/plot/emmeans.ts、@internal、entries からは出さない)。新しい export はないので
  NOT_IN_DEMO_YET への追加はなし。
- TSDoc (オプションと emmPlotData の説明と @example)、日本語 API の訳 7 項目 (docs/ja/api/plot-data.json)、
  `option-keys --write` (EMM_PLOT_DATA_KEYS)、`test/comparisons.json` の emmPlotData に 2 件、docs/plotting.md と
  docs/ja/plotting.md に 1 文。
- oracle `oracle/arrows135.R` (実験 1・2 の写し `oracle/_arrows135-1.R`・`-2.R` を流す) → `test/fixtures/arrows135.json`
  (実験の出力と同一を確認)。試験 `test/arrows135.test.ts` (124 件)、`test/arrows135edge.test.ts` (10 件)。
- 挙動の文書 `oracle/emmeans-behaviour.md`: 「What R does」の矢印の段落を規則に置き換え、Choice 31 を「実装した」に
  書き換え、Choice 32 (細部) と「Departures」に追記。

## Choices (すべて推奨どおりに決めた (ユーザーの確認待ち))

- 31 実装する (R の規則で)。名前: `comparisons`、`comparisonAdjust` (emmPlotData の `adjust` は既に R の `int.adjust`
  なので別名)、`alpha`。警告は `meta.warnings`、負の矢印はエラー (R と同じ)。
- 32a 同点の許容: |m_i − 最低| ≤ 1e−12 × max(|最低|, |最高|, 範囲)。R の許容は不明 (5e−16 は同点扱い)。
- 32b 重みの d/e を 1e4 で頭打ち (w ≤ 9e8)。R の矢印は d/e = 20 までしか見ていない。頭打ちしないと正規方程式の条件数が
  悪化し、1e6 離れた平均で NaN、k = 2 でも桁落ちした (最初の版で実際に起きた)。差は約 1e−9。
- 32c 平均や誤差の幅が有限でない・幅 0 (推定できない平均、完全なあてはめ) の群は矢印なし (NaN)。R は未確認。
- 32d `type: "response"` の先端は逆リンクをそのまま適用 (減少する逆変換でも入れ替えない)。R は log でだけ確認。
- 32e 警告の有意の判定は d > e (vignette の規則)。d = e が丸めの差で揺れる対は R と同じく警告が出たり出なかったりする。

## R との照合

- 規則そのもの (R の記録した e を与えて `comparisonArrows`): 実験 1・2 の 85 件と実験 3 の 16 件で 1e−11 以内 (実際は
  1e−13 程度)、警告の対と 2 つの数、負の長さの 4 件。alpha = 0.1 の 1 件は R の記録した対が 95% なので qtukey の比で
  直して 1e−8。vignette の例 (ρ = 0, 0.3, 0.6) と警告 (ρ = 0.6) も一致。
- 端から端まで (実験 3 の lm・glm から `emmPlotData`): 2〜6 平均、同点、離れた平均、`comparisonAdjust` none・
  bonferroni (1e−12)、`alpha` 0.1、区間の `adjust`、`~ G | H` (by の群)、`~ G * H`、poisson glm の link と response。
  tukey は 4e−9 以内 (誤差の幅が R の qtukey の精度 約 1e−9 を持つため。既存の test/emmeans123.test.ts の区間と同じ扱い)。
- 照合の途中で見つかった**既存の違い** (1.23.0 から、矢印ではない。直していない): emmPlotData は df Inf でも区間の列を
  `lower.CL`/`upper.CL` と呼ぶ (R は `asymp.LCL`/`asymp.UCL`)。`type: "response"` の `SE` は逆変換した SE (R の plot の
  データは線形予測子の SE のまま)。試験では前者を名前の対応で、後者を SE の列を除いて比べた。差異 DB の項目案を下に書いた。

## 端のケースの点検

点検済み (test/arrows135edge.test.ts、R の不変性による):
- 尺度: 応答 × 1e±150、1e±300 で矢印も同じ倍率 (1e−12)。大きな共通の値: + 1e8 で不変 (1e−7、平均の丸め)。
- 重み: すべて 1e±200 で不変、重み 0 と欠測はその観測を除いたのと同じ。
- 同点: 最低・最高との同点 (R と照合済み)、全部同じ平均 (すべて NaN、警告なし)。
- 退化: 平均 1 つ (矢印なし)、2 つ (e/2、2% の端で制限)、誤差の幅 0 (完全なあてはめ)、推定できない平均 (群ごと NaN)。
- 分離: ロジスティック glm の分離 (巨大な SE) で有限。
- 極端な d/e (1e6〜1e200): 有限で R_1 + L_2 = e_12 を満たす。
- 多数の水準: 60 平均 (1770 対、bonferroni) で約 0.5 秒。

未点検: 減少する逆変換 (inverse リンクなど) の `type: "response"` の先端の向き、nesting のある格子、regrid した格子、
`mvt` の調整 (乱数)、by の群が 1 平均だけの場合の R の出力、200 水準以上の速さ (tukey の 2 万対の区間が重い)。

## 残ったもの

- 上の未点検の項目。
- 既存の違い 2 つ (lower.CL の名前、response の SE) は直すかどうかユーザーの判断 (直すと既存の利用者の列名が変わる)。
- デモの例 (統合で)。

## 差異 DB の本文の案

**D0843 の書き換え** (推定周辺平均、"Not offered"): 前のエージェントの案 (emmeans-done.ja.md) から
「`plot(emm, comparisons = TRUE)` の比較の矢印」を削り、括弧の中の 1.35.0 の列挙に「比較の矢印 (`emmPlotData` の
`comparisons`)」を足す。英語版は "the comparison arrows of plot(emm, comparisons = TRUE)" を同様に移す。

**新項目 (矢印の細部)**:
- en: `- **Comparison arrows** (emmPlotData's comparisons, 1.35.0): R's rule, which emmeans does not document, was found from its outputs and is reproduced to 1e−13. Different: the weight's d/e is capped at 1e4 (R's grows without bound; the arrows then differ by about 1e−9), means within 1e−12 of the range's size count as tied with the lowest or highest (R's tolerance is not known), and a group with a non-finite mean or margin of error, or a margin 0, gets no arrows instead of R's result (not checked).`
- ja: `- **比較の矢印** (emmPlotData の comparisons、1.35.0): emmeans が文書にしていない R の規則を出力から特定し、1e−13 で再現します。違い: 重みの d/e を 1e4 で頭打ちにします (R は上限なし。矢印の差は約 1e−9)。範囲の大きさの 1e−12 以内の平均は最低・最高と同点とみなします (R の許容は不明)。平均や誤差の幅が有限でない、または幅が 0 の群には矢印を付けません (R は未確認)。`

**新項目 (既存の emmPlotData の違い、1.23.0 から)**:
- en: `- **emmPlotData's columns** (1.23.0): the interval limits are named lower.CL and upper.CL also with df Inf (R: asymp.LCL and asymp.UCL), and with type "response" the SE column is the back-transformed SE (R's plot data keep the SE of the linear predictor).`
- ja: `- **emmPlotData の列** (1.23.0): df が Inf でも区間の列を lower.CL・upper.CL と呼びます (R は asymp.LCL・asymp.UCL)。type "response" では SE の列が逆変換した SE です (R の plot のデータは線形予測子の SE のまま)。`

## CHANGELOG の案 (英語)

- `emmPlotData`: the comparison arrows of R's `plot(emm, comparisons = TRUE)` (`comparisons`, `comparisonAdjust` for R's
  `adjust`, `alpha`): the columns `lcmpl` and `rcmpl`, R's discrepancy warnings in `meta.warnings`, and R's error for a
  negative arrow. emmeans documents only an "ad hoc weighted regression"; the rule (the weights, the targets, the 2%
  limits) was found from R's outputs and reproduces R's arrows to 1e−13 (about 1e−9 with tukey, from qtukey).

## README・ROADMAP の更新の案

- README.md / README.ja.md の R 対応表の `emmeans::plot.emmGrid()` の行: 「推定周辺平均と信頼区間の描画用データ」→
  「推定周辺平均と信頼区間、比較の矢印 (`comparisons`) の描画用データ」(英語版: "... and the comparison arrows")。
- ROADMAP.md / ROADMAP.ja.md「決めて含めていないもの」: 前のエージェントの案では推定周辺平均の行に比較の矢印だけが
  残っていた。矢印も 1.35.0 で入ったので、**推定周辺平均の行を削除**する (または「1.35.0 ですべて足した」と書き換える)。
  英語版も同様。除外の文案は不要になった。

## 確認

- `npx tsc --noEmit -p tsconfig.json`: エラー 0。
- 全体の `npx vitest run`: 825 ファイル中 2 件が失敗、8619 件通過。失敗の 1 つは許された demo.test の CHANGELOG の検査
  (bootMerLmer が Unreleased にない)。もう 1 つは test/fuzz135-realdata.test.ts の 120 秒の時間切れ (全体の実行と
  もう 1 体の R が重なった負荷のため)。単独で流し直すと 42 秒で通った。
- `npx --yes typedoc@0.28.20 --emit none`: 警告 0 (exit 0)。
- `node scripts/api-ja-extract.mjs`: 未訳 0、stale 0。
- `node scripts/option-keys.mjs --dry-run`: 変更 0 ("0 changed files")。

## コミットの一覧

- 25d7343b 1.35.0 arrows: experiments 1-2 and the log (R's rule of the comparison arrows found from its outputs)
- 3bb6d619 1.35.0 arrows: emmPlotData's comparison arrows (comparisons, comparisonAdjust, alpha) by R's rule; oracle
  arrows135, tests, behaviour doc (Choices 31-32), docs and Japanese API
- (この報告) 1.35.0 arrows: the report (briefs/features-1.35/arrows-done.ja.md)
