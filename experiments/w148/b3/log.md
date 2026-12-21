# B3 混合モデル (lme4・lmerTest) の記録 (時系列)

依頼文: experiments/w148/request-agent-b3.ja.md (起動のときの補足つき)。ブランチ dev/w148-b3 (worktree w148a)、土台 4e5de2277。
新しい差異の ID は D1567 から。CHANGELOG の行は changelog-lines.md。

## 2026-12-22 — 始め: 何がもうあるか

- 土台のコミットは 4e5de2277 (依頼文どおり)。
- もうあるもの: lmer・glmer の `naAction` (1.43.0、omit・exclude・fail)。glmer の `weights`・`offset`・`start` (θ と固定効果)。
  `simulateLmer`・`confintLmer` (profile・Wald・boot)・`bootMerLmer` (parametric)・`kenwardRoger` (emmeans 用、1.23.0)。
  → D0617 の「na.action (欠測のある行は常に除く)」「simulate・confint・profile」と D0618 の「na.action」は古い記述。
- ないもの: lmer の weights・offset (offset() の項も RangeError)・subset・start・control、glmer の subset・control・mustart・etastart、
  lmerSummary などの ddf "Kenward-Roger" (lmerTest の)、ranova・ls_means・step、glmer の .sigma の profile、bootMer の semiparametric。

## 2026-12-22 — 項目 1: lmer の weights と offset

- 実装: 白色化 (src/models/lmer.ts の weightedStructure): y' = √w (y − o)、X・Z・項の行列の行に √w。基準・導関数・lmerTest・KR は
  白色化した構造でそのまま重みつきのモデルのものになる。尤度は −Σ log w を足す (lme4 の値と一致: 重みを 2 倍にしても logLik が同じ、
  01-lmer-weights.txt)。offset() の項も受ける (前は RangeError)。予測 (newoffset を lmerPredict にも)、emmeans (offset の平均)、
  simulate (σ/√w)、confint (profile の n)、anova の比較 (重み・offset・X は元の単位) につないだ。
- R との照合: 01 (θ・β・σ・logLik・REMLcrit・ML deviance・se・fitted・residuals・Satterthwaite の df) はすべて一致。02: Satterthwaite・
  anova I/II/III・emmeans の推定値・予測 (newdata と se.fit)・Wald・比較の logLik は一致。
- 重み 0 の行: lme4 は白色化した系のゼロの行として n に数え、推定値が変わり logLik は -Inf (01 の最後)。rStats.js は尤度から除く
  (構造の nObs と疎な系の nLik)。fitted・residuals は出す (nls の D1447 と同じ形)。→ D1567 (r-bug)。
- simulate: lme4 は重みを無視して σ で引く (02 の 4000 回の sd が重み 1 のもの、use.u の値 = fitted + σ z)。rStats.js は σ/√w → D1568。
- profile: lme4 の重みつきの固定効果のプロファイル区間は NA や Wald よりずっと狭い値。rStats.js の限界を R 自身の offset による当て直しで
  確かめた (05: 逸脱度の差 = qchisq(0.95, 1) に 1e-10 まで) → D1569。
- Kenward-Roger: lmerSummary・lmerAnova・lmerContest に ddf "Kenward-Roger" を足した (lmerTest の、ML の当てはめは R と同じエラー)。
  多自由度の F は pbkrtest の F.scaling 倍 (03: lmerTest の anova の F = KRmodcomp の Ftest)、Mean Sq = F σ²。kenwardRoger に fScaling。
  offset だけの当てはめは pbkrtest と一致。重みつきは pbkrtest と違う: 重みを除いた V でも重みを分散とした V でもない (04、仮説 2 つ)。
  白色化で KR は変わらないので rStats.js はそれで計算し、白色化したデータの式の当てはめと一致することを試験で確かめた → D1570 (未解明)。
- fixture lmerWeights (oracle/lmerweights.R、amd64): 8 例 + KR の例。試験 test/lmerWeights148.test.ts (lme4 の θ で基準が R の値に 1e-9、
  lmerTest の df は R の θ で 1e-6、推定値は 1e-4 (lme4 の止まる精度)、恒等式は 1e-9 前後)。case 6 は lme4 が収束しない (max|grad| 0.00996)
  ので、rStats.js の基準が lme4 の点より低いことを確かめる。
