# realdata の分野: 報告 (1.34.1、fuzz135-realdata)

R とパッケージの実データで典型的な呼び出しを照合した。記録は `experiments/check135-realdata-log.md` (時系列、外れた
試みも含む)。src・差異 DB・他の分野のファイルには触れていない。

## 作ったファイル

- `experiments/fuzz135-realdata.R` (実験)、`experiments/fuzz135-realdata.json` (出力、3.7 MB)、
  `oracle/_fuzz135-realdata.R` (写し、同一)
- `experiments/check135-realdata-probe1.R` と `.json`、`experiments/check135-realdata-probe2.R` と `.json`
- `test/fuzz135-realdata.test.ts`
- `experiments/check135-realdata-log.md`、この報告

`FUZZ_FROM_EXPERIMENTS=1 npx vitest run test/fuzz135-realdata.test.ts` は通る (約 40 秒)。`npx tsc --noEmit -p tsconfig.json`
で自分のファイルにエラーはない。

## 仕組み

- データは R の側で読み、出力の `datasets` に一度だけ記録した (90 個: data frame は列ごと、因子は水準の順・ordered・
  1 始まりの code、時系列は frequency と start、表は counts と dim、eurodist は dist、ability.cov は共分散)。部分集合や
  集計 (DNase1、Theoph1、warpbreaks.means、Titanic.df など) も名前をつけて記録。各ケースは `input.data` でデータ名を
  持ち、試験の側でデータを組み立てる。乱数は使っていない (set.seed は形だけ)。
- 順序つき因子は `levels` と `contrasts: { f: "contr.poly" }` (lm・glm・aov・lmer・glmer)。coxph・survfit・survreg には
  `levels` がないので、ラベルを code つき ("01:squamous") にして R の水準の順に並ぶようにした。k 標本の検定と多重比較は
  因子の code を群のラベルにした。主成分・MDS・因子負荷は各列を「絶対値最大の成分が正」にそろえて比べる。
- R 4.6.2 (x86_64)、survival 3.8.12、MASS 7.3.66、metafor 5.2.1、metadat 1.6.0、lme4 2.0.6。実験 1 回 約 90 秒。

## 件数

全 1455 件、64 関数、90 データ。

関数ごと: lm 35、anova.lm 35、influence.lm 35、confint.lm 14、anova.lm2 6、glm 25、anova.glm 25、influence.glm 7、
residuals.glm 28、aov 12、kruskal.test 10、bartlett.test 10、fligner.test 10、oneway.test 20、TukeyHSD 18、
pairwise.t.test 27、pairwise.wilcox.test 18、friedman.test 2、t.test 16、wilcox.test 24、var.test 8、ks.test 8、
ansari.test 8、cor 36、cor.test 28、quantile 126、fivenum 14、mad 14、IQR 14、shapiro.test 14、ks.test.pnorm 14、hist 56、
density 140、boxplot.stats 14、chisq.test 32、fisher.test 12、mcnemar.test 3、mantelhaen.test 14、loglin 9、princomp 12、
prcomp 12、hclust 44、cmdscale 9、factanal 12、nls 15、smooth.spline 30、loess 30、lowess 18、supsmu 18、arima 26、ar 31、
acf 21、StructTS 7、HoltWinters 12、stl 9、decompose 8、coxph 40、survdiff 16、survfit 24、survreg 28、escalc 8、rma 65、
lmer 14、glmer 5。

データごと: airquality 150、quakes 91、faithful 78、Boston 66、chickwts 53、Cars93 50、LifeCycleSavings 34、
InsectSprays 33、esoph 31、longley 30、warpbreaks 29、precip 29、rivers 29、islands 29、Nile.df 29、lung 28、
ToothGrowth 27、cars 27、UCBAdmissions 26、Titanic 26、CO2 25、swiss 25、trees 23、PlantGrowth 23、women 22、attitude 19、
colditz 16、ovarian 15、kidney 15、HairEyeColor 13、veteran 13、pbc 13、rats 13、raudenbush 13、normand 12、npk 11、cats 11、
UCBAdmissions.df 11、Titanic.df 11、USArrests 11、eurodist 11、molloy 11、pritz 11、Insurance 10、lh 10、nhtemp 10、
hackshaw 10、birthwt 9、LakeHuron 9、sleep 8、discoveries 8、presidents 7、ldeaths 7、UKgas 7、colon2 7、WWWusage 6、
sunspot.year 6、treering 6、hills 5、lynx 5、quine 4、ability.cov 4、BJsales 4、USAccDeaths 4、UKDriverDeaths 4、
JohnsonJohnson 4、AirPassengers 4、nottem 4、heart 4、cake 4、stackloss 3、occupationalStatus 3、Puromycin 3、DNase1 3、
Nile 3、warpbreaks.means 2、VADeaths 2、ChickWeight1 2、Dyestuff 2、Dyestuff2 2、Penicillin 2、Pastes 2、grouseticks 2、
BOD 1、Orange 1、Loblolly 1、Theoph1 1、Indometh1 1、Seatbelts 1。

