# 1.51.0: R のコードを出す入口 `/r-code` の設計

依頼は claude-code-work #35 (rStats Studio)。ブランチ `dev/w-1.51`。2026-12-27 に書いた。`glm` 系の関数を実装した (進み具合は下の「進める順番」)。

## 目的

rStats.js の呼び出し (関数名と引数) から、同じ計算をする R のコードを返す。Studio の分析レポートに載せるため。
対応の知識を rStats.js に置き、R との照合もここで保つ。**値の違うコードは出さない。**

## 決まったこと (ユーザー、2026-12-27)

1. 設定だけで R と違うと分かるものは `call` を返さず、`unsupported` に理由を入れる。データしだいで違うものは `call` を返し、
   `notes` に差異の番号と条件を入れる。
2. `glmConfint` のプロファイル尤度の区間は `call` を返さない (R は補間、rStats.js は正確に解く。D0514)。
3. 最初の範囲は `glm` の式の形と、その結果を受け取る関数。形が固まってから、分割表の効果量、メタ分析、emmeans、混合モデルへ広げる。

4. `coefci` を最初の範囲に入れる。決定 1 の前の提案では「`glmConfint` の Wald は `confint.default()` で出す」としたが、`glmConfint` の
   `test` は `"LRT"` と `"Rao"` だけで Wald はない (提案の誤り)。`coefci(fit)` は R の `lmtest::coefci(fit)` に相当し、glm では正規分布の
   Wald の区間を返す。`vcov` の指定は `unsupported`。

## 形

```ts
import { rCode, ref } from "@numero-uno-jpn/rstats/r-code";

rCode("glm", ["y ~ age + group", ref("data"), { family: "binomial", levels: { y: ["No", "Yes"] } }]);
// {
//   setup: ['data$y <- factor(data$y, levels = c("No", "Yes"))'],
//   call: 'glm(y ~ age + group, data = data, family = binomial())',
//   packages: [],
//   unsupported: [],
//   notes: [ … ],
// }
```

- `rCode(name, args)`: `args` は rStats.js に渡す引数の並びそのまま (設定も並びの中)。Issue の例は設定を 3 つ目の引数に分けているが、
  設定の位置は関数ごとに違うので、並びに含める。
- `ref(text)`: R の式。中身は調べず、そのまま書く。引数にも、設定の値にも使える。
- `call`: R の式 1 つ。出せないときは `null`。`unsupported` が空でなければ必ず `null`。
- `setup`: `call` の前に流す行。
- `packages`: 要るパッケージの名前 (R に付属の `splines` なども含む)。
- `unsupported`・`notes`: `{ code, option?, difference?, message }` の並び。`code` は機械用の決まった語、`difference` は
  D0104 などの番号、`message` は英語の文。表示の言葉は Studio が `code` から選ぶ。
- 対応表にない関数は、エラーにせず `unsupported` に `code: "function"` を返す。知らない設定名も同じく `unsupported` にする。

### 値の書き方

- 文字列は R の文字列として引用符と逆斜線をエスケープする。数は倍精度が戻る最短の桁、`null` と `NaN` は `NA`、無限大は `Inf`。
- 並びは `c(…)`、データフレームは `data.frame(…)`。構文に合わない列名はバッククォートで囲む。
- 関数 (コールバック) は書けないので `unsupported`。

## 最初の範囲の対応

| rStats.js | R | `call` を返さない場合 |
|---|---|---|
| `glm(式, data, …)` | `glm(式, data = …, family = …)` | 行列の形、`thetaEstimated` |
| `glmSummary` | `summary(fit)` | |
| `glmAnova` | `anova(fit, …, test = …)` | |
| `glmPredict` | `predict(fit, …, se.fit = TRUE)` | `newoffset` (R の `predict` にない) |
| `glmResiduals` | `residuals(fit, type = …)` | |
| `glmConfint` | なし | 常に (D0514) |
| `coefci` | `lmtest::coefci(fit, …)` | `vcov` |

### `glm` の設定

| 設定 | R | 備考 |
|---|---|---|
| `family`・`link` | `family = binomial(link = "probit")` | `link` が `family` の中の link より優先 |
| `family` の `variance`・`theta` | `quasi(…, variance = )`、`MASS::negative.binomial(theta)` | |
| `levels` | `setup` の `factor(…, levels = )` | 下を参照 |
| `contrasts` | `contrasts = list(…)` | |
| `weights`・`offset` | 同じ名前 | 文字列は列名なので、引用符を付けずに書く |
| `start` | `start = c(…)` | |
| `epsilon`・`maxit` | `control = glm.control(…)` | 渡されたときだけ書く |
| `naAction` | `na.action = na.omit` など | 渡されたときだけ書く |

