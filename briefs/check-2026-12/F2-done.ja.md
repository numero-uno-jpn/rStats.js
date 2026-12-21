# F2 (デモ: 例を R と照合) 完了報告

## 変更したファイル
- `demo/examples.json` (例 369 → 459、全体を同じ 1 例 4〜6 行の形に整形)、`demo/examples.R` (`node scripts/demo-examples.mjs` で生成)、`demo/r-results.json` (`npm run demo:r` で全例を再生成。R 4.6.2 x86_64)
- `test/demo.test.ts`: `NOT_IN_DEMO_YET` を空に、`Example.tolNote` を追加、試験 2 つを追加 (下記)
- `experiments/f2-demo-probe.R` / `.txt` (データ・符号の確認)、`experiments/f2-demo-new.R` / `.json` (新しい例と変えた例の R の値。clean-room の検査に合格)、`experiments/check134-F2-log.md` (試行錯誤の記録)
- `demo/plot-data.json`・スクリプト・`demo/areaForms.js`・`demo/i18n.js`・`test/browser/demo.mjs` は変更なし

## 1. すべての関数がデモに
- 追加: `ca-coord` (caCoord、principal と standard)、`mjca-wg93` (mjca、ca::wg93 の最初の 40 回答の 4 問)、`isomds-usarrests` (isoMDS、USArrests の 12 州)。座標の符号は R が向きをそろえないので絶対値で比べる
- `NOT_IN_DEMO_YET = []`。除外は `NO_VALUE` の setWarningHandler だけ
- 試験の追加 (`every export of the areas appears in some example` の中): 例外の名前が export であること、`NOT_IN_DEMO_YET` の名前は CHANGELOG の Unreleased 節にあり、公開済みの節に無いこと (公開後に残ると失敗する。ブリーフ 1-1 の提案)
- 試験の追加 `a tolerance looser than 1e-8 has a written reason (tolNote), and only such a tolerance`: tol > 1e-8 の例は英日の `tolNote` が必須、それ以外には付けない

## 2・3. 例の追加と分割 (新しい例 90 件、id を残して中身を分けた例 37 件)
分野ごとの例の数 (その分野の export を 1 つ以上使う例) の前後:

| 分野 | export | 前 | 後 |
|---|---|---|---|
| timeseries | 102 | 28 | 62 |
| regression | 85 | 27 | 43 |
| smoothing | 27 | 10 | 18 |
| plot | 29 | 11 | 25 |
| multivariate | 25 | 15 | 22 |
| numerics | 19 | 9 | 11 |
| tests | 252 | 146 | 167 |

新しい例 (タブ別):
- timeseries 33: ts-arima0 (arima0, minRootModulus)、ts-stl、ts-stlf、ts-forecast-generic (forecast)、ts-ma、ts-diffinv、ts-checkresiduals、ts-hw、ts-thetaf、ts-croston、ts-tslm、ts-nsdiffs-ocsb (nsdiffs, ocsbTest, ocsbCritical)、ts-dm-test、ts-cv-lm、ts-tscv、ts-monthdays-bizdays、ts-easter (easter, easterSunday)、ts-findfrequency、ts-na-interp、ts-po-test、ts-jarque-bera、ts-runs-test、ts-nonlinearity-tests (terasvirta, white)、ts-convolve、ts-kernel (kernel, kernelValue, kernelCoefficients, dfKernel, bandwidthKernel)、ts-kernapply、ts-spec-taper、ts-cpgram、ts-arma-acf (armaAcf, armaToMa, acf2Ar)、ts-arima-sim、ts-make-arima、ts-structts (structTS, tsSmooth)、ts-tsdiag
- models 19: gee-qic、qvcalc (qvcalc, worstErrors)、counts-to-binomial、clm-fit (clm, clmSummary, clmVcov)、clm-anova-confint、clm-predict、lm-dfbeta-dffits、glm-influence-measures、glm-dfbeta-dffits、mle-profile (mleProfile, mleConfint)、selfstart-growth (SSlogis, SSfpl, SSgompertz, SSweibull)、selfstart-asymptotic (SSmicmen, SSasymp, SSasympOff, SSasympOrig)、selfstart-pk (SSbiexp, SSfol)、get-initial (logistic と Puromycin)、se-contrast、aov-proj、replications、aov-alias、dummy-coef
- plots 14: plot-cuminc、plot-funnel、plot-netgraph、plot-boxplot、plot-ecdf-hist、plot-coef、plot-prediction-band、plot-acf、plot-forecast、plot-biplot、plot-coxph-forest、plot-baujat、plot-qcc、plot-cusum-ewma (1 例 1 関数か一緒に描く 2 関数)
- smoothing 8: tukey-smooth、isoreg、anova-loess、loess-smooth、spline-design、interp-spline (interpSpline, predictSpline, splineOrder, polySpline)、back-spline (backSpline, splineKnots)、periodic-spline
- multivariate 5: ca-coord、mjca-wg93、isomds-usarrests、mahalanobis-covwt (mahalanobis, covWt, cov2cor)、varimax-promax
- tests 4: pwr-proportions、pwr-chisq、pwr-anova-f2-r (power-pwr の 15 関数を 4 例に)、free1way-wilcoxon
- survival 3: coxph-tt、surv-split、tmerge (tmerge, tmergeCounts)
- numerics 2: constr-optim、polyroot / descriptive 2: medpolish、resistant-line (line)

