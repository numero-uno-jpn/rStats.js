# 1.35.1 P2 の統合の報告 (時系列を除く)

2026-12-04。ブランチ dev/check-1.35.1 (始めたときは eb6d24e4、作業中に 79cc734e (時系列の群 1〜5) に進んだ)。コミットはしていない。時系列の担当の未コミットの変更には触れていない。

## 入れた変更
- **oracle/fuzz1351.R**: pk に MASS・Matrix・expm・numDeriv・pracma・deSolve・ca・splines・Matching・cobalt・WeightIt・tableone・interactions・mediation・sandwich・ordinal (実験の library()・`::` から確かめた。emmeans・lme4 は既にある)。どれも像 rstats-oracle-amd64:4.6.2 にあることを先に確かめた。
- **fn-map.json**: 末尾に 1 行 `"seq": { "export": "seq", "options": { "from": null, "to": null } }` (rStats.js の seq では from/to は位置の引数。"R options reaching no key" の 2 件 (from 92・to 69) が消える。網羅の数は変わらない)。**同じファイルに時系列の担当の未コミットの行 (bizdays) がある。私のは末尾の seq の 1 行だけ**。
- 流し方: `FUZZ1351_ONLY='^fuzz1351-(causal|plot)-' RSTATS_ORACLE_NAME=integ2-causalplot` と `FUZZ1351_ONLY='^fuzz1351-(special|linalg|numerics|multivariate|smoothing)-' RSTATS_ORACLE_NAME=integ2-rest` の 2 つを並べて `npm run oracle -- fuzz1351` (18 実験、約 1 時間)。shrink の実験は oracle/ に写しがないので入らない (NAMES は oracle/_fuzz1351-*.R から作られる。除く仕組みは不要)。tests・emmeans・mixed の fixture は変わっていない。

## fixture (test/fixtures/fuzz1351/、すべて新規)
| 分野 | 実験 | 件数 (うち largeN) | .json | -large.json.gz (展開後) | 実験の出力との一致 |
| --- | ---: | ---: | ---: | ---: | --- |
| special | 1 | 3690 (0) | 0.83 MB | なし | 一致 |
| linalg | 1 | 2821 (42) | 2.01 MB | 0.49 MB (1.82 MB) | 一致 |
| numerics | 6 | 7245 (15) | 8.36 MB | 0.68 MB (2.62 MB) | deriv・pkg・roots 一致。optim 649・nlm 11・interp 4 件違う |
| multivariate | 4 | 2776 (25) | 3.00 MB | 0.10 MB (0.35 MB) | 一致 |
| causal | 1 | 1495 (10) | 2.04 MB | 0.76 MB (4.16 MB) | 1 件だけ (下の -0) |
| plot | 1 | 312 (1) | 0.64 MB | 0.07 MB (0.47 MB) | 一致 |
| smoothing | 4 | 2119 (23) | 2.22 MB | 0.67 MB (5.42 MB) | models・ppr 一致。fns 2・splines 10 件違う |

比べ方は fixture (本体 + largeN を `at` に戻したもの) と experiments/<名前>.json の深い比較。**違いの原因**:
- **R の値がプロセスの起こし方で変わる** (optim・nlm・interp・smoothing-fns)。optim を P2 と同じ `cat lib 実験 | docker run -i … Rscript -` で流し直すと experiments の出力と 2380 件すべて一致、ファイルを Rscript に渡すと 643 件、oracle と同じ system2 の子では 649 件違う (同じ起こし方なら再現する)。違う欄はほとんどが非正規数 (optim の 669 欄、別々の関数に 1.358e-312 前後の同じ値が出る) で、ほかは constrOptim の 4 件 (0.045 対 1.36e-312、有限対 Inf、値対エラー)、supsmu の 1 件 (1e8 対 NaN)。どれも退化した入力 (scaleTiny・constant・NA で 1 点だけ など)。
- splines の 10 件は R のエラー文 "C stack usage 7972692 / 7971748 is too close to the limit" の数だけ。
- causal の 1 件は mediate の opts.covariates.cc の `-0` が `0` に (split_large が JSON を読み直して jsonlite で書くため)。
- **どれも試験は fixture のままで通る** (P2 の KNOWN・許容の内)。許容は変えていない。