- `data` を値のまま渡したときは、使う列だけを `data.frame(…)` に書き出す。文字列の列は文字コード順の `factor(…, levels = )` に
  するので、R のロケールに左右されない (`setup` も `notes` も要らない)。
- `levels` は `data$y <- factor(…)` と代入するので、`data` は名前 1 つの `ref` に限る。`ref("subset(d, x > 1)")` のような式と
  一緒のときは `unsupported` (勝手に変数名を作らない)。
- 式の中の `ns()`・`bs()` は `setup` に `library(splines)` を出す。`splines::ns()` と書き換えると、係数の名前が変わる。

## 分割表の効果量と区間の対応 (2026-12-27 にユーザーが範囲を確認)

実装は `src/rcode/tables.ts`。R 4.6.2 で先に 185 例を比べ、相対誤差 1e-9 以内で合う設定だけを出す。

| rStats.js | R | 出す | `call` を返さない場合 |
|---|---|---|---|
| `binomCI` | `DescTools::BinomCI` | ほかの 6 方法 | `midp` (D0062)、0.5 未満の水準 (D0487) |
| `binomDiffCI` | `DescTools::BinomDiffCI` | `ac`・`score`・`wald` | `mn`・`mee` (D0064)、`score` の低い水準 (両側 0.5、片側 0.75 未満。D0487) |
| `binomRatioCI` | `DescTools::BinomRatioCI` | `katz.log` の両側 | `koopman` (D0065)、片側 (D0487) |
| `oddsRatio` | `epitools::oddsratio` | `wald` | 既定の `midp` (D0066)、`fisher` (D0061)、`score` (D0068) |
| `diagnosticTests` | `epiR::epi.tests` | 3 方法 | `prevalence`、0 のセルがある `jeffreys` (D0502) |
| `goodmanKruskalGamma` | `DescTools::GoodmanKruskalGamma` | すべて | |
| `kappa2` | `irr::kappa2` | 重み 3 種 | `levels` (D1492)、値が一定の評価者 (D1682) |
| `kappamFleiss` | `irr::kappam.fleiss` | すべて | |
| `polychor` | `polycor::polychor` | 2 段階法 | `ML`・`stdErr` |
| `esH`・`esW2` | `pwr::ES.h`・`pwr::ES.w2` | すべて | 空の行か列がある `esW2` (D1312) |

- 表が `ref` で中身が見えないときは、データしだいの違いを `notes` に入れてコードを返す。値で渡されて違うと分かれば返さない。
- `method` と `sides` に `ref` は使えない (値によって R と合うかが決まるため)。略した名前は全体の名前にして書く。
- `method` は、両方の既定が同じでも必ず書く。版によって既定が変わっても値が変わらない。
- 乱数で作った約 1,600 例でもコードを R で流して比べた。`score` の低い水準と、感度 + 特異度 = 1 のときの NND (`notes`) は、そこで見つけた。
- 検定 (`chisqTest`・`fisherTest`・`mcnemarTest` など) はこの範囲に入れていない。Cramér の V と φ 係数は rStats.js に関数がない。

### `notes` に入れるもの

- **`levels` のない文字列の列**: 水準の順が、rStats.js は文字コード順、R はロケールの順 (D0450)。基準の群が変わり、係数も変わりうる。
  `ref` では列の型が分からないので、式の変数のうち `levels` がないものの名前を挙げる。
- **文字列の応答** (二項): R では因子でないとエラーになる。`levels` を渡せば `setup` で因子になる。
- **データしだいの違い**: 分離したデータ (D0104)、逸脱度が増える一歩の扱い (D0087)、gaussian で重み 0 の行があるときの
  AIC (D0101)。1e308 のような極端な値の項目は載せない。D0088 (logit で線形予測子の絶対値が 30 を超える) は、ふつうは分離した
  データで起こるので D0104 に含める。
  - D0087 は二項だけの話ではない。照合で、`quasi(link = "logit", variance = "mu(1-mu)")` に 0/1 の応答を渡すと R は発散して係数
    -1.2e15 を「収束」と返し、`cauchit` では止まる位置が 1.6e-5 ずれると分かった。gaussian の identity 以外のすべてで知らせる。
- **`glmAnova` の `test` を省いたとき**: 既定の検定は R 4.4.0 から。それより前の R では検定が付かない。
- **`glmAnova`**: 1 つの当てはめでは項ごとの当てはめ直しに D0087、複数ではオフセットが違うときの検定に D0292。
- **`glmPredict` の `newdata`**: 式の中の入れ子の呼び出し (D0830) と、`levels` で因子にした数や真偽値の列。後者は R では因子か文字列で
  渡さないとエラーになる (`code: "factor-column"`、R 4.6.2 で確認)。