既存の oracle で使っていない組 (longley・esoph・trees・attitude・quakes・Titanic・ability.cov、Insurance・quine・
birthwt・Boston・Cars93、presidents・UKgas・BJsales・WWWusage・treering・discoveries、pbc・kidney・rats・heart・colon、
hackshaw・normand・molloy・pritz・raudenbush、Dyestuff・Penicillin・Pastes・cake・grouseticks、SS の自己開始モデル 8 種)
を優先した。

## 食い違いの仕分け

最初の比較で 235 件が食い違い、試験の写し方を直して 206 件 (うち loglin の 9 件はさらに写し方の誤り)。残る 197 件のうち
44 件は既存の差異を理由にフィールドの許容・写像 (`options`・`map`) で扱い、153 件を既知の違い (KNOWN) として理由つきで
書いた。

### 4. 試験の写し方の誤り (直した)

loglin と nls の import 先、cmdscale の points の形、arima の xreg の形 (回帰変数ごとの配列)、Surv の status 1/2 の
survdiff、anova(f0, f1) の小さいモデルを大きいモデルの行で当てはめる方法、Error() や乱効果項にだけ出る因子に
contrasts を渡していたこと、loglin の R だけのオプション fit。R の側では REML の lmer で `deviance()` が非推奨の警告を
出すので `REMLcrit` を記録するよう直した。

### 1. 差異 DB に既にある

| 件数 | 関数 | 項目 | 内容 |
|---|---|---|---|
| 56 | density | D0818 | bw の ucv・bcv・SJ・SJ-dpi は未提供 (エラー) |
| 6 | cor | D0397 | use = "everything" で NA のある列の対角が NaN (R は 1) |
| 3 | coxph | D0621 | ties = "exact" は未対応 |
| 12 | rma | D0666・D0667 | PM・EB の tau2 の停止 (probe 1: R の tol 1e-12 で一致) と se.tau2 |
| 8 | supsmu | D0909 | 同じ x があり span が既定の cv (bass も) |
| 2 | stl | D0800 | 頑健化の重み |
| 1 | StructTS | D0930 | L-BFGS-B の停止 (Nile level で 1.6e-5。D0930 の「1e-6 程度」より大きい。factr 10 で 3e-9 に一致) |
| 2 | lmer | D0542 | 正確な最適 (Penicillin・Pastes。基準は同じか低い) |
| 5 | glmer | D0555・D0557 | 正確な最適と Hessian。nAGQ 5 の logLik は真の対数尤度 |
| 2 | glm・anova.glm | D0104 | Titanic の対数線形モデル (空のセル) で rStats.js 独自の警告 |
| 1 | anova.glm | D0471 | 逆ガウスの再当てはめで R が失敗 |
| 24 | loess | D0902・D0905 | s・enp・one.delta・two.delta をフィールドとして比較から外した (当てはめ値と trace.hat は比較)。probe 1 で R の statistics = "exact" と 1e-12 で一致を確認 |
| 2 | TukeyHSD | D0120 | conf.level 0.99 の限界が 1.1e-6 相対 (0.99 の 9 件の lwr・upr を 5e-6 で比較) |
| 2 | ks.test.pnorm | D1002 | 漸近の p (同点か n >= 100 の場合) を 5e-5 絶対で比較 (違いは 1.2e-5 と 1.5e-5) |
| 16 | fisher.test・mantelhaen.test | D0061 | uniroot の尺度で 2.5e-4 (htest の分野と同じ写像。fisher 12、mantelhaen exact 4) |

(下の 4 行の 44 件は KNOWN ではなく `options`・`map` で扱った)

### 2. R が不正確・R の誤り・未解明 (新しい、案)