id を残して中身を絞った例 (37): 1.29〜1.33 の巨大な例 (mle-selfstart-131 は mle と要約だけに、aov-helpers-free1way-133 は model.tables だけに、influence-measures-129、princomp-rotations-129、loess-130、runmed-tukey-130、ksmooth-isoreg-130、optim-131、ts-fft-kernel-132、ts-spectrum-arma-132、ts-statespace-132、splines-eda-133)、時系列 (ts-arima-airline、ts-stl-mstl、ts-stlm-forecast、ts-decompose-filter、ts-residual-tests、ts-smoothing-methods、ts-differencing、ts-accuracy-cv、ts-calendar-regressors、ts-missing-outliers、ts-tseries-tests)、描画 (plot-survival、plot-meta、plot-distributions、plot-models、plot-roc-acf、plot-multivariate、plot-survival-tables、plot-meta-labbe-baujat、plot-quality-charts)、回帰ほか (clm-nominal-scale-tests、frailty-tt-split、gee-gaussian-summary-prediction-qic、bradley-terry、power-pwr)。消えた id は無い (SLOW の id も残る)
- 1 例が使う export の最大は 17 → 10 (time-roc、meta-bias-influence など今回の範囲外の例)。js の最長は clmm-judges と emm-ordinal-modes の約 2.4k 文字 (データ。範囲外のため据え置き)
- データは R の例のデータ: USAccDeaths 1973〜76、Nile、lh、cars、npk、ordinal の wine (js は文字列とパターンから組み立て、R は同じ組み立て)、smoke、wg93、USArrests、Puromycin など

## 4. タブの付け替え (11)
- smoothing へ: ts-supsmu、desc-lowess、runmed-tukey-130、ksmooth-isoreg-130、smooth-spline-130、loess-130、splines-eda-133、ppr-133 (新しい平滑化の例 8 件も smoothing)。smoothing タブの例は 16 件
- models へ: aov-helpers-free1way-133 (ANOVA の補助。free1way は tests の free1way-wilcoxon へ分離)
- survival へ: frailty-tt-split (と分けた coxph-tt・surv-split・tmerge)
- plots へ: plot-distributions (descriptive にあった)
- タブ別の件数 (後): distributions 39、descriptive 23、special 11、random 33、tests 75、models 85、survival 23、meta 11、multivariate 14、timeseries 56、smoothing 16、causal 12、linalg 27、numerics 10、plots 24

## 許容誤差と理由
- 決め方: 例ごとに R との最大相対誤差を測り、その 10 倍以上の最小の 10 の冪 (それが 1e-12 未満なら既定の 1e-12)。js も r も変えていない例は締めるだけで緩めない。random タブ (1e-15) は据え置き
- 1e-8 より緩い例は 59 件、すべてに `tolNote` (英日) を付けた。理由の分類:
  - R の最適化が最適点の手前で止まる: ARIMA (optim の BFGS、相対許容 1e-8) ts-arima-airline 1e-3・ts-arima0 1e-2・ts-forecast-arima 1e-4・ts-auto-arima 1e-7・ts-checkresiduals 1e-4・ts-accuracy-cv 1e-6・ts-dm-test 1e-6、ets (Nelder-Mead) ts-ets・ts-stlm-forecast・ts-stlf・ts-forecast-generic・ts-hw 1e-4・ts-thetaf 1e-3・ts-smoothing-methods 1e-2 (holt の ETS、3.9e-4)、StructTS (L-BFGS-B) ts-structts・ts-tsdiag 1e-3、stats4 の mle 1e-6、multinom、betareg-br、qvcalc、polychoric、meta-glmm-emmprep、optim-131 (nlm/nlminb 1e-6)
  - lme4 の早い停止と数値微分: lmer、lmer-test、glmer、glmer-summary、glmer-compare、glmer-predict、lmer-predict、lmer/glmer-confint-sim、emm-lmer-kr
  - 収束規準・反復の打ち切り: nls (相対オフセット 1e-5) の 2 例、get-initial、rq の 2 例、clm-nominal-scale-tests (gradTol 1e-6)、clmm-judges、frailty-tt-split、meta-generic・meta-single-groups・meta-bias-influence (tau2 の反復)、meta-mv-profile
  - R の補間・求根の粗さ: fisher-tea・fisher-greater (uniroot の既定の許容)、glm-confint・mle-profile (スプライン補間)、effect-sizes (optim)
  - R の関数の精度: games-howell-tukey・emm-nesting-exclude (ptukey の絶対精度約 8 桁)、emm-equivalence (1e-8 の p 値の桁落ち)、loess-smooth (次数 1 の補間面、約 9 桁)
  - 乱数・シミュレーション: mvt-probabilities (乱択準モンテカルロ)、free1way-power-133 (nsim = 3000)
  - 自前の実装: ppr-133 (約 1 %)
