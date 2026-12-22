# B7 回帰 (rq・GEE・glm.nb・rlm・survey・weightit・regtest) の記録

ブランチ dev/w148-b7 (worktree w148a、土台 a487ff626)。新しい差異は D1583 から。CHANGELOG の行は changelog-lines.md。

## 2026-12-22 — 結果

1. rq の推測: `se "ker"` と `se "boot"` (bsmethod "xy"、R・既定 200) を実装。ker は Powell の核推定 (01 で 12 桁一致)、
   boot は R の乱数 (unifIndex) で標本共分散 (除数 R-1) (04: 同じ seed で R と一致、既定の R も 200 で一致)。
   **iid は未解明**: 候補 (xbar での Siddiqui・行ごとの密度の調和平均・残差分位差・alpha 0.05/0.1) は 3 回の実験 (01〜03)
   で一致せず、D0534 に記録して終了。boot の pwy・mcmb・wxy・wild と cluster、ker・boot の重みつきは未対応 (RangeError)。
   試験: test/w148b7rq.test.ts (fixture w148b7rq、tau 3 つ)。
2. GEE の jack・j1s・fij: 実装し R と一致 (05〜07 で式を特定): jack = j1s (R でも同じ値)、
   Σ (β(i) − β̂)(β(i) − β̂)' × (K − q)/K (**平均ではなく当てはめの推定値のまわり**、q = 係数 + 尺度 + 相関の数)。
   jack・j1s は α・φ を固定した 1 ステップ (H − H_i)^-1 U_i、fij は残しの再当てはめ。fixture w148b7gee (10 例)・試験 33 件、1e-7〜1e-12 で一致。
   scale.fix つきは対応しない (geeglm の scale.fix = TRUE が R の呼び出しで効かず、q の数え方を確かめられなかった)、fij と zcor も未対応。
3. glm.nb の epsilon: **実装せず** (08〜10 の 3 回)。R の loose epsilon の経路 (停止規則と内側の glm.fit の epsilon) を公開の出力から
   再現できず (例: eps 1e-3 で θ 1.94906934 は私の経路のどれとも合わない)。D1583 に記録。遅い交互の当てはめ (maxit 100) は着手せず (残り)。
4. rlm の init: R の MM は init を無視する (11)。init を受けて無視するように (今までは RangeError)。lqs の乱数による S の値は
   小さなデータでは決定的な厳密解と同じ (11)。試験は w148b7misc の rlm (1e-4)。D0531 を直した。
5. svyglm: 負の二項と quasi 族 (variance は族の関数) を実装 (D1418 matched)。quasi の mu^2 で 0 を含む応答は R と glm 自体が違う (deviance 無限大の端)
   ので、fixture は y+1 を使った (glm の既存の差)。D0732 の更新 (式なし・集落なしのまま)。
6. weightit: cbps の cauchit・cloglog を実装し R と一致 (ATE・ATT・ATC)。ipt は R が cauchit・cloglog も受けるが、ipt の傾斜の一般化は未着手 (D1174)。
   regtest: model "lm" の retFit が lm の当てはめを返す (R の lm と係数・残差が一致)。D0971 matched。

## 判断待ち

- svyglm の「式」(formula 入口) は作らず、D0732 に残した (集落・層の設計をしない決定どおり)。
- regtest の `fit` の型を `RmaResult | LmResult` の和にした (型を狭めるときに既存の利用側は断定が要る)。他案: 別の欄 `lmFit`。

## 残り

- rq se "iid" (R の疎性の推定の式が未解明)、boot の pwy・mcmb・wxy・wild・cluster、ker・boot の重み。
- glm.nb の epsilon (R の経路)、遅い交互の当てはめの高速化 (未着手)。
- weightit の ipt の cauchit・cloglog、GEE jack の scale.fix・fij の zcor。
- rStats-CS の契約 (spec/rstats-cs/functions/models の rq-summary・geeglm・svyglm・weightit・regtest) の選択肢の列挙の更新 (未着手)、デモの例 (新しい export はなく、既存関数の新しい選択肢のみのため未追加)。
- [ja-todo]: 差異の DB の ja (D0534・D0537・D0531・D1418・D0732・D1174・D0971・D1583) は印つきの英語。
- TSDoc を変えたので docs/ja/api の stale (api-ja-extract の合計: 12342 / 145 / 61 / 774) は Claude が後で訳す。

## 全体の試験

Node 24 の全体: 9 件の失敗 → 8 件は新しい振る舞いに合わせて試験を直した (options134・rq・gee・unknownOptions (option-keys --write)・
fuzz1351-regression-robust (MM と init と重みを既知の差に)・fuzz1351-gaps-models・fuzz1351-tests-Bsvy (quasi の maxit 2 を既知の差に)・
differences (D1583 を reviewed))。残り 1 件 (fuzz1351-mixed-w148-post-large) は負荷による 120 秒の時間切れで、単独では通る (70 秒)。
直したファイルの試験は通した。全体の再実行はしていない。
