# 1.34.0 X2 (R と比べたことのないオプションの照合、polyroot の重根) の報告

担当: briefs/check-2026-12.ja.md の X2 と、fix-done.ja.md の polyroot の注記 (所有者の決定)。R はすべて Docker で、
`docker ps` で他の rstats-oracle コンテナが無いのを待ってから 1 つずつ流し、終了コードを確かめた。実験の台本はすべて
`node scripts/r-experiment-check.mjs` を通してから流した。記録: `experiments/check134-X2-log.md` (時系列、失敗を含む)。
R・GPL のソースは読んでいない (公開関数の出力と help だけ)。

## 0. 対象

点検の台本 (briefs/check-2026-12/scripts の listexports・map2・opts) を /tmp で今の木に対して流し直すと、照合のあるテストにも
fixture・実験の JSON にも現れないキーは 29 関数・35 キー (点検時の 39 キー・33 関数から、mvtnorm の abseps と integrate の
absTol が他の作業で外れていた)。それらも含め、次をすべて R と照合した:
icc r0、netleague bracket・separator、pearsonTest nClasses、predictRmaMv gamma2Levels、regtest retFit、rfree1way strataRatio、
pretty shrinkSml、grad・hessian・jacobian zeroTol (と eps・d・r)、nlm steptol (と fscale・ndigit)、uniroot fLower・fUpper、
integrate absTol、pmvnorm・pmvt・qmvnorm・qmvt abseps・maxpts、clmmPredict conditional、clmNominalTest・clmScaleTest scope、
dummyCoef useNa、mleProfile which・maxsteps、forecastEts npaths、ndiffs・nsdiffs maxD、stlm etsModel、tsclean replaceMissing・
iterate、tsoutliers iterate、bs warnOutside、biplotData variableNames、boxplotData doConf・doOut、funnelPlotData contourCentre、
labbePlotData plim、lmDiagnosticsData idN・cookLevels。どれも結果を変える値を選んだ (変えないことを示すケースも少し残した)。

## 1. 変えたファイル

| ファイル | 内容 |
|---|---|
| `oracle/options134.R` → `test/fixtures/options134.json` | 新規 (amd64: rfree1way と ets の模擬が乱数を使う)。上の全オプションの R の値。R が値を返さない描画 (plot.lm のラベルと等高線、funnel の等高線) は R の診断量 (residuals・rstandard・cooks.distance・hatvalues・rank) と help の定義から R で計算した参照 |
| `test/options134.test.ts` | 新規 (94 件)。R と違う所は knownDifference として理由を書いた (下の 3 節) |
| `oracle/polyroot134.R` → `test/fixtures/polyroot134.json` | 新規 (arm64、30 ケース): 2・3・4・5・8 重根、複素の 2・3 重根、他の根の隣の重根、1e-8〜1e-3 離れた根の組、単根。2 次式は Rmpfr 256 ビットの厳密な根 |
| `test/polyroot134.test.ts` | 新規 (33 件) |
| `src/numerics/polyroot.ts` | 重根の検出 (下の 2 節)。TSDoc に重根の 1 文を追加 (要約の 1 文は不変) |
| `src/timeseries/ets.ts` | forecastEts の模擬の区間を type 8 の分位点に (forecast と同じ)。TSDoc に「R と同じ乱数・type 8」を追加 |
| `src/models/metaAnalysis.ts` | regtest: rma の当てはめを渡したときその method と test を使う / predictor "ninv" に新しいオプション `ni` (無ければ R と同じエラー) / model "lm" の回帰を predictor/sei と 1/sei に。`RegtestOptions` に `ni`、`predictor` と戻り値 `dfs` の TSDoc を更新。`node scripts/option-keys.mjs --write` で REGTEST_KEYS に ni (この 1 ファイルだけ変わった) |
| `src/models/aovTables.ts` | dummyCoef: 0 の列はそのセルに足さない (useNa のとき別名の係数を使わないセルは 0 のまま)。コメントだけで TSDoc は不変 |
| `experiments/check134-X2-*` | log、probe1〜4 (.R/.json)、dev (.R/.json: oracle の途中確認用の写し) |

## 2. polyroot (所有者の決定の実装)

