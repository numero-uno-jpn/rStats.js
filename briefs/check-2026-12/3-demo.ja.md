# デモ (demo/) の点検 (読み取りのみ)

- 対象: `rStats.js`、ブランチ dev/docs-check、HEAD 8d0fd158 (2026-12-02)
- 追跡下のファイルは一切変更していない。ビルドと試験は HEAD を `git archive` で書き出した複製 (`tmp/snap`、node_modules はシンボリックリンク) で行った
- 重要度: 高 = 利用者に誤りが見える・試験が嘘を言う / 中 = 欠落・不整合で直すべき / 低 = 体裁・保守性

## 0. 前提: 作業ツリーではビルドが通らない (情報)

- 作業ツリーで `npm run build` を実行したところ、`src/entries/regression.ts(254,38): error TS2305: Module '"../models/mle.js"' has no exported member 'MleParams'` で失敗した (別セッションが `MleParams` を export する変更を編集している途中。`src/models/mle.ts` も未コミットの変更あり)。デモの問題ではないが、この状態で `npm run test:browser` を流すと `dist/rstats.js` が無く ENOENT で落ちる
- そのため以下の 4. は HEAD の複製で実施した

## 1. デモが扱っていない export (src/entries/*.ts)

数え方: 各 entry の `export { ... }` の値の export (type を除く) を集め、examples.json の `js` に「関数として」現れるか (直前が `.` でない・直後が `:` でない、`...f(` のスプレッドは可) を調べた。フォームのある関数はすべて例にも現れるので、カバーの欠けは例だけで決まる。

| 分野 (entry) | 値の export | 例に出ない export |
|---|---|---|
| distributions | 127 | `setWarningHandler` |
| tests | 252 | `setWarningHandler` |
| mixed | 22 | `setWarningHandler` |
| multivariate | 25 | `caCoord`, `mjca`, `isoMDS` |
| その他 10 entry (special, descriptive, linalg, numerics, regression, timeseries, smoothing, causal, plot, emmeans) | — | なし |

### 1-1. NOT_IN_DEMO_YET が古く、説明と食い違っている — 高
- 場所: `test/demo.test.ts` 43 行 `const NOT_IN_DEMO_YET: string[] = ["caCoord", "mjca", "isoMDS"];`
- 問題: コメントは「前回のリリース以降に追加された export (次のタグで例を足す)」だが、この 3 つは **1.11.0** で公開済み (CHANGELOG 567 行、コミット 3be13f48)。1.33.0 まで 22 版のあいだ空になっていない。結果として試験は通るが、「すべての export がデモにある」という README の主張 (6 行「every function」、271 行) は偽で、試験もそれを見逃している。`sammon` は例があるのに同じ回の `isoMDS` だけ無い
- 提案: `ca` + `caCoord`、`mjca`、`isoMDS` の例を multivariate タブに追加して R の値を `npm run demo:r` で生成し、NOT_IN_DEMO_YET を空にする。さらに「NOT_IN_DEMO_YET の名前は CHANGELOG の Unreleased にしか無いこと」を試験で確かめると、次に古くなるのを防げる

### 1-2. setWarningHandler は NO_VALUE で除外 (情報・低)
- 場所: `test/demo.test.ts` 49 行
- 内容: 値を返さないので除外、という理由は妥当。ただし README の「every function」と厳密には合わない (1-1 と合わせて文言を直すなら一緒に)

### 1-3. 例はあるがフォーム (対話的な入力) が無い分野 — 中
- フォームがあるのは distributions・descriptive (quantile, ecdf, hist)・special・random・tests (t/chisq/fisher/wilcox/cor/pAdjust と 5 区分の 20 検定)・models (aov, TukeyHSD, lm のみ)・linalg・numerics (integrate, optimize, uniroot, grad, hessian、補間)・plots (21 図)
- survival・meta・multivariate・timeseries・causal・smoothing・emmeans・regression・mixed は **例のカードだけ** (値は固定)。README 383〜385 行の「Each form shows the equivalent R and JavaScript code for its inputs」「exercises every function」は、これらの分野では成り立たない
- 提案: README の文言を「フォームのある分野」と「照合済みの例だけの分野」に分けて書く。フォームを増やすなら利用者の多い lm/glm の式入力、survfit、rma から

