# rStats.js 1.48.0 と rstats-ui 0.4.0 の計画 (1.47.0 の後の残りを全部 1 回で)

## Context

1.47.0 (当面の完成版) と rstats-ui 0.3.0 は 2026-12-21 に公開した。HANDOFF の「次にやること」で 1.47.x の範囲を決めることになっていた。
1.47.0 の作業で次の版に回したもの (セッション 89 の決定) は 2 種類ある。
- 小さな修正と記録: forecast 9.1.0、TSDoc の重複、道具、警告、W3・W4 の照合の残り
- 機能の追加: 見直しの表 (briefs/w147/completion-triage.ja.md、ユーザーが 12-18 に推奨どおり承認) の「入れる」と、W8 の小さな機能

**ユーザーの決定 (2026-12-21):**
- 全部を 1 回で公開する。機能を足すので版は **1.48.0** にする (semver の minor)
- 実装は Claude の独立エージェントが分野ごとに 1 体ずつ行う
- rstats-ui 0.4.0 を同じ日に公開する
- emmeans への報告 (D1548・D1549・D1554) の裏取りは ChatGPT に頼む。送るのはユーザー

注: rstats-debug-phase の記憶の「1.44.0 で機能の追加を終える」はこの決定で置き換わる。HANDOFF の手順にある「デモの読み込みに
タイムアウトを入れない」(12-11) は、12-18 の見直しの表の「入れる」で置き換わる。

## 範囲 (対応しない 33 件 + W8 約 20 件 + 照合の残り)

| 塊 | 担当 | 中身 (差異の ID は differences/ の unsupported) |
|---|---|---|
| **A0 小さな修正** | Claude | c1 の TSDoc の直し (archive/chatgpt-w147-c1 の 66bdc0f2d・bcdb24933: src/descriptive/missing.ts・src/data/grouping.ts)、api-ja-extract にファイルをまたぐ重複キーの検査、D1551 の警告 (lmer の REML で残差の df 1)、nsdiffs の ocsb が失敗したときの R の警告、デモの読み込みのタイムアウト (PREVIOUS へ退避)、RB2 (report が Error 層を受ける)、W5 の残り (警告の欄 86・zTest の conditional 1・when 2 は haiku で)、Node 24.19 の issue179・513 |
| **A1 照合の残り** | エージェント | forecast の fixture を 9.1.0 に (新しい差 約 40・古い KNOWN 13、D1242 の正規表現に "No model could be fitted.")、W3 の残り (mv-2 の行の座標・indicator・adjusted、plot-2 の 19 件、D1553 の退化した頂点)、W4 の残り (交互作用の対比の exclude/include、リストの simple と combine、UNRESOLVED-W4-1〜7、網羅の配列の 1e±150 と多数の水準)、special1b1 の深い点検、極端な尺度で黙って NaN の 2 件、RC4-1 (17 桁の係数で厳しい照合)、W1 の外部の読み手が要らないもの (D0135・tobit の numericState・arima0 の scaledFit・R018 を R-devel の直しに合わせる・rocTest の 2 曲線の dataUsage) |
| **B1 分布と乱数** | エージェント | D0612 (r 関数の引数の使い回し)、D0613 (乱数の種類と正規の方式)、D0899 (psmirnov/qsmirnov の simulate・B・exact = FALSE)、W8 の rnegbin と当てはめの simulate |
| **B2 検定と ROC** | エージェント | D0614 (fisher の hybrid・wilcox の digits.rank・Kendall の O(n log n))、D0615 (kappa の inv_z)、D0891 + W8 (Scheffé の複数の項・power.williams.test・pROC の ci.thresholds/ci.se/ci.sp・coords の入力・平滑化)、W8 の TOSTER boot_log_TOST・epiR のほかの族・powerSurvEpi・survivalROC の NNE |
| **B3 混合** | エージェント | D0617 (lmer の weights・offset・subset・na.action・start・control、lmerTest の ranova・ls_means・step)、D1000、D0618 (glmer の subset・na.action・control・mustart・etastart)、W8 の glmer の .sigma の profile (先に基準を決める)・bootMer の semiparametric |
| **B4 生存** | エージェント | D0621 + W8 (coxph の ties exact・残差 4 種・concordance、Cox の曲線の scale)、D0834 (survreg の cluster、strata・集落・計数過程の Cox からの survfit など)、D1007 (n.id)、D1017 (offset のある Cox の survfit)、D1493 (frailty・tt の id) |
| **B5 emmeans と順序** | エージェント | D0843 (fac.reduce・weights "show.levels"・cov.reduce の式・contr)、D1111、D1113、D1230、D0862 (clm の柔軟なリンク・convergence()・slice()) |
| **B6 メタ** | エージェント | D0884 + W8 (rma.mv の cvvc・gcd、confintRma の HT、rma.mh・rma.peto の leave1out と cumul) |
| **B7 回帰** | エージェント | D1174、D0732 (survey の式・quasi・AIC)、D1418 (svyglm の負の二項)、D0971、W8 の glm.nb の epsilon・rq の推測 (iid・ker・boot、rank の iid: false)・GEE の jack・j1s・fij・rlm の init、glm.nb の遅い交互の当てはめ |
| **B8 数値・平滑・時系列** | エージェント | D0619 (numDeriv の side)、D0620 (ode45)、D0911 (keep.stuff・auxM)、D0921 (nlm・nlminb・mle)、D0934 (多次元の fft・複数系列の spec.ar・KalmanLike の nit)、D0944、D0816 (netmeasures・supsmu の同じ x)、D0827 (plot.lm の 4・6 枚目のデータ) |
| **C 外部の読み手** | ChatGPT (ユーザーが送る) | 1 会話で 2 つ: emmeans の裏取り (D1548・D1549・D1554: 重複・修正済み・作者の態度)、W1 の R の規則が分からない差 (D1046・D0909 supsmu の cv・lmer の df2・mcr の TS の同順位・D0942) |

