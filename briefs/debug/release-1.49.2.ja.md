# 1.49.2 の公開まで: 残りの仕事、ユーザーに聞くこと、伝えること (2026-12-24)

公開中の版は 1.49.1 (main 2e4a0c71e)。1.49.2 は **見合わせ中**: 見つかった誤りを全部直し、1 回で公開する (ユーザーの決定)。push・タグ・npm は毎回確認。
正の木は `dev/fix-1.49.2-e` (worktree fix1492e)。塊 P1〜P10・Q1〜Q21 の記録は experiments/fix1492/、レビューは experiments/review3・review4。

## 1. 直した所のレビュー (重大が 0 になるまで)

| 分野 | 重大の推移 | 次 |
|---|---|---|
| 時系列・loess | 5→1→2→1→2→2→0→0 | 一区切り。L1・N1 (round8/loess.md) は認めた限界として TSDoc と differences に書く |
| 順序モデル・rq・nls | 5→2→0 | 一区切り。最後の独立レビューで差分を読む |
| メタ分析 | 3→1→1→1→0 | Q19 統合済み → 6 周目 (Q19 の差分: rmaMv・rmaMvProfile・correlationSpace) |
| 生存・混合モデル | 3→0→1 | Q20 → 4 周目 |
| 因果・clmConfint・検出力・出力 | 3→2→2→1→3→3 | Q21 統合済み (式の媒介変数 = 同じ数の列) → 7 周目 |

全部 0 になったら、差分全体の最後の独立レビュー (rq・順序モデルを含む)。
教訓: 1 点ずつの場合分けを重ねると隣に誤りが移る。先に定義を 1 つ決め、「別の書き方と同じ」「プロファイルの点 = その値を固定した当てはめ」を試験にする。

混合モデルの 4 周目に渡すこと (Q20 は統合済み、log は experiments/fix1492/Q20):
- 乱数照合の 5,000 件で残った 27 件: 自由度の 20 件は原点の遠い x で、rStats.js は原点を変えても同じ (R の丸め)。#2785・#3757 は尤度が同じ (R の θ が 0 の手前で止まる)。
- **データの単位・原点・行の順で答えが動く 5 件** (rStats.js の側): #1908・#3953 (df)、#2272 (t)、#2769 (推定値 -0.894 と -0.874)、#4679 (df)。平らな尤度か、探索の止まり方か。`node fuzz.mjs meta 'lmer#2769' --lib lib/q20.mjs`
- 「尤度が限りなく大きい」のエラー (#693・#1092・#2177)。R は局所の最適を返す。Q20 は、変量効果が残差の 1 万倍の所より低い局所解だけを message つきで返す。小さな乱数のデータの約 0.8 % は 1.49.1 で値が出ていたのがエラーになり、同じくらいがその逆。この線引きでよいかを見る。
- まだ薄い所: confintGlmer の中くらいのデータと原点の遠い x、(1|g) の 30 行で 2.4 倍・交差で 2〜2.6 倍遅い。

認めた限界の案: rmaMv の SPLIN+HCS で一部のデータは最大より 0.06 低い (Q19 log、seed 9504)。

乱数照合 (「ショットガン」、ユーザーの発案、rstats-fuzz): 13 関数 65,000 件は済み (仕分けは experiments/review4/fuzz5k/README.md: 直すこと E、道具の直し 7 つ)。次は関数を増やす (メタ分析・時系列・順序モデル・分位点回帰・順位の検定の残り) と、直しを統合するたびに新しい種で 1 回流すこと。Actions は使ってよい (HANDOFF)。

**次のセッションの最初の順番**: ① `glm` Gamma/inverse の偽のエラー (E) と loess の軽い 2 件 (D の文書) → ② rstats-fuzz の道具の直し 7 つ → ③ レビュー 3 体 (混合 4 周目・メタ 6 周目・因果など 7 周目、差分だけ、読むだけ) → ④ 関数を増やす。レビューの依頼文の型は experiments/review4/templates/BRIEF.md (vt.sh・rrun.sh の控えも同じ所)、写しの作り方は記憶 rstats-1492-review-fixes。

## 2. 公開の前にユーザーに聞くこと (おすすめを添える。勝手に変えない)

1. `wilcoxTest` の正確な信頼区間は、差 0 があると x と y の入れ替えで対称でない (400 組中 362。R 4.6.2・開発版も同じ、experiments/review4/h2/)。同順位のある 2 標本でも、区間が自分の検定の逆でない (experiments/review4/fuzz5k/ の A)。**「区間 = 自分の正確な検定の逆」にそろえるのがおすすめ** (D0079 を変える)。
2. `wilcoxTest` の正規近似の推定値が小数のデータで単位により変わる (-17.14 と -12.86)。(a) R と同じ今のまま (b) 整数に直した値にそろえる (ff0549071 + 5ae975cde) (c) 平らな所の中央。
3. 切片のない式の `Anova` Type II (car と同じ、項の順で変わる)。
4. 重み 0 の行を `lm` の AIC の件数に数えること (D0750、R と同じ)。
5. `classIntervals` "maximum" (experiments/fix1492/J6/mv9-maximum.patch)。
6. `multinomSummary` の n (頻度の重み、D0744)。
7. `I(M^2)` を `sobelTest` が受けること。
8. emmeans の格子で重み 0 の行が共変量の平均に入る (R と同じ)。
9. 重み 0 の行しかない群の `clm`・`clmm`・`polr` (今のまま)。
10. `mcreg` の `PBequi`・`TS` の analytical の区間は R の mcr と同じだが、整数のデータで 1.49.1 より被覆が低い (TS .933→.890、PBequi .954→.930)。

## 3. 一覧で伝えること (1.49.1 から変わること)

- 遅くなる: `lmer`・`glmer` の傾きあり、`rmaMv` (構造により数倍、空間の項は 300 点で 14 秒)、`autoArima` 月次 約 40 %、`arima` 1.3〜2.9 倍、`clmConfint` の小さなデータの尺度モデル、`nlsConfint` の一部。速くなる: 大きな n の direct の `loess`。
- 値が変わる: `lmer` (1|g) の全域最適、`rmaMv` の GEN 3 変数・UN、`rma` の τ² の高い極大、`trimfill` の `side` の意味 (指定したコードは反対の値)、`arima` の d=2+D=1 の nobs・sigma2・logLik・AIC、`forecastArima` の sigma2、`rqSummary` の順位区間、`ansariTest` の推定値、有意水準の逆算 (D1631)、`mauchlyTest`・`aovEz` の球面性、`naKalman` の先頭の欠損、`wilcoxTest` の区間 (値の範囲 < 0.1、`tolRoot: 1e-4` で R と一致)、`emmeans` の offset つき clm、`mcreg`・`mediate` の BCa、`predictRma` の `newmods`、Glass のデルタの自由度、`simulateLmer` の newdata、`coxme` の `sparse` の意味 (R と違う)。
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