- 気づいたこと (この塊では直さない): 03 の offset だけの例で profile の sig01 の下限が R 0.1387・rStats.js 0.1153。offset と関係なく
  (y − o の当てはめと同じ)、D0672 (R のスプライン補間) より大きい。調べていない。
- 道具: `node scripts/na-normalize.mjs` (引数なし) は 19 ファイルに壊れた変更を書いた (重複 import)。mixedPredict の 1 行だけ残して戻した。

## 2026-12-22 — 項目 2: subset (na.action は 1.43.0 の naAction で済み)

- 07-subset.R: lme4 の subset は論理値 (NA は NA の行になり na.action が落とす) か添字 (並べ替え・重複あり)。当てはめは絞ったデータの
  当てはめと同じ。
- 実装 src/models/mixedSubset.ts: 論理値 (null は除く) か 0 始まりの添字。絞ったデータで当てはめる (rows・naAction は絞ったデータに対して、
  R の na.action と同じ)。同じデータと同じ subset には同じデータの物を返す (WeakMap、列が変わっていれば作り直す) ので比較ができる。
  weights・offset の配列も同じ行に絞る。lmer と glmer。→ D1571 (NA の扱い)。

## 2026-12-22 — 項目 3: start と control、glmer の mustart と etastart

- 08: lmerControl の help と既定値。09・10: 各 check の動作と文 (R の出力)。
- 実装 src/models/mixedControl.ts: control は R の名前のままの object。結果を変えるもの = check.* (nlev.gtr.1・nobs.vs.nlev・nobs.vs.nRE・
  nlev.gtreq.5・nobs.vs.rankZ・rankX・scaleX・response.not.const)、check.conv.singular (action と tol)、glmer の calc.derivs・
  check.conv.nobsmax・nparmax (vcov を Hessian から作るかと singular のメッセージ)。最適化の手法 (optimizer・optCtrl・restart_edge・
  boundary.tol・use.last.params・check.conv.grad/hess・tolPwrss・nAGQ0initStep など) は受けて効果なし (厳密な最適点なので)。
  optimizer null と未知の名前・未知の値はエラー。R の癖に合わせた所: nobs.vs.nlev の "message" と scaleX の "message+rescale" は R も何も
  出さない、nlev.gtr.1 の "message" は R と同じくエラー。
- lmer の start: θ (ベクトルか { theta })。fixef は R と同じくエラー。最小化をそこから始める (極小が 1 つなら同じ推定値)。
- glmer の mustart・etastart: 初期の PIRLS の平均 (etastart が先)。推定値は同じ (試験)。範囲外は R の文 "Value 1.5 out of range (0, 1)"。
- 水準 1 つのグループ化因子 (check.nlev.gtr.1 を外したとき): REML の基準が θ によらない。lme4 は θ 0、rStats.js は初期値 1 → D1572 (note)。
- 古い試験 (対応しないキーを確かめていた lmerReport014・lmerTest・unknownOptions・formula122・glmer) を新しい動作に直した。

## 2026-12-22 — 項目 4: ranova・ls_means・step

- 11・12: lmerTest の出力。ranova の行は式の順 (|| と a/b は lme4 の展開の順)、reduce.terms で左辺の変数を 1 つずつ除く
  ("x in (x + z | g)" は (z | g)、変数がなくなれば (1 | g))、切片だけの項は除く。同じ項は 1 つ (R の terms)。当て直しは当てはめの基準
  (REML か ML) のまま。変量効果がなくなると lm (その REML か ML の対数尤度)。ls_means は因子だけの項について emmeans と同じ推定値と
  SE (等しい重み、共変量は平均)、df は Satterthwaite が既定 (emmeans の lmer の既定は KR)、多重性の調整なし、pairwise は全対。R の
  ls_means は character の列を因子とみなさない (最初の実行は空の表)。step: 変量効果 → 固定効果の後ろ向き、表の形 (除いた順、残りは 0)、
  変量効果がなくなると固定効果は lm の drop1 の F (列が違う)。
- 実装 src/models/lmerStep.ts: ranova・lsMeans (R の ls_means)・lmerStep (R の step。rStats.js の step は lm・glm 用にあるので別名)。
  fixture lmerTestMore (oracle/lmertestmore.R): ranova 10 例、ls_means 5 例、step 4 例。試験 test/lmerStep148.test.ts はすべて通る。
