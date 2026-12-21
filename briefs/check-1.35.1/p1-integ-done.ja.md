# 1.35.1 P1 の統合の報告

2026-12-04。ブランチ dev/check-1.35.1 (土台 fb8dea4f)。コミットはしていない。P2 の未コミットの変更には触れていない。

## 入れた変更
- **fn-map.json**: 15 件を末尾に足した (summary/confint/test.emmGrid、emmeans/emtrends/ref_grid/joint_tests/regrid.new、plot.emmGrid、bootMer/confint/simulate の lmer・glmer)。also には各実験で実際に使う当てはめだけを書いた (manova は ref_grid.new だけ。emmPlotData は lm・glm)。plot の int.adjust→adjust と adjust→comparisonAdjust、emmeans/emtrends の specs:null。newparams は書いていない (simulate の入れ子のキー newparams.theta などに自動で当たる。案の "newparams/*" は書式上 export 名と読まれて誤りになる)。照合できないオプションは 0 件 (unmatchedOptions 空)。
- **exempt.json** (combos に 62 件。書式は $comment どおり、既存の numDEpi と同じく要因ごとに 1 件):
  - confintLmer・confintGlmer の {method: boot, nsim: default} (2 件)。理由: 既定の 500 回の refit はエミュレーションの R で 1 件数分かかり、配列で禁止して配列外の 1 件 (lmer だけ) で照合。
  - simulateGlmer の newparams.sigma "0"・"(0,1)"・">=1" × ほかの要因 20 個 (60 件)。理由: binomial/poisson の glmer では R も rStats.js もエラーだけ (実験の glmer はこの 2 つ)。
  - **入れなかったもの**: simulateGlmer の inverse.gaussian。family は simulateGlmer のキーでも要因でもなく、一覧に当てる項目がない (glmer の family=inverse.gaussian を外すのは広すぎる)。この除外は不要。
- **factors/plot.json**: emmPlotData の alpha の "<0"・"0"・">=1" に `"error": true`、要因に `"edited": true` (mixed.json の nsim と同じ書き方)。
- **oracle/fuzz1351.R**: 環境変数 `FUZZ1351_ONLY` (正規表現) で流す実験を絞る。未設定・空なら今までどおり全部。分野の一部だけを選ぶとエラーで止まる (分野のファイルは丸ごと書き直されるので、残りの実験が消えるのを防ぐ。R を流す前に止まることを確かめた)。どの実験にも当たらないときも止まる。pk に lmerTest・pbkrtest・boot。
- **scripts/oracle.sh**: `-e FUZZ1351_ONLY` をコンテナに渡す。`RSTATS_ORACLE_NAME` があれば `--name` に使う。
- 流し方: `FUZZ1351_ONLY='^fuzz1351-(tests-|emmeans-new$|mixed-new$)' RSTATS_ORACLE_NAME=integ-fuzz1351 npm run oracle -- fuzz1351` (12 実験、約 1.5 時間。smoke と P2 の special・linalg は入れていない)。

## fixture (test/fixtures/fuzz1351/)
| 分野 | 実験 | 件数 (うち largeN) | .json | -large.json.gz (展開後) |
| --- | ---: | ---: | ---: | ---: |
| tests | 10 | 5318 (11) | 7.77 MB (前は largeN 込み 7.55 MB、実験 6 つ) | 1.06 MB (4.73 MB) |
| emmeans | 1 | 992 (9) | 1.77 MB | 0.65 MB (3.81 MB) |
| mixed | 1 | 862 (6) | 1.50 MB | 0.52 MB (2.68 MB) |

12 実験すべてで、fixture (本体 + largeN を `at` の位置に戻したもの) の cases と残りの欄が experiments/<名前>.json と完全に一致した。

