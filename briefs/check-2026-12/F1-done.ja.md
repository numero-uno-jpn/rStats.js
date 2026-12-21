# F1 (デモ) 完了報告

## 作ったもの
1. **[実行] ボタンと結果のモーダル**
   - `demo/runModal.js` (dialog 要素、Esc で閉じる、フォーカスは閉じたときにボタンへ戻る、Ctrl+Enter で再実行、背景クリックで閉じる)、`demo/resultView.js` (要約と JSON の木)。
   - `util.js` の `codeBlock` が JS ブロックに [実行] を付ける (R と、DOM が要る Plots タブの描画コードには付けない)。`app.js` が `setCodeRunner` で結線。
   - 実行は `exampleWorker.js` に足した `run` メッセージ (`exampleEval.js` の `runCode`: グローバル eval なので最後の式の値が結果、`const {..} = await import(..)` の行は取り除く、console.log を回収、結果は `sanitize` で postMessage 可能に)。モーダルごとに専用の Worker を持ち、[中止] で terminate して新しい Worker を用意、8 秒で「まだ実行中」、120 秒で打ち切り。`?worker=0` や Worker 無しではページ内で実行。
   - 要約: htest は R の print 風、係数表 (coefficients/coefTable/stdError/zValue/pValue/coefNames)、数・型付き配列は表、行列、レコード配列、そのほかは key/value。`warnings` は目立つ枠。JSON タブは折りたたみの木 (NaN/Infinity/型付き配列/Map/Set、100 件ごとの「もっと見る」)。エラーは種類 (SyntaxError など) とメッセージ。英日同じキー、暗/明、360 px 確認済み。
2. **文言**: meta description、tagline・footer を i18n と同じ文に、area.*.intro (models/survival/multivariate/timeseries を 1.29〜1.33 に合わせて)、分野名を README に (生存時間解析・多変量解析・描画用のデータ・平滑化・メタ分析、ネットワーク・メタ分析)、`/smoothing` の専用タブ (入口 `.../smoothing`、紹介文、平滑化関数を呼ぶ例を表示。emmeans は models の入口・紹介文に明記)、例の題名の版番号 `(1.xx.0)` は表示時に除去 (id と examples.json は未変更)、古いコメント (app.js・areas.js・tests.js)、plots の aria-label を i18n に。
3. **Plots**: 11 図を追加 (計 27): survtable, coxforest, labbe, baujat, emmip, emmplot, ordinalprob, blandaltman, qccchart, cusumchart, ewmachart。Observable Plot と Plotly の両方、自分の CSV、コード付き。R の値 (plot-data.json) は R が要るため作れないので、図の `inline` データと `selfChecks` (ライブラリ自身の別関数・定義式・漸化式との照合。画面の見出しも「ライブラリ自身の結果との照合」) にした。R との照合は既存の plot-* 例のカード。
4. **ラベル**: plots.js の 4 か所と special.js の b を for/aria で結線。Plots タブの全部品が名前を持つ検査を追加。Plots の描画開始の IntersectionObserver に rootMargin を付けた (ページを下にスクロールしたまま Plots を開くと描かれない問題)。
5. **フォーム** (`demo/areaForms.js`、area タブに配置): survival (survfit, coxph, survdiff)、meta (metagen, rma)、multivariate (kmeans, hclust, princomp)、timeseries (arima+predictArima, acf+pacf)、smoothing (loess, smoothSpline)、models (emmeans, lmer, polr, multinom。CSV 入力)。R と JS のコード付き。**残り**: causal (match/mediate)、tests の統合、regression の nls/rlm などの専用フォーム、autoArima/forecast、clm。

## 試験
- `node test/browser/demo.mjs` (ローカルビルド): 全区分 ok。全体は 1506/1507 だった (失敗は「例のカードの数」が smoothing の重複 5 枚で 374 になったため) → 重複を除いた数に直し、該当区分 (compare with R) の再実行で 45/45。全体の再実行はしていない。
- 追加した検査: run modal (開く・実行・編集して再実行・中止・Esc とフォーカス・エラー 5 種・警告・係数表・行列・Map・長い配列・日本語・360 px)、area forms (全関数が既定値で結果とコードを出す、モーダルで実行できる、入力エラー)、plots (27 図、11 図の CSV、ラベル)。`DEMO_ONLY="名前,..."` で区分を絞れる。
- `npx vitest run test/demo.test.ts test/demoPlots.test.ts`: 410/410。変更したのは `Example.tab` の型 (smoothing) と demoPlots の emm の import のみ。

## スクリーンショット
`/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/F1/` の `run-modal-{summary,htest,json,error}-{1280,360}-{light,dark}.png`、`survival-forms-*.png`、`plots-qcc-*.png`、`smoothing-ja-360.png`、`run-modal-ja-360.png`。

## F2 への連絡
- smoothing の例は examples.json で `tab: "smoothing"` にしてよい (表示側は両方に対応。重複して出るのは tab が別のときだけ)。`test/demo.test.ts` の型は更新済み。
- ANOVA 補助 (models)・frailty (survival) のタブ付け替えも同様に可能。

## CHANGELOG 案
- demo: JavaScript のコードブロックに [実行] ボタン (Worker で実行、結果の要約と JSON、編集して再実行、中止)。
- demo: 平滑化のタブ、生存時間・メタ分析・多変量・時系列・平滑化・モデル (emmeans, lmer, polr, multinom) のフォーム。
- demo: Plots に 11 図 (survTableData, coxphForestData, labbe/baujat, emmip, emmPlot, ordinalProb, Bland-Altman, qcc, cusum, ewma)。
- demo: 分野名を README にそろえた、ラベルの結び付け、紹介文と description の更新。

## 注意
- 触った範囲外: なし (src/ と examples.json/.R/r-results.json は未変更)。`test/browser/demo.mjs` の tab 一覧に smoothing を追加。