- 方法: minRootModulus と同じ考え方をすべての根に。固有値どうしが絶対値の 5 % 以内なら (単連結で) 1 つの群にし、群の m 個
  (全部から 2 個まで、群の重心に近い順) について、重心から Newton で求めた (m−1) 階導関数の根 w で Taylor 係数 0..m−2 が
  丸め誤差 (4(n+1)eps × 係数と |w| の絶対値で作った同じ量) 以下なら m 重根とみなし、m 個とも w にする (後退誤差の見方:
  丸め程度の係数の摂動で w に m 重根がある)。それ以外の根は従来どおり固有値 + Newton 3 回。5 % は 8 重根の固有値の広がり
  eps^(1/8) = 1.1e-2 を拾うため (群を作っても重根でなければ従来の経路なのでビットは変わらない)。
- 結果: `polyroot([1, -1.8, 0.81])` = 1.1111111111111112 が 2 つ (以前 1.11111109621 と 1.11111112601、R は 1/0.9 の複素対で
  虚部 2.8e-16)。(1−0.9z)^3、(z−1)^4、(z−2)^5、(z+1)^8、複素の (z²−2z+2)²・(z²+0.5z+1)²・(z²+1)³、他の根の隣の重根 5 種:
  すべて作りの根から 2e-15 以内。2 次式で係数を丸めたものは厳密な 2 根 (約 sqrt(eps) 離れる) の中点に 4e-16 以内。
- R との比較: 実の重根は R も中心を返し 2e-10 以内で一致 (8 重根は R が 2e-11)。R が外れるもの (knownDifference):
  複素の重根を R は 7e-9〜3e-8 割り、他の根の隣の重根を R は共役でない 2 根として 1e-8〜1e-7 ずらす。
- 近い根: 相対 2e-7 未満の 2 根は 1 つの二重根 (係数の丸めの範囲で区別できない。0.9 と 0.9000001 は R も中点に合わせる)、
  それ以上は分かれ、厳密な根に 16 eps / 間隔 以内 (1e-6 離れた 2 根: 8.9e-11、R 2.4e-9。1e-4 では R が 3e-13、rStats.js 4e-13)。
  根 1 と 1.000001 を持つ 3 次式は rStats.js 6e-10、R 5.6e-8 で複素。
- ビットの保存: 次数 2〜13 の乱数多項式 2 万個 (係数 6 桁の幅) で全根が旧コードとビット一致、z^50−1・z^200−1 も一致、
  次数 100 の速さは同じ。既存の optim131polyroot・optim131 一式・guide09 は通る。
- arima.ts の minRootModulus は触っていない (fix 担当の実装のまま。同じ判定なので将来 polyroot を使う形にまとめられる)。

## 3. オプションの照合の結果

### R と一致 (許容は試験に書いた)

numDeriv の zeroTol・eps・d・r (1e-15〜1e-13)、uniroot の fLower・fUpper (根 5e-15、反復数・estim.prec も同じ、同符号の
エラーも同じ)、integrate の absTol (値 1e-16、subdivisions 同じ)、pmvnorm・pmvt の abseps・maxpts (R は乱択なので両方の誤差
推定の和以内)、qmvnorm・qmvt の abseps (R の分位点での確率が p から 2 abseps 以内、rStats.js のは abseps 以内)、icc の r0、
pearsonTest の nClasses、predictRmaMv の gamma2Levels (数・名前・tau2Levels との併用、未知の水準はどちらもエラー)、rfree1way
の strataRatio (乱数 4e-16、群・ブロック一致)、netleague の bracket・separator (文字列が完全一致)、pretty の shrinkSml、
clmNominalTest・clmScaleTest の scope、clmmPredict の conditional (R に predict.clmm は無いので R の当てはめの ranef からモデル
の式で計算した値と 3e-6、当てはめの差は D0853 の範囲)、mleProfile の which (番号)、ndiffs の maxD、nsdiffs の maxD (seas)、
stlm の etsModel (同じモデル、対数尤度は R 以上)、tsoutliers の iterate (非季節 1・2・4、季節 3)、tsclean の iterate・
replaceMissing (非季節)、bs の warnOutside (基底と警告)、boxplotStats・boxplotData の doConf・doOut、labbePlotData の plim
(metafor の labbe() の cex と 3e-15)、lmDiagnosticsData の idN (R の |残差|・|rstandard|・Cook の距離の上位) と cookLevels
(R の rank で r = sqrt(D p (1−h)/h)、h の上限は R の最大の hat)、funnelPlotData の contourCentre、biplotData の variableNames。

### 直した不具合 (小さく局所的なので直した)

1. **forecastEts の模擬の区間 (npaths)**: 平均は一致、区間が模擬の誤差の程度ずれていた (100 経路で 1.3e-2、5000 で 4e-4)。
   探り 2: 1 経路のとき R の区間の端は模擬の値そのもので、e1 = y1/(l b) − 1 = set.seed(1) の rnorm(1) × sigma: 乱数とその
   順番は rStats.js と同じ。分位点の 9 つの型のうち type 8 だけが 100・1000・5000 経路の 80 %・95 % の限界を 5e-15 で再現
   (rStats.js は type 7)。type 8 に変えた。R と完全一致になった。
