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