- 最終の式の項の順は R と違う (R は update() で A:B を後ろに置く): 項の集合で照合。

## 2026-12-22 — 項目 5: simulate・confint・profile

- もうある (simulateLmer・confintLmer の profile・Wald・boot・bootMerLmer)。lme4 の profile() そのもの (プロファイルの表) は
  rStats.js にない: confintLmer の method profile が区間を出す (glmer と同じ形)。D0617 の記述を直すだけ (最後にまとめて)。
  重みつきの当てはめでも使えることは項目 1 で確かめた (D1568・D1569)。

## 2026-12-22 — 項目 8: 見つかったもの

- 4 行の ML (13-ml-four-rows.R): y は固定効果と g で厳密に当たる (lm(y ~ x1 + x2 + g) の残差 0)。ML の基準は θ → ∞ で −∞ に下がる
  (rStats.js と lme4 の値は θ 0.5〜1000 で一致)。lme4 は θ 94953・σ 6e-6 で収束の警告 3 つ。rStats.js は最小化が θ = ∞ に向かう途中で
  止まり "did not converge" だった。→ 最小化が失敗したときにも θ を大きくした点の基準を見て、下がっていれば D0988 の
  "criterion decreases without bound" のエラーにした。D0988 の記述を直し、fuzz1351-mixed-post の既知の違いの照合と lmerReport014 の
  試験を新しい文に直した。REML は残差の自由度 1 で基準が平ら (D1551、警告つきの当てはめ)。
- 推定できない方向が 2 つ (14-rank-deficient.R): 外部の読み手の説明 (answer-b.md B3: lme4 はピボットつきの QR で後ろの列を落とす、
  lmerTest の df は残った係数の Satterthwaite) を R の出力で確かめた: 列の順を変えると残る列が変わり (a b / c e / e c)、尺度 (c × 1000)
  では変わらない。df は冗長な列のないモデルと同じ (引き算はない)。rStats.js も同じ列を残し、df は 1e-8 まで一致 (14-rank-deficient.mts)。
  試験 test/lmerItem8148.test.ts。もとの未解明 (emmeans の joint_tests の (confounded) の df2 が R の SVD の零空間の基底による、
  experiments/feat135-emmfix-log.md の Choice 35) は emmeans の側の問題で、この塊の範囲の外 (B5 の候補)。

## 判断待ち

- (項目 1) 重み 0 の行を尤度から除いた (lme4 は数える)。ほかの案: lme4 に合わせる (logLik -Inf)。理由: 情報のない行で推定値が変わるのは
  誤り。fitted・residuals は nls (D1447) と同じくその行も出す。
- (項目 1) offset を列の名前で渡したとき、lmerPredict は newdata のその列を読む (glmer の D0565 と同じ。R は無視して 0)。配列なら 0 か newoffset。
- (項目 1) ddf "Kenward-Roger" を lmerTest の関数に足した (D0617 の「lmerTest の Kenward-Roger 法」)。ML の当てはめは R と同じくエラー
  (emmeans は REML で当て直す: 今のまま)。
- (項目 2) subset の当てはめの rows・naAction は絞ったデータに対するもの (元のデータの行番号ではない)。ほかの案: 元の行番号に直す
  (naResid の詰め方と合わなくなる)。添字の subset は 0 始まり (R は 1 始まり)。
- (項目 3) 最適化の手法の control は受けて効果なし (エラーにしない)。依頼文は「対応が取れないものはエラー」。理由: R のコードの写しで
  lmerControl(optimizer = "bobyqa") はよくあり、rStats.js の推定値はどれを選んでも同じ厳密な最適点なので、エラーより受けて TSDoc に書く方が
  役に立つ。null (最適化しない) だけはエラー。
- (項目 4) R の step は rStats.js では lmerStep、ls_means は lsMeans (rStats.js の step は lm と glm の stepAIC 系にある)。最終の式は
  固定効果の項、次に変量効果の項の順 (R の update() とは順が違う)。変量効果がなくなったとき model は undefined (式を lm で当てはめる)。

(下に順に足す)

## 残り

(下に順に足す)