当てはめを受け取る関数では、当てはめは必ず `ref("fit")` で渡す。結果のオブジェクトを渡したときは `unsupported` (`form`)。

## メタ分析 (metafor・meta)

- **τ² の収束の条件**: metafor は τ² の変化が 1e-5 を下回ると止まる。`metagen` の仲間 (REML・ML・EB・PM) と `rma` の EB・PM・PMM は
  rStats.js が解まで進むので、R にも `control` を渡す。
  - 固定の `threshold = 1e-14` は使えない。値を 10 倍にすると 60 例中 3 例、100 倍では 14〜20 例で R が「収束しない」と止まる。小さな値では粗い。
  - 分散の中央値の 1e-12 倍にした (`src/rcode/control.ts`)。1e-3〜1e5 倍の尺度で、エラーなし、τ² の誤差は 5e-11 以内。
  - 値が渡されたら数で、`ref` なら `1e-12 * median(se^2, na.rm = TRUE)` のように式で書く。
- **`rma` の REML・ML**: rStats.js も metafor と同じ所で止まるので、`control` を足さない (D0806 を知らせる)。
- **τ² と τ の区間** (`metagen` など 8 関数): R の探索が粗く、変える設定がない。コードは出し、`notes` で必ず知らせる (D0668)。
  ほかの値は合う。2026-12-27 にユーザーが決めた。
- **出さないもの**: `trimfill` (D0829)、`GENQM` と区間 `GENQ` (D1055)、切片のない `rma` (式の `~ x - 1` も。D1518)、`metainf`・`metacum` の
  `pooled` 以外の設定 (R は無視する)。
- **`confintRma`**: R は上限を 100 で打ち切るので、探索の範囲 `tau2.max` も分散に比例して渡す。
- **`metareg`**: 長い値を式に直接書くと R が途中で切って止まる。`setup` で `moderators` に入れる。R はこの変数をグローバル環境で探すので、
  照合もグローバル環境で流す。
- 範囲の外: `rmaMv`・`rmaGlmm`・`metapropGlmm`・`netmeta` の仲間。

## 推定周辺平均 (emmeans)

- 当てはめと格子は `ref("fit")`・`ref("emm")` で渡す。当てはめのコードは出さない (`glm` 以外)。
- **`dunnettx`** (対照との比較の既定): R は近似で最大 4 % ほど違う (D0836) ので出さない。`adjust` で `sidak` などを選べば出る。
  **`mvt`** (`consec`・`mean_chg` の既定): R は乱数で求めるので、出して `notes` で知らせる。2026-12-27 にユーザーが決めた。
- **出さないもの**: 同じ呼び出しの `regrid` と `offset` (D1549)・`biasAdjust` (D1560)、`mode` と `offset` (D1633)、`emtrends` の `offset` (D1538)、
  `joint` と `df` (D1542)、`revpairwise` の `reverse` (D1539)、`jointTests` の `regrid`・`nesting`・確率の `mode` (D1544)・`counterfactuals` (R が止まる)、
  JavaScript の関数の `covReduce`。
- `contrast(…, "pairwise", { reverse: true })` は、R の `contrast` が `reverse` を無視するので `pairs(…, reverse = TRUE)` と書く。
- 要約の関数からは格子の作り方が見えないので、格子の中の補正や offset による違いは `notes` に入れる。
- 照合の許容差: 推定値は 1e-9 (lmer・clm は 1e-5、バイアスの補正は 1e-7)、p 値と区間は 1e-6 (R の Tukey の分布が粗い)。`joint` の F は R の丸め (小数 3 桁) まで。
- 乱数で組み合わせた約 4,800 例でも R で流した。Scheffé の階数、`joint` と offset、`simple = "each"` の補正の違いはそこで見つけた。
- 照合で見つかった rStats.js の側の誤り 4 つ (`covReduce` の式、`combine` の `tukey`、`by` の確認、`simple: "each"` と 1 変数の `combine`) は、1.51.0 で直した。
- 範囲の外: `emmipData`・`emmPlotData`・`emmprep`・`kenwardRoger`。

## 混合モデル (lme4・lmerTest)

