# 組 E (src の整理) の作業報告 — 1.34.0

- 日付: 2026-12-02。値は変えていない (空白・改行・未使用の削除・同一計算の共通化だけ)。R・Docker は使っていない

## 1. 整形 (S5)

- 対象: `src/models/survreg.ts`、`src/models/metaAnalysis.ts`、`src/models/rmst2.ts`、`src/multivariate/sammon.ts`、`src/multivariate/ca.ts`、`src/multivariate/mjca.ts` (ca・mjca は圧縮されていない部分も整形された)
- 方法: prettier 3.10.1 をこの 6 ファイルだけに、一時の設定 (`printWidth 120`、`trailingComma all`、リポジトリには置いていない) で通した。prettier は構文木を保つので評価順や演算子は変わらない。`// generated: option-keys.mjs` の行は、prettier が行を割ると `option-keys.mjs --write` が壊す (metaAnalysis で実際に壊れた) ため、整形の前に印に置き換え、後で元の文字列に戻した。`node scripts/option-keys.mjs --write` は変更 0 件、生成行は整形前と同一
- 証明: 整形の前後で esbuild の minify 出力 (空白・コメント・括弧の違いが消える) を 6 ファイルとも比べ、**完全に一致**
- 120 字超の行は survreg 8、metaAnalysis 8、rmst2 2 (どれも文字列・コメント)。残り 0

## 2. 未使用のコード (S6)

`tsc --noEmit --noUnusedLocals --noUnusedParameters` で今回 `src/` に 39 件。残りは 1 件 (下記)。

- 消した import: `effectSize.ts` の `lgamma`、`rocTest.ts` の `aucOf`、`sampleSize.ts` の `dbinom1`、`coxme.ts` の `GroupLabel`、`nls.ts` の `differentiateNls`
- 消した関数・定数: `nlsFormula.ts` の `variable`、`frailty.ts` の `fixedDf`、`gamma.ts` の `stirfXsf`・`MAXSTIR` (と、それだけが使っていた `GAMMA_STIR`、import の `SQRT2PI`)
- 消した変数 (どれも純粋な式か、中身を空のまま持つだけ): `netmeta.ts` の `n`、`rmaGlmm.ts` の `llv` (代入ごと)、`coxme.ts` の `k`・`term`、`frailty.ts` の `th`、`glm.ts` の `p`、`glmnet.ts` の `nullEta`、`lmerHypotheses.ts` の `pt`、`survival.ts` の `events`・`curveEvents` (空の配列のまま)、`survreg.ts` の `ses`・`zstat`・`pv`、`ets.ts` の `n`、`dd.ts` の `e52`×2・`e78`、`incbet.ts` の `e52`、`loader.ts` の `e78`・`e201` (どれも誤差を取る列の使われない末尾の項)
- 使われない引数 (呼び出し側を変えないよう `_` を付けた、または末尾の引数を削った): `metaAnalysis.ts` の `i`×2、`rq.ts`・`plot/models.ts` の `v`→`_`、`survreg.ts` の `r`→`_`、`ca.ts` の `name`→`_name`・`mass`→`_mass`、`incbet.ts` の `a`→`_a`
- **落とした警告ではないか確認したもの**
  - `nls.ts:516` の `warnings` (`fitCore` 内): 宣言だけで、その関数の中のどこにも push されていない。失敗の理由は戻り値の `failureReason` で返している。落とした警告ではないので消した
  - `dist.ts` の `binaryWarning`: 立てるだけで読まれていないが、同じ警告 ("treating non-finite values as NA") は呼び出し側 (212 行) が別の条件で出している。重複なので消した
- **残したもの**: `src/models/gee.ts` の `isOptionsObject` の import は生成ブロック (`option-keys.mjs` が書く) の中にあり、手で消しても `--write` が戻す。`scripts/option-keys.mjs` が、実際には使わないのにこの import を足している (gee の呼び出し形に不要) ので、直すなら script 側。今回は触っていない (`tsc --noUnused*` の残り 1 件はこれ)
- `test/thresholds.test.ts`: 「dead code」の skip の行 (`special/gamma.ts:58`) を削除。行が動いた `special/incbet.ts`・`loader.ts`・`gamma.ts`・`dd.ts` を指す `where` の行番号 54 か所を、元の版との差分から対応付けて直した (`anchors` 付きの行も含む)。`thresholds.test.ts` は通る (skip は 34 件に)

## 3. 同じ補助関数の複製 (S7)

