# B10d 時系列の誤りに近い件 (forecast) ログ

## 1. ocsbTest の短い系列 (済)
- R 9.1.0: 共通の標本 (maxlag の行数) で候補を比べ、残差の自由度が 0 の候補 (係数 = 行) は基準 -Inf で最初のものが選ばれ、そのあとの当てはめが "Model did not reach a solution" で止まる (n=13)。AICc は n-k-1 <= 0 の候補も除かない (n=14 で R は lag 3)。
- 実装: src/timeseries/stl.ts ocsbTest。R の 01-ocsb-aic-short (n 9..22 × AIC/BIC/AICc) と全一致 (n=9 だけ R は ts() の内部エラー、こちらは "too few" のエラー)。
- test/nsdiffsOcsbWarning148.test.ts の it.fails 4 件を it に、test/stl.test.ts の case 40 を [] に、test/ocsbShortLag148.test.ts を追加。D1555 を matched に。
