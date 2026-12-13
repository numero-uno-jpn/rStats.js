# GLM-5.3 Flash のレビューの点検 (Claude、2026-12-13)

10 部分 (smoothing・descriptive1/2・multivariate・timeseries1/2・causal・plot・distributions1/2) の「GLM が確認」32 件を
出力と R の出力で点検した。残り 7 部分 (random・numerics・distributions3・special1・special2・optim・linalg) は鍵の週の
上限 (2 ドル) で止まった (2026-12-14 00:00 UTC に戻る)。考える過程が 131072 token を使い切って答えが空になる呼び出しが
18 回あり、reasoning.max_tokens 64000 を入れた。

## 本物 (直す): 24 件
- 未知の選択肢の値を黙って別の値として扱う (R は match.arg でエラー): descriptive1 G2 (hist の breaks)、descriptive2 G2
  (rank の tiesMethod)、smoothing G3 (loess の surface・statistics)、timeseries1 H1 (arima の method、大文字小文字)、H3
  (croston の type)、H4 (dmTest の alternative)、H5 (ndiffs の test)、H6 (ets の ic)。
- null の選択肢が既定値に: descriptive1 H4 (mad の center・constant)、descriptive2 G3 (rank の naLast: R の NA は欠損を除く)、
  G5 (table の useNA)、G6 (tabulate の nbins)。
- 欠損・長さ: smoothing H2 (loess の式で欠損の重みの行を落とさない、高)、timeseries1 G2 (arima の xreg の長さの違いを
  黙って受ける)、multivariate G4 (dist で "" を 0 に、R は NA)、H5 (数の文字列にも "NAs introduced by coercion")。
- R がエラーにする所で値・空を返す: smoothing H3 (loess の span が小さすぎ、R "span is too small")、plot H1
  (ecdfPlotData の空・全欠損)。
- R と違う値・誤ったエラー: smoothing G4 (smooth "3" の n = 3 で端の規則、R 3 1 1)、descriptive2 H2 (cut の長さ 1 の
  breaks は区間の数)、multivariate H4 (lda の CV で 1 観測の群、R は NA つきで返す)。
- 表示の文字 (低): plot G1 ("N =" は R では "n =")、G2 (R は "Theoretical Quantiles"・"Sample Quantiles")。

## 偽の警報・保留 (直さない)
- 出力が R と同じ: multivariate G1 (mjca の rowdist)、H1 (cmdscale の xRet)、descriptive1 H6 (ewmaSmooth)。
- rStats.js が正しい: descriptive1 H7 (fivenum の溢れ、R は Inf)。
- R の出力でない: plot G1 (GLM の R のコードが自分で "n = " の文字列を作っていた。R の density の図のラベルは "N = ..."。直したのを私が戻した)。
- 名前の付け方: smoothing G2 (runmed の naAction "fail")。
- 意図した設計: plot H1 (空・全欠損の ecdfPlotData は空のデータ、test/plotEdge121.test.ts が確かめている。GLM の修正の試行で判明)。
- 保留: smoothing G4 (GLM の修正が R と照合済みの test/smooth130tukey.test.ts を壊した)。
- 判断できず保留: distributions1 G3 (pbeta の退化した形と負の q、R 1・0.5)、multivariate G2 (naiveBayesPredict の欠けた
  予測変数、R も予測する)、G5 (mjca の Burt の inertiaE)、H3 (caSummary の qlt、R はエラー)。

## 2 回目の点検 (numerics・distributions3・random・optim、GLM の確認 16 件)
- 本物 11 件: numerics G1 (uniroot の fLower/fUpper の null)、G2 (approx の yleft/yright の null、R は外側で NA)、G4 (grad 等の
  method の null)、G5 (ode の method の null)、H1 (spline・splinefun の method の省略形、R は部分一致で受ける)、distributions3
  G1・G2・G3 (dwilcox 等・一様・Weibull の log・lowerTail・logP の null)、random G1 (sample の replace の null・NaN、R はエラー)、
  H4 (mvrnorm の tol の null)、optim H3 (optim の control の null)。
- 直さない: distributions3 H1・H2 (極端な母数で R は NaN、rStats.js の 0 が数学的に正しい)、random H1 (rbits: R と照合済みの
  sample の試験が通る)。保留: optim H1 (constrOptim の value、R の出力なし)、G2 (nlminb の NaN、R のコードが利用者の関数で
  止まっていて比較になっていない)。
- linalg: 本物 G3 (長さ 0 のベクトルとの要素ごとの演算が NaN の行列、R は長さ 0)、G4 (outer の fun で "constructor" などを
  受ける)。保留 H2 (applyQ の階数落ち: R の出力は 7 桁の表示で 1.00000001 と区別できず証拠にならない)。special2 は所見 0。

## 3 回目: 深い型だけの依頼文 (briefs/debug/glm-review-prompt-deep.md、8 部分)
- 所見 0: causal・special2・timeseries1 (2 件とも GLM が取り下げ)。timeseries2 は考える過程が止まらず失敗。
- 本物 4 件 (直す): distributions1 G1 (dhyper の台の外で 1e-89、R は 0)、distributions2 G1 (distSummary の nbinom で prob と
  mu の両方を黙って mu)、multivariate G2 (naiveBayes の naAction が (x, y) の形で無視)、H2 (caCoord の nd を超える dim)。
- 直さない: distributions3 G1 (x = 0・scale = Inf の端)、multivariate H1 (mjca の補助カテゴリ、R の出力で判断できない)。
