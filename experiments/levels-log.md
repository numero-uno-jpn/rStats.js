# 2 値の入力の符号化 (1.45.1) — 作業の記録

計画: ~/.claude/plans/expressive-splashing-quilt.md の「1.45.1」(ユーザーの承認 2026-12-16)。監査は briefs/levels/audit.md。
作業ブランチ dev/levels-1.45.1 (手元だけ、worktree .claude/worktrees/levels1451、土台 origin/main 59c30f05)。
R は公開の関数を呼んで出力を見るだけ (クリーンルーム)。スクリプトと出力は experiments/levels/。

## 2026-12-16 — エージェント (1.45.1)

### R の Surv() の規則 (probe 01・02)

- 01-surv-codes: 0/1・1/2・論理値は同じ status。文字は "Invalid status value, must be logical or numeric" で止まる。
  factor は 0/1 の符号 (clabel つき)。counting process (Surv(start, stop, event)) も同じ規則。
- **外れ**: 計画と survivalFormula.ts の規則「すべての値が 1 か 2 で 2 があるとき 1/2」は R と違った。0・1・2 の status で R は
  1/2 と読み、0 を NA にする (rStats.js の式は 0/1 のまま 2 を NA にしていた)。0・2 だけでも 1/2、1・2・3 は 0/1 (2 と 3 が NA)。
- 02-surv-rule で規則を切り分け: **最大の値 (NA を除く) がちょうど 2 なら 1/2 (event − 1)、それ以外は 0/1。どちらでも 0・1 以外は
  NA と警告。** 0.5・2 → 1/2 で 0.5 が NA、2・3 → 0/1、1・1.99999999999 → 0/1、Inf → NA、left の type も同じ。全部 NA なら警告だけ
  ("no non-missing arguments to max")。
- この規則を src/internal/eventCode.ts (readEvent・eventStatus・foundValues) にした。数と論理値の混ざった JavaScript の配列は
  TypeError (R の c() なら TRUE が 1 になり、2 と並ぶと打ち切りになるので、黙って読まない)。

### 関数ごとの照合 (probe 03・04・05)

- 03-functions: 同じデータの 0/1・1/2・論理値で、R の survfit (群つき)・survdiff・coxph (右打ち切りと start つき)・survfit の
  counting・survreg (right と left)・clogit (exact と approximate) はすべて同じ値。rStats.js の配列の形も 3 つの符号化で R と一致
  (test/levels1451.test.ts、相対誤差 1e-12〜1e-14、survreg は 1e-9)。
- survivalROC: R は 1/2 で別の値 (KM 0.8787、NNE 0.8967; 0/1・論理値は 0.2073・0.2662)。04 で status を反転した 0/1 と同じと
  分かった = R の survivalROC は符号化によらず 1 をイベントとして読む。rStats.js は Surv() の規則で読む (D1483、design-choice)。
- rmst2: R は tau = 40 では 3 つの符号化で同じだが、既定の tau が 1/2 だけ 60 (0/1・論理値は 50)。survRM2 は曲線では群ごとに
  Surv() で読むのに、既定の tau の規則では生の 1 をイベントとして数える (1/2 の群では打ち切りを数える)。rStats.js 1.45.0 は
  これを真似ていた (コメントに「raw tau rule」)。群の符号化で読むように直した (EV5、D1482 r-bug suspected)。別の 1/2 の
  データでは R が "object 'NOTE' not found" で止まった (記録だけ)。片方の群だけ 1/2 のデータは R も 50 で同じ。
- 05-rmst2-tau6: 既存の fixture rmst2 #34 (群 1 が 1/2 で 0 を含む、最大の時間 6 が打ち切り) は R の既定 8。直した後の既定 6 の
  結果は R の tau = 6 と一致 (4.75・4.3333・差 0.41667・p 0.75025)。survival2.fixture.test.ts の #34 は「既定 = tau 6 の呼び出し」
  に、survival2.test.ts の同じデータの試験は R の tau 6 の値に書き換えた。
- survSplit (03): R は 0・1・2 を 1/2 と読み 0 を NA、0・1・3 は 3 を NA (どちらも警告)、文字は Surv() のエラー。rStats.js は
  0・1・3 の 3 を写し、0・1・2 は 2 を写し、文字は黙って NaN だった (EV2)。共通の読み取りで R と同じに。
- 04: 式の survfit (0・1・2) で R は n = 12 (0 の 4 行を落とす)、rStats.js も同じに (EV6)。式の survreg に fixture case 93 の
  データ (2・0・1・…) を入れると R の値と一致 (直す前は 2 を落として別の値だった)。BTm は文字の outcome で R も止まる
  ("non-numeric argument to binary operator")。

### 実装と判断