2. **regtest**: (a) rma の当てはめを渡すと R はその method と test で回帰し直す (DL: zval −0.838、rStats.js は常に REML で
   −0.803。knha: t 検定で dfs 11)。当てはめのものを使うようにした。(b) predictor "ninv" は標本の大きさが無いので 1/(i+1) を
   使っていた (誤り)。R はベクトルだけなら "No sample size information available to use this predictor."、ni があれば 1/ni。
   オプション `ni` を足し、無ければ同じ文のエラー。(c) model "lm" は yi/sei を (1, 1/predictor) に回帰していて "sei" でしか
   正しくなかった。(predictor/sei, 1/sei) に (sei なら同じ列で同じビット)。"vi"・"ninv" も R と 1e-15 で一致。
3. **dummyCoef の useNa**: treatment 対比で交互作用の全セルが NaN になっていた。R は別名の係数を使うセル (c:v) だけ NA、
   他は 0。0 の列は足さないようにした (+0 から始める和に ±0 を足すのと同じなのでビットは不変)。

### R との違い (knownDifference として残した)

- nlm: steptol 0.01・0.3、ndigit 4 では R と同じ終了コード (2, 2, 3) で早く止まるが、止まる点は経路が違うので違う
  (rStats.js の反復は独自: 既定で R 23 回、rStats.js 42 回)。収束するケースは 1e-5 で一致。
- pearsonTest(nClasses: 3): 自由度 0。R は統計量 0.4・p 0、rStats.js はエラー (設計の規則 1)。
- netleague の既定: netmeta は bracket "["、separator "; " (meta の設定)、rStats.js は "(" と " to "。
- mleProfile: which を名前で渡すと R は "subscript out of bounds" で失敗 (rStats.js は動く)。maxsteps: R は各側の最初の 1 歩
  だけ通常の歩幅で、その後小さい歩幅で続ける (maxsteps 2・del 0.5 で R 13 点、rStats.js 5 点。一致するのは最初の 1 歩)。
- nsdiffs(test "ocsb", maxD 2): R 1、rStats.js 2。D0804 (OCSB のラグの選び方) の結果: 季節差分の系列で rStats.js はラグ 3
  (−1.71、臨界値 −1.89 より上)、R はラグ 2 (−1.92)。
- stlm(etsModel "MAdN"): rStats.js はエラー、R は「非季節でなければならない」と警告して 3 文字目を置き換え ETS(M,A,N)。
- regtest(model "lm", retFit): R は lm の当てはめを返す。rStats.js は model "rma" のときだけ。
- pmvnorm・pmvt の maxpts: rStats.js はシフト (12 個) あたりの点数、mvtnorm は関数値の総数 (同じ数で 12 倍の予算)。
- **tsoutliers の季節系列で隣り合う外れ値 (未解決)**: USAccDeaths の 10・40・41 を外れ値にすると、R の iterate = 1 は
  10・40 だけ (iterate = 2 で 41 も)。探り 3: R 自身の robust mstl・seasadj・supsmu で 41 の残差は −3950 (柵 −1223) で、
  rStats.js と同じ数。探り 4: 他の候補 (time(x) の supsmu、そのままの remainder、非頑健な mstl) も 41 を拾う。R は 40・41
  だけなら [40, 41]、3 つ並ぶ (40〜42) と何も返さない。文書化された 1 回目の規則 (tsmeta120 の 58) とは隣接時に合わない。
  forecast の中身を読まずに決める探りがもう思いつかないので止めた。同じ系列に欠測を入れた tsclean (replaceMissing false)
  の 3e-3 の差も同じ原因と思われる (試験は欠測の位置だけ確かめる)。

## 4. 確認

- `npx tsc --noEmit`: 通る。
- `npx vitest run test/*polyroot* test/optim131*.test.ts test/guide09.test.ts`: 9 ファイル 104 件通る。
- 新しい試験: options134 (94)、polyroot134 (33): 通る (options134 は mvtnorm の 2 件が 2〜3 秒ずつ、全体 14 秒)。
- 変更に関係する既存の試験: ets・forecastSimple・tsEdge120・guide05・guide07・helpers134・metaAnalysis・meta127・numerics15・
  optim131edge・plot・resultWarnings134・resultWarnings134b・rest133aov・unknownOptions・docExamples・rNames: 通る。
  degenerate134-ts は他のエージェント (X3) の作業中の fixture (`test/fixtures/degenerate134.json`) が無くて失敗 (この変更とは無関係)。