外すもの (見直しの表のとおり): D0622 (omega のほかの因子法)、D1213 (mjca の JCA)、共分散の構造 (lme4 2.0)、survey の設計、
deSolve の lsoda、clm2/clmm2、複素数、描画そのもの、Williams の α = 0.01。D1541 (1.47.0 で新しく加わった対応しない項目) は A1 で中身を見て判断する。
W9 の報告のない R の誤り 54 件はこの版の範囲の外 (送るのはユーザー)。

## 進め方

**P0 準備 (Claude、承認の直後):**
1. `git worktree add .claude/worktrees/w148 -b dev/1.48 main` (手元だけ)。エージェント用の worktree として w148a を作る (毎回 `merge --ff-only dev/1.48`)
2. この計画を `briefs/w148/plan.ja.md` に写す。記録は `experiments/w148-log.md` に時系列で書く
3. Issue「1.48.0」を作る (この計画の承認を了承とみなす)
4. C の依頼文を `experiments/w148/request-chatgpt-c.ja.md` に書く。決まりは次のとおり: 冒頭に「前の会話の記憶を使わない」、宛先とブランチを書く、クリーンルーム、報告はブランチ chatgpt/w148-c のファイルに書かせチャットには SHA だけ
5. 1.47.0 のエージェントへの依頼 (experiments/w147/request-agent-w3b.ja.md と、そのとき書き出した規則) を元に、共通の依頼文の雛形を `experiments/w148/request-agent-template.ja.md` に書く

**エージェントの決まり (毎回の依頼文に書き出す):**
- エージェントを起動しない。git stash を使わない。R・GPL のソースを読まない (body・deparse・trace・関数の表示・readRDS も禁止)
- R のスクリプトは流す前に `scripts/r-experiment-check.mjs` で検査する
- 仕様はヘルプ・論文・R の公開の出力から書く。R の誤りは真似ず、差異の DB に記録する
- 区切りごとに手元でコミットしてログを更新する。R の結果は出たらすぐコミットする
- 新しい選択肢は網羅の配列 (fuzz1351) で照合し、端のケースを全部の軸で点検する (尺度・同じ値・重み・分離・退化・大きな n・NA)
- TSDoc と rStats-CS の契約 (結果の欄・警告と when) を書き、CHANGELOG の行は `experiments/w148/<塊>/changelog-lines.md` に置く
- 差異の DB の unsupported の項目を直すか消す
- 既存の計算を変えたら全体の試験 (Node 24) を流す

**順序:**
- エージェントは同時に 1 体まで。1 体が長い塊は、要点だけを渡した新しいエージェントに分ける
- A1 (照合の残り) から始める。機能の塊は大きい・使い手に効くものから: B3 混合 → B4 生存 → B7 回帰 → B5 emmeans → B2 検定 → B6 メタ → B1 分布 → B8 数値
- エージェントが動いている間、Claude は A0 と C、前の塊の取り込みを進める
- 塊ごとに Claude が取り込む: 道具 (check-branch.sh を w148 用に) で検査し、src の差分を読み、dev/1.48 に merge して、関係する試験を流す
- C の答えは R で確かめてから使う。emmeans の報告の文面 (report new) は Claude が書き、送るのはユーザー
- 照合のイメージは 4.6.2-w147b を土台にする。足りないパッケージがあれば新しいタグ 4.6.2-w148 を作る (既存の fixture は今のタグのまま)