## 網羅の数 (未照合。P0 → いま。fixture だけで数えた、42941 件・37 実験)
| 分野 | 関数 | キー | 値 | 2 個の組 (分母) | 3 個の組 (分母) |
| --- | --- | --- | --- | --- | --- |
| special | 18 → 0 | 6 → 0 | 0 | 4356 → 0 (0) | 0 |
| linalg | 41 → 0 | 47 → 0 | 44 → 0 | 15222 → 0 (10109) | 1275 → 0 (1026) |
| numerics | 18 → 0 | 127 → 0 | 48 → 0 | 35306 → 0 (28439) | 19259 → 0 (13274) |
| multivariate | 22 → 0 | 67 → 1 | 16 → 0 | 13305 → 541 (8330) | 1345 → 157 (879) |
| causal | 10 → 0 | 38 → 0 | 27 → 0 | 7093 → 71 (5224) | 3551 → 70 (2637) |
| plot | 2 → 0 | 28 → 0 | 31 → 0 | 7585 → 356 (6042) | 0 |
| smoothing | 23 → 0 | 91 → 0 | 59 → 1 | 21274 → 713 (16654) | 4260 → 117 (2507) |
| 計 | 593 → 418 (P1 統合 550) | 2333 → 1614 (2011) | 1454 → 1064 (1286) | 598891 → 415538 (530705) | 218911 → 164853 (191995) |

problems は空。型にない値は 15 (P1 の 13 + emmipData の covReduce=q25 51 件・outer の fun=given 7 件)。

## todo.json・coverage.json
作業ツリーを一時ディレクトリに写し、私の変更 (oracle/fuzz1351.R・fn-map の seq・新しい fixture) 以外の変更を HEAD (79cc734e) に戻し、ほかの未追跡ファイルを除いて `--write-todo` を流し、todo.json・coverage.json を戻した。**時系列の分**: HEAD の時系列の src・要因の表で数えたもの (時系列の fixture はまだないので fuzz135 の件だけ)。時系列の担当の未コミットの変更 (fcutil・expsmooth・fn-map の bizdays・exempt) は入っていない。それらを入れるときは `--write-todo` を流し直す。
**注意**: 作業中に時系列の担当が coverage.json を HEAD に戻した (その担当は数えるたびに戻す)。最後に入れ直したが、また戻されていたら `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/integ2/final/{todo,coverage}.json` を使ってほしい (totals の uncoveredFunctions が 418 なら私のもの)。

## 試験 (fixture から、FUZZ_FROM_EXPERIMENTS なし)
- 47 ファイル・168 件 (fuzz1351-* の時系列以外 33・fuzz135-* 7・check1351Fixes の p2f 以外 5・fuzzCoverage・unknownOptions・rExperimentCheck・sampleSize)。
- 写し (HEAD + 私の変更): **47 ファイル 168 件すべて通過**。`npx tsc --noEmit` はエラーなし。
- 作業ツリー: 167 通過・1 失敗。fuzzCoverage の "no triples uncovered beyond the todo list" が boxCoxLambda・fourier・seasonaldummy の 3 つ (時系列の担当の未コミットの src/timeseries/forecastUtils.ts などによるもの、統合の誤りではない)。tsc はエラーなし。

## 変更したファイル (コミット用)
- 変更: `oracle/fuzz1351.R`、`briefs/check-1.35.1/fn-map.json` (末尾の seq の 1 行だけ。bizdays の行は時系列の担当のもの)、`briefs/check-1.35.1/todo.json`、`briefs/check-1.35.1/coverage.json`
- 新規: `test/fixtures/fuzz1351/{special.json, linalg.json, linalg-large.json.gz, numerics.json, numerics-large.json.gz, multivariate.json, multivariate-large.json.gz, causal.json, causal-large.json.gz, plot.json, plot-large.json.gz, smoothing.json, smoothing-large.json.gz}`、`briefs/check-1.35.1/p2-integ-done.ja.md` (この報告)

## 残り
- 時系列の fixture と `--write-todo` の流し直し。oracle/ に時系列の写しが入ったので、FUZZ1351_ONLY なしの `npm run oracle -- fuzz1351` は時系列も流す。
- 起こし方で変わる R の値: fixture と experiments/ の出力が揃わない。揃えるなら oracle の子を標準入力で流す (P2 の流し方に合わせる) か、experiments/ の出力を oracle の値で置き換える。どちらも試験の結果は変わらない。split_large の -0 → 0 も同じく試験に影響なし。
- 型にない値 15 (emmipData covReduce=q25・outer fun=given は plot・linalg の担当で区分か fn-map の values を)、multivariate のキー 1 (cmdscale xRet)、smoothing の値 1 (backSpline kind polySpline)、組の残り (上の表)。
- `experiments/check1351-p2e-kmeans-macqueen1.txt.tmp` (p2e の消し忘れ、未追跡) は触っていない。
- docker は integ2-* の名前で起こしたものだけ、すべて終了済み。
