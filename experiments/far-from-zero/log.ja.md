# 0 から遠いデータの桁落ち (1.50.0、claude-code-work #32、D1710)

きっかけ: rStats.cpp の側から、`onewayTest` (等分散) の F が 10 億を足したデータで 1e-8 ほどずれるという報告。群の平均を倍精度に丸めてから引いていたため。

1. `shift.mjs`: 104 種類の計算でデータに 2^30 を誤差なしで足し、変わらないはずの値の動きを測った (標準偏差は約 3)。同じ型が `onewayTest` (Welch も)・`tTest`・`tTOST`・多重比較・`pairwiseTTest`・`cohensD`・`leveneTest` (中心が平均)・`manova`・`scale`・`prcomp`・`princomp`・`ar`・`smoothSpline` にあった。
2. 直し方: 全データが最初の値 o から |o|/1024 以内なら o を引いてから平均を取る (`farOrigin`。引き算に誤差が出ない)。そうでないデータと定数のデータでは o = 0 とし、今までの計算のまま。
   - 最初は定数のデータでも o を引いていて、`ar` の定数の系列の扱いが変わった (`fuzz1351-timeseries-arsim`)。定数では引かないようにした。
3. `compare.mjs` と `fits.R`: 2^14〜2^34 を足したデータを、足す前のデータの R 自身の値と比べた (各 40 例、`result.txt`)。`onewayTest`・`tTest`・`pairwiseTTest`・`manova` は 2e-14 以内、R と前の版は 2^30 で 1e-6 ほど。
   - `TukeyHSD` の p はずらさないデータでも R と最大 3e-8 違う。この直しとは別で、`ptukey` の精度の差と見ている (原因は未確認)。
4. `same.mjs`: ふつうのデータ (|平均| が 200 まで) の 7,200 回の計算で、前の版とビットまで同じ。
5. R の記録と食い違った試験 (`tTest`・`zTest`・`prcomp`・`princomp`・`cohensD`・`tTOST`) は、データから 1 つの値を誤差なしで引いた計算と一致することを条件に、D1710 として登録した。`manova` の既知の違い (D1208 の一部) は R と一致するようになったので外した。

残り (直していない): `arima`・`holtWinters` は 1e-9〜1e-2 動く。R も動くことを確かめた (最適化の止まる位置と見ている)。