- NEW-realdata-1 (r-inaccurate、23 件): arima の最適化が最尤に届かない。
- NEW-realdata-2 (r-inaccurate、7 件): ar(method = "mle") の最適化が届かない。
- NEW-realdata-3 (r-inaccurate、2 件): HoltWinters の L-BFGS-B が SSE の最小に届かない。
- NEW-realdata-4 (r-inaccurate、9 件): nls が既定の tol 1e-5 で止まる。
- NEW-realdata-5 (未解明、3 件): supsmu の固定 span で同じ x が多いと R と違う (D0909 の記述と食い違う)。
- NEW-realdata-6 (未解明、1 件): smooth.spline(cv = TRUE) の cars (同じ x) で CV 基準が平らで、R と rStats.js が別の点で止まる。
- NEW-realdata-7 (design-choice の候補、6 件): loess(degree = 0) で R が出す警告を rStats.js が出さない。

### 3. rStats.js の誤り

- BUG-realdata-1 (1 件): aov の Error() と固定部の関数呼び出し。
- BUG-realdata-2 (4 件、うち cars の 1 件は NEW-realdata-6 と重なる): smoothSpline(cv: true) で同じ x があるとき R の警告がない。

### 5. 許容

上の表の TukeyHSD・ks.test.pnorm・fisher・mantelhaen・loess (いずれも既存の差異を理由にした)。全体の許容 1e-6 は
緩めていない。

## 新しい差異の案

### NEW-realdata-1 (r-inaccurate) arima

- 英: `| \`arima\` (BFGS with optim's default reltol 1e-8) | stops short of the maximum likelihood: the coefficients 1e-7 to 1e-4 relative off (presidents, lh, LakeHuron, BJsales, WWWusage, lynx, sunspot.year, USAccDeaths, ldeaths, JohnsonJohnson; co2 ARIMA(1,1,1)(0,1,1) 4.8e-4); with \`optim.control = list(reltol = 1e-14)\` within 2e-6 (co2 8e-6) of rStats.js's. LakeHuron ARIMA(1,1,1): another point, log-likelihood -107.569 (-107.469 with reltol 1e-14) | the maximum (LakeHuron ARIMA(1,1,1): -107.400, ar 0.498 and ma -0.310 against R's 0.826 and -0.679) |`
- 日: `| \`arima\` (BFGS、optim の既定の reltol 1e-8) | 最尤に届かずに止まる: 係数が相対で 1e-7 から 1e-4 ずれる (presidents、lh、LakeHuron、BJsales、WWWusage、lynx、sunspot.year、USAccDeaths、ldeaths、JohnsonJohnson。co2 の ARIMA(1,1,1)(0,1,1) は 4.8e-4)。\`optim.control = list(reltol = 1e-14)\` では rStats.js の値と 2e-6 以内 (co2 は 8e-6)。LakeHuron の ARIMA(1,1,1) は別の点で、対数尤度 -107.569 (reltol 1e-14 で -107.469) | 最大値 (LakeHuron の ARIMA(1,1,1) は -107.400、ar 0.498・ma -0.310。R は 0.826・-0.679) |`
- 根拠: probe 1 (`experiments/check135-realdata-probe1.R` の 2.)。21 例すべてで rStats.js の対数尤度が R の既定より高く、R の厳しい当てはめと 1e-11 以内か高い。
- 注意: D0808 の「arima ... give R's fits at ordinary scales」は、R の停止の差 (1e-4 程度) までの意味に直す必要がある。

### NEW-realdata-2 (r-inaccurate) ar(method = "mle")

- 英: `| \`ar(method = "mle")\` | the optimiser stops short of the maximum: the coefficients 1e-6 to 3.5e-4 relative (lynx) from arima's ML fit of the same order with reltol 1e-14, x.mean off by as much (sunspot.year: 48.63 where the maximum has 49.77); so the AIC of the orders (WWWusage, order 8: 93.5) and the warnings "possible convergence problem: optim gave code = 1" of the orders whose search ran out are not rStats.js's | the maximum of each order (within 1.4e-6 of arima's tight fit; WWWusage, order 8: AIC 2.28) |`
- 日: `| \`ar(method = "mle")\` | 最適化が最大値に届かずに止まる: 同じ次数の arima の ML 当てはめ (reltol 1e-14) から係数が相対で 1e-6 から 3.5e-4 (lynx) ずれ、x.mean も同じだけずれる (sunspot.year: 48.63、最大値では 49.77)。そのため次数ごとの AIC (WWWusage の次数 8: 93.5) と、探索が尽きた次数の警告 "possible convergence problem: optim gave code = 1" が rStats.js と同じにならない | 各次数の最大値 (arima の厳しい当てはめと 1.4e-6 以内。WWWusage の次数 8 の AIC は 2.28) |`
- 根拠: probe 1 の 3.。7 系列すべてで次数は同じ。rStats.js も一部の次数で code 1 の警告を出す (lh、LakeHuron、nhtemp、WWWusage) が、R は出さない。警告の出方の違いは、ar の最適化の経路が R と同じでないことの表れなので、同じ項目に含めた。