### 1-4. Plots タブに図の無い plot の export — 中
- 場所: `demo/plotFigures.js`, `demo/plots.js`
- 問題: `/plot` の 29 export のうち 11 個は Plots タブの図に使われていない (例の数値だけ): `baujatPlotData`, `blandAltmanPlotData`, `coxphForestData`, `cusumPlotData`, `emmPlotData`, `emmipData`, `ewmaPlotData`, `labbePlotData`, `ordinalProbData`, `qccPlotData`, `survTableData`。1.23.0 以降 (emmeans, 順序モデル, meta 1.27, 管理図 1.28) の描画データが描かれていない
- 提案: 少なくとも `emmipData` (交互作用プロット)・`blandAltmanPlotData`・`qccPlotData`・`labbePlotData` の図を追加

## 2. 「Compare with R」の例が関数の数に比べて少ない分野

例の数 = その entry の export を 1 つ以上使う例の数 (例は全 369 件)。「1 例のみ」= ちょうど 1 つの例にしか出ない export の数。

| entry | export | 例 | 例/export | 1 例のみ | 例のあるタブ |
|---|---|---|---|---|---|
| timeseries | 102 | 26 | 0.25 | 93 | timeseries 24, survival 1, plots 1 |
| regression | 85 | 27 | 0.32 | 75 | models 25, numerics 1, tests 1 |
| smoothing | 27 | 10 | 0.37 | 26 | descriptive 5, numerics 2, models 2, timeseries 1 (専用タブ無し) |
| plot | 29 | 11 | 0.38 | 29 | plots 9 |
| descriptive | 72 | 31 | 0.43 | 62 | 主に descriptive |
| numerics | 19 | 9 | 0.47 | 18 | numerics 8 |
| multivariate | 25 | 13 | 0.52 | 20 | multivariate 9, descriptive 3 |
| special | 25 | 13 | 0.52 | 23 | special 11 |
| tests | 252 | 146 | 0.58 | 217 | tests 72, models 28, survival 19, meta 11 ほか |
| mixed | 22 | 14 | 0.64 | 18 | models 14 |
| distributions | 127 | 91 | 0.72 | 102 | distributions 39, random 33 |
| causal | 13 | 11 | 0.85 | 9 | causal 11 |
| emmeans | 12 | 11 | 0.92 | 7 | models 9 |
| linalg | 42 | 62 | 1.48 | 34 | linalg 27 ほか |

### 2-1. 時系列が最も薄い — 中
- 102 関数に 26 例。1.32.0 の FFT・核・スペクトル・ARMA 道具・状態空間 (30 前後の関数) はわずか 3 例 (`ts-fft-kernel-132`, `ts-spectrum-arma-132`, `ts-statespace-132`) に詰め込まれている
- 提案: 少なくとも fft/convolve、specPgram、arimaSim、structTS/tsSmooth を個別の例に分ける

### 2-2. 回帰 (/regression) と平滑化 (/smoothing) が薄い — 中
- regression 85 関数に 27 例。1.31.0 の mle と自己開始モデル 10 個は `mle-selfstart-131` 1 例に 17 関数、1.33.0 の ANOVA 補助 6 関数は `aov-helpers-free1way-133` 1 例 (しかも tests タブ)
- smoothing 27 関数に 10 例で、例は descriptive・numerics・models・timeseries に散らばり、Compare の絞り込みにも「平滑化」が無い (→ 3-3)

### 2-3. 1.29.0 以降は「1 版 1〜3 個の巨大な例」になっている — 中
- 1 例が使う export の数の上位: `mle-selfstart-131` 17、`influence-measures-129` 15、`power-pwr` 15、`splines-eda-133` 14、`ts-spectrum-arma-132` 13、`aov-helpers-free1way-133` 11 (js 1814 文字)、`clm-nominal-scale-tests` (js 2605 文字)
- 問題: 1 つでも値がずれると例全体が「不一致」になり、どの関数が原因か分からない。カードのコードも長く読みにくい。許容誤差も最も緩い関数に合わせられる (`mle-selfstart-131` は 1e-3 で、SS* の値のように 1e-12 で合うはずのものまで緩む)
- 提案: 関数のまとまりごとに分割し、許容誤差も例ごとに適切に

### 2-4. multivariate は例 9 件 (タブ上) — 低
- 1-1 の 3 関数が無いことに加え、factanal 以外の因子分析・rotation は `princomp-rotations-129` 1 例のみ

## 3. 文言 (英語・日本語・古い記述・README との名前の不一致)