- 対応: `lmer`・`glmer`・`lmerSummary`・`glmerSummary`・`lmerAnova`・`glmerAnova`・`lmerContest`・`lsMeans`・`ranova`・`lmerStep`・`lmerPredict`・`glmerPredict`・`confintLmer`・`confintGlmer`。`lmer` は `lmerTest::lmer` と書く (自由度のため)。Kenward-Roger には pbkrtest が要る。
- **`control`**: lme4 は既定では最適点の手前で止まるので、必ず収束の条件を書く。`lmer` は `bobyqa`・`rhoend = 1e-10`、`glmer` は `rhoend = 1e-9`・
  `tolPwrss = 1e-12`。利用者の `control` のうち `check.*` は書き、最適化の設定 (rStats.js では何も変えない) は書かない。
- **`glmer` の一致**: 多くは 5 桁以上、標準誤差は 3 桁のこともある。変量の傾きがあると、R は条件を足しても尤度の低い局所解に止まることがある
  (`lmer` でもまれに)。出して `notes` で知らせる。2026-12-27 にユーザーが決めた。
- **出さないもの**: プロファイル尤度の区間 (`confintLmer`・`confintGlmer` の既定。R は補間、D1590)、`Gamma` などの `nAGQ > 1` (D0558)、恒等リンクの gaussian の `glmer`、`newoffset`、
  `seFit` と変量項の式 (D1578)・`randomOnly` (D1580)、
  `randomOnly` と `~0` (D1092)、`joint: false` と `rhs` の配列 (D1094)。
- **`notes` で知らせるもの**: 重みつきの Kenward-Roger (D1570)、群が複数のときの `seFit` と、引数の `offset` と `newdata` (D0565)、入れ子でない比較 (D0472)、
  `lsMeans` の因子と offset、`lmerStep` の対比 (初期値以外で R の自由度だけが少しずれる)、`subset` のある当てはめの `randomOnly`・`reForm` (R が止まる)。
- 照合で見つかった rStats.js の側の違い: `subset` と `poly()`・`ns()`・`bs()`・`scale()` で、R は全行から基底を作る。1.51.0 で R に合わせた (experiments/subset-basis)。
- ブートストラップの区間は、同じ `seed` なら R と同じ乱数なので値も合う。
- 照合の許容差: `lmer` は 1e-6、`glmer` は 1e-4 (0 に近い係数は標準誤差を基準)。乱数で組み合わせた約 2,200 例でも R で流した。
- 範囲の外: `bootMer`・`simulate` 系、`kenwardRoger`、`clmm`、`coxme`。

## 照合の試験

1. 例の一覧 (関数、引数、比べる値の取り出し方) を 1 つのファイルに書く。設定ごとに 1 つ以上の例を置く。
2. スクリプトが `rCode` の出力から R のファイルを作り、R 4.6.2 で動かして、コードと値を fixture に保存する。
   流す前に `scripts/r-experiment-check.mjs` を通す。
3. 試験は R なしで動く。今の `rCode` の出力が fixture のコードと 1 文字も違わないことと、rStats.js の値が R の値と合うことを確かめる。
   許容差は値の種類ごとに決め、既存の glm の試験に合わせる。
4. **漏れの検査**: `scripts/option-keys.mjs --table` の設定の一覧と対応表を比べ、「書く」「書かない (理由)」「対応しない (理由)」の
   どれにも入っていない設定があれば失敗させる。
5. `notes` と `unsupported` の差異の番号が `differences/` にあることを確かめる。
6. 文字列のエスケープ、特殊な列名、`NA`・`Inf` は、R に読ませて元の値に戻ることを確かめる。

### 独立レビューで直したもの (2026-12-27)

- 文字列は、`ref` のほかは必ず構文解析してから書く。`reForm` だけが漏れていて、`"~0); …; (1"` がコードになっていた。式を受ける設定を足すときは `formulaOption` (`frame.ts`) を使う。
- 式の中の列名が R の予約語 (`TRUE`・`Inf`・`if` など) なら断る。R は列として読まず、値が黙って変わる。
- `data` の列を `ref` で渡したときも、`data` 全体が `ref` のときと同じ注意を出す。
- 空の配列は断る (`c()` は R では NULL で、「指定なし」になる)。負の位置、長さの違う列、文字と数の混ざった列も断る。
- 群の中の呼び出し (`(1 | factor(n))`) は、`n` が式に単独でもあるときだけ出す。R はモデルフレームの中で探す。
- 直していないもの: rStats.js がエラーにする呼び出しの一部 (`subset` の長さ、範囲外の水準など) に、R で動くコードを返す。中身を見ないと分からないものがあり、誤った値にはならない。

## 入口を足すときに直す所

