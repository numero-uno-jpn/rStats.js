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

### 項目 2: cor・cov・covWt・cov2cor にデータフレーム

- 02-cor-dataframe.R/.txt: R の cor(d)・cov(d)・cor(d1, d2)・cov.wt(d)・cov2cor の dimnames、method・use、文字列・因子・論理の列、
  ベクトル・行列との組み合わせ、1 列・0 行・0 列。02b: cov の y の文 (`is.numeric(y) || is.logical(y) is not TRUE`)、行数の違い
  (`incompatible dimensions`)。02c: cov.wt の 0 行 (p × p の 0、center 0) と 1 行 (NaN)。
  - 文: cor は "'x' must be numeric" ("'y' ..."), cov は stopifnot の "is.numeric(x) || is.logical(x) is not TRUE"、cov.wt は
    "'x' must contain finite values only" (文字列・因子・NA)。論理の列は 0/1。
- c01-format-named.mts: 変更前の format() は NamedMatrix を「values」の見出しの下に出し、結果の中では何も出さなかった
  ({ cov: nm } が空)。
- 実装: src/descriptive/cov.ts (行列の計算を matrixOf に分け、データフレームは列にしてそこへ。結果は NamedMatrix。y の位置は
  「値がすべて配列の、空でない object」をデータフレーム、それ以外の object を選択肢とする)、src/multivariate/princomp.ts
  (covWt のデータフレームの多重定義 → CovWtFrameResult、cov2cor の NamedMatrix の多重定義)、src/format/shape.ts (キーが
  rowNames・colNames・values だけの object を名前つきの行列として表示)。scripts/option-keys.mjs の CONDITIONS に cov・cor を足して
  生成の行を `isOptionsObject(y) && !isFrameArg(y)` にした。今の `cor(行列)` の戻り値 (number[][]) は変えていない。
- c02-frames.mts/.txt: rStats.js の出力 (format で R の 02 と同じ見出し)。
- 試験: oracle/corFrame.R → test/fixtures/corFrame.json (37 件)、test/corFrame.test.ts (値は相対 1e-14、名前、文、0 行・0 列・1 行、
  format の見出し)。test/corFrameFuzz.test.ts: 網羅の配列 (descriptive-basic・na-vec・na-matrix・multivariate-basic) の cor・cov・
  cov.wt・cov2cor の全件を、行列をデータフレームにして同じ数がビットまで同じ (または同じエラー) か、名前が列のものかで照合
  (R なしの変態試験)。尺度・同順位・重み 0・NA・退化・大きな n・長さ 0 と 1 の軸はこれで覆う。
- 差異 **D1565** (unsupported): データフレームとベクトル・行列の組み合わせ (R は受け付けてデータフレームの側だけ名前を付ける)。
  use "everything" で欠測のある列の対角が NaN になるのは行列と同じ (D0397・D1445、データフレームでも同じ)。
- 契約: scaffold で多重定義を足し (cor・cov は two-data-frames・data-frame、covWt・cov2cor は sig-02)、説明・semantics・errors・
  verification (corFrame) を手で書いた。結果の欄 (covWt の cov・cor・center) の説明も合わせた。scaffold を流すとほかの塊の TSDoc の
  変更で 38 ファイルが変わるので、それは戻した (P9 でメインのセッションが流す)。`npm run spec:validate` 通過。
- covWt の center の既定値 true と options の既定値 {} は、scaffold が実装の本体から読めなくなった (covWtRows に移った) ので
  手書きにした。
- r-index: docs/r-functions.md は変わらない。api-ja-extract: この塊の分は stale 7 (cor・cov の 2 つ・grubbsTest の 3 つ)、
  未訳 24 (cor・cov・cov2cor・covWt の新しい多重定義と CovWtFrameResult)。ほかの塊の stale 10 (croston など A1 の分)。
  docs/ja/api の変更は戻した (訳は P9)。
- 判断: (1) データフレームとベクトル・行列の組み合わせはエラー (推奨: 名前のない側の名前を作らずに済む。ほかの案: R と同じく受け、
  名前のない側は "" や "[,1]" にする)。(2) y の位置の空の object {} は選択肢 (cor(d, {}) = cor(d))。(3) 網羅の配列は新しく作らず、
  既存の配列の全件で行列の形と同じ値になることを確かめる変態試験にした (推奨: 計算は行列と同じ道を通るので、R の実行を増やさずに
  全部の軸を覆える。ほかの案: データフレームの配列を新しく作って R で流す)。(4) cov のエラーの文は R の stopifnot の文のまま。
  (5) covWt の center は名前のない number[] のまま (R は名前つき)。format() は名前なしで「center 3, 3.2, 5.4」と出る。