i18n のキー: en 284・ja 284 で欠けは無く、`{0}` などの置換子も一致。ja が en と同じ値は 9 件 (jsDelivr, Observable Plot, Plotly.js, 関数名など) でいずれも訳さなくてよいもの。日本語表示で全 15 タブを開き、可視テキストに英文が残っていないことも確かめた (コード・数値・表を除き 0 件)。

### 3-1. index.html の meta description が古い — 中
- 場所: `demo/index.html` 7 行
- 問題: 「distributions, random numbers, hypothesis tests, models, meta-analysis, time series and plots」。survival、multivariate、causal、smoothing、emmeans、numerics、linalg が無い。検索結果・SNS の説明文に出る
- 提案: 分野を README の一覧に合わせて書き直す (または短く「every area of rStats.js」)

### 3-2. 分野の紹介文 (area.*.intro) が 1.29.0〜1.33.0 の追加を反映していない — 中
- 場所: `demo/i18n.js` の `area.models.intro` / `area.multivariate.intro` / `area.timeseries.intro` (英日とも)
- 問題:
  - models: mle と自己開始モデル (1.31)、ANOVA 補助 (proj, modelTables, alias ...、1.33)、影響の診断 (1.29)、スプラインの式 (bs/ns) に触れていない
  - multivariate: 主成分分析 (princomp)・回転 (varimax/promax)・mahalanobis/covWt (1.29)、sammon/isoMDS の名前が無い
  - timeseries: FFT・核・スペクトル・ARMA 道具・状態空間 (1.32) が無い
  - 平滑化 (loess, smoothSpline, スプライン, ppr) はどの紹介文にも出てこない
- 提案: CHANGELOG 1.29〜1.33 から追記 (英日とも)

### 3-3. /smoothing (1.30.0) と /emmeans の居場所がはっきりしない — 中
- 場所: `demo/areas.js` の `AREAS`、`demo/app.js` の `ALL_TABS`/`NEEDS`、`demo/examples.js` の `TABS`
- 問題: smoothing の専用タブが無く、`AREAS` のどの `entries` にも `@numero-uno-jpn/rstats/smoothing` が無い (「読み込む入口」に一度も出ない)。例は descriptive (loess, smoothSpline, runmed, ksmooth)・numerics (splines, ppr) に散在。README は Smoothing を独立した分野として載せている。emmeans は models の entries にあるので可
- 提案: smoothing タブを追加 (README と同じ分野分け) するか、少なくとも descriptive/numerics タブに入口と紹介文を出す。`test/demo.test.ts` の `Example.tab` 型と `test/browser/demo.mjs` のタブ一覧も合わせて更新

### 3-4. 例のタブの割り当てがちぐはぐ — 低
- `aov-helpers-free1way-133` (modelTables, proj など /regression) が tests タブ、`frailty-tt-split` (Cox の frailty・survSplit・tmerge) が tests タブ (survival ではない)、`splines-eda-133`・`ppr-133` が numerics タブ、smoothing の 4 例が descriptive タブ
- 提案: ANOVA 補助は models、frailty は survival、平滑化は 3-3 の新タブへ

### 3-5. 例の題名に版番号が残る (47 件) — 低
- 場所: `demo/examples.json` の title (英日)、例「Formula calls (1.22.0)」「Optimisation (1.31.0)」… 1.22.0〜1.33.0 の 47 件 (`rngkind-rounding` の「R 3.6.0」は R の版なので除く)。id にも `-129`〜`-133` の接尾辞
- 問題: 版が進むと「新機能」の印として古びる。題名は機能を表すべき
- 提案: 題名から `(1.xx.0)` を外す (id は r-results.json との対応があるので据え置きでよい)

### 3-6. README の分野名・説明とデモのタブ名の不一致 — 低
- README (英): 「Survival analysis」と「Diagnostic accuracy and method comparison」/ デモ「Survival and diagnosis」、「Multivariate analysis (/multivariate)」/「Multivariate」、「Plot data (/plot)」/「Plots」、「Smoothing」/ (タブ無し)
- README.ja: 「生存時間解析」「多変量解析」「描画用のデータ」/ デモ「生存時間と診断」「多変量」「描画」
- 日本語の中でも、タブ「メタ分析」と紹介文「ネットワーク・メタアナリシス」が混在 (README.ja は「メタ分析」)
- README 383〜385 行のタブの列挙 (「plot data, ...」) と 1-3 の「every function / each form」も実態とずれる
- 提案: タブ名を README の分野名に合わせる (例「Multivariate analysis / 多変量解析」) か、README 側をデモの名前に。「ネットワーク・メタ分析」に統一