新しい `src/internal/denseHelpers.ts`: `zeros`、`dot`、`mul`、`median`、`cholSolve`、`cholSolveLdl`。演算と順序が同じものだけを集めた。

| 関数 | まとめたファイル | 備考 |
|---|---|---|
| `zeros` (r×c の 0 行列) | manova、lda、netmeta、bradleyterry、gee、competingRisks、emmLinalg (再 export) | competingRisks の `zeros(p)` 用に `c = r` の既定値 |
| `dot` (0 から順に足す) | kalman、metaother、mixedMinimiser、metaAnalysis、betareg、lmerTest、aovStrataTables、mediate、ppr、rq、gee、bradleyterry、emmLinalg (再 export) | reduce 版と for 版は 0 から a の長さまで同じ順に足すので同じ値 |
| `mul` (a[i][k]·b[k][j] を k 順に積む) | manova、lda、cancor | 3 つとも同一の計算 |
| `median` (コピーを数値で並べ、中央か中央 2 値の平均、空は NaN) | stl、influenceMeasures、emmGrid、rlm、glm、lowess | 空のとき NaN になる点も 6 つとも同じ |
| `cholSolve` (下三角の L で、前進・後退とも対角で割る) | smoothSpline、bradleyterry | |
| `cholSolveLdl` (前進は割らない、対角 0 は 0) | survreg、coxph (coxph は `cholSolve` の名で今までどおり export) | 2 つとも同一 |

**まとめなかったもの (違う計算)**

- `solve` 6 つはすべて違う: armaTools (ピボット選択のみ、特異の検査なし)、weightit (許容 `1e-13·scale` で null を返す)、ppr (対角に `1e-10·scale` を足してから、許容なしで 0 のとき null)、nls (掃き出し法、行ごとに `scale` を取り直し、許容 `EPSILON·scale·n·32` で例外)、gee (`inverse` を掛ける)、rocVar (連立方程式でなく検出力の解)。`inverse` 3 つ (nls は solve の列、gee は対角の尺度付きの掃き出し法、qccTools は chol2inv で特異判定) も違う
- `median`: mcreg (Float64Array の既定の sort で、NaN と -0 の並びが違う)、groups (`midpoint` を使い export)、basic.ts (`na.rm` の options 付き)
- `dot`: survreg (`checkedDot` で桁あふれを検査)、competingRisks (`sum` を使う)
- `zeros`: coxZph (ベクトル)。`mul`: netmeta・bradleyterry (reduce 版。空や不ぞろいの行列で動作が違う: netmeta は `B[0]!` で例外)、emmLinalg (`v === 0` を飛ばすので 0·Inf が NaN にならず違う)、expm (別の行列型)、fft (スカラー)、poissonMixture (別の型)
- `cholSolve`: clmCore (chol2inv を使い失敗時 undefined)

## 4. 確認

- `npx tsc --noEmit`: 誤りなし
- `npx tsc --noEmit --noUnusedLocals --noUnusedParameters`: 残り 1 件 (gee.ts の生成 import、上記)
- `node scripts/option-keys.mjs --write`: 変更 0 件
- 整形した 6 ファイルの minify 出力は整形前と一致
- `npx vitest run` (触ったモジュールと領域の試験ファイル、合計 195 ファイル、重複を含む): すべて通る。内訳: survreg・survival・coxph・cox 系・competingRisks・frailty・coxme・meta 系・netmeta・sammon・ca・mjca・manova・lda・cancor・dist・gee・kalman・ts132・betareg・bradleyterry・aov・mediate・causal・rest133・smooth130・stl・rq・rlm (65 ファイル 1189 件)、glm・emm・lowess・influence・core129・lmer・mixed・glmer・nls・glmnet・ets・plot・gamma・special・beta・nbeta・clm・ordinal・regression・stats・**thresholds・unknownOptions・docExamples** (59 ファイル 2067 件、skip 34)、distributionProperties・extradist・pgamma・psigamma・review・audit・htest-basic・nchisq・nt・tukey・binom・tests128・emmeans・ppr (71 ファイル 1094 件)
- 全体の試験と build は走らせていない (主セッションが最後に流す)

## 5. 提案

- CHANGELOG: "Internal: reformatted `survreg`, `rma`, `rmst2`, `sammon`, `ca`, `mjca` sources; removed unused imports, functions and variables; shared dense helpers (`zeros`, `dot`, `mul`, `median`, `cholSolve`) in `src/internal/denseHelpers.ts`. No result changes."
- 差異 DB・TSDoc の変更: なし
