# 1.35.1 P0 の報告 (網羅の一覧と部品)

2026-12-04。ブランチ dev/check-1.35.1 (土台 main 3061fced)。コミットしていない (作業ツリーに置いたまま)。

## 出発点の未照合 (fixture fuzz135 の 7 実験 15311 件を数えた。`node scripts/fuzz-coverage.mjs`)

| 分野 | 関数 | 未 | キー | 未 | 値 | 未 | 2 個の組 | 未 | 3 個の組 | 未 | 軸の抜け | 分岐: 読込/未読込 | 呼ばれない関数 | 通らない区間 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | ---: | ---: |
| causal | 10 | 10 | 38 | 38 | 27 | 27 | 7093 | 7093 | 3551 | 3551 | 120 | 0/7 | - | - |
| descriptive | 68 | 28 | 172 | 114 | 78 | 41 | 39096 | 29673 | 8431 | 8431 | 525 | 10/7 | 15 | 181 |
| distributions | 121 | 57 | 282 | 109 | 21 | 15 | 61320 | 45828 | 25116 | 20983 | 1197 | 50/27 | 29 | 1043 |
| emmeans | 12 | 5 | 139 | 120 | 182 | 160 | 37666 | 34309 | 34842 | 34778 | 134 | 3/1 | 98 | 291 |
| linalg | 42 | 41 | 48 | 47 | 44 | 44 | 15357 | 15222 | 1275 | 1275 | 477 | 13/3 | 24 | 167 |
| mixed | 22 | 16 | 93 | 80 | 49 | 37 | 19247 | 17585 | 7900 | 7516 | 257 | 8/4 | 48 | 273 |
| multivariate | 25 | 22 | 71 | 67 | 16 | 16 | 13647 | 13305 | 1359 | 1345 | 292 | 4/8 | 28 | 99 |
| numerics | 18 | 18 | 127 | 127 | 48 | 48 | 35306 | 35306 | 19259 | 19259 | 212 | 5/6 | 17 | 194 |
| plot | 2 | 2 | 28 | 28 | 31 | 31 | 7585 | 7585 | 0 | 0 | 27 | 0/9 | - | - |
| regression | 85 | 83 | 240 | 239 | 183 | 183 | 66302 | 65846 | 37214 | 36918 | 1010 | 29/17 | 150 | 798 |
| smoothing | 27 | 23 | 104 | 91 | 63 | 59 | 22798 | 21274 | 4330 | 4260 | 316 | 4/5 | 2 | 73 |
| special | 18 | 18 | 6 | 6 | 0 | 0 | 4356 | 4356 | 0 | 0 | 198 | 20/5 | 2 | 312 |
| tests | 261 | 183 | 1135 | 885 | 1007 | 664 | 254876 | 219170 | 82855 | 74444 | 2778 | 45/57 | 191 | 1275 |
| timeseries | 94 | 87 | 400 | 382 | 146 | 129 | 84491 | 82339 | 6151 | 6151 | 1102 | 8/12 | 21 | 166 |
| (internal) | | | | | | | | | | | | 18/3 | 0 | 261 |
| 計 | 805 | 593 | 2883 | 2333 | 1895 | 1454 | 669140 | 598891 | 232283 | 218911 | 8645 | | 625 | 5133 |

- 分野は src/entries/ の入口。tests には models (lm・glm・coxph・meta など) も入る (r-functions.md と同じ分け方)。
- 分岐は `node scripts/fuzz-branches.mjs` (fuzz135 の 7 試験、全部通過)。読込 = 試験が読み込んだ src のファイル、未読込 = 一度も読み込まれない
  ファイル (型だけのファイルを含む)。「通らない区間」は呼ばれた関数の中で一度も実行されない V8 のブロック。
- 軸の抜けは全関数にある (pow2・largeN は宣言でしか出ないので fuzz135 では全関数が抜け)。軸は試験の条件に入れていない (2 節どおり報告だけ)。

## 作ったファイル

- `scripts/fuzz-coverage.mjs` — 一覧・`coverage.json`・1 画面の要約。`--write-todo`、`--write-factors`、`--list <fn>` (その関数の未網羅の組を
  読める形で)、`--from-experiments` (experiments/fuzz1351-*.json も数える)、`--extra <file>`。
