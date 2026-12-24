# 1.49.2 の公開まで: 残りの仕事、ユーザーに聞くこと、伝えること (2026-12-24)

公開中の版は 1.49.1 (main 2e4a0c71e)。1.49.2 は **見合わせ中**: 見つかった誤りを全部直し、1 回で公開する (ユーザーの決定)。push・タグ・npm は毎回確認。
正の木は `dev/fix-1.49.2-e` (worktree fix1492e)。塊 P1〜P10・Q1〜Q21 の記録は experiments/fix1492/、レビューは experiments/review3・review4。

## 1. 直した所のレビュー (重大が 0 になるまで)

| 分野 | 重大の推移 | 次 |
|---|---|---|
| 時系列・loess | 5→1→2→1→2→2→0→0 | 一区切り。L1・N1 (round8/loess.md) は認めた限界として TSDoc と differences に書く |
| 順序モデル・rq・nls | 5→2→0 | 一区切り。最後の独立レビューで差分を読む |
| メタ分析 | 3→1→1→1→0→1→2→0 | 6 周目の重大: 空間の項で τ² と範囲が 1e14 へ発散し、丸め誤差の尤度を最大と判定 (1.49.1 も同じ)。R4・R6・R9 で直して統合済み (7 周目 重大 2 → 8 周目 0) |
| 生存・混合モデル | 3→0→1→0→0 | 4 周目の中 2 件 (外れ値で局所解、3 列の項の confintLmer) と遅さは R3、5 周目の中 3 件は R8 で直して統合済み |
| 因果・clmConfint・glm | 3→2→2→1→3→3→0→0 | 7 周目の中 3 件・軽 6 件は R1 (glm の再出発)・R2 (clmConfint) で直して統合済み → 8 周目の中 3 件は R5・R7 で直して統合済み |

全部 0 になったら、差分全体の最後の独立レビュー (rq・順序モデルを含む)。
教訓: 1 点ずつの場合分けを重ねると隣に誤りが移る。先に定義を 1 つ決め、「別の書き方と同じ」「プロファイルの点 = その値を固定した当てはめ」を試験にする。

混合モデルの 4 周目で分かったこと: 単位・原点・行の順で答えが動いた 5 件は平らな尤度で、どの書き方でも最大に届いている。「decreases without bound」の線引きは密な格子と全件一致 (n − 水準の数 < p の小さなデータだけ)。外れ値で x が 1 点だけ 1e4 離れると df が原点で変わる (古い、軽、未対応)。

認めた限界の案: rmaMv の SPLIN+HCS で一部のデータは最大より 0.06 低い (Q19 log、seed 9504)。

乱数照合 (「ショットガン」、ユーザーの発案、rstats-fuzz): 13 関数 65,000 件は済み (仕分けは experiments/review4/fuzz5k/README.md: 直すこと E、道具の直し 7 つ)。関数を 7 つ増やした (groupTest・rma・polr・clm・rq・arima・tsTools。各 60 件で説明のつかない差 0、判定は experiments/review4/fuzz-more/log.md)。R の答え 5,000 件ずつは Actions の run 51460306676 (answers_only) → artifact を out/ に置いて手元で比べる。直しを統合するたびに新しい種で 1 回流す。残り: coxph 10 件・loess 7 件の仕分け、lmer (新しい束で)。

5,000 件ずつの比較で直したもの: `clm` の scale の共変量が 0 から遠いとき、係数が NaN になっても警告がなかった (R5)。

**次の順番 (2026-12-24、レビュー r26 の後)**: 写しは /private/tmp/claude-501/s/310543770775/scratchpad/r26、報告は各 report.md。
- メタ (7 周目): 重大 2 件 (R4 の tau2 の上限が低すぎ、SPGAU・SPRAT の本当の最大と限界を切る。1.49.1 は正しかった) と中 3・軽 1 → R6 で直して統合済み。その差分のレビュー (8 周目、r27/meta): 重大 0、中 1・軽 3 → R9 で私が直した (F4 の CR2 は定義どおりで残す)。R9 の差分は最後の独立レビューで読む。
- glm・clm・因果 (8 周目): 重大 0、中 3・軽 5。M1・M5 は済み (R5)、clmConfint の M2・M3・M4 は R7 で直して統合済み (M8 は警告つきの NaN のまま: 前の値も正しくなかった)。R7 の差分は R8 と一緒にレビューする。M6・M7 は軽く、残す (R5/log.md)。
- 混合 (5 周目): 重大 0、中 3・軽 1 → R8 で直して統合済み。残る弱点: 9〜15 行の (x|g)+(x|h) で 5001 件中 8 件が低い山 (1 つ前の版 53 件)。
- 4 節で要ること: test/fuzzCoverage (arima と rmaMv の factors の --write-factors、mqcc・clm・arima の triple が 1 つずつ) と test/specLocales (rmaMv・clm などの説明文が変わった 30 件の訳) が今は失敗する。
- 差分全体 (v1.49.1 → e67aeb611) の最後の独立レビュー 4 本 (写しと報告は scratchpad の r29): 重大・中は R10 で直した (experiments/fix1492/R10/{log,changelog}.md。残す弱点も log.md)。2 節の決定 4 件も R10 に入れた。
- R10 の差分だけの独立レビュー (r33): 重大 0、中・軽 9 → R11 で 8 件を直した (experiments/fix1492/R11/log.md。残り F8 は軽)。
- **今: 4 節**。記録の集約は worktree fix1492f (dev/records-1.49.2、指示書 briefs/debug/records-1.49.2.md) のエージェント。終わったら正の木に merge → spec の生成物と 7 言語の訳 → 全体の試験。

