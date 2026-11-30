# R との違い: 状況

このディレクトリのデータベースから `node scripts/differences.mjs render` で生成しています。直接は編集しません。仕組みは [README.ja.md](README.ja.md)、文書は [docs/ja/differences-from-r.md](../docs/ja/differences-from-r.md)、[一覧の画面](../docs/differences/index.html)。

項目 891 件 (箇条書き 489、表の行 402)、報告 15 件。

## 分類ごと

| 分類 | 件数 | 意味 |
|---|---|---|
| `r-inaccurate` | 157 | R の数値が不正確 (rStats.js の方が真の値に近い) |
| `r-fails` | 270 | R が止まる・NA などを返す (rStats.js は値を返す) |
| `r-bug` | 11 | R の誤り (疑い・確定)。rStats.js は真似ない |
| `design-choice` | 377 | rStats.js の設計上の選択 |
| `matched` | 42 | R に合わせたもの (R の癖も含む) |
| `unsupported` | 34 | rStats.js にない R の機能 |
| `note` | 0 | 背景の説明 |

## R の誤りの判定

| 判定 | 件数 | 意味 |
|---|---|---|
| `n/a` | 877 | 該当しない |
| `suspected` | 9 | 疑い |
| `confirmed` | 5 | 確定 |
| `not-a-bug` | 0 | 誤りではない |
| `undecided` | 0 | 調査中 |

## 確認

確認済み 18 件、未確認 873 件 (取り込み時の分類と判定は、確認するまでは節と語からの推定です)。

## 節ごと

| 節 | 件数 | `r-inaccurate` | `r-fails` | `r-bug` | `design-choice` | `matched` | `unsupported` |
|---|---|---|---|---|---|---|---|
| R が不正確で、rStats.js のほうが真値に近い場合 | 151 | 151 |  |  |  |  |  |
| R が失敗し、rStats.js が値を返す場合 | 244 |  | 244 |  |  |  |  |
| 意図的な違い | 179 |  |  | 1 | 178 |  |  |
| R に合わせた動作 | 37 |  |  |  |  | 37 |  |
| 未対応 | 27 |  |  |  |  |  | 27 |
| 競合リスク | 11 |  |  |  | 11 |  |  |
| パラメトリック生存時間回帰 | 8 |  |  |  | 8 |  |  |
| 試験デザインの標本サイズと検出力 | 8 |  | 1 |  | 7 |  |  |
| メタアナリシス | 5 |  |  |  | 5 |  |  |
| 混合モデルの confint と simulate | 5 | 1 |  |  | 4 |  |  |
| 小さな検定: Tamhane の T2・Page の検定・Grubbs の検定 | 6 |  |  |  | 6 |  |  |
| 多変量解析: manova・lda・cancor | 2 |  |  |  | 2 |  |  |
| クラスタ分析と古典的多次元尺度法: dist・hclust・kmeans・cmdscale | 10 |  |  |  | 10 |  |  |
| 自己相関・対応分析・非計量の尺度法 (1.11.0) | 17 |  | 1 |  | 16 |  |  |
| 傾向スコアのマッチングと条件付きロジスティック回帰 (1.12.0) | 12 |  | 1 |  | 11 |  |  |
| 逆確率重み付け (1.13.0) | 16 |  | 1 |  | 15 |  |  |
| 多項ロジスティック回帰 (1.14.0) | 7 |  | 1 |  | 6 |  |  |
| 変数選択 (1.15.0) | 6 |  |  |  | 6 |  |  |
| 媒介分析と調整分析 (1.16.0) | 9 |  | 3 |  | 6 |  |  |
| Tobit 回帰・ベータ回帰・対数線形モデル (1.17.0) | 14 |  | 4 |  | 7 | 3 |  |
| 管理図と一対比較 (1.18.0) | 12 |  | 1 |  | 11 |  |  |
| 時間依存 ROC (1.19.0) | 12 |  | 2 |  | 9 | 1 |  |
| 時系列とメタ分析 (1.20.0) | 18 | 2 | 2 | 7 | 6 |  | 1 |
| 描画用のデータ (1.21.0) | 13 |  | 1 |  | 11 |  | 1 |
| モデル式 (1.22.0) | 6 |  | 1 |  | 3 | 1 | 1 |
| 推定周辺平均 (1.23.0) | 9 |  | 1 |  | 7 |  | 1 |
| 推定周辺平均の続き (1.24.0) | 7 |  | 1 | 1 | 5 |  |  |
| 順序のあるモデル (1.25.0) | 12 |  |  |  | 11 |  | 1 |
| 生存時間解析の続き (1.26.0) | 10 | 1 | 2 | 1 | 6 |  |  |
| メタ分析の続き (1.27.0) | 11 | 1 | 1 |  | 8 |  | 1 |
| 検定の残り (1.28.0) | 7 | 1 | 2 | 1 | 2 |  | 1 |