### 3-7. index.html の初期文言と i18n の英語が違う — 低
- `demo/index.html` の tagline「…for JavaScript, checked against R.」と footer「Values are computed in your browser; …」は、`i18n.js` の `app.tagline`/`footer.text` と文面が違う (JS で上書きされるので読み込み前・JS 無効時だけ見える)
- 提案: 同じ文にそろえる

### 3-8. ソースのコメントが古い — 低
- `demo/app.js` 1〜2 行「loads the library …, mixed models, regression multivariate analysis and time series」(smoothing, causal, plot, emmeans が無い・読点抜け)、53 行「builds before 1.7.0 to 1.21.0 lack」(意味が通らない)
- `demo/tests.js` 1 行「Hypothesis tests tab: tTest, chisqTest, fisherTest, wilcoxTest, cor/corTest, pAdjust」(5 区分の 20 検定が無い)
- `demo/areas.js` 1 行「The area tabs (from 2026-11-28)…」は 6 分野のままで正しいが、3-3 を直すなら更新
- 提案: 現状に合わせて書き直す

### 3-9. tests タブの小見出しが関数名と分類名の混在 — 低
- `demo/tests.js` 673 行: 「tTest / chisqTest / fisherTest / wilcoxTest / cor / corTest / pAdjust」は関数名 (訳されない)、続く 5 つは「比率と計数」など訳された分類名。日本語表示で特に不揃い
- 提案: 前半も「t 検定」「カイ二乗検定」…の分類名にし、関数名は各区分の中で見せる

## 4. ブラウザの試験 (Playwright/Chromium は利用可能)

- `npm run build` (HEAD の複製): 成功
- `node test/browser/demo.mjs`: **1332 / 1332 checks passed**、失敗 0、page error・console error 0、所要 208 秒
  - 区分ごとの時間: distributions 63.0 s、linear algebra 27.4 s、hypothesis tests 18.3 s、plots 14.1 s、area tabs 13.9 s、random 10.6 s、special 6.5 s、language 2.4 s、numerics 2.2 s、descriptive 1.4 s、compare 0.7 s、code blocks 0.4 s (試験が全分布 × d/p/q などを順に操作する時間で、利用者の待ち時間ではない)
  - 例の計算: ready から 10.9 s で全 369 例が完了、最長のフレーム間隔 200 ms (worker で計算)
- `npx vitest run test/demo.test.ts test/demoPlots.test.ts` (複製): 399 / 399 合格。`scripts/demo-examples.mjs --check` も合格 (examples.R は examples.json と同期)。r-results.json は全 369 id を持ち、余分・欠け・error 無し (R 4.6.2, x86_64-pc-linux-gnu, 2026-12-01 生成)
- 追加の測定 (自作の読み取り専用スクリプト `tmp/probe/probe.mjs`): 各タブを直接開いたときの ready は 0.26〜0.54 s、そのタブの例が揃うまで ready 後 0.2〜4.0 s。console の warning/error は全タブで 0

### 4-1. 遅いタブ: distributions と models — 低
- distributions タブを開くと 39 例が揃うまで 4.0 s、models は 65 例で 3.8 s (どちらも `mvt-probabilities`、`clmm-judges`、`lmer-confint-sim`、`glmer-confint-sim` などの SLOW 例が後回しになっている)。worker なのでページは固まらない
- 提案: 現状で可。気になるなら SLOW の例のカードに「計算に数秒かかる」旨を出す

### 4-2. 試験が見ていないこと — 低
- 試験は `console.warning` を集めない、日本語表示で全タブを開いた試験は「html lang」「page error 無し」だけ、Plots タブのラベルの関連付け (4-x/5-1) を見ない
- 提案: 5-1 のラベル検査 (`label.control` が null のもの、名前の無い input/select/textarea) を demo.mjs に足す

## 5. アクセシビリティ・使い勝手・その他の不整合

### 5-1. ラベルがフォーム部品に関連付いていない — 中
- 場所と内容 (ブラウザで `label.control === null` と名前の無い部品を数えた):
  - `demo/plots.js` 76 行: 「Your data (CSV …)」の `<label>` に `for` が無く、`textarea[plots-csv]` は名前無し
  - `demo/plots.js` 226 行: 「Layer」の label と `select[plots-layer]`
  - `demo/plots.js` 241 行: 「Plotting library」の label と、`role="group"` だが `aria-label` の無い segmented
  - `demo/plots.js` 242 行: 「Data」の label と `select[plots-dataset]`
  - `demo/special.js` 51〜52 行: 2 つ目の引数 b の `<label>` に `for` が無く `input[special-b]` は名前無し