- 配列の形 (survfit・survdiff・coxph・survfitCoxph・clogit の y・survivalROC・survreg の right/left) は、どの符号化にも当たらない
  値をエラーにし、見つかった値を並べる (例 "found 0, 1, 2")。読むのはベクトル全体 (R の Surv() は行を落とす前に読む)。
  coxph の start つきと survreg はこれまで R と同じく警告で落としていたが、計画どおりエラーにそろえた (D1481、CHANGELOG の
  Changed)。survreg の fixture case 93 (0・1・2) はエラーを期待するように書き換え、式の経路で R と照合。
- 式 (survivalFormula.ts)・survSplit・rmst2 (群ごと) は R と同じく NA と警告のまま。
- coxph は fitCoxph でも読み直す (残差の再計算など内部の呼び出しのため。0/1 では恒等)。survfitCoxph の配列は status === 1 を
  直接数えていたので、入口で読む。
- trimWeights の treat は weightit の treatment() に名前の引数を足して使う (EV4)。treat は警告の判定にしか使われていない。
- btm の outcome は数と論理値だけ (EV3)。メッセージに見つかった値。
- option-keys.mjs --write が生成の区画の中に置いた import を消した: import は区画の外 (直前) に置く。
- 照合の前後: test/levels1451.test.ts の 17 件のうち、src を origin/main に戻すと 13 件が落ち、戻すと全部通る。

### 試験

- Node 24 の全体: 13070 通過、1 件 (differences.test の「新しい項目は reviewed」) を直して再実行で通過。Node 22 の全体: 既知の
  precleanroomBits の 4 件だけ。typecheck、spec:validate、scaffold --check、differences check、api-ja-extract (stale 0)。
- Linux x86_64 (Node 24・22) の関係する 19 ファイル: 405 通過、2 件が時間切れ (survival126 の coxme nested eortc、timeROC の
  4 次元の格子則。どちらも試験自身の 60 秒の制限)。origin/main でも同じ 2 件が同じく時間切れ (エミュレーションの遅さ、この
  変更とは無関係)。

## 2026-12-16 — 続き: 順序の監査 (A) と /format の分散分析表 (B)

コーディネーターの指示 (ユーザーの決定)。先の 3 つの判断 (coxph の start つきと survreg の配列はエラー、数と論理値の混在は
TypeError、clogit の文から要素の番号を外す) は了承済み。監査は briefs/levels/order-audit.md。

### A. 順序の候補 6 件 (probe 06・07・08)

1. lda の groupLevels で観測されたクラスを除く: R の行列の lda(x, factor(g, levels = c("a","b"))) は "missing value where
   TRUE/FALSE needed" で止まり、式の lda(g ~ x1 + x2) は (na.omit で) その行を落とす (N 10)。na.fail なら "missing values in
   object"。rStats.js は N 15 のまま、その行をクラスの平均から除き n に数えていた (別の当てはめ、黙って)。→ **誤り (OR1)**。
   groupLevels にない群を欠測 (null) にして、式と同じく落とす (naAction "fail" はエラー)。R の値 (svd 1.01693602110764、
   scaling の絶対値) と、その行を除いたデータでの当てはめに一致。行列の形は R が止まるので r-fails (D1484)。
2. 数のクラスの順序: e1071 の naiveBayes は levels 1, 2, 10、glmnet の classnames も 1, 2, 10。rStats.js は 1, 10, 2。→
   **誤り (OR2・OR3)**。すべて数のときだけ数値の順 (文字は今までどおりコードポイント順)。glmnet の切片は R と定数だけずれる
   (R は和が 0、rStats.js は -0.327。確率は変わらない) うえ、係数も約 1e-3 違う (lambda 0.05 の 1 点、R の thresh 1e-7)。
   順序とは別の話なので記録だけ (試験は中心化した切片を 0.02 で比べる)。
3. qcc.groups: R も並べ替える (文字 S1, S10, S2、数 1, 2, 10)。rStats.js と同じ。→ **変えない**、matched (D1485)。
4. rma.mv の AR: 文字の inner ("early"・"mid"・"late") は、並べ替えた位置 (early 1、late 2、mid 3) の数と同じ tau2・rho
   (0.00777、-0.99999999917)。時間の順の数・水準の因子は 0.00182、-0.0211。rStats.js も同じ。→ **変えない**、matched (D1486)。
5. contrast の ref: emmeans は trt.vs.ctrl1 でも trt.vs.ctrlk でも与えた ref を使う (ctrl1 ref=3 → A - C …、ctrlk ref=1 →
   B - A …、ref=2 → A - B …、exclude とともにでも)。rStats.js は無視していた。→ **誤り (OR4)**。直して推定値と名前は一致。
   p 値の小さな違い (dunnettx) は既知の D0836 (rStats.js は厳密)。