- 締めた例 66 件 (js と r は不変): 例 ptukey 1e-7→1e-9、qtukey 1e-4→1e-9、many-one 1e-3→1e-9、rlm-robust-fit-summary 1e-4→1e-9、glmnet の 2 例 1e-4→既定・1e-11、gee-nested-model-wald-test 1e-4→既定、ts-holt-winters 1e-4→1e-9、ts-auto-arima 3e-4→1e-7、betareg-ml 1e-6→1e-11、emm-ordinal-modes 1e-7→1e-11、coxme-groups 1e-7→1e-10、posthoc-conover-nemenyi 1e-6→1e-10、smooth-spline-130 1e-7→1e-9、clmm-judges 0.02→0.01 ほか (一覧は `git diff demo/examples.json` の `"tol"`)
- 注意: 締めた許容は Mac (arm64) の Node で測った誤差の 10 倍以上。CI (x86_64 Linux) の Node でも JS の計算は同じはずだが、もし CI で落ちる例があれば 1 桁緩めて理由を書く
- 題名の理由と tol がずれたもの: ptukey と qtukey の題名は「R の精度は約 8 桁・4 桁」と言うが、この例では 1e-11 で合う (題名は R 一般の話として残した)

## R との違い (見つけたもの)
- `holt(initial = "simple")` の予測区間: 点予測は R と 5e-7 で一致するが、95 % の上限が 6.5e-3 違う (Nile の最初の 40 年、h = 2)。`src/timeseries/forecastSimple.ts` のコメントは hw についてだけ「R は Holt-Winters の beta* を ets の分散に beta として入れる。rStats.js は模型の beta を使う (意図した違い)」と書いており、differences の D0805 も hw だけを挙げている。holt も同じ原因と思われる。例では holt は initial "optimal" (ETS) で区間を比べ、hw は点予測だけにした
  - 提案 (D0805 の追記、class r-bug のまま、functions に `holt` を追加): en "`holt(initial = \"simple\")` and `hw(initial = \"simple\")`'s intervals use the model's beta (R puts Holt-Winters' beta* into the ets variance)" / ja "`holt(initial = \"simple\")` と `hw(initial = \"simple\")` の区間は模型の beta を使います (R は Holt-Winters の beta* を ets の分散に入れます)"。holt の原因が hw と同じかは未確認 (R のソースは読んでいない。確かめるなら beta* = beta / alpha で R の区間が再現できるかを出力だけで調べる)
- そのほかの新しい例はすべて R と許容内で一致 (上の tolNote の理由以外の違いは見つからなかった)

## 試験
- `npx vitest run test/demo.test.ts test/demoPlots.test.ts`: 463 + 38 合格 (例 459 件すべて R と一致、tolNote の試験と NOT_IN_DEMO_YET の試験を含む)
- `node scripts/demo-examples.mjs --check`: 合格。`npx tsc --noEmit`: 合格
- `npm run demo:r`: R の誤り 0。js と r を変えていない例の R の値は前のファイルと完全に同じ
- `npm run build` の後 `node test/browser/demo.mjs` (ローカルビルド、単独): 1 回目 1505/1507。落ちたのは code blocks の検査 (clm-nominal-scale-tests の R が `d <- data.frame(` で始まる 20 行以上であることを見ている) で、R を `ordinal::wine` にしたため。R の側も js と同じ組み立ての `data.frame` にし (`{ ... }` の形も元どおり)、`npm run demo:r` をやり直した (値は 1 回目と同一)
- 作り直したビルドで再実行: **1507/1507 合格** (全区分 ok、459 例すべて合格、ready から 11.1 s で全例の計算完了、最長のフレーム間隔 217 ms)
- 作業中に別の担当の R コンテナと 1 回重なった (私の `demo:r` の開始時に他の実験が走っていた)。どちらも正常終了

## CHANGELOG 案
- demo: every export has a "Compare with R" example: caCoord, mjca and isoMDS added; `NOT_IN_DEMO_YET` is empty, and the test now fails when a name stays in it after its release
- demo: 90 new examples compared with R (time series 33, models 19, plot data 14, smoothing 8, multivariate 5, tests 4, survival 3, numerics 2, descriptive 2); the large examples of 1.29.0–1.33.0 and of the time series, plot data and regression areas split into one function or a few related ones, each with its own tolerance (459 examples)
- demo: tolerances measured again and tightened where R agrees better (66 examples); a tolerance looser than 1e-8 carries its reason (`tolNote`, English and Japanese; checked by the test)
- demo: the smoothing examples on the smoothing tab, the ANOVA helpers on models, frailty, tt, survSplit and tmerge on survival, the distribution plot data on plots

## 未対応・提案
- `tolNote` はまだカードに表示されない (`demo/examples.js` は私の担当外)。カードの許容誤差の横 (`cmp.tol`) か題名の下に `tolNote[lang]` を出すとよい
- 範囲外で大きいまま: time-roc (10 関数)、meta-bias-influence (10)、roc-partial-var-power (10)、meta-glmm-emmprep (8) など。clmm-judges・emm-ordinal-modes の js は wine のデータの組み立てで短くできる