- 影響: スクリーンリーダーで入力欄の名前が読まれない、ラベルのクリックで入力欄に移らない
- 提案: 他のタブと同じ `field()` (util.js 289 行、`for` を付ける) を使う。segmented には `labelKey` を渡す

### 5-2. Plots タブの図の一覧の aria-label が英語固定 — 低
- 場所: `demo/plots.js` 83 行 `"aria-label": "figures"` (訳されない、小文字のまま)
- 提案: i18n キー (例 `plots.figures`) にして `i18nAttr` で付ける

### 5-3. 狭い画面 — 問題なし (情報)
- 360 px で全 15 タブを開き、横スクロールの出る要素は無かった (表とコードは自前のスクロール領域内)。タブの帯は横スクロール。ハッシュで開いたタブが帯の外にあると選択中のタブが見えない (選択時に `scrollIntoView` していない、focus 時のみ) — 低。提案: `select()` で `buttons[id].scrollIntoView({ inline: "nearest", block: "nearest" })`

### 5-4. キーボード — 概ね良好 (情報)
- タブは role=tablist/tab/tabpanel、矢印・Home・End、ロービングの tabIndex、`:focus-visible` の枠、スキップリンクあり。segmented は `aria-pressed` のボタン群。問題は見当たらない

### 5-5. VERSION・CDN — 整合 (情報) と小さな指摘
- `demo/app.js` 19 行 `VERSION = "v1.33.0"` は package.json 1.33.0 と一致。CDN は npm 経由の `@numero-uno-jpn/rstats@1.33.0/dist/`
- 描画・コード整形のライブラリ (d3 7.9.0, @observablehq/plot 0.6.19, plotly.js-dist-min 4.3.0, prettier 3.10.1, highlight.js 11.12.0) は devDependencies と試験の差し替え表 (demo.mjs) の版と一致
- 低: `plotLibs.js` の `<script>` に `integrity` (SRI) が無い。版は固定されているので SRI を付ければ改ざんに強くなる
- 低: `app.js` の `mixed`・`regression`・`multivariate` の import だけ `.catch` が無く、他の分野と扱いが違う (VERSION 固定なので実害なし)

### 5-6. タブの一覧が 4 か所に重複 — 低
- `demo/app.js` の `ALL_TABS`、`demo/examples.js` の `TABS`、`test/browser/demo.mjs` 635・655 行、`test/demo.test.ts` の `Example.tab` 型。3-3 でタブを足すときに漏れやすい。また Compare の絞り込みは `TABS` 固定なので、`NEEDS` で隠れたタブ (古い版) も選択肢に出る
- 提案: `examples.js` が `app.js` の確定したタブ一覧を受け取るようにする

### 5-7. examples.R の前提パッケージの記述が無い — 低
- `demo/examples.R` は 70 以上のパッケージを `pkg::` で使う (forecast 60 回、emmeans 28、survival 23、metafor 23、…、Rmpfr、coxme、mediation など) が、冒頭のコメントに必要なパッケージの一覧も導入方法も無い。README は「source("examples.R") runs them all in R」とだけ書く
- 提案: `scripts/demo-examples.mjs` の生成する冒頭コメントに、使うパッケージの一覧 (と `install.packages(...)` の 1 行) を自動で入れる

### 5-8. 緩い許容誤差の例 — 低 (情報)
- 369 例のうち 40 例が 1e-4 以上の許容誤差 (最大 `ppr-133` 0.03、`clmm-judges` 0.02、`fisher-tea`/`fisher-greater`/`polychoric` 0.01)。ppr は題名に理由があるが、fisher-* や polychoric はカードに理由が見えない
- 提案: tol が 1e-6 より緩い例には題名かカードに理由 (R 側の精度など) を一言

## 件数のまとめ

| 節 | 高 | 中 | 低 |
|---|---|---|---|
| 1. 未カバーの export | 1 | 2 | 1 |
| 2. 例の少ない分野 | 0 | 3 | 1 |
| 3. 文言 | 0 | 3 | 6 |
| 4. ブラウザ試験 | 0 | 0 | 2 |
| 5. アクセシビリティ・不整合 | 0 | 1 | 7 |
| 計 | 1 | 9 | 17 |

(情報のみの項目: 0、4 の結果本体、5-3・5-4・5-5 の整合部分は数えていない)