6. jonckheere の空の水準: DescTools と PMCMRplus は空の水準があってもなくても同じ統計量と p 値。clinfun は順序因子に空の
   水準があると "NA/NaN/Inf in foreign function call" で止まる (順序因子でない因子は "group should be numeric or ordered
   factor")。rStats.js は両方の variant で空の水準を除いた値。→ **変えない**、clinfun の停止は r-fails (D1487)。DescTools の
   負の p 値 (-0.5995) は既知の D0263 (R015)。
- 誤りの試験 (test/levelsOrder1451.test.ts) は、src を戻すと OR1〜OR4 の 4 件が落ち、R と同じで変えない 2 件は通る。

### B. /format の分散分析表の欠けたセル

- R の print.anova は NA を空欄にする。rStats.js は anova(lm)・glmAnova (colNames と table の形) ではすでに空欄だったが、
  列の形・行の配列・名前つき行列の表では NaN か "NA" を出していた: lmerAnova・glmerAnova (複数の当てはめ)、nlsAnova、
  polrAnova、drop1、add1、step、glmNbAnova、multinomAnova、clmAnova、anovaLoess、coxmeAnova、loglmAnova (PF1)。
- 結果に印をつけない方針 (walk.ts) なので、列で見分ける: 自由度の列 (Df・df・Res.Df・Resid. Df・residDf・dfResidual・npar・
  no.par・enp) と p 値か AIC の列があり、2 行以上で、推定値の列 (estimate・TE・stdError など) がない表。
- **外れ**: 最初の規則 (自由度と p 値か AIC だけ) では、例の値の走査で lmerTest の係数表 (estimate・df・pValue)、1 行の
  当てはめの要約 (AIC・BIC・logLik・df)、forestPlotData (TE・pval・df) も当たった。2 行以上と推定値の列なしを足して、
  当たるのは分散分析の表だけになった (Anova・anova・aov・aovSummary・glmAnova・glmerAnova・lmerAnova・nlsAnova・polrAnova・step)。
- manovaSummary は {rows, cols, values} の形で、/format はそもそも表にしていない (別の問題、触らない)。
- 試験 test/formatAnova1451.test.ts (英・日・独の文に NaN・NA がない、最初の行のセルが空、係数表などは NaN のまま)。変更前は
  4 件とも落ちる。
- glmnet の多項の overload の y を `readonly (string | number)[]` に (数の y は実装では受けていたが型が文字だけだった; 型だけ)。

### 試験 (A・B の後)

- Node 24 の全体: 13081 通過 (0 失敗)。Node 22 の全体: 既知の precleanroomBits の 4 件だけ。typecheck、spec:validate、
  scaffold --check、differences check (1487 項目)、api-ja-extract (stale 0)。
- Linux x86_64 (Node 24・22) の関係する 13 ファイル (levelsOrder1451・formatAnova1451・levels1451・lda・glmnet・cluster138・
  naiveBayes・emmeans123/124・format・format1442・lmerCompare・nls): 461 通過、どちらも失敗なし。

## 2026-12-16 (セッション 84) — 独立コードレビュー (Sonnet のエージェント、ユーザーの決定)

- 対象: main からの src の差分 17 ファイル (型を除いた JS の比較で 17 ファイルとも実行時の動きが変わる)、差分
  experiments/levels1451-review.diff、報告 experiments/levels1451-review.md。確認 1 件、ほかは所見なし (生存時間の配列版の
  0/1・1/2・論理値・Float64Array・重み・層・start・id・cluster、survSplit、btm、trimWeights、contrast の ref、lda の groupLevels、
  glmnet の多項、/format の空欄)。
- R1 (medium): OR2・OR3 の数のクラスの順序の修正が lda に及んでいなかった。lda (行列と式の両方) は数のグループを文字の順
  (1, 10, 2) に並べ、lev・prior・平均・事後確率の列が R と違う順。原因は観測した水準を String にしてから compareLabels で
  並べていたこと (数の比較にならない)。順序の監査は「数を文字で並べる」所として naiveBayes・glmnet・loglm・kappa2 を挙げたが、
  lda は挙げず、loglm は確かめていなかった。
- R で確かめた (experiments/levels/09-lda-loglm-numeric.R・.txt、R 4.6.2 + MASS): lda は行列でも式でも lev "1" "2" "10"、
  predict の事後確率の列も同じ順。loglm (データフレーム、数の列) の当てはめ値の表の行も 1, 2, 10。rStats.js の loglm は
  "1" "10" "2" (当てはめ値・表・パラメータの順が R と違う、逸脱度と検定は同じ)。
- 直した: lda は水準を数のまま compareLabels で並べてから String に (OR5)、loglm はすべて数の列なら数の順 (OR6、TSDoc も)。
  kappa2 は irr に合わせて意図して文字の順 (監査のとおり、変えない)。
- 試験 test/levelsOrder1451.test.ts に R1 (lda の行列・式・predict、loglm の水準・当てはめ値・lrt を R の値と)、src を戻すと
  落ちることを確かめた。台帳 OR5・OR6、CHANGELOG・ROADMAP、日本語の API 1 件、信頼性のページ、spec の試験の参照 2 件。