- demo の regtest・dummyCoef・polyroot の例は既定の経路 (sei、REML の当てはめ、単根) なので値は変わらない (demo.test は流していない)。
- TSDoc を変えたもの (docs/ja/api の訳の更新が要る): `polyroot` (重根の 1 文)、`forecastEts` (乱数と type 8)、
  `RegtestOptions.predictor`・`RegtestOptions.ni` (新規)、`regtest` の戻り値 `dfs`。要約の 1 文は変えていないので r-functions の
  索引は不変。
- 気づいたが範囲外で直していないもの: regtest に mods のある当てはめを渡すと R はそのモデレーターに予測子を足すが、
  rStats.js は yi・vi だけで回帰する (未照合)。

## 5. CHANGELOG の案

Fixed:
- `polyroot` returns a multiple root as equal copies of it, as R's `polyroot` returns the centre of a double, triple or
  eight-fold root (`polyroot([1, -1.8, 0.81])` gave the two real roots 1.11111109621 and 1.11111112601 for 1/0.9 twice);
  complex multiple roots and multiple roots next to other roots come to the rounding of the coefficients (R is 1e-8 to
  1e-7 off there). Roots that are not close to others keep their bits.
- `forecastEts`'s simulated prediction intervals (and so `forecast` and `stlf` of models without analytic variances)
  are the type 8 quantiles of the paths, as forecast's: with the same seed they now equal R's (they differed by the
  simulation's error, 1e-2 with 100 paths).
- `regtest` refits with the estimator and test of the `rma` fit it is given (it always used REML and the z test); the
  predictor `"ninv"` takes the sample sizes from the new option `ni` and is an error without them, as metafor (it used
  1 / (i + 1)); `model: "lm"` with the predictors `"vi"` and `"ninv"` regresses on the predictor, as metafor (it was
  right only for `"sei"`).
- `dummyCoef` with `useNa: true` gives NaN only in the cells that use an aliased coefficient, as R's `dummy.coef`
  (with treatment contrasts the whole term was NaN).

Tests:
- Every option of 33 functions that no comparison with R used before (numDeriv's `zeroTol`, nlm's `steptol`, uniroot's
  `fLower`/`fUpper`, integrate's `absTol`, mvtnorm's `abseps`/`maxpts`, icc's `r0`, `maxD`, `npaths`, `iterate`, the plot
  data's options and the others) is compared with R (`oracle/options134.R`); polyroot at multiple and close roots
  (`oracle/polyroot134.R`).

## 6. 差異 DB の候補 (追加していない)

| 関数 | 分類 | en | ja |
|---|---|---|---|
| `polyroot` | r-inaccurate | R's `polyroot` splits a complex double or triple root by 7e-9 to 3e-8 (`polyroot(c(4, -8, 8, -4, 1))`: 0.99999998 + 1.00000004i and 1.00000002 + 0.99999996i for 1 + i twice) and returns a multiple root next to other roots as two roots that are not conjugate, 1e-8 to 1e-7 off; for roots 1 and 1.000001 of a cubic it is 5.6e-8 off with imaginary parts. rStats.js returns a multiple root (to the rounding of the coefficients) as equal copies of it, within 2e-15 of the roots the polynomial was built from. | R の `polyroot` は複素の 2 重・3 重根を 7e-9〜3e-8 割り (`polyroot(c(4, -8, 8, -4, 1))` は 1 + i の二重根に 0.99999998 + 1.00000004i と 1.00000002 + 0.99999996i)、他の根の隣の重根を共役でない 2 根として 1e-8〜1e-7 ずらして返す。根 1 と 1.000001 を持つ 3 次式では虚部を持って 5.6e-8 ずれる。rStats.js は (係数の丸めの範囲で) 重根を同じ値の組で返し、作りの根から 2e-15 以内。 |
| `nlm` | design-choice | The iterations are rStats.js's own (R's path cannot be reproduced; 42 for R's 23 on Rosenbrock's function from (-1.2, 1)). Where a loose `steptol` or a small `ndigit` stops the search before the optimum, both stop with the same code but at different points (steptol 0.01: R at (1.449, 2.100), rStats.js at (-1.029, 1.068), code 2). | 反復は rStats.js 独自 (R の経路は再現できない。Rosenbrock 関数を (-1.2, 1) から: R 23 回、rStats.js 42 回)。緩い `steptol` や小さい `ndigit` で最適点の前に止まるとき、両者は同じ終了コードで違う点に止まる (steptol 0.01: R は (1.449, 2.100)、rStats.js は (-1.029, 1.068)、コード 2)。 |
| `pearsonTest` | design-choice | With no degrees of freedom left (`nClasses: 3` with `adjust`), R returns p = 0 from a chi-squared with 0 df; rStats.js throws (a test without degrees of freedom is not defined). | 自由度が残らないとき (`nClasses: 3` と `adjust`)、R は自由度 0 のカイ二乗から p = 0 を返す。rStats.js はエラー (自由度の無い検定は定義されない)。 |
| `netleague` | design-choice | The defaults are `bracket: "("` and `separator: " to "` ("est (lower to upper)"); netmeta's are "[" and "; " (meta's settings). Given these, the strings are R's. | 既定は `bracket: "("`・`separator: " to "` ("est (lower to upper)")。netmeta の既定は "[" と "; " (meta の設定)。それらを渡せば文字列は R と同じ。 |
| `mleProfile` | r-bug (suspected) | stats4's `profile(fit, which = "name")` fails with "subscript out of bounds"; rStats.js takes names. | stats4 の `profile(fit, which = "名前")` は "subscript out of bounds" で失敗する。rStats.js は名前を受け付ける。 |
| `mleProfile` | design-choice | `maxsteps` steps of `del` standard errors on each side; R takes its first step on each side as that and then continues with smaller steps (13 points for rStats.js's 5 with maxsteps 2, del 0.5). The default grid (zmax reached within 100 steps) is the same. | 各側に `del` 標準誤差の歩幅で `maxsteps` 歩。R は各側の最初の 1 歩だけそれで、その後は小さい歩幅で続ける (maxsteps 2・del 0.5 で R 13 点、rStats.js 5 点)。既定の格子 (100 歩以内に zmax に届く) は同じ。 |
| `stlm` | design-choice | An `etsModel` that is not three letters with "N" as the season (such as "MAdN") is an error; R warns that the model must be non-seasonal, replaces the third character and fits the result ("MAdN" gives ETS(M,A,N)). | 季節が "N" の 3 文字でない `etsModel` ("MAdN" など) はエラー。R は非季節でなければならないと警告し、3 文字目を置き換えて当てはめる ("MAdN" は ETS(M,A,N))。 |
| `regtest` | unsupported | With `model: "lm"`, `retFit` returns no fit (R returns the lm fit); with `model: "rma"` it returns the rma fit, as R. | `model: "lm"` では `retFit` で当てはめを返さない (R は lm の当てはめを返す)。`model: "rma"` では R と同じく rma の当てはめを返す。 |
| `pmvnorm`, `pmvt`, `qmvnorm`, `qmvt` | design-choice | `maxpts` is the largest number of points per random shift (12 shifts; default about 83,000, 1e6 in all); mvtnorm's is the largest number of function values (default 25,000). The same number gives rStats.js 12 times the budget. | `maxpts` はランダムシフト 1 つあたりの最大点数 (12 シフト、既定は約 83,000 で総数 1e6)。mvtnorm の maxpts は関数値の総数の上限 (既定 25,000)。同じ数なら rStats.js の予算は 12 倍。 |
| `tsoutliers`, `tsclean` | r-bug (undecided) | In a seasonal series with adjacent outliers forecast's first pass does not follow its documented rule: USAccDeaths with months 10, 40 and 41 scaled by 1.6, 0.5 and 0.55 gives 10 and 40 with `iterate = 1` although the remainder of 41 (-3950, from R's own robust mstl and supsmu) is far beyond the fence (-1223); three adjacent outliers give none. rStats.js applies the rule (10, 40, 41 with `iterate = 1`; with 2 and 3 both give 10, 40, 41). | 隣り合う外れ値のある季節系列で、forecast の 1 回目は文書の規則どおりでない: USAccDeaths の 10・40・41 月を 1.6・0.5・0.55 倍すると `iterate = 1` で 10・40 だけを返す (41 の残差は R 自身の robust mstl と supsmu で −3950、柵 −1223 をはるかに越える)。3 つ並ぶと何も返さない。rStats.js は規則どおり (`iterate = 1` で 10・40・41。2・3 では両者とも 10・40・41)。 |

nsdiffs(test "ocsb", maxD 2) の違いは既存の D0804 の結果なので新しい項目は要らない (D0804 に例として足すなら:
"so `nsdiffs(test = "ocsb", maxD = 2)` can difference once more than R")。clmmPredict の conditional は D0860 (R に対応なし) の
とおり。
