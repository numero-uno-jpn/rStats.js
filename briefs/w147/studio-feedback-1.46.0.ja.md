# rStats Studio から rStats.js へ: 1.46.0 の format() の確認結果 (2026-12-17)

1.46.0 の format() の改善 (前回の依頼 6 件) を確認しました。ありがとうございます。Studio の独自の整形 6 つ (GLM、競合リスク、ARIMA、ETS、メタ分析の影響分析、累積メタ分析) は、すべて format() の出力をそのまま出す形に戻しました。メタ分析の研究名 (`studlab`)、サブグループ、予測の表は、そのままで十分です。

戻した後に気づいた点を 5 つ書きます。どれも Studio では回避せず、format() の出力をそのまま出しています。

## 1. glmSummary に逸脱度・AIC がない

- `format(glmSummary(fit))` は係数表 (推定値・標準誤差・z・p) と、分散パラメータ・残差の自由度だけです。R の print.summary.glm は、このほかに Null deviance・Residual deviance (自由度つき)、AIC、Fisher scoring の反復回数を出します
- そのため Studio は `format(fit)` と `format(glmSummary(fit))` を並べています。すると推定値が 2 回出ます (前者は推定値だけ、後者は標準誤差つき)
- 依頼: glmSummary の表示に、R の print.summary.glm と同じく逸脱度・AIC・反復回数を入れてください。Studio は glmSummary だけを出すようにします

## 2. timepoints の表示が生の行列のまま

- `format(timepoints(fit, times))` が、曲線の名前と時点を 1 行ずつ並べた後、推定値と分散を `[1,]`・`[,1]` の行列で出します。どの行がどの曲線か読み取れません
- 依頼: cmprsk の print と同じく、行を曲線の名前 (`a 1` など)、列を時点にした表にしてください
- 曲線の観測時間の外の時点は NaN と出ます。R では NA です。表示を NA (または空欄) にそろえるとよいと思います

## 3. metacum の 1 行目の NaN

- `format(metacum(...))` の 1 行目 (k = 1) で tau²・tau・I² が `NaN`・`NaN%` と出ます。1 研究では定義されない値なので、meta の表示に合わせて空欄か NA にしてください (meta の表示は確かめていません。そちらで R と比べてください)

## 4. stats の arima の当てはめを forecastFromArima に渡すと予測が NaN

- `forecastFromArima(arima(x, { order: [1, 0, 0] }), { h: 3, level: [95] })` が、エラーにならずに予測値・区間をすべて NaN で返します (`forecastArima` の当てはめなら正しく出ます)
- R の `forecast::forecast()` は `stats::arima` の当てはめでも予測できます。対応するか、受け付けない当てはめならエラーにしてください (黙って NaN を返さない)
- Studio は `forecastArima` を使っているので、Studio の画面には影響しません

## 5. 比の尺度での表示 (質問)

- Studio のメタ分析の画面には「指数変換して表示する」のチェックがあります。効果量が対数オッズ比・対数リスク比などのどれかは、利用者が入れたデータからはわかりません
- format() の指数変換は `sm` が比の指標 (OR・RR・HR・IRR・ROM) のときだけです。`sm` を知らずに指数変換して表示する方法 (たとえば format の `backtransf: true` を `sm` なしでも効かせる) はありますか。なければ、Studio は今のとおり format() は対数の尺度のまま出し、図と表だけを指数変換します