- `scripts/fuzz-factors.mjs` — 要因・区分・群・組の数え方 (fuzz-coverage から使う)。
- `scripts/fuzz-branches.mjs`・`fuzz-branches.config.mjs`・`fuzz-branches-setup.mjs` — 分岐の網羅。`@vitest/coverage-v8` は node_modules に
  ない (追加していない) ので、vitest の setup で各 worker の inspector から V8 の block coverage を取り、inline source map で src の行に戻す。
  結果 `briefs/check-1.35.1/branches.json` (ファイルごとに通らない行)。
- `scripts/fuzz-shrink.mjs` — 最小の要因の組への縮め方 (下の見本)。
- `test/fuzzCoverage.test.ts` — 関数・キー・値は 1 件ずつ、2 個の組・3 個の組は関数ごとの (件数, 一覧の hash) で todo.json と完全一致を求める
  (新しい未網羅も、網羅済みになった古い項目も落ちる)。`problems` (未知の fn、対応表・除外・要因の表の不整合) も落ちる。
- `briefs/check-1.35.1/` — `fn-map.json` (R の名前 → export・オプションの写し方、53 件)、`exempt.json` (空。組の単位 `combos` も書ける)、
  `todo.json` (出発点)、`factors/<area>.json` (14 分野、805 関数)、`coverage.json`、`branches.json`、この報告。
- `experiments/fuzz1351-lib.R` — 記録 (`run`・`add_case` に `axes`・`factors`・`seed`)、分布・大きさ・軸の加工・重み、制約つきの covering array
  (`ca_generate`: 要因と値・群 (3 個の組)・禁止の組、種で決まる貪欲法、外部パッケージなし)、`ca_missing` (検算)、`fz_cover` (配列の行ごとに種を
  決めて maker を呼び、検算を `check` に残す。縮め方の候補もここから流れる)。
- `experiments/fuzz1351-smoke.R` (+ `.json`) と `test/fuzz1351-smoke.test.ts` — 見本: t.test 80 行 (5 オプション + 4 軸、alternative と
  confLevel の群で 3 個の組)、wilcox.test 18 行。x86_64 の R で `check` の missing は両方 0、JS 側でも記録した要因の全部の 2 個の組が出ていることを
  確かめた (t.test 318、wilcox.test 253、欠け 0)。tTest の未網羅の 2 個の組は 288 → 224 (`--extra` で数えた)。
- `experiments/fuzz1351-smoke-shrink80.R` (+ `.json`) — 縮め方の見本の候補。
- 変更: `scripts/option-keys.mjs` (表の byPosition に `values` (文字列・数の literal) と `kinds` (キーの型の種類) を足しただけ。`--write` の
  生成物は不変、unknownOptions の試験は通る)。`test/helpers/fuzz.ts` (`FUZZ_SUMMARY`、`FUZZ_CASES_FILE`、fuzz1351-smoke は oracle の写しなし。
  既定の判定と FUZZ_DUMP は不変)。

## 判断したこと

- **関数の対応**: R の名前 (pkg:: を外す) が r-functions.md でちょうど 1 つの export なら自動。S3 の method 名 (`anova.lm`)・ケースの種類名
  (`anova.lm2`・`ks.test.pnorm`)・共有の名前 (`var`・`cov`・`confint.merMod`) は fn-map.json に、各試験の CALLS を読んで書いた。`also` (結果も比べる
  ほかの export: emmeans の下の lm、influence.lm の lmHatvalues など) は「via」として関数の照合に数える (オプションと組は主の export だけ)。calls 表の
  実行時の数え上げは、export を包む仕組みが要るので採らなかった。
- **オプションの写し方**: 既定は camelOptions。試験が捨てるもの (meta の control・prediction、rma の control.tol) と位置引数 (specs・contrast の
  method・escalc の measure) は null。値の写し (rank の na.last TRUE→"last"、trimfill の left→side、predict.rma の "Riley") も表で。入力の名前が
  export のキーなら数える (escalc の ai、predict の newdata)。alternative の "g"・"l"・"two" と survfit の confType の略記は略さない値にたたむ。