- `scripts/areas.mjs`、`src/entries/r-code.ts`、`package.json` の exports、`src/api-reference.ts`、README (英日)、`llms.txt`。
- `test/areas.test.ts`: 入口の名前を拾う正規表現が `[A-Za-z]+` で、`r-code` のハイフンに合わない。ここも直す。
- 大きさの表 (`scripts/size-tables.mjs`)、API の日本語訳、`spec/` の一覧、公開後の確認の「入口 19 ファイル」の数。
- 計算のコードは変えない。`/r-code` は計算の関数を読み込まない (小さく保つため)。

## 進める順番

1. `ref`・値の書き方・`glm` と、その照合の試験。**済み** (2026-12-27、R 4.6.2 で 55 件)。
2. 残りの `glm` 系。**済み** (2026-12-27、例は合わせて 95 件)。
3. 入口の登録と文書。**済み** (2026-12-27、gzip で 9.0 KB)。
   - 公開のときにすること: `demo/app.js` の `areaUrls` に `r-code` を足す (公開中のデモは npm の版を読むので、先に足すと 404 になる)。
     `rCode`・`ref` は数を返さないので、デモの例は作らず `test/demo.test.ts` の `NO_VALUE` に入れた。
   - `npm run spec:scaffold` は関係のない契約 69 件も書き換える。`/r-code` の 2 件と目録だけを残し、ほかは戻した。
4. 形を Issue #35 に書いて Studio に見てもらう (書く前にユーザーに確認)。
5. 次の分野へ。範囲はその都度ユーザーに確認。分割表の効果量と区間、メタ分析、推定周辺平均、混合モデルは**実装済み** (2026-12-27)。

## 1.51.1: すべての公開関数へ (2026-12-28、claude-code-work #46)

- 範囲と版はユーザーの決定。**公開関数 947 のすべてが対応表にある**: 871 がコードを返し、70 は `not-in-r`、6 は必ず `different-in-r`
  (`glmConfint`・`trimfill`・`ppr`・`pprPredict`・`bootTTOST`・`powerStratify`)。関数を足して対応表に入れ忘れると `test/rCode.test.ts` が失敗する。
- 宣言で書ける関数は `simple.ts` の `simple({ r, args, options, … })`。書けないものは `write` を書く。いつも断るものは `none(…)`。
- 照合の例は分野ごと: `test/helpers/rcode/<分野>.ts` → `node scripts/r-code-areas.mjs <分野>` → `npm run oracle -- r-code-<分野>` → `test/rCodeAreas.test.ts`。
  R の画像が違う分野は `platform` と `image` で指定する (TrialSize は amd64、forecast は 9.1.0 の画像)。
- 手で書いた例だけでは足りない。**既存の例の設定を無作為に混ぜて R で流す**と、18 の関数で、R が止まる設定、R では効かない設定、注意の抜けが見つかった。
- R の既定の収束の条件が粗い関数は、コードに細かい条件を書く。それでも合わないことがあるもの (`ets`・`arima` など) は `notes`。
- 乱数を使う関数は `notes` の `random`。種は使う側が両方で同じに決める。
- JavaScript の関数、前の結果のオブジェクト、ファイルの中身は書き写せない。`ref` で R の名前を渡してもらう。
- 0 から数える位置は、R の 1 から数える位置に直して書く。結果の側の位置の違いは `notes`。
- 見つかった、差異の一覧にない違いは `experiments/r-code-1511/findings.md`。計算のコードは変えていない。

## 参考

- Studio の試作 (コミット 6fd25672): 対応表 `src/services/r-functions.js`、組み立て `src/services/analysis-code.js`。
  そのまま写さない。試作の `glmConfint` は `Wald` を扱うが、rStats.js にその設定はない。照合の基準も「値の 9 割が 1e-3 以内」で緩い。
- デモの R のコード (`demo/examples.json` の `r`): R と照合済みの書き方の例。

### 独立したレビューで直したもの (2026-12-28)

- **空文字列のラベル**: 文字列のラベルの中では 1 つの群、数の中では欠測 (ライブラリの `naLabels` と同じ)。
- **水準の順**: 書き出した文字列は、水準をコードポイント順に付けて `factor()` にする。`factor()` にできないもの (netmeta、`pivotWider` の `namesSort`、混合モデルのシミュレーション、`ref`) は `level-order` の注記。R の `C.UTF-8` は並び順では `en_US` と同じなので、確かめるときは `LC_ALL=C` を相手にする。
- **`ref` の式**: より大きな式に入れるときは括弧で包む (`text.ts` の `operand`)。
- **選択肢の省略形**: 断る・知らせるの判断の前に、完全な形に直す (`simple.ts` の `inFull`)。
- **式の文字列**: すべて解析してから書く。解析できないものは `formula` で断る。
- **コードがないときは必ず理由を返す。**
