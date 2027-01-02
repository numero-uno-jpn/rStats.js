# 1.52.4 に向けたファジングの判定

`watch1523m` (1.52.3 と同じコード) で、2027-01-02 10:00 JST までに台帳になかった種類の判定。一つずつの結論は `rstats-fuzz` の `config/ledger.json`。

## rStats.js の誤り (1.52.4 で直した)

- **`refGrid`・`emmeans`: 共変量をデータから遠くに指定すると、データのない組に数値が出る** (`after(refGrid) | at | r-nan | est`、例 after#12600034701)。推定できるかの許容幅を、関係に入っていない共変量の大きさで決めていた。データの幅の 1e9 倍ほどから。
  - 許容幅を「関係に入る列」の大きさだけで決める案は、原点から離れた共変量で、推定できる組まで NaN にした (厳密計算と比べて 30,205 の設計で 2,858 組)。採らなかった。
  - 採った案: 係数が丸めに見える列を除き、残りの列だけでも関係が成り立つことを確かめて、係数をちょうど 0 にする。`estimable-exact.mjs` (整数の厳密計算の階数) と、12,916 の設計の 232,488 組で食い違い 0 (直す前は 8,248 組)。日付のように、関係する列そのものの変化がごく小さいときは、以前の判定のまま (`fix1492-q7-estimable.test.ts` が見つけた)。
  - R (emmeans 2.0.2) は同じ設計で、共変量 1e4 から値を返す (`estimable-far.R`)。R162 と同じ症状。

## そのほか

- `new-kinds-1.R`: lmerTest の Type II (共変量が 0.001 ほど) と `predict(re.form = NA)` (共変量が 10000) は、単位を変えた R が rStats.js と一致。
- `new-kinds-2.R`: 共変量が 1e5 付近の Type II の分子の自由度。原点を移した R が rStats.js と一致。
- `watch1524a` (新しい関数): `gamesHowellIntervals` の限界の差は R の `qtukey` の精度 (D0005。分位点を数値積分で検算)。`tsdiag` の残差の差は R の `arima` の打ち切り (`arima-first-residual.R`)。
- `after(lmerContest)`: R が低い山で止まる (`contest-two-maxima.R`)。`numeric(hessian)`: 数値微分の丸め。
- `survTableData` を R と比べて見つけた R の誤り: 同じ時刻を 2 回渡すと `summary.survfit` の `n.event` が誤る (`summary-survfit-events.R`、D1808、R175)。
- ファジングの対象は 873 関数 (1.52.3 の 854 に 19 を足した)。
- `after(lsMeans)`: R が低い山で止まる (`lsmeans-seven-rows.R`)。`after(lmerStep)`: 一方がもう一方をまとめただけの要因 (D1803)。`binomDiffEquivalenceTest` の区間: 比べ方の側 (-1〜1 に収める処理)。
- 図のデータ 10 関数と `cpgram` を足した (ファジングの対象は 884)。
- 15 種類を判定し、rStats.js の誤りはなし。R が低い山で止まる (`step-start.R`、`mixed-three.R`)、原点から遠い値の R の `NaN` (`refgrid-units.R`、`ansari-nan.R`)、`ansariTest` の区間の端が 1 つに決まらない例 (`ansari-ci.R`、R も同じ値)、箱ひげ図の境界ちょうどの値 (D1680)、R の使い回し (`netcomb-ni.R`)。`rq`・`lsMeans`・`aggregate` の 3 種類は桁落ち、`regrid` は分かれたデータの 0 に近い標準誤差。
- **rStats.js の誤り** `after(lmerPredict)` (`after#12800619065p`、ふつうのデータ): `lmer` がほぼ特異な山 (対数尤度 -83.0972958) で止まり、すぐ隣の高い山 (-83.0972705、R と同じ) を見落とした。探索が「見た点に近い」として打ち切るため (`lmer-beside-singular.py`: 基準を独立に書き、30 の開始値がすべて高い山に着く)。`src/models/mixedGlobal.ts` を直し、28,328 例で前後を比べて悪くなった例は 0。
- p 値の許容差 0.001 に隠れていた違いを、貯めた例で調べた。反復計算と `jointTests` (D0842) 以外は、条件をそろえた R が rStats.js と一致するか、登録済みの違い (D0005、D0075、D0114、D0127、D0274、D0829、D0836、D1650、D1747)。許容差を 1e-6 にし、0.001 以下の違いは別の種類 (small) にした。