**P9 公開 (HANDOFF の「公開の手順」1〜7 と同じ):**
1. 文書: 手引きの章が要るものは英日で。日本語の API は haiku で訳す (`scripts/translate-api-ja.mjs`、1 回 $1 以下は確認なし、費用は報告)。format の 6 言語、デモの例も直す
2. CHANGELOG 1.48.0 を各塊の changelog-lines.md から組み、版を上げる (VERSION v1.48.0 / PREVIOUS v1.47.0)
3. 検査と試験: `npm run warning:audit`、fuzz-coverage (未照合 0)、differences check、api-ja (未訳 0・stale 0、重複キー 0)、`[ja-todo]` の印 0 (差異の DB・docs/ja/r-functions.json・手引き)、demo-examples --check。全体の試験を Node 24・22 で、変わったファイルを Linux で
4. 独立レビューを haiku (`glm-review.mjs --model anthropic/claude-haiku-5.5`) で行い、確認された所見は Claude が点検してから直す
5. rstats-ui 0.4.0: メタデータを 1.48.0 から作り直し、新しい文を haiku で訳す。peer を ^1.48.0 に上げ、KNOWN_FAILURES を見直す
6. main への push とタグ、npm の承認はユーザー (`!`)
7. 公開後の確認は experiments/w147/release/ の道具を流用する (cdn-check.py・live-demo.mjs・live-ui-sample.mjs)
8. HANDOFF と記憶を更新する。ブランチを消すのは聞いてから

## 主なファイル

- 計画と記録: briefs/w148/plan.ja.md、experiments/w148-log.md、experiments/w148/<塊>/
- 実装: src/ の各分野 (例: src/mixed/、src/survival/、src/emmeans/、src/meta/、src/distributions/)。試験は test/、参照値は oracle/<name>.R → test/fixtures/
- 道具の流用: scripts/fuzz-array.mjs・fuzz-coverage.mjs・differences.mjs・api-ja-extract.mjs・translate-api-ja.mjs・glm-review.mjs・
  r-experiment-check.mjs・linux-test.sh、experiments/w147/tools/check-branch.sh・check-ui-branch.sh、experiments/w147/release/

## 確かめ方

- 塊ごと: 新しい関数と選択肢の R の fixture との照合、網羅の配列の --check と仕分け、端のケースの試験、関係するファイルの試験 (Node 24)
- 取り込みごと: dev/1.48 で関係する試験。既存の計算を変えた塊の後は全体の試験
- 公開の前: 上の P9-3 と P9-4、rstats-ui の typecheck・vitest・ブラウザ・往復の試験
- 公開の後: npm の latest、jsDelivr の全ファイルが 200、Pages の API 英日、公開中のデモ (版・エラー 0・「R と比べる」が全部 pass)、rstats-ui のサンプル

## 見込み

数週間で、エージェントは 9 回前後になる。Claude の token は塊ごとにエージェント 1 体分かかる。外部の費用は haiku の訳とレビューで、
1.47.0 の実績 (計 約 $0.4) の数倍の見込み。

## 2026-12-22 の決定 (ユーザー): 残りを絞る

機能の塊 B9・B3・B3b・B4・B7・B5・B2・B6・B1 の後、各塊が「残り」に回したものを見直した。**1.48.0 に入れるのは次の 5 つ + B8 の時系列の誤りに近い件だけ**で、
ほかの残りはすべて「対応しない」として閉じる (差異の DB にそのまま「対応しない」と書いておく。次の版の候補にもしない)。元の B8 の 9 項目と A2 の網羅の軸
(1e±150・多数の水準) も閉じる。

1. glmer が極端な応答や重みで終わらない (B3b の残り) → B10a
2. confintLmer の sig01 のプロファイルの下限 (R と大きく違う) → B10a
3. 層と計数過程の Cox からの survfit (B4 の残り) → B10b
4. d・p・q 関数の引数の使い回し (B1 の残り) → B10c
5. R018: wilcox の同順位のある正確な区間を R-devel に合わせる → B10a
6. (元の B8 のうち) found.md の時系列の件: ocsbTest の短い系列、ets の alpha 固定、stlm の季節の etsModel、1 つの値の autoArima → B10d

順は B10a → B10b → B10c → B10d (同時に 1 体、Sonnet 5.5)、その後 P9。

**2026-12-22 夕方 (ユーザー): token は潤沢になったので、外部委託 (OpenRouter の haiku) はしない。** P9 の訳 (日本語の API・警告の 8 言語・rstats-ui のメタデータ・
各塊の [ja-todo]) は Claude が訳すか、多ければ Sonnet のエージェントにまとめて頼む。独立レビューも文脈なしの Claude のエージェントで (glm-review.mjs は使わない)。

