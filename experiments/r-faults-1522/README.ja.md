# R とパッケージの誤りの再現 (2026-12-31、1.52.2 に向けて)

台帳に残っていた 61 種類の判定で見つけた、R の側の誤りと違いの再現。どれも R だけで流せる。`.txt` が出力。版は R 4.6.2、survival 3.8-12、emmeans 2.0.4、lme4 2.0.6、geepack 1.3.13 (イメージ `rstats-oracle-amd64:4.6.2-w147b`)。

- `emmeans-scheffe-digits`: Scheffé の階数が `options(digits)` で変わる (D1772、R153)
- `coxph-loglik-separated`: 分離したデータで `coxph` の対数尤度が最大値より高く出る。式どおりの計算と比べる (D1773、R154)
- `geeglm-exchangeable-singular`: 相関が -1/(m - 1) に推定され、標準誤差が 1e-15 (D1774、R155)
- `coxph-unused-level`: 欠測で除かれた行にしかない `factor()` の水準 (D1775、R の仕様とみて報告しない)
- `glmer-poisson-scale`: 2e-7 規模の共変量とその 2 乗で lme4 が止まる (D1777、警告が出るので報告しない)
- `glm-cauchit-rank`: 分離したデータの cauchit で、独立な列を 1 つ落とす (D1778、R156)
- `clm-scale-lower-maximum`: 散らばりの共変量がある `clm` が低い山で終わる (D1779、探索の限界とみて報告しない)
- `pwilcox-vector-sizes`: 1 回の呼び出しの中で大きさが変わると `pwilcox` などが誤る (D1780。R 4.6.2 だけで、R 4.5.2 と R-devel は正しいので報告しない)
- `epi-ssequc-rounding`: `epi.ssequc` が切り上げを 2 度行い、半端な人数を返す (D1781、R158)