## 2. ユーザーの決定 (2026-12-24、「全部推奨どおりで進めて」)

変える: 1. `wilcoxTest` の正確な信頼区間 = 自分の正確な検定の逆 (D0079 を変える)。6. `multinomSummary` の擬似 R² の n は重みの合計 (D0744)。7. `sobelTest` は媒介変数の曲線の項 (`I(M^2)`) をエラーにして `mediate` を案内。8. emmeans の格子の共変量の平均から重み 0 の行を除く (R と違う)。
今のまま: 2. `wilcoxTest` の正規近似の推定値 (説明に書く)。3. 切片のない式の `Anova` Type II (説明に書く)。4. AIC の件数に重み 0 の行 (D0750)。5. `classIntervals` "maximum" が指定より多く分ける (丸めの同点だけは R10 で直した)。9. 重み 0 の行しかない群の `clm`・`clmm`・`polr` (次の版の候補)。10. `mcreg` の `PBequi`・`TS` の区間。

## 3. 一覧で伝えること (1.49.1 から変わること)

- 遅くなる: `lmer`・`glmer` の傾きあり、`rmaMv` (構造により数倍、空間の項は 300 点で 14 秒)、`autoArima` 月次 約 40 %、`arima` 1.3〜2.9 倍、`clmConfint` の小さなデータの尺度モデル、`nlsConfint` の一部。速くなる: 大きな n の direct の `loess`。
- 値が変わる: `lmer` (1|g) の全域最適、`rmaMv` の GEN 3 変数・UN、`rma` の τ² の高い極大、`trimfill` の `side` の意味 (指定したコードは反対の値)、`arima` の d=2+D=1 の nobs・sigma2・logLik・AIC、`forecastArima` の sigma2、`rqSummary` の順位区間、`ansariTest` の推定値、有意水準の逆算 (D1631)、`mauchlyTest`・`aovEz` の球面性、`naKalman` の先頭の欠損、`wilcoxTest` の区間 (値の範囲 < 0.1、`tolRoot: 1e-4` で R と一致)、`emmeans` の offset つき clm、`mcreg`・`mediate` の BCa、`predictRma` の `newmods`、Glass のデルタの自由度、`simulateLmer` の newdata、`coxme` の `sparse` の意味 (R と違う)。
- 決定で変わる: `wilcoxTest` の同順位・差 0 のある正確な区間 (検定の逆。小さな整数のデータの約 3 割で端が変わる)、`multinomSummary` の擬似 R² (件数の重み)、`sobelTest`・`mediationMonteCarlo` に `I(M^2)` (エラー)、`emmeans` の共変量の平均 (重み 0 の行を除く。`offset` 引数の平均と `counterfactuals` も)。
- `rmaMv` の書き換え (最適化と警告)、`glm` は二項の identity・log などで最大と確かめられた当てはめだけを返す、`survreg` は帰無モデルより悪いとき高い方を警告つきで返す、`robustRma` の clubSandwich (ぴったり合う群)、`confintGlmer` の Gamma の NaN。
- 因果: 式で書いた媒介変数・処置・予測変数は同じ数のデータ列と同じ答え。ほかの項は固定される。普通の列では、媒介変数を 1 つの量とみなす (offset も数える、交互作用はエラー)。
- 新しいエラー: `pnorm(1,5,[1,2])` のような書き方、`frailty()` つき `coxph` の重み 0、`coxZph` "km" + 左切断、`chisqTest` に typed array、`rmaGlmm` CM.EL の 3 つ、`rmaMv` のありえない固定相関 (丸めた値は縮めて警告)、`ksTest` の g に文字列、`autoArima`・`arima` の共線、`lmer` "decreases without bound"、`sobelTest` などの交互作用、`new Set([a,b]).forEach(tTest)`。
- 新しい警告: `loess` の direct への切り替え・不確かな曲線・飽和 (s = Infinity)、`arima` の単位根、`clmConfint`、`clogit` の分離、`powerPropTest` の端。
- その他: オプションの場所の `null` は指定なし、空欄 "" は新しいデータでも欠測、`coxph` の生存曲線は極端な共変量でも NaN にならない、`powerStratify` の割合の合計は 0.04 まで許す。

## 4. レビューの後の仕事

1. 全体の試験 Node 24 → 22 → Linux ($D/final.sh は cd 先が fix1492 なので直す)。P 塊以降まだ流していない。既知の失敗: specLocales (訳)、fuzzCoverage (arima の組)。
2. 機械調査 K の流し直しと `--write-known`、1.49.1 とのビット比較 (experiments/dup1491/bits2.mjs)、乱数照合 (rstats-fuzz、R の答えは out/r5k に 65,000 件)。
3. 生成物: spec:scaffold・option-keys・na-normalize、briefs/check-1.35.1/todo.json と factors/timeseries.json、警告の登録と 8 言語の訳。
4. 文書: CHANGELOG・differences (各塊の differences.md を集める)・reliability/bugs.json・spec の locales・warningCatalog・docs/ja/api・HANDOFF。
5. 上の 2・3 節をユーザーに見せ、了承後に公開用の 1 コミット (親 = origin/main) → push はユーザー → CI 緑でタグ → npm 承認 → 公開後の確認 → claude-code-work の Issue #12・#13 (版の番号)・#17 (loess は単純な設計で解決) を close。
6. その後: R への報告 39 件 (重いもの R123・R103・R102・R109 から、送るのはユーザー)、rstats-ui 0.5.1、rstats-fuzz の関数を増やす、小さな残り (各 log.md の Open / Left)。
