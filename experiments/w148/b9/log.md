# B9 rStats Studio の 1.47.0 への意見 (1.48.0) の記録 (時系列)

依頼文 experiments/w148/request-agent-b9.ja.md。worktree .claude/worktrees/w148a、ブランチ dev/w148-b9、土台 520256896 (確認済み)。
計画 briefs/w148/plan.ja.md、全体の記録 experiments/w148-log.md。Studio の文書 experiments/w148/studio/FEEDBACK_1.47.0.ja.md (写し)。
一時ファイルは /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/b9/。新しい差異の ID は D1564 から。

## 判断待ち

(下の各項目の「判断」を集めたもの。どれも推奨で進めた)

- 項目 1: 報告 R084 の番号。メインのセッションが同じ時期に報告を足すと番号がぶつかる (取り込みのときに確かめる)。
- 項目 2 (1): データフレームとベクトル・行列の組み合わせはエラー (D1565、unsupported)。ほかの案: R と同じく受け、名前のない側の名前を
  "" や "[,1]" にする。
- 項目 2 (2): y の位置の空の object {} は選択肢 (cor(d, {}) = cor(d))。
- 項目 2 (3): 網羅は新しい配列を作らず、既存の配列 (descriptive-basic・na-vec・na-matrix・multivariate-basic) の全件で行列の形と同じ値に
  なることの変態試験 (test/corFrameFuzz.test.ts) と R の fixture (corFrame) にした。ほかの案: データフレームの配列を作って R で流す。
- 項目 2 (4)(5): cov のエラーの文は R の stopifnot の文のまま。covWt の center は名前のない number[] のまま。
- 項目 3 (1): **Studio の理解と違う点**: netleague は文字の表を返すので format() の exponentiate は効かせられない。netleague 自身に
  `exponentiate` を足し、format(netleague(...), { exponentiate }) は決まりどおりエラー。Studio は netleague には netleague の選択肢で
  渡す必要がある (Studio への返事に書く)。ほかの案: netleague の結果を数を持つ object に変える (戻り値の型が変わる)。
- 項目 3 (2): 選択肢の名前は `exponentiate` (format() と同じ 3 値。Studio の例は sm がないので "always" が要る)。ほかの案: R の
  `backtransf: boolean`。
- 項目 3 (3): 明示した "auto" (と backtransf: true) はエラーにしない (既定の値なので)。ほかの案: "auto" も明示ならエラー。
- 項目 3 (4): netmeta の format() の配置は今の generic のまま値だけ変えた (R の print の参照の治療との表には寄せない)。
- 項目 3 (5): 網羅は fuzz1351-tests-Cnet の netleague 70 件を sm "OR"・backtransf で R に流した別の照合 (test/netleagueBacktransfFuzz.test.ts)。
  配列の仕様には足さず、fuzz-coverage では exempt.json に理由つきで入れた (netmeta の sm、netleague の exponentiate と、その組)。
  ほかの案: 配列の仕様に因子を足して tests 分野の fixture を作り直す (数時間)。
- 道具: scripts/option-keys.mjs の RESULT_NAME に NamedMatrix を足した (cov2cor の名前つきの行列を選択肢と見て checkOptions を生成して
  いた)。scripts/differences/reports.mjs の版を記録するパッケージに outliers を足した。

## 残り

- なし (Studio への返事の文面はメインのセッション: 項目 3 (1) の netleague の渡し方を伝える)。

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

### 項目 3: netmeta の format() と exponentiate

- c04-netmeta-format.mts: 変更前は netmeta の結果に family がなく、generic の表示。exponentiate を渡しても同じ出力 (Studio の報告どおり)。
- 03a-help-netmeta.R/.txt: netmeta の sm (要約指標の文字列)、backtransf (print・netsplit・netleague の引数、既定 TRUE、OR なら
  オッズ比で出す)。
- 03-netmeta-backtransf.R/.txt: Studio の例を sm "OR" と "MD" で。print・summary・netsplit・netleague の backtransf TRUE/FALSE。
  - print: 比の指標では推定値と区間を exp (B 0.8092 [0.6833; 0.9583])、z・p はそのまま。backtransf = FALSE は "logOR"。
    summary の「Original data」の TE は変換しない。"MD" は backtransf TRUE でも変換しない。
  - netsplit: nma・direct・indir. を exp、差は RoR = exp(差)。z・p はそのまま。
  - netleague: 推定値と区間を exp してから丸め・整形 ("1.2358 [1.0435; 1.4634]")。
- 03b-netmeta-sm-metareg.R/.txt: sm を渡さないと fit$sm は ""。netleague の文字列 (rStats.js の既定 digits 2・"("・" to " と netmeta の既定)
  を backtransf TRUE/FALSE で。metabias・metareg: ヘルプに backtransf はなく、metareg のヘルプは "results are not back-transformed in
  printouts" と書く。metabias の出力 (t・df・p・bias estimate) にも比の尺度にする値はない → **「今のまま」は正しい** (Studio の理解どおり)。