### NEW-realdata-3 (r-inaccurate) HoltWinters

- 英: `| \`HoltWinters\` (L-BFGS-B with optim's default factr 1e7) | stops short of the minimum SSE: alpha, beta and gamma up to 1e-5 relative off (USAccDeaths; JohnsonJohnson multiplicative), the coefficients up to 1e-4; with \`optim.control = list(factr = 10)\` USAccDeaths reaches rStats.js's SSE (2e-12), JohnsonJohnson still stops above it (14.3531785277 against 14.3531784803) | the minimum |`
- 日: `| \`HoltWinters\` (L-BFGS-B、optim の既定の factr 1e7) | SSE の最小に届かずに止まる: alpha・beta・gamma が相対で最大 1e-5 (USAccDeaths、乗法の JohnsonJohnson)、係数が最大 1e-4 ずれる。\`optim.control = list(factr = 10)\` で USAccDeaths は rStats.js の SSE に届く (2e-12)。JohnsonJohnson はまだ上で止まる (14.3531785277、rStats.js は 14.3531784803) | 最小値 |`
- 根拠: probe 1 の 4.。他の 10 例 (co2、AirPassengers、UKgas、UKDriverDeaths、nottem、Nile、BJsales、nhtemp、LakeHuron、ldeaths) は 1e-6 以内で一致。

### NEW-realdata-4 (r-inaccurate) nls

- 英: `| \`nls\` (the default \`tol = 1e-05\` of the relative-offset criterion) | stops before the least-squares solution: the estimates up to 1e-5 relative off (Puromycin, DNase with SSlogis and SSfpl, Orange, Loblolly, Theoph with SSfol, Indometh with SSbiexp, ChickWeight with SSlogis, cars), the deviance slightly larger; with \`nls.control(tol = 1e-8)\` the estimates agree with rStats.js's to 1e-8 | the least-squares solution (the deviance as small or smaller) |`
- 日: `| \`nls\` (相対オフセットの収束判定の既定 \`tol = 1e-05\`) | 最小二乗解の手前で止まる: 推定値が相対で最大 1e-5 ずれ、残差平方和がわずかに大きい (Puromycin、SSlogis と SSfpl の DNase、Orange、Loblolly、SSfol の Theoph、SSbiexp の Indometh、SSlogis の ChickWeight、cars)。\`nls.control(tol = 1e-8)\` では推定値が rStats.js の値と 1e-8 で一致 | 最小二乗解 (残差平方和は同じか小さい) |`
- 根拠: probe 2 の nls (6 例で tol 1e-8 が収束。SSfpl・SSfol・SSbiexp は tol 1e-8 で "step factor reduced below 'minFactor'" になり確かめられなかった。いずれも rStats.js の残差平方和は R の既定以下)。probe 1 の tol 1e-10 はすべて反復の上限に達した (外れた試み)。

### NEW-realdata-5 (未解明) supsmu の固定 span と同じ x

- 英 (D0909 への追記の案): `With many tied x and a fixed span (faithful's eruptions, quakes' depth, airquality's Temp with span 0.3) R's fit also differs, up to 0.4 % in the middle of the data; without the ties (the first row of each x) the two agree to 3e-14. R's rule for the tied x was not found.`
- 日: `同じ x が多く、span を固定したとき (faithful の eruptions、quakes の depth、airquality の Temp、span 0.3) も R の当てはめは違い、データの中ほどで最大 0.4 % ずれる。同じ x を除くと (各 x の最初の行) 3e-14 で一致する。同じ x での R の規則は見つかっていない。`
- 根拠: probe 1 の 8.。D0909 は「固定の span は同じ x があっても R と同じ」と書いている。span 0.3 で一致したのは cars (50 行に 19 値) と同じ x のない women・LifeCycleSavings で、違ったのは faithful (272 行に 126 値)、quakes (1000 行に 422 値)、airquality (116 行に 39 値)。同じ x の割合だけでは分けられない。実験 1 回で決着せず、深追いしていない。

### NEW-realdata-6 (未解明、note) smooth.spline(cv = TRUE) と同じ x