## 版ごと

| 版 | 件数 | `r-inaccurate` | `r-fails` | `r-bug` | `design-choice` | `matched` | `unsupported` |
|---|---|---|---|---|---|---|---|
| 1.11.0 | 17 |  | 1 |  | 16 |  |  |
| 1.12.0 | 12 |  | 1 |  | 11 |  |  |
| 1.13.0 | 16 |  | 1 |  | 15 |  |  |
| 1.14.0 | 7 |  | 1 |  | 6 |  |  |
| 1.15.0 | 6 |  |  |  | 6 |  |  |
| 1.16.0 | 8 |  | 2 |  | 6 |  |  |
| 1.17.0 | 12 |  | 2 |  | 7 | 3 |  |
| 1.18.0 | 15 |  | 4 |  | 11 |  |  |
| 1.19.0 | 12 |  | 2 |  | 9 | 1 |  |
| 1.20.0 | 18 | 2 | 2 | 7 | 6 |  | 1 |
| 1.21.0 | 13 |  | 1 |  | 11 |  | 1 |
| 1.22.0 | 6 |  | 1 |  | 3 | 1 | 1 |
| 1.23.0 | 9 |  | 1 |  | 7 |  | 1 |
| 1.24.0 | 7 |  | 1 | 1 | 5 |  |  |
| 1.25.0 | 12 |  |  |  | 11 |  | 1 |
| 1.26.0 | 10 | 1 | 2 | 1 | 6 |  |  |
| 1.27.0 | 11 | 1 | 1 |  | 8 |  | 1 |
| 1.28.0 | 7 | 1 | 2 | 1 | 2 |  | 1 |

## R やパッケージの作者への報告