- 実装:
  - netmeta に選択肢 `sm` (文字列、既定 "")、結果に `sm`。netsplit の結果にも `sm` (fit から)。当てはめは変えない。
  - format(): src/format/families.ts の `networkOnScale` が netmeta・netsplit の結果を見分け、exponentiate が効くとき推定値と区間の
    行列 (TE・lower・upper の common・random、prediction、direct) と netsplit の TE・lower・upper を exp した写しを作る (標準誤差・
    z・p・入力の TE はそのまま)。表示は今までの generic の配置のまま、先頭に「summary measure」(OR、never で lnOR、sm なしで
    always なら exp(TE))。
  - netleague に選択肢 `exponentiate` (auto・always・never、既定 auto = netmeta の backtransf TRUE)。結果が文字の表なので format() では
    変換できないため、netleague 自身の選択肢にした。
  - 決まりの追加 (コーディネーター): format()・print()・toBlocks() に exponentiate を "always" か "never" (または backtransf: false) で
    渡し、どの layout もそれを使わなかったら RangeError。meta の結果・metacum・metainf・subgroup・trimfill (既存の family が
    measureLabel・backtransforms を呼ぶ) と netmeta・netsplit が使う。"auto" と backtransf: true は既定なのでエラーにしない。
- c05-netmeta-exp.mts/.txt: rStats.js の出力。netleague の文字列は R の 4 通りと文字まで一致。
- c06-netsplit-diff.mts/.txt: netsplit の indirect と compare は対数の尺度で R と最大 1.8e-14 違う (既存の back-calculation の桁落ち、
  今回の変更と関係ない)。そのため新しい試験の netsplit の許容は相対 5e-14 にした (理由をコメントに)。
- 試験: oracle/netmetaBacktransf.R → test/fixtures/netmetaBacktransf.json、test/netmetaExponentiate.test.ts (sm、exp の行列は相対 1e-14、
  netsplit、netleague の 4 通り、metareg・metabias・netleague の表・tTest・行列・数でのエラー、対応する結果ではエラーにならない)。
  網羅: 04-netleague-backtransf-gen.mjs が fuzz1351-tests-Cnet の netleague 70 件の入力を埋め込んだ R (04-netleague-backtransf.R)
  と oracle (oracle/netleagueBacktransf.R) を書く。sm "OR"・backtransf TRUE の R と rStats.js (exponentiate auto) を照合
  (test/netleagueBacktransfFuzz.test.ts)。既知の差は対数の尺度の配列と同じ (D0809・D0401・D1349)。
- 差異 **D1566** (design-choice): netmeta の backtransf の代わりに format() と netleague の exponentiate、"always" は netmeta にない。
- 手引き 12 章 (英日) の選択肢の表の exponentiate・backtransf の行を直した。
- 判断:
  (1) netleague は文字の表を返すので、format() の exponentiate は効かせられない。netleague 自身に `exponentiate` を足し、
      format(netleague(...), { exponentiate }) はエラー (決まりどおり)。**Studio の理解 (netleague も format() の exponentiate が効く)
      と違う**: Studio は netleague に `exponentiate` を渡し、format() には渡さない形にする必要がある。ほかの案: netleague の結果を
      数を持つ object に変える (戻り値の型が変わり、今の使い手を壊す)。
  (2) 選択肢の名前は R の `backtransf` ではなく `exponentiate` (format() と同じ 3 値。Studio の例は sm がないので "always" が要る)。
      ほかの案: R と同じ `backtransf: boolean` (always ができない)。
  (3) 明示した "auto" はエラーにしない (既定の値なので)。ほかの案: "auto" も明示ならエラー。
  (4) netmeta の format() の配置は R の print (参照の治療との比較の表) に寄せず、今の generic の配置のまま値だけ変えた。
      ほかの案: R の print に似た family の layout を作る (大きい)。

### 項目 3 の続き: 網羅の照合の結果と端

- 04-netleague-backtransf.txt (R、70 件): 表 22 件、エラー 48 件 (Cnet の配列と同じ: 特異な系 46・digits < 0 の 2)。
  c07-netleague-fuzz-check.mts/.txt: 等しい 17、両方エラー 19、R だけ特異 29 (D0809、データが 1 から遠い)、digits の小数 4 (D0401)、
  違う 1 (下)。最初は 2 件違った:
  - 44 番 (TE 1e8): exp が溢れて rStats.js は "Infinity"、R は "Inf"。05-netleague-inf.R/.txt で R の幅を確かめた (推定値は
    digits + 1 文字に詰めた "Inf"、区間はベクトルの共通の幅)。formatRVector と推定値の整形を R と同じにした (対数の尺度でも Inf なら
    同じ: 前は "Infinity")。
  - 68 番: exp が 1e17 を超え、toFixed(4) が double の精度を超える桁を出す。最後の桁が R と違う (推定値の 1e-15 の違いが exp で拡大)。
    既知の差として試験に (数として相対 1e-12 で一致)、D1566 に書いた。
- oracle/netleagueBacktransf.R (生成器が実験と同じ中身で書く) → test/fixtures/netleagueBacktransf.json は実験の出力と同じ (確認済み)。
- fuzz-coverage: netmeta の sm、netleague の exponentiate とその組を exempt.json に理由つきで足し、todo.json の netmeta の組の hash を
  更新 (`--write-todo`、26 組は同じ、因子の番号がずれた分)。

### 全体の試験 (Node 24)

- 1 回目: 1174 ファイル、2 件失敗 (13694 通過)。(1) test/differences.test.ts: D1566 の自動の tag area:output (format の分類) が
  taxonomy にない → D1566 の functions から format を外した (D1565 の rFunctions も stats::cor・stats::cov にして pkg:pROC の誤りを
  消した)。(2) test/docExamples.test.ts: covWt の TSDoc の例の `values: [...]` が読めない → 値を書いた。どちらも直して該当の試験は通過。
- 2 回目 (直した後、HEAD の上で): 1173 ファイル通過・1 skipped、13696 通過・4 expected fail・36 skipped、**失敗 0**。
