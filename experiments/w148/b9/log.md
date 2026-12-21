# B9 rStats Studio の 1.47.0 への意見 (1.48.0) の記録 (時系列)

依頼文 experiments/w148/request-agent-b9.ja.md。worktree .claude/worktrees/w148a、ブランチ dev/w148-b9、土台 520256896 (確認済み)。
計画 briefs/w148/plan.ja.md、全体の記録 experiments/w148-log.md。Studio の文書 experiments/w148/studio/FEEDBACK_1.47.0.ja.md (写し)。
一時ファイルは /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/b9/。新しい差異の ID は D1564 から。

## 判断待ち

(下の各項目の「判断」を集めたもの)

## 残り

## 2026-12-22

### 項目 1: grubbsTest の両側の p 値

- 01a-help-grubbs.R/.txt: outliers のヘルプ (grubbs.test・pgrubbs・qgrubbs)。two.sided は "treat this test as two-sided" とだけ。
- 01-grubbs-types-two-sided.R/.txt: 6 つの標本 (外れ値なし・高い 1 つ・高い 2 つ・両端・n 6・n 10) × type 10・11・20 × opposite。
  **すべての組で** 両側の p = 2p (2p ≤ 1) か 2 − 2p (2p > 1)、p は同じ呼び出しの片側の p。type 11・20 も同じ反転。
  例: 外れ値なしの type 10・11 で片側 1 → 両側 0、type 20 で片側 0.724 → 0.551、n 10 の opposite で 0.685 → 0.629。
- rStats.js 1.47.0 は `2 * min(cdf, tail)` で R と同じ反転をしていた。`min(1, 2 * tail)` に直した (src/htest/grubbs.ts、理由を
  コメントに)。TSDoc (twoSided・pValue・関数の説明) と契約 spec/rstats-cs/functions/hypothesis-tests/grubbs-test.json の説明・
  UI の help (英語) を合わせた。UI の ja の help (「両側 p 値を使用します。既定: false。」) はそのまま (P9 の訳で)。
- 試験: test/grubbsTest.test.ts の fixture の照合は、両側では R の値が 2 min(p, 1 − p) であることを確かめ、rStats.js は
  min(1, 2p) と比べる形にした (許容は片側の 2 倍の 2e-14: 2p の絶対誤差)。新しい試験 2 つ (Studio の標本、n 10・n 6・外れ値 1 つ)。
  fuzz1351-tests-htestAnorm の網羅の配列の両側の組は、片側の p が 0.5 を超えるものがすべて既知の差 (尺度・退化) に入っていて、
  変更で落ちない (確認: 両側の 19 件の R の p はすべて 0 かエラー)。
- 差異 **D1564** (r-bug、confirmed、D0681 の後)、報告 **R084** (outliers、e-mail、draft。送らない: notes に書いた)。
  outliers の DESCRIPTION に BugReports はない (01b-outliers-description.txt、保守者 Lukasz Komsta)。`report repro R084` で
  experiments/repro/R084.R・.json。道具: scripts/differences/reports.mjs の版を記録するパッケージに outliers を足した
  (なかったので bugReport.versions が空になった)。
- 型 11・20 は rStats.js では未対応 (D0679、RangeError) のまま。両側の規則は type 10 だけに効く。

### コーディネーターからの決まりの追加 (2026-12-22、項目 2 の作業中に受けた)

- 項目 3: exponentiate に対応しない結果 (metareg・metabias など、比の尺度にする値のないもの) に `exponentiate` を明示して渡したときは、
  "always" でも "never" でもエラーにする (渡さないとき・既定のときは今のまま)。対応する結果は Studio の理解では、メタ分析の結果・
  metacum・metainf・subgroup・trimfill と、1.48.0 から netmeta・netleague・netsplit。違いがあれば判断待ちに書く。
