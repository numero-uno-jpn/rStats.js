# 1.44.6 の記録: 位置の引数の NaN

計画 ~/.claude/plans/purring-churning-pebble.md (ユーザーの承認 2026-12-15)。作業ブランチ dev/posnan-1.44.6 (main 5013a9f6 から、手元だけ)。
道具と出力は experiments/posnan1446/。

## 1. HANDOFF の範囲: 省略できる位置の引数 (2026-12-15、セッション 81)
- `RSTATS_TS5=<typescript 5> node scripts/positional-null-sweep.mjs` で 1.44.4 と同じ 17 個。数の型の 12 個に NaN を与え、
  省略と比べた (probe-optional.mts・.out、1.44.4 の posnull-call.mts を NaN に変えたもの)。
- **所見 0**: classIntervals の n、pgrubbs・qgrubbs の type、predictAr・predictArima の nAhead、seq の from・to、smoothEnds の k、
  specTaper の p、tabulate の nbins はエラー。psigamma の deriv・qbirthday の prob は NaN (R の NA と同じ)。

## 2. 範囲を広げた (計画で承認): 数を含む位置の引数すべて
- 1 の洗い出しは「省略できて型がすべてスカラー」に限る。`--numeric` を足した (scripts/positional-null-sweep.mjs): 数を含む
  位置の引数を、省略の可否と混ざった型の区別つきで 472 個 (opt-scalar 12、opt-mixed 7、req-scalar 416、req-mixed 37。
  sweep-numeric.tsv)。
- 省略できない引数には既定値がないので「黙って既定値」は起きない。NaN が比較を素通りして誤った有限の答え・止まらない計算・
  エンジンのエラーになる所を探した。
- 外したもの: 分布・特殊関数の母数 (NaN は結果に伝わる = R の NA)、データそのもの (行列の演算・psi・selfStart の input)。
  乱数の関数は個数の n だけ。
- probe-required.mts: 122 関数・293 呼び出し、1 呼び出しずつ worker で 10 秒の制限。分類は答えに NaN / 有限 / 数なし /
  エラー / エンジンのエラー / 止まらない。基準の呼び出しが失敗したもの (propTable・marginTable の表の形、epi.ss* の power、
  rnbinom などの母数) は直して流し直した。止まらないものは 0。

## 3. 所見 (probe-required-before.out)
- **ma の order**: NaN で "Invalid array length"。0・-2・2.5 も同じ。
- **powerFree1wayTest の n**: NaN で "Invalid array length"。
- **kpssStatistic の lag**: NaN で有限の答え 0.2812 = lag 0 の統計量 (自己共分散の和の for が回らない)。R の関数ではない
  (forecast の ndiffs の中の計算)。負の lag も lag 0 と同じ、1.5 のような端数は 2 と違う値を返す (呼ぶ側 ndiffs は整数だけを渡す。
  今回は NaN だけ直し、負と端数は記録に留める)。
- **kmeans の centers**: NaN で "option 'size' of sampleInt is NaN (R's NA)" (内部の関数の選択肢の文が漏れる)。
- 調べて所見から外したもの: **shewhartRules の center** が NaN だと連が 1 つも出ない (限界外の点は出る)。R の probe
  (probe1.R・.out): qcc の shewhart.rules も center が NA・NaN で連なし、限界外の 9 だけ → R と同じ。要素ごとの NaN は
  「その点で連が切れる」で、NA の統計量と同じ扱い。heterogeneityIntervals の level が NaN は H・I2 が有限で区間が NaN (R の NA と同じ形)。
  selfStart の母数の NaN は値が NaN で、その母数に依らない勾配の成分は有限 (正しい)。

## 4. R の probe (probe1.R、検査器を通してから docker の R 4.6.2)
- forecast の ma: order が NA・NA_real_・NaN で "missing value where TRUE/FALSE needed"、0・-2 で "invalid 'times' argument"、
  2.5 で "order must be an integer"。
- power.free1way.test(n = NA または NaN): "invalid 'times' value"。
- qcc: center = NA の qcc は中心・限界・違反がすべて NA。shewhart.rules は上のとおり。
- (1 回目は library(free1way) が検査器で止まった。free1way は R 4.6 の stats にあるので外した。)

