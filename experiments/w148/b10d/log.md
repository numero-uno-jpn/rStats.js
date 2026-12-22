# B10d 時系列の誤りに近い件 (forecast) ログ

## 1. ocsbTest の短い系列 (済)
- R 9.1.0: 共通の標本 (maxlag の行数) で候補を比べ、残差の自由度が 0 の候補 (係数 = 行) は基準 -Inf で最初のものが選ばれ、そのあとの当てはめが "Model did not reach a solution" で止まる (n=13)。AICc は n-k-1 <= 0 の候補も除かない (n=14 で R は lag 3)。
- 実装: src/timeseries/stl.ts ocsbTest。R の 01-ocsb-aic-short (n 9..22 × AIC/BIC/AICc) と全一致 (n=9 だけ R は ts() の内部エラー、こちらは "too few" のエラー)。
- test/nsdiffsOcsbWarning148.test.ts の it.fails 4 件を it に、test/stl.test.ts の case 40 を [] に、test/ocsbShortLag148.test.ts を追加。D1555 を matched に。

## 2. ets AAN で alpha 固定 (済)
- 原因: alpha 固定のとき最初の自由な母数は beta で、開始点 (0.1, 0.9) が beta <= alpha で無効か同じ盆地。beta が下限 1e-4 にある R の最適に届かなかった。
- 直し: src/timeseries/ets.ts fitModel。alpha 固定のとき beta/gamma の開始点を 1e-3・0.1・0.5 にし、beta を下限に固定した当てはめの状態から全体の最適化を始める開始点を足した。
- 結果 (c02-ets-aan-alpha.mts): NA なし・@2・@3・@12 で R 以上の loglik (R の -52.812/-52.876/-52.399/-52.649 に対し -52.812/-52.697/-52.399/-52.649)。test/etsMissing.test.ts の AAN の除外を外した。

## 3. stlm の季節の etsModel (済)
- R 9.1.0 (03-ets-model-string, 03b): 3 文字目が N でなければ警告 "The ETS model must be non-seasonal, ignoring the specified seasonal component." して N にする (AAA→AAN、ZZZ→ZZN、MNA→MNN)。4 文字の "MAdN" は警告の後 ets の "`model` must be a three-character string or the output of a previous call to `ets()`." で止まる。
- 実装: src/timeseries/forecastDispatch.ts stlm、src/timeseries/ets.ts (長さ 3 でないモデルの文言)。test/stlmSeasonalModel148.test.ts。stlm の groups を --write-factors で更新 (timeseries.json の stlm だけ残した)。
- 注: ZZN など季節なしでも rStats.js の ets は R より loglik が高い (-150.17 対 -150.21)。触っていない。

## 4. 1 つの値の autoArima (済)
- R 9.1.0 (04, 04b, 04c): 1 つの値は定数の系列として ARIMA(0,0,0) (平均 = その値、sigma2 0、loglik Inf、予測は値のまま)。その後ろに NA があるときは平均なしの ARIMA(0,0,0) (sigma2 = 値の 2 乗)。観測が 0 個はエラー。
- 実装: src/timeseries/autoArima.ts (観測 1 個の分岐と sigma2 0)。test/check1351Fixes-p2f.test.ts の「1 つの値はエラー」を R の値に直した。
- 残り (4c で見つけた別の件、触っていない): 定数の系列に内部・末尾の NA があるとき (5, NA, 5, 5 や 20.1, 20.1, NA) R は平均なしの ARIMA(0,0,0) (sigma2 25 や 404.01) を当てはめ、rStats.js は平均つきの定数の系列 (sigma2 0)。差異の DB に記録。

## 5. mjca adjusted (記録のみ、済)
- D1592。3 変数の表 (12 行) で R は adjusted が全部 "non-conformable arguments"、rStats.js は返す。原因は調べていない。
- 別に D1593 (4c: 定数の系列に NA があると R は平均なしの ARIMA(0,0,0))。D1555 は matched に。

## 結果
- 全体の試験: 1 件失敗 (test/differences.test.ts: 新しい差異 2 件の review が未記入) → review を入れて直し、そのファイルを再実行して通した。ほかは 1207 ファイル通過。
- TSDoc を変えた: r-index は差分なし、api-ja-extract は未訳 380・stale 181 (docs/ja/api は戻した)。

## 判断待ち
- なし。ocsbTest を R と同じ -Inf の選び方にしたので、AICc の「分母が 0 以下の候補を除く」を外した (R は除かない)。
## 残り
- ocsbTest を n = m + 5 (9 個) で直接呼ぶと R は ts() の内部エラー、こちらは "too few" の別文言のエラー (nsdiffs は先に捕まえる)。
- 定数の系列に内部・末尾の NA (D1593) は未対応。
- 日本語: 差異 D1592/D1593/D1555 の ja は [ja-todo] 印つき。