| 番号 | パッケージ | 表題 | 状態 | 送付 | 最後の確認 | 項目 |
|---|---|---|---|---|---|---|
| [R001](https://bugs.r-project.org/show_bug.cgi?id=19369) | R (stats) | Incorrect coefficient indexing for prediction intervals in multiplicative seasonal models | 送付済み | 2026-11-27 |  | D0799 |
| [R002](https://bugs.r-project.org/show_bug.cgi?id=19370) | R (stats) | Incorrect median calculation in robustness weights for even-length series due to consecutive psort calls | 送付済み | 2026-11-27 |  | D0800 |
| [R003](https://github.com/rvlenth/emmeans/issues/598) | emmeans | mvt adjustment for equivalence tests (delta > 0, side 0) uses the wrong correlation of the statistics | 送付済み | 2026-11-29 |  | D0845 |
| R004 | coxme | The penalized df of a correlated first term with sparse levels does not follow from coxme's own variance matrix | 不明 (要確認) |  |  | D0866 |
| R005 | pROC | var(method = "obuchowski") omits the A-B covariance term (var(r) != cov(r, r)) | 送付済み | 2026-11-30 |  | D0890 |
| R006 | urca | ur.pp builds the statistic with y_t instead of y_{t-1} (and a 1:0 loop with use.lag = 0) | 不明 (要確認) |  |  | D0804 |
| R007 | forecast | ocsb.test compares lags 1..maxlag on a common sample and reports and uses one lag less (off by one) | 不明 (要確認) |  |  | D0804 |
| R008 | forecast | ets: the damped trend of class 3 models at h = 1, and the seasonal index of the ANA/MNA interval coefficients one step early | 候補 |  |  | D0801 |
| R009 | forecast | croston's last state, easter() on quarterly data, hw(simple)'s interval beta, thetaf's seasonal adjustment of the bounds | 候補 |  |  | D0805 |
| R010 | R (stats) | ansari.test(conf.int = TRUE) with ties and an exact test: error "object 'cint' not found" | 候補 |  |  | D0242 |
| R011 | R (stats) | The third derivative divides by h once instead of h^2 | 不明 (要確認) |  |  | D0574 |
| R012 | MASS | predict.polr ignores the offset of newdata | 候補 |  |  |  |
| R013 | forecast | auto.arima skips the neighbours without the constant after ARIMA(0,d,0) without one | 候補 |  |  | D0803 |
| R014 | forecast | meanf with missing values uses the length instead of the number of observed values | 候補 |  |  | D0807 |
| R015 | DescTools | JonckheereTerpstraTest: two-sided p-values above 1 and negative exact p-values on R 4.6 | 候補 |  |  | D0262, D0263 |

## R の誤りが疑われる・確かめられた項目

| 番号 | 判定 | 報告 | 本文 |
|---|---|---|---|
| D0242 | 疑い | R010 | タイがあり `exact` を指定しない (または `TRUE`) `ansari.test(conf.int = TRUE)` \| エラー "object 'cint' not found" (両方の標本が 50 未満… |
| D0262 | 疑い | R015 | `JonckheereTerpstraTest` (DescTools) の両側 p 値 \| 1 を超えることがある \| 最大 1 \| |
| D0263 | 疑い | R015 | R 4.6 での `JonckheereTerpstraTest` (DescTools 0.99.60) の正確な p 値 \| 負になる。同順位のない 6 個ずつの 3 群 (デモの例 more-tests の `x`… |
| D0574 | 疑い | R011 | **3 次 Hermite スプラインの 3 階微分** (`splinefunH` と、`method: "monoH.FC"` の `splinefun` で `deriv = 3`): rStats.js は数学的… |
| D0799 | 確定 | R001 | `predictHoltWinters` の乗法の区間: 季節の係数を巡回的にとります (R は固定の位置から読みます。R Bugzilla 19369)。 |
| D0800 | 確定 | R002 | `stl` の頑健化の重み: \|R\| の正しい中央値の 6 倍 (R は偶数の長さの一部で違う順序統計量をとります。R Bugzilla 19370)。 |
| D0801 | 疑い | R008 | `forecastEts`: クラス 3 の減衰傾向の h = 1 と、ANA・MNA の区間の係数の季節の項を、模型の定義どおりにします。 `ets` の減衰傾向の amse も同じです。 |
| D0803 | 疑い | R013 | `autoArima` の段階的な探索は、最良の模型そのものの近傍から続けます (R は定数なしの ARIMA(0,d,0) の後、定数なしの 近傍を飛ばします)。 |
| D0804 | 確定 | R006, R007 | `ndiffs(test = "pp")` は 1 期前の水準を使う Phillips と Perron の統計量 (urca の ur.pp は今期の値を使います)。 ラグの選び方を指定した `ocsbTest` は … |
| D0805 | 疑い | R009 | `croston` は最後の観測の後の状態から予測します。四半期の `easter(easterMon = true)` は各四半期に割り当てます。 `hw(initial = "simple")` の区間は模型の be… |
| D0807 | 疑い | R014 | 欠損のある `meanf`: 区間に観測値の数を使います (R は長さを使います)。 |
| D0845 | 疑い | R003 | **同等性の検定の mvt は統計量の相関を使います** (R の誤りは模倣しません)。`delta` と `side` 0 の統計量は (\|Q − θ₀\| − δ)/SE で、 境界の近くでは s_j (Q_j − θ… |
| D0866 | 確定 | R004 | **coxme の疎な近似は既定で R と同じです** (`sparse: [50, 0.02]`)。50 水準以上の最初のランダム項で、行の 2 % 以下の 水準どうしの切片の情報行列の要素を 0 とするので、IPL … |
| D0890 | 確定 | R005 | **pROC**: 部分 AUC のブートストラップは、各反復に McClish の補正を線形の写像として当てます (R と同じ)。ciAuc の `median` は pROC の中央の値 (反復の中央値) です (`… |

## 対応が必要なもの

- R001 sent 2026-11-27: check for an answer (R (stats): Incorrect coefficient indexing for prediction intervals in multiplicative seasonal models)
- R002 sent 2026-11-27: check for an answer (R (stats): Incorrect median calculation in robustness weights for even-length series due to consecutive psort calls)
- R003 sent 2026-11-29: check for an answer (emmeans: mvt adjustment for equivalence tests (delta > 0, side 0) uses the wrong correlation of the statistics)
- R004 unknown state: confirm with the user (coxme: The penalized df of a correlated first term with sparse levels does not follow from coxme's own variance matrix)
- R005 sent 2026-11-30: check for an answer (pROC: var(method = "obuchowski") omits the A-B covariance term (var(r) != cov(r, r)))
- R006 unknown state: confirm with the user (urca: ur.pp builds the statistic with y_t instead of y_{t-1} (and a 1:0 loop with use.lag = 0))
- R007 unknown state: confirm with the user (forecast: ocsb.test compares lags 1..maxlag on a common sample and reports and uses one lag less (off by one))
- R008 candidate: decide whether to send (forecast: ets: the damped trend of class 3 models at h = 1, and the seasonal index of the ANA/MNA interval coefficients one step early)
- R009 candidate: decide whether to send (forecast: croston's last state, easter() on quarterly data, hw(simple)'s interval beta, thetaf's seasonal adjustment of the bounds)
- R010 candidate: decide whether to send (R (stats): ansari.test(conf.int = TRUE) with ties and an exact test: error "object 'cint' not found")
- R011 unknown state: confirm with the user (R (stats): The third derivative divides by h once instead of h^2)
- R012 candidate: decide whether to send (MASS: predict.polr ignores the offset of newdata)
- R013 candidate: decide whether to send (forecast: auto.arima skips the neighbours without the constant after ARIMA(0,d,0) without one)
- R014 candidate: decide whether to send (forecast: meanf with missing values uses the length instead of the number of observed values)
- R015 candidate: decide whether to send (DescTools: JonckheereTerpstraTest: two-sided p-values above 1 and negative exact p-values on R 4.6)