## 網羅の数 (未照合。P0 → いま、分野は変化のあったもの)
| 分野 | 関数 | キー | 値 | 2 個の組 | 3 個の組 |
| --- | --- | --- | --- | --- | --- |
| tests | 183 → 150 | 885 → 640 | 664 → 523 | 219170 → 165269 | 74444 → 50188 |
| emmeans | 5 → 2 | 120 → 89 | 160 → 145 | 34309 → 26940 | 34778 → 33995 |
| mixed | 16 → 11 | 80 → 40 | 37 → 27 | 17585 → 11463 | 7516 → 5639 |
| plot | 2 → 1 | 28 → 22 | 31 → 29 | 7585 → 6791 | 0 |
| multivariate | 22 → 21 | 67 | 16 | 13305 | 1345 |
| 計 | 593 → 550 | 2333 → 2011 | 1454 → 1286 | 598891 → 530705 | 218911 → 191995 |

multivariate の 1 は manova (ref_grid.new の also)。P2 の実験 (special・linalg) は fixture がないので数に入っていない (special 18/18・linalg 41/41 のまま)。

## 試験 (fixture から、FUZZ_FROM_EXPERIMENTS なし)
- 25 ファイル・100 件: 99 通過、1 失敗。fuzz1351-tests-* 10・emmeans-new・mixed-new・fuzz135-* 7・check1351Fixes・-emmixed (と glob に入った P2 の -p2)・unknownOptions・rExperimentCheck は通過。
- 失敗は fuzzCoverage の "reads every case…": `factors/linalg.json: the groups of kappa are not the machine's now`。P2 が作業中の src/linalg/kappa.ts と factors/linalg.json によるもので、統合の誤りではない。
- `npx tsc --noEmit` はエラーなし。
- **todo.json・coverage.json の作り方**: 作業ツリーのまま書くと P2 の未コミットの factors (linalg・special) と src の変更が入り、P1 だけをコミットしたときに合わなくなる。そこで作業ツリーを一時ディレクトリに写し、P2 のファイルだけ HEAD に戻して `--write-todo` を流し、その todo.json・coverage.json を戻した。その写しでは fuzzCoverage と unknownOptions が 20 件とも通り、problems も空だった。作業ツリーの todo.json は、P2 の変更込みのものと比べて linalg・special の組の項目だけが違う。**P2 は統合のときに `--write-todo` を流し直す必要がある**。

## 変更したファイル (コミット用)
変更: briefs/check-1.35.1/fn-map.json、briefs/check-1.35.1/exempt.json、briefs/check-1.35.1/factors/plot.json、briefs/check-1.35.1/todo.json、briefs/check-1.35.1/coverage.json、oracle/fuzz1351.R、scripts/oracle.sh、test/fixtures/fuzz1351/tests.json
新規: test/fixtures/fuzz1351/tests-large.json.gz、test/fixtures/fuzz1351/emmeans.json、test/fixtures/fuzz1351/emmeans-large.json.gz、test/fixtures/fuzz1351/mixed.json、test/fixtures/fuzz1351/mixed-large.json.gz、briefs/check-1.35.1/p1-integ-done.ja.md (この報告)

## 残り
- 型にない値 13 件 (coverage の unmatchedValues)。新しく fixture に入った tests の実験からは mcreg (methodReg=OLS、methodCi=exact、methodBootstrapCi=normal、slopeMeasure=degree) と ciCoords (bestMethod=nearest、bestPolicy=first) が各 3 件。ほかに既存の coxph ties=exact (70、どの区分にも入らない)、gsdesign の alternative=x、TOST の hypothesis/ses=x。誤りの入力の件なら fn-map の values で写すか factors に区分を足す (tests の担当)。
- 除外の判断 2 つ: simulateGlmer の sigma の 60 件を factors の error 印 1 つに置き換えるか (Gamma の glmer では sigma が意味を持つので今回は除外で書いた)、confintGlmer の boot・既定 nsim を配列外の 1 件で照合するか。
- P2 の統合: P2 の実験を `FUZZ1351_ONLY` で流し、`--write-todo` を流し直す (上の kappa の problem も P2 側で解消)。