## 5. 修正
- src/internal/optionalArgs.ts に checkArgNotNaN (位置の数が NaN なら "argument 'order' is NaN (R's NA)")。
- ma: NaN → 上の文、整数でない → forecast と同じ "order must be an integer"、1 未満 → "'order' must be a positive integer"
  (R の "invalid 'times' argument" は rep の文なので、分かる文に)。
- powerFree1wayTest の n、kpssStatistic の lag、kmeans の centers (数のとき): checkArgNotNaN。
- 試験 test/posnan1446.test.ts: 修正前のコードで 4 件落ち、修正後に 5 件通過。probe-required.out (修正後) で所見 0。
- 文書: CHANGELOG 1.44.6、手引き 14 章 (英日) の選択肢の段落に位置の引数、台帳 PA1〜PA3。

## 6. 確かめる
- 全体の試験 Node 24 (修正の後、2026-12-15): 1116 ファイル通過、1 件だけ落ちた: unknownOptions.test.ts (生成の
  option-keys.mjs が「4 ファイルを書き直す」)。原因は私の足した import を生成の import の直後に置いたこと (スクリプトが
  その行を消す)。import を生成の印の前に置き直し、`--dry-run` で 0 ファイル、該当の試験も通過。
- 手元のコミット 0c4ee26c。
- 差分のレビュー (GLM、`node scripts/glm-review.mjs diff1 --prompt diff --no-r`、報告 experiments/review1446-glm-diff1-diff.md。
  スクリプトは review1443-glm-diff1-diff.* に書くので、1.44.3 の報告を git で戻し、名前を変えて残した): 所見 5・GLM の確認 2。
  - G1 (本物): kpssStatistic の負の lag・0.5 も lag 0 の統計量。→ 0 以上の整数でなければ "'lag' must be a non-negative integer"
    (呼び出し元の kpssTest と ndiffs は切り捨てた 0 以上の整数を渡す)。
  - G4 (本物): powerFree1wayTest(10.5) が "Invalid array length"。R の probe2 (probe2.R・.out): R は 10.5 で 0.1000 を返す
    (10 で 0.0976、11 で 0.1025、1.5 以下は "invalid argument to unary operator"、負と Inf は "invalid 'times' value")。
    既定の prob を n 個の 1/n で作るので、端数では 10 区分の 1/10.5 (和が 1 でない)。rStats.js の designOf (rfree1way と共通) は
    もともと端数の n を "'n' must be a positive integer" で拒む。その文が既定の prob の配列より先に出るようにした。
    R と違う所として差異の DB に D1474 (design-choice)。
  - G2 (行列の centers の NaN)・G3 (ma の centre の NaN: 真偽の型)・H1 (kmeans の nstart の NaN: 1.44.5 から checkOptions の
    エラー) は GLM も確認せず、偽の警報。
- 全体の試験 Node 22 (0c4ee26c の後、途中で a6f280a5 の修正を書いた状態): 落ちたのは既知の precleanroomBits の 4 件、
  differences.test (D1474 に読んだ印がなかった → review.status=reviewed)、posnan1446 の 2 件 (流している途中で試験と src を
  書き換えたため)。後の 2 ファイルを Node 22 で流し直して通過。関係する 37 ファイルは Node 24 で通過。
- Linux x86_64 (Node 24、a6f280a5): posnan1446・forecastArima・rest133powerfree1way・tseries・fuzz1351-tests-Bpf の 5 ファイル通過。

## 7. 公開の準備 (2026-12-15)
- 版上げ (package.json、demo の VERSION v1.44.6・PREVIOUS v1.44.5、README・docs の CDN、CHANGELOG の日付、ROADMAP)、build、
  size-tables、api-ja-extract (stale 0)、differences check、demo-examples --check、fuzz-coverage (未照合の関数 0)。
- 全体の試験 Node 24 (版上げの後): 1117 ファイルすべて通過。

## 8. 公開 (2026-12-15)
- main 0f90afbf (作業ブランチ ad54be3c の木を 1 コミットに)、CI 緑 (Node 24・22・browser)、タグ v1.44.6、npm 承認済み
  (staged 0363a46f-ea36-4fce-a5c8-8e820f949a82)。main とタグの push はユーザーが `!` で (私の main への push は auto mode が止めた)。
- 公開後の確認: npm の latest 1.44.6、jsDelivr 97 ファイル (入口 19・chunk 78) すべて 200、Pages の API 英日 1.44.6、公開中の
  デモ (playwright: v1.44.6 を jsDelivr から、923 関数、一つ前の版への退避なし、エラー 0)。