- 英: `- **smooth.spline(cv = TRUE) with tied x** (cars): the cross-validation criterion is flat in spar (246.40533 at R's spar 1.478, 246.40528 at rStats.js's 1.449, 246.39695 at 1.2) and the two searches stop at different points (lambda 12219 and 7606; the fits 2e-5 apart). R warns that the cross-validation is doubtful there.`
- 日: `- **同じ x がある smooth.spline(cv = TRUE)** (cars): 交差検証の基準が spar に対して平らで (R の spar 1.478 で 246.40533、rStats.js の 1.449 で 246.40528、1.2 で 246.39695)、二つの探索は別の点で止まる (lambda 12219 と 7606、当てはめは 2e-5 違う)。R はこの交差検証は疑わしいと警告する。`
- 根拠: probe 1 の 7. と probe 2 の格子。faithful・quakes・airquality の cv = TRUE は値が一致 (警告だけ違う、BUG-realdata-2)。

### NEW-realdata-7 (design-choice の候補) loess(degree = 0) の警告

- 英: `- **loess with degree 0** returns no warning. R warns "Chernobyl! trL<k <enp>" with its approximate statistics (the number is its approximate enp) and "degree must be at least 1 for vertex influence matrix" with statistics = "exact"; rStats.js's statistics are the exact ones (D0902) and equal R's to 1e-12.`
- 日: `- **degree 0 の loess** は警告を返しません。R は近似の統計量で "Chernobyl! trL<k <enp>" (数は近似の enp)、statistics = "exact" で "degree must be at least 1 for vertex influence matrix" と警告します。rStats.js の統計量は正確なもので (D0902)、R の値と 1e-12 で一致します。`
- 根拠: 6 データすべて。probe 1 で exact のときの R の警告と値を確認。R の警告を返すべきかは判断が要る (exact のほうの警告は R の補間の頂点の影響行列についてのもので、rStats.js の計算には当てはまらない) ので、BUG ではなく案とした。

### 既存項目の修正の案

- D0930: 「the variances agree to about 1e-6 relative」を「up to 2e-5 relative (Nile, "level": 1.6e-5)」に。
- D0909: NEW-realdata-5 の追記。
- D0808: NEW-realdata-1 の注意。

## rStats.js の誤り

### BUG-realdata-1: aov の Error() と固定部の関数呼び出し

- 再現: `aov("y ~ A + log(c) + Error(P)", { y: [1,2,3,5,4,6,8,7,9,3,4,6], A: ["a","a","a","b","b","b","a","a","a","b","b","b"], c: [1,2,3,1,2,3,1,2,3,1,2,3], P: ["p1","p1","p1","p2","p2","p2","p3","p3","p3","p4","p4","p4"] })` は RangeError "object 'log(c)' not found"。`factor(c)` も同じ。同じ呼び出しが Error() の中にもある (`y ~ factor(c) + Error(P/factor(c))`) と通り、Error() がなければ通る。実データでは `aov(uptake ~ Type * Treatment * factor(conc) + Error(Plant), CO2)` (R は表を返す)。
- 推定される原因: `src/models/aovStrata.ts` の `aovStrataFit` が誤差モデルの `design(...)` に `extraVariables: dt.terms.variables` を渡している。これは処理側の変数のラベル ("factor(c)"、"log(c)") で、modelFrame がそれをデータの列名として探す。
- 直し方の案: extraVariables には処理側の項が使うデータの列 (呼び出しの引数の変数名) を渡す。または処理側の design と同じく、呼び出しを式として評価する経路 (matrices) を通す。行の欠損の扱いを両方の design でそろえるのが目的なので、列名の集合で足りるはず。

### BUG-realdata-2: smoothSpline(cv: true) で同じ x があるときの警告

- 再現: `smoothSpline(faithful.eruptions, faithful.waiting, { cv: true })` (quakes の depth と mag、airquality の Temp と Ozone、cars も) は警告なし。R は "cross-validation with non-unique 'x' values seems doubtful" と警告する。値は一致 (cars を除く、NEW-realdata-6)。
- 原因: `src/smoothing/smoothSpline.ts` にこの警告がない。
- 直し方の案: cv が true で、x を丸めて一意にした数 (重みでまとめた nx) が元の個数より少ないとき、この警告を warnings に足す。

## 試験の中の仮の番号

`test/fuzz135-realdata.test.ts` の KNOWN の理由に NEW-realdata-1〜7 と BUG-realdata-1・2 を書いた。D 番号に置き換えるときは
そこを直す。