- **軸の推定** (axes のない fuzz135 のケース): 数のベクトル (NA の文字列も) について、NA あり→na、長さ 3 以上で値の重複→ties、全部同じ→constant、
  最長が 1→single、2〜5→smallN、1e4 以上→largeN、|v|≥1e100→scaleHuge、0<|v|≤1e-100→scaleTiny、|平均|≥1e6·sd→offset、中央値から 10 MAD
  超→outlier、名前 w・weights などの重みの 0・比 1e6・非整数、オプション 2 個以上→optionsCombined。pow2・separation・singular は宣言だけ。
  当てはまる軸: 全関数に基本の 11、weights のキーがあれば重みの 3、family なら separation、formula と contrasts なら singular、キー 2 個以上なら
  optionsCombined。
- **要因と区分**: キー (入れ子のあるキーは入れ子が代わり) と軸 (no/yes)。区分は default (省略)・literal の各値・true/false・数は
  信頼水準 (<0.9, 0.9..0.98, >=0.98、meta 系だけ percent も)・許容 (<1e-8, >=1e-8)・その他 (<0, 0, (0,1), >=1)・string・given。
  人が直すときは `"edited": true`。区分に入らない値は要約に出る (今は coxph の ties="exact" だけ: rStats.js にない値、D0621)。
- **群**: その export の定義ファイルの if/while/switch の条件と 1 行の三項の条件に、キー (`.key`、4 文字以上なら単語でも) が 2 個以上一緒に出たら
  1 群。3 個の組 = 群の 2 個以上を含む 3 要因の組。136 関数に 189 群 (粗い: tTest は分割代入で拾えない)。
- **組の todo**: 未網羅の組は約 82 万で全部を書くと数十 MB になるので、関数ごとの件数と一覧の hash にした (変わればどちら向きでも落ちる。
  中身は `--list <fn>`)。
- **除外**: 明らかなものは見つからず空 (R にないものは最初から一覧の外。乱数の関数も R の流れを再現して照合しているので外さない)。
  **迷ったもの**: Genz の乱数を使う pmvnorm・pmvt・qmvnorm・qmvt、bootMer*・simulate*・rfree1way・cvGlmnet・kmeans の乱数の始点、
  getRandomSeed/setRandomSeed (状態そのもの)、timeROCAucCurve (R では描画)。数の区分の「<0」など R がエラーにする区分の印 (`error`) もまだ付けていない。

## 縮め方の見本 (新しい種類 1 つ)

見本の実験で wilcox.test の 1 件 (#80、x=(12,8,4)、y=(10,6,10)、paired・conf.int・correct・two.sided) が新しい種類として出た: R の信頼区間
(-6, Inf)、rStats.js (-Inf, Inf)。`node scripts/fuzz-shrink.mjs fuzz1351-smoke 80` → 7 候補を R で 1 回 → `FUZZ_CASES_FILE=… FUZZ_SUMMARY=…`
で比べ → `--result`: 要るのは confInt・paired・@ties・@smallN、要らないのは alternative・correct。smoke の試験に仮の既知
`NEW-smoke-1` として最小の組で書いた (P4 で調べる)。

## 試験の結果

`npx vitest run` で fuzz135-* の 7 本・fuzz1351-smoke・fuzzCoverage・unknownOptions・rExperimentCheck が通る。`npx tsc --noEmit` エラーなし。
`node scripts/r-experiment-check.mjs` は lib・smoke・shrink80 とも通る。

## 残り・注意

- R の `source()` は r-experiment-check が拒むので、実験は lib と連結して流す (`cat lib 実験 | docker … Rscript --vanilla -`)。
  r-experiments.yml (外の人の work/** の push) は 1 ファイルずつ流すので、fuzz1351 の実験はそこでは動かない。oracle/fuzz1351.R も連結で作る (P1)。
- x86_64 の R はエミュレーションで遅い (smoke 2 関数で約 2 分、ほとんどが貪欲法)。大きい分野は要因を絞るか tries を下げる。
- 数の区分・群・軸の当てはめは機械の粗い初版。P1 の最初の分野で factors/<area>.json を直し、区分の `error` を付ける。
