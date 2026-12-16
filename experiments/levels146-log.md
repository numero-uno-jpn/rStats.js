# 1.46.0 段階 (a): `levels` (2 値・多値) — 作業の記録

設計書: briefs/levels/design-a-levels.ja.md (ユーザー承認済み、決定はすべて推奨どおり)。監査: briefs/levels/audit.md・
order-audit.md。作業ブランチ dev/levels-1.46 (手元だけ、worktree .claude/worktrees/levels146、土台 cc2c03438)。
R は公開の関数を呼んで出力を見るだけ (クリーンルーム)。スクリプトと出力は experiments/levels146/。

## 2026-12-16 — エージェント (1.46.0 a)

### 区切り 1: src/internal/levels.ts と modelFrame

- 1.45.1 で levels.ts (levelText・numberLevels) がすでにあったので、新しいファイルは作らず同じファイルに足した:
  `levelKey` (R の as.character の規則: 数は 15 桁、論理値は "TRUE"/"FALSE"、文字はそのまま、欠測は null・undefined・NaN と
  levels を当てるときの ""), `levelList` (並びの検査)、`applyLevels`、`levelsOf`、`checkLevelsKeys`、`binaryLevels`、
  `orderedLevels`、エラーの型 `LevelsError` (RangeError の子、`messageId` と `params`)、公開の型 `LevelValue`・`LevelsOption`。
- modelFrame の値の照合を `levelKey` に替えた (値は今と同じ文字)。与えた並びも `levelKey` で文字にする (前は String: 数の
  0.1+0.2 は "0.30000000000000004"、true は "true" で、値と合わなかった)。並びにない値を欠測にする所に
  `// TODO(1.46.0 b): dataUsage notInLevels`。
- 試験 test/levels146Core.test.ts (10 件)。

### 区切り 2a: 生存時間 (配列と式)

- 配列: survfit・survdiff (`status`・`group`)、coxph・survfitCoxph (`status`)、survreg (`event`、right と left だけ。interval の
  符号は固定なのでエラー)。入口で `checkLevelsKeys` (鍵の綴りの誤りはエラー) → `eventStatusLevels` (levels があれば
  `binaryLevels`、なければ今の Surv() の読み方) → 群は `orderedLevels` の並びで `levelComparator`。
  survfitCoxph は CoxphOptions を継承して `levels` が選択肢に入ったので、同じく `status` を受けた (設計書の表にはない。
  Choice A1: 受ける)。
- 式: formulaExpr の EvalContext に `levels` を足し、columnValue が並びを与えた列を factor (並びにない値と "" は欠測) に
  する。survFrame は Surv の事象の列 (列名そのものの時だけ) を 2 値 [打ち切り, 事象] に (2 つでなければエラー)、strata・
  cluster・frailty・survfit の群もこの ctx で読む。設計 (design) の factor には modelFrame の given levels で渡す。
  coxph・survreg・survfit・coxme の式と survSplit (事象の列だけ) に `levels`。
- probe 01-survival: R の `Surv(time, st == "dead") ~ factor(g, levels = c("c","a","b"))` と一致 (survfit・survdiff・coxph・
  survreg の配列と式、strata の名前と並び)。式で並びにない値 ("lost" 2 行) は R の `factor(st, levels=) == "dead"` と同じく行を
  落とす (n 18、係数・loglik 一致)。空の水準を並べた survfit・survdiff は R も空の群を落とす (rStats.js も同じ)。
- coxme は levels の結果が 0/1 の結果と同一 (R との差 fixef 1.8e-4・loglik -17.094 vs -17.098 は levels と関係なく前から
  ある最適化の差。記録だけ)。
- 生成器: option-keys.mjs --write は問題なし。**外れ**: na-normalize.mjs (書き込み) を流したら、触っていない free1way・
  timeROC・solve・clogit・rmst2・survfitCoxph まで変わった (土台がもともと生成器とずれている)。触っていないファイルは
  元に戻した。型を広げた status (survfit・survdiff・coxph) の `naNumbers(status)` は生成器の規則どおり消えたまま (null は
  eventStatus と levelKey が欠測として読むので挙動は同じ)。以後 na-normalize は流さない。
- coxph の式の鍵の手書きの一覧 (COXPH_FORMULA_KEYS) に levels を足した。
- modelMatrix・glmer・lmer・clm・clmm・multinom・polr・rq・lda・naiveBayes・xtabs・loglin・balTab などの `levels` の型を
  `LevelsOption` に広げた (区切り 4 の先取り。式の経路は modelFrame が数・論理値を文字にする)。直接並びを読む所は
  `givenLevelTexts` (xtabs・balTab・naiveBayes) か String (loglin: 値を String で照合する関数なので意味を保つ)。
- 試験 test/levels146Binary.test.ts (生存時間 7 件)、関係する既存の試験 43 ファイル 1094 件は通過。

### 区切り 2b: 残りの 2 値の関数

- rmst2 (`status`・`arm`)、survivalROC (`status`)、clogit (`y`: 再帰の呼び出しには levels を渡さない)、glm の行列と svyglm
  (`y`、binomial・quasibinomial だけ。共通の `binomialLevels`)、glmnet・cvGlmnet (`y`: binomial は 2 つ、multinomial は
  クラスの並び。欠測の y は今と同じく R のエラー)、geeglm (式: 応答の列、binomial だけ、ちょうど 2 つ。説明変数の factor
  にも効く)、btm、match・weightit・balTab・trimWeights (`tr`・`treat`)、cochranQTest (`y`、選択肢の引数を新しく足した)、
  ssizeCT・powerCT・ssizeEpi・powerEpi・numDEpi (`pilot.status`・`pilot.group`・`pilot.x1`・`pilot.failureFlag`。選択肢の
  型 `SurvivalPilotOptions` を新しく)。
- probe 02-binary: glm (factor(y, levels) の両向き、quasibinomial)、svyglm、glmnet binomial (classnames "yes" "no")、
  multinomial のクラスの並び (mid hi lo)、clogit (`case == "case"`) は R と一致。glmnet の切片は 1.45.1 で記録した定数の
  ずれのまま (中心化して 2e-3 で一致)。
- **R との違い**: geeglm は factor の応答で R が止まる ("NA/NaN/Inf in 'y'")。rStats.js は levels で 0/1 にして glm と同じく
  受ける (R の 0/1 の応答の結果と一致)。差異の DB に r-fails で記録する (区切り 5)。
- **Choice B1 (btm)**: btm の既存の `levels` は選手の並びの配列 (鍵なし)。設計書の表は鍵 `outcome` だが、配列の形を変えずに
  足すため、`levels` を「配列 = 選手 (今まで)」か「オブジェクト `{ players?, outcome? }`」の和の型にした。推奨: このまま。
- **Choice B2 (balTab)**: 既存の `levels` は共変量の名前が鍵。鍵 `tr` を処置に当て、共変量にも `tr` があればエラー
  (あいまい)。推奨: このまま。
- **Choice B3**: ssize などの数の形 (pilot でない) の選択肢にも `levels` の鍵が生成器の都合で通る (位置ごとに鍵をまとめる
  ため)。無視される。推奨: 今は記録だけ。
- rmst2・survivalROC・match・weightit・balTab・trimWeights・btm・cochranQTest・pilot の関数は「0/1 に直したデータ」が照合する
  R の形なので、levels の結果が rStats.js の 0/1 の結果 (fixture で R と照合済み) と同一であることを試験にした。
- 試験 test/levels146Binary.test.ts (16 件)、関係する既存の試験 38 ファイル 314 件は通過。

### 区切り 3: 多値の順序

- 共通: groups.ts に `GroupLevelsOptions` (鍵 `g`) と `groupLevels`、`labelledGroups` に並びの引数。multipleComparisons の
  `levelsLayout(x, g, levels, fn, control)`。PMCMR 型の全関数 (dunnett・kwManyOneDunn・manyOneU・kwManyOneConover・glhtDunnett・
  kwAllPairsDunn/Conover/Nemenyi・dscf・gamesHowell・tukeyTest・dunnTest・scheffeTest・tamhaneT2・williams・shirleyWilliams)、
  pairwiseTTest・pairwiseWilcoxTest・TukeyHSD は選択肢の型を `GroupLevelsOptions` で広げた。選択肢の無かった dscf・
  gamesHowell・tukeyTest・scheffeTest に `options` を足した。
- frdManyOneNemenyiTest・pageTest・free1way は引数名 `groups` を鍵にした (**Choice C2**: 設計書の表は `g` だが、1 節の
  「引数の名前」に従う。推奨: `groups`)。
- 2 群の式の検定 (tTest・wilcoxTest・varTest・ansariTest・moodTest・ksTest): `FormulaGroupLevelsOptions`、鍵は群の列名、
  modelFrame の given levels (並びにない値は欠測、R と同じ)。配列の形に levels はエラー。
- chisqTest・mcnemarTest (`x`・`y`): 並べた水準はすべて残す (R の table と同じく 0 の行。chisq は NaN で R と一致)。
- kappa2 (`ratings`): 評価がラベル (文字) でもよい (levels のときだけ)。並べた水準はすべて数える (**Choice C5**: 使われない
  水準も重みの尺度に入れる。推奨: このまま)。
- cuminc (`group`・`status`): 原因の並び。打ち切りの符号は並べなくてもよい (データに無いとき)。
- naiveBayes (行列の `y`): 配列の規則 (並びにない値はエラー、**Choice C6**: 既存の levels の y は前は黙って無視。e1071 も
  NA として無視。推奨: エラー)。lda 行列 `levels.grouping` (配列の規則)、`groupLevels` は意味を変えずに残し (並びにない群は
  欠測)、両方はエラー (**Choice C7**: 別名だが意味は前のまま。推奨: このまま)。式の lda も応答の levels と groupLevels の
  両方はエラー。
- tableOneSmd (`group`、2 つ)、tapply (`index`、複数の因子は `"index[0]"` など)・split (`f`)・aggregate (`by` の名前、式は
  列名で並びにない値は欠測) に選択肢を足した。並べた水準はすべてセル (R の factor と同じ: tapply は NaN、split は空の群)。
- probe 03-order: PMCMRplus の統計量・名前、tukeyTest・kwAllPairsDunn・gamesHowell・pairwise.t.test・TukeyHSD・
  williamsTest・frdManyOneNemenyi・pageTest、2 群の式 (t・wilcox・var)、chisq (表の並び、空の水準で NaN)、mcnemar、
  naiveBayes・lda (lev・scaling・means)、cuminc (名前・Gray の検定、原因の並び)、tableone の SMD はすべて R と一致。
  dunnett・kwManyOneDunn の p は R が乱数を使う mvtnorm なので 2e-2 (並べ替えたラベルの rStats.js と同一を確かめた)。
- **R との違い (外れ)**: (1) PMCMRplus は先頭の水準 (対照) にデータが無いとそれを落として次の水準を対照にする。rStats.js
  はエラー (**Choice C4**: 黙って対照が替わるのを避ける。推奨: エラー)。(2) irr の kappa2 は factor の水準の並びを無視して
  文字の順に並べる (probe 03 で levels を与えても同じ値)。rStats.js は levels の並びで重みを付ける。probe 04 で R に並びの
  順の数 (c=1, a=2, b=3) を与えた値 0.558011049723757 と一致。差異の DB へ。
- 試験 test/levels146Order.test.ts (12 件)、関係する既存の試験 59 ファイル 402 件は通過。

### 区切り 4: 既存の levels の型を広げる

- 区切り 2a で先に広げた modelMatrix・glm・glmer・lmer・multinom・polr・clm・clmm・rq・lda (式)・naiveBayes・xtabs・loglin・
  balTab・btm に加え、jonckheereTest の `levels` (配列) を `LevelValue[]` に (照合は levelKey: 真偽値は "TRUE"/"FALSE")。
  multiclassRoc・roc は前から真偽値を含む型。
- 意味は変えない: 式は modelFrame が数・論理値を R の as.character の文字にする。loglm は値を String で照合する関数なので、
  与えた並びも String (真偽値 true は "true") にして前と同じ照合を保った (**Choice D1**: loglm と xtabs で照合の規則が違う
  のはそのまま。推奨: このまま、記録だけ)。
- 試験 test/levels146Widen.test.ts (4 件): lm・glm・modelMatrix・multinom・polr・clm・glmer・clmm・lda (式)・xtabs・loglm・
  jonckheereTest・multiclassRoc・balTab・btm で、数・論理値の並びが文字の並びと同一の結果。

### 区切り 5: 選択肢の型と鍵・null と NaN・TSDoc・日本語の API・差異の DB・手引き

- option-keys.mjs --write (区切りごとに流した)。null・NaN: `levels` の型は null を含まないので、checkOptions が
  `levels: null`・`levels: NaN` を R の NA としてエラーにする (生成の仕組みのまま、briefs/debug の json の追加は不要)。
  中の `levels.status: null` や配列でない値は `LevelsError` ("levels.notArray")、並びの中の null・NaN・"" は
  "levels.missingLevel"。
- TSDoc (英語): 選択肢ごとの `levels` の説明、`@param status` などに「`levels.status` を与えれば任意の 2 つの値」、選択肢を
  足した関数に `@param options`。`LevelsErrorId` に @category がなく api-ja の other.json ができたので足した。
- 日本語の API: 未訳 48・stale 27 を訳した (tokens・改行の数を検査するスクリプトで確かめて書き込み)。api-ja-extract で
  未訳 0・stale 0。
- 差異の DB: D1488 (levels のときの "" は欠測、design-choice)、D1489 (配列の形で並びにない値はエラー、design-choice)、
  D1490 (geeglm の factor の応答で R が止まる、r-fails)、D1491 (対照群にデータがないと PMCMRplus は次の水準を対照に
  する、rStats.js はエラー、design-choice)、D1492 (irr の kappa2 は水準の並びを無視、rStats.js は並びで重み、
  design-choice)。render・check は ok (1492 項目)。
- 手引き 16 章 (英日、docs/guide/16-levels.md、試験 test/guide16.test.ts): 生存時間のイベントのラベル、多対一の対照群、
  規則の表、前からある選択肢 (roc の levels・multiclassRoc・jonckheereTest・lda の groupLevels・btm・mediate の
  treatValue/controlValue・crr の failcode/cencode・cuminc の cencode・timeROC の cause・btm の refcat・netmeta の
  referenceGroup・contrast の ref) との対応表。README (英日) に 16 章。
- **外れ**: spec:validate の ajv の部分と check-exports.mjs は、本体の node_modules に ajv と @typescript/typescript6 が
  無く流せなかった (worktree の node_modules は本体への symlink。本体に install はしていない)。validate.mjs・
  test-bootstrap.mjs・validate-expressions.mjs は通過。

### 区切り 6: 網羅の配列 (fuzz1351) — 見送り

- levels の組を網羅の配列に足すには、factors ファイルの `levels` の因子 (今は "default"/"given" だけで値の形がない)、
  新しい R の実験 (factor(x, levels) の作り手) と試験の呼び出しを書き、分野ごとの fixture を作り直す必要がある
  (tests 分野・regression 分野は分野全体の作り直しで 1 時間を超える。HANDOFF: regression で約 1.5 時間)。指示どおり
  見送った。fuzz-coverage.mjs --write-todo で新しい `levels` の選択肢を todo.json に載せた (未網羅として記録)。
- **外れ**: fuzz-coverage.mjs --write-factors は factors ファイルの人の書いた `$comment` を機械の文に戻し、io.json などの
  関数の並びも変えた (土台が機械の出力とずれている)。すべて元に戻し、検査が指摘した 2 件 (lda の groups
  [groupLevels, levels]、split の groups [drop, levels]) だけ手で直した。

### 区切り 7: 全体の試験 (Node 24) で見つかったこと

- 1 回目: 9 ファイルが落ちた。原因は `LevelsError` (クラス) を値として entries から export したこと。試験の仕組み
  (docComments の collectFunctions、demo の例、comparisons の台帳、rNames など) は「値の export はすべて関数」を前提に
  している。**Choice E1**: `LevelsError` は export しない (メッセージの ID の型 `LevelsErrorId` と `LevelValue`・
  `LevelsOption` だけ型として export)。エラーは RangeError で `name === "LevelsError"` と `messageId`・`params` で見分ける
  (TSDoc に書いた)。推奨: このまま (値の export にするなら試験の一覧と demo を合わせて足す)。
- fuzzCoverage: 上の todo の更新と factors の 2 件で通過。
- 2 回目の Node 24 の全体: 13125 通過、1 件 (differences.test: D1489 の本文の `LevelsError` を関数名として拾い、export
  にないと指摘) → 本文と functions から外して render、再実行で通過。手引き 16 章の表も「名前が LevelsError の
  RangeError」に。
- Node 22 の全体: 13122 通過、失敗は既知の test/precleanroomBits.test.ts の 4 件だけ。
- typecheck・option-keys (--dry-run で 0 changed)・api-ja-extract (未訳 0・stale 0)・differences check (1492 項目)・
  rstats-cs の validate.mjs・test-bootstrap.mjs・validate-expressions.mjs は通過。ajv と @typescript/typescript6 が本体の
  node_modules に無く、spec:validate の残り・check-exports.mjs・scaffold.mjs は流せなかった。
- Linux x86_64 (Node 24、sh scripts/linux-test.sh): levels146Core・Binary・Order・Widen・guide16・levels1451・levelsOrder1451・
  mcompPMCMR・grouping・chisq の 10 ファイル 75 件すべて通過。

### Choices のまとめ (推奨で進めた。ユーザーの確認待ち)

- C1 多値の並びは 1 つ以上 (設計書の「2 以上」ではなく、群の数の検査は関数に任せる。tapply などの 1 群のため)。
- C3 並べた空の水準: 群の検定・生存曲線・cuminc は落とす (R と同じ)、chisq・mcnemar・kappa2・tapply・split は残す
  (R の table・factor と同じ)。
- 並びの中の null・NaN・"" と、式の `levels` に "" を並べるのはエラー。値の種類の混在 (数と文字など)・すべて欠測は
  配列の形でエラー。cuminc の打ち切りの符号は並べなくてよい。
- A1 survfitCoxph も `levels.status`。B1 btm は配列 (選手) か `{ players, outcome }`。B2 balTab の鍵 `tr` は処置 (同名の
  共変量はエラー)。B3 ssize などの数の形にも鍵が通る (無視)。C2 frdManyOneNemenyiTest・pageTest・free1way の鍵は
  `groups`。C4 対照群にデータがないとエラー (D1491)。C5 kappa2 は並べた水準をすべて重みの尺度に (D1492)。C6 naiveBayes
  の行列の `y` は配列の規則でエラー。C7 lda の groupLevels は意味を保つ (並びにない群は欠測)、両方はエラー。D1 loglm は
  String で照合のまま。E1 LevelsError は export しない。
- 未対応: 式の naAction "fail" と並びにない値 (testNaFail・failBeforeFit は levels を見ないので、欠測にして落とす。
  R の na.fail はエラー) は段階 (b) の dataUsage と一緒に。

## 2026-12-16 (セッション 85) — 新旧の呼び出しの一致と、網羅の配列の扱い (メインのセッション)

- **ユーザーの決定**: 網羅の配列 (区切り 6) は要らない。levels は入力を付け替えるだけで、その後の計算は照合済み。
  「新しい呼び出し方 (ラベルと levels) と古い呼び出し方 (手で付け替えたデータ) が一致すること」を R なしで見る。
  あわせて、エージェントが todo.json に載せた levels の 60 件は exempt.json に理由つきで移す (やらない宿題に見えるため)。
  ユーザーの指摘: 計画のうち規模の大きなものは、実行の前に必要性を確かめる。
- test/levels146Same.test.ts (96 件): 結果を丸ごと比べる (選んだ欄だけでなく)。2 値は 0/1、多値は並びどおりに並ぶ
  ラベル (`Q0Q` < `Q1Q` …) に付け替えて呼び、結果のラベルを書き戻して比べる。既存の levels の型の拡張は、数・論理値と
  文字の levels。fit が入力をそのまま持つ欄 (formulaInfo.data・formulaParts・model.data・fitOptions.levels・
  clmState.options.levels) は比べずに、その fit を読む関数 (survfit・coxZph・survregPredict・predict・drop1・step・anova・
  multinomPredict・clmPredict) の結果で確かめた。最後の試験が src の生成された鍵の一覧から levels を持つ関数 (87) を
  数え、ここに例がなく EXEMPT (asFactor・addmargins・ftable・marginTable・propTable: 別の意味、roc・rocTest: 設計で不変)
  にもない関数があれば落ちる。
- **見つけた誤り**: frdAllPairsConoverTest が levels を受け付けて黙って無視していた (区切り 3 の配線漏れ、エージェントの
  試験に入っていなかった)。長い形で frdManyOneNemenyiTest と同じく鍵 `groups` で並べるように直した (行列の形で levels は
  エラー)。TSDoc と日本語の訳 1 件。
- **範囲の外で見つけたこと (1.45.1 の main にもある)**: 数の列を levels で因子にした lm・glm の fit に emmeans(fit, "dose")
  を呼ぶと "factor dose has new level 5.33333333333333" で止まる (参照グリッドが列を数として平均を取る)。文字の列なら
  動く。levels の値の型 (文字・数) によらない。ユーザーに直すかを聞く。試験からは外した。
- todo.json の levels 60 件を exempt.json へ (理由: 付け替えは experiments/levels146 と levels146Binary・Order で R と、
  結果の一致は levels146Same で)。fuzz-coverage --write-todo で同じ todo.json になることを確かめ、coverage.json を更新
  (未照合の鍵 296 → 236)。試験: levels146 の 5 本・fuzzCoverage・conover の関係する 6 本・checkOptions、typecheck 通過。
- **ユーザーの決定 (2026-12-16、1 件ずつ)**: emmeans の誤りは 1.46.0 で直す。本体で npm ci (ajv・@typescript/typescript6 が
  入っていなかった)。Choices C1〜C7・B1・B2・A1・E1 はすべて推奨どおり。
- **emmeans の誤り (EM1) を直した**: 参照グリッド (src/models/emmGrid.ts) が数の列を、式の factor() のときだけ因子として扱い、
  levels で因子になった列 (fit の xlevels にある) は共変量として平均にまとめていた。xlevels にある列も因子にし、水準は fit の
  levels の順 (データにある値だけ) に。R: experiments/levels146/05-emmeans-levels (列を factor(wd, levels = c(10, 1, 5)) に
  した lm・glm の emmeans)。test/emmeansLevels146.test.ts で lm 1e-12・glm 1e-9 一致。levels146Same にも emmeans を戻した。
  1.23.0 (emmeans) からの誤りなので reliability/bugs.json に EM1。
- 本体で npm ci (ユーザーの許可)。esbuild の postinstall は allowScripts で走らないが動く。spec:validate を流すと、
  levels の選択肢と型の変更に仕様の契約が追いついておらず 176 件の食い違い (CI でも流れる)。6 節 (仕様と UI) の作業で直す。
- **ユーザーの決定 (6 節の範囲)**: ① 仕様の契約を levels に追いつかせる (CI の spec:validate) と ② 共通の型 level-list は今。
  ③ rstats-ui の部品 (level-pair-picker・level-order-picker・8 言語の入力エラー) は段階 (c) の「役割と尺度」の後に
  (式の列の候補の取り方が決まってから 1 回で作る。rstats-ui 0.2.0 はどのみち 1.46.0 と一緒)。

## 2026-12-16 — 仕様の追随と level-list (エージェント)

土台 22841f8fa (dev/levels-1.46)。範囲はユーザーの決定どおり ① 契約の追随と ② 共通の型 level-list だけ (③ rstats-ui の部品は
段階 (c) の後)。

### ① 契約の追随 (scaffold と手書きの 5 関数)

- 前: `npm run spec:validate` は check-exports で 176 件 (79 関数) の食い違い。
- 比較の土台: 1.45.1 の記録 13732bbd4 を git archive で /tmp に出し、同じ手順 (spec:ui-metadata → scaffold.mjs --check) を
  流した。既存の差は 1 ファイルだけ: loglm の levels の説明 (1.45.1 の OR6 で TSDoc を「数の列は数の順」に直した後に scaffold
  していない)。tTest の paired の drift 警告 1 件も既存 (ファイルは変わらない)。
- `npm run spec:scaffold`: 89 ファイルを更新、drift の警告 40 件 (エラー 0)。
  - 39 件は「署名が変わった、機械でない欄を見よ」と、手書きの 5 関数 (tTest・wilcoxTest・ksTest・chisqTest・glm) に levels が
    「手書きの一覧にないので足さない」。選択肢が消えたものはない (--accept-drift は使っていない)。
  - 新しい保留の欄: levels の欄の conditional と constraints が 76 欄ずつ、説明のない新しい options 引数 3 (aggregate の
    2 overload と tapply、TSDoc に @param options がない)。
  - 89 ファイルのうち 79 は食い違いの出た関数、残る 10 (emmeans・anova・predict・step など) は検証の参照 (新しい試験
    levels146Same・emmeansLevels146・guide16 など) が増えただけか、下の間接の変化。loglm の既存の差もこの書き直しに入った。
  - **間接の変化 (Choice S1)**: 型の学習 (手書きの契約の引数の型を tsType ごとに、全員一致のものだけ) で、glm の y の tsType が
    変わったため `MatrixInput | Sample` が glm の x だけの全員一致になり、6 引数 (lm・svyglm・glmNb の x、mahalanobis の x、
    princompPredict・predictionBandData) の型が numeric-vector-or-rows (preset) から numeric-matrix-or-vector に。どちらも
    variants は numeric-vector と matrix で、check-exports は通る。推奨: このまま (scaffold を変えない)。
- 手書きの 5 関数 (scaffold は足さない): 選択肢 levels と共通の型の欄を手で足した。
  - 新しい共通の型 5: `level-value` (semantic: string・number・boolean)、`level-list` (その vector)、`level-list-map`
    (map → level-list)、`level-input-vector` (levels が符号化する入力、null は欠測)、`numeric-vector-matrix-or-level-input`
    (glm の行列の形の y)。
  - t-test-options・wilcox-test-options・ks-test-options・chisq-test-options・glm-options に levels (level-list-map)、
    glm-formula-options の levels を factor-level-map から level-list-map に (factor-level-map は使われなくなったが、仕様は
    加えるだけの方針なので残した)。
  - tTest・wilcoxTest・ksTest は式の形の鍵 (群の列)、配列の形は appliesTo "formula overload only"。chisqTest は factors の形、
    counts は appliesTo "factors overload only"。glm は行列の形に levels.y (binomial)、式の形の説明を値の型の拡張に合わせた。
  - 入力欄 (interface.controls) を手書きで英日: 「Group order / 群の順序」「Row and column order / 行と列の順序」。glm の
    levels の欄は visibleWhen (formula だけ) を外した。
- **機械でない欄の見直し (Choice S2)**: 署名の変わった引数の、確かめ済み (verified) の値の制約のうち、0/1 に限るもの
  (balTab・match・weightit の tr、rmst2 の arm: `value == 0 or value == 1`・`isInteger(value)` など) は levels で任意の 2 値を
  受けるので、すべての呼び出しには成り立たない。制約の式は levels を参照できない (識別子は value・family・link だけ) ので、
  空にして手書き (由来の記録なし) にした。ui-metadata はこの制約から min/max/integer を作り、levels つきの文字の tr を入力欄で
  弾いていたはず。推奨: 空にする (今の作業)。他の欄 (説明・エラーの条件・details) は levels なしの呼び出しについて正しいので
  そのまま。
- 後: spec:validate 通過、scaffold.mjs --check は差なし (tTest の paired の既存の警告 1 件だけ)、spec:ui-metadata の schema
  通過 (契約と対応しない overload は scaffold 前の 8 → 0)。

### ① llm-fill (claude-haiku-5.5、上限 $0.5)

- llm-fill.mjs の 2 つの追加 (仕様の中身ではなく道具):
  - LLM が書いた interface.controls の一覧に、その後に足された選択肢の入力欄がないとき、その欄だけ表示名を頼み、次の order で
    末尾に足す (missingControls)。今までは一覧全体が保留のときしか表示名を頼めず、保留に戻すと全欄の表示名が書き直される。
    手書きの一覧 (由来 llm でない) は足さない。
  - `--controls a,b`: 指定した欄だけを頼み、書く (保留の applies・constraint と、足りない表示名)。details・errors と保留の一覧は
    頼まない。levels の関数の多くに levels と関係のない保留 (結果の fields、errors.warnings、確かめで否定され保留に戻った制約
    など) があり、それを LLM に埋め直させないため (否定された主張が戻る)。
- 対象: options.levels の欄が保留か表示名がない 57 関数 (`--controls options.levels`)。57 関数すべて ok、費用 US$0.0495
  (57 呼び出し、ledger spec/rstats-cs/generated/llm-fill/ledger-levels146.jsonl、git の外)、90 秒。範囲の外の答え (6 関数で
  ほかの欄の表示名など) は捨てた。
- 結果: 表示名 57 (「Group order / 群の順序」が 20 関数、ほか「Treatment value order / 処置値の順序」など)、出す条件 (applies)
  57 欄: ほとんど always、式の形だけの検定は `formula != null` (ansariTest・moodTest)、長い形は `groups != null`
  (frd*・pageTest)、pilot の形は `pilot != null`、glm 系は `family == "binomial" or family == "multinomial"` など。
- 手で直した (外れ):
  - 値の制約 3 件は levels の値 (record) を鍵や長さと取り違えていた: kappa2 `value == "ratings"`、mcnemarTest
    `value == "x" or value == "y"`、survreg `value >= 2 and value <= 2` → 空 (手書き)。鍵と数は ② の level-list で書く。
  - varTest の applies `overload == "formula"` は overload の ID (sig-01・sig-02) と比べられない語 (ui-metadata は真と扱う) →
    ansariTest・moodTest と同じ `formula != null` (手書き)。
  - データか選択肢を受ける引数 (mcnemarTest の y、TukeyHSD の g) の下の同じ levels は llm-fill が展開しない (A3 の修正) ので、
    options.levels の値を写した (由来 llm のまま)。
- 残る保留 (この作業では埋めない): 説明のない options 引数 3 (aggregate の 2 overload・tapply; TSDoc に @param options がない。
  src の変更になるので範囲の外)。
- 後: spec:validate 通過、scaffold --check 差なし、ui-metadata の levels の欄は表示名が契約から (labelSource explicit)、
  widget は record-input のまま。

### ② 共通の型 level-list

- common-types.schema に `parameters` (型を使う側が書く引数: id・required・description・acceptedValues)。`level-list` が
  `count` (必須: 整数 = ちょうど、`{ "min": n }` = 以上)・`meaning` (必須: binary / ordered / reference-first)・
  `valuesFrom` (任意: 同じ overload の入力の path) を宣言。`level-list-or-map` (btm の、鍵なしの並びか map) を追加。
- function.schema: 選択肢 (と引数) に `typeParameters` (鍵なしの並び) と `keys` (map の鍵ごと: `key` か `keysFrom` のどちらか
  一方、`appliesTo`、`type`、`typeParameters`、`description`)。
  - `keysFrom` は鍵を入力から取る場合: 式の data の列 (`data`)、record の引数の名前 (aggregate の `by`、balTab の
    `covariates`、naiveBayes の `x`)、因子の並びの位置 (split の `f[0]`…、tapply の `index[0]`…)。値はその鍵の指す入力から
    なので valuesFrom は書かない。式の列の役割 (段階 (c)) までは `appliesTo` に文で役割 (「Surv() のイベントの列」など)。
- validate.mjs: parameters の宣言の形、typeParameters の名前と値 (meaning は共通の型の acceptedValues)、必須の parameters、
  binary は count 2、valuesFrom・keysFrom が overload の入力 (引数 → 選択肢か record の欄。構造を契約が書いていない引数の下は
  そのまま認める: pilot.status)、level-list の map は keys が必須 (空なら「この overload ではどの鍵もない」)、鍵の重複
  (key と appliesTo の組)。test-bootstrap に 5 つ (meaning の値・binary の数・valuesFrom・keys なし・parameters のない
  level-list)、test-ajv に 3 つ (key と keysFrom の両方・どちらもなし・count 0)。
- README に「Level lists」の節と検証の項目。
- 手書きの 5 関数の keys: tTest・wilcoxTest・ksTest は式の群の列 (count 2、reference-first: 1 番目が x)、配列の形は
  keys [] 。chisqTest の factors は x・y (ordered)、counts は []。glm の式は 2 項の応答 (reference-first: 1 番目が失敗) と
  右辺の因子 (reference-first)、行列は y (binary、appliesTo 2 項の族)。
- spec:validate 通過、scaffold --check 差なし (keys・typeParameters は手書きの欄として残る)。

### ② 各関数の levels の欄

- scaffold の 75 関数・99 欄 (データか選択肢を受ける引数の下の mcnemarTest の y・TukeyHSD の g を含む): 型を手書きにして
  (由来 typescript を外す) level-list-map (jonckheereTest・multiclassRoc は鍵なしの level-list、btm は level-list-or-map) に、
  keys / typeParameters を設計書 3 節の表と各 TSDoc から。手書きの 5 関数と合わせて 80 関数・116 欄のうち、型を付けたのは
  roc・rocTest・asFactor・countsToBinomial を除く全部 (下の Choice L3)。
- 鍵の書き方の例: 配列の 2 値 (status・tr・y・arm・pilot.status など) は `key`・count 2・binary・valuesFrom (survfit の group は
  options.group、trimWeights の treat は options.treat)。群の検定の g は reference-first (多対一は「1 番目が対照」、
  全対は「ペアの向き」の説明)、Williams・Shirley-Williams は ordered (1 番目が対照、残りは用量の順)、pageTest の groups・
  jonckheereTest は ordered。式の関数は keysFrom data と役割の文: Surv() のイベントの列 (2、binary)、右辺の因子・strata() の
  列 (reference-first)、順序のある応答 (clm・clmm・polr の応答: ordered)、2 項の応答 (glm・glmer: reference-first、1 番目が
  失敗; geeglm は 2 つちょうどで binary)。levels を受けない形 (ansari・mood・var・t・wilcox・ks の配列の形、frd* と pageTest の
  行列の形、pageTest の式の形、glmNb の行列の形、chisqTest の counts) は keys []。
- 後: spec:validate 通過 (check-exports の shape も通る: 静的に確かめられない shape は 84 のまま)、scaffold --check 差なし、
  ui-metadata の 5711 欄の内容は変わらない (widget はそのまま。contractArguments に keys が写る)。

### 試験・範囲の外・Choices (推奨で進めた。ユーザーの確認待ち)

- 試験: spec:validate 通過 (前 176 件の食い違い → 0)、scaffold --check 差なし (既存の tTest の paired の警告だけ。1.45.1 の
  既存の差 loglm は ① の書き直しに入った)、typecheck 通過。src・test・docs は変えていない (`git diff 22841f8fa -- src test docs`
  は空) ので、vitest と日本語の API の訳は流していない。仕様を読む vitest の試験はない (CI は spec:validate だけ)。
- 範囲の外で気づいたこと (直していない):
  - glmNb の行列の形: 選択肢の型 GlmNbOptions が GlmOptions の levels と TSDoc (「2 項の応答の値…」) をそのまま継ぐ。
    `glmNb(x, y, { levels: { y: [0, 1] } })` は "glm: levels.y applies to the binomial and quasibinomial families only"、
    鍵が違えば "glm: unknown key 'x' in levels" と、glm の名前で投げる (esbuild で束ねて確かめた)。契約は keys []。
  - aggregate (2 overload)・tapply の新しい options 引数に TSDoc の @param がなく、説明が保留のまま。
  - 外れ: glmNb を確かめるのに `npx vite-node` を試し、npx が vite-node を npm のキャッシュに入れた (repo は変わらない)。
    src/index.ts からは glmNb が export されておらず失敗、esbuild で束ねて流した。
- Choices:
  - S1 学習の型の間接の変化 (6 引数が numeric-matrix-or-vector に): このまま。
  - S2 0/1 に限る確かめ済みの制約 (tr・arm) を空に: 空にする。
  - F1 llm-fill の追加 (足りない表示名だけを末尾に、`--controls`): 残す。
  - F2 LLM の外れ 3 件の制約を空に、varTest の applies を `formula != null` に、y・g の下の同じ levels に写す: そうする。
  - L1 出力の並びだけを決める鍵 (tapply・split・aggregate・survfit の group・chisq の x/y・クラスの並びなど) の meaning は
    ordered (基準がない。設計書 6 節の 3 値のうち reference-first は「1 番目が基準」なので合わない)。
  - L2 williamsTest・shirleyWilliamsTest の g は ordered (1 番目が対照で、残りの用量の順も意味を持つ)。説明に「1 番目が対照」。
  - L3 roc・rocTest の levels (鍵なしの [control, case]、設計書で「変えないもの」) は型を付けていない。level-list (count 2・
    binary・valuesFrom response) にできる (check-exports も通るはず)。③ の部品と一緒に決めるのを推奨。multiclassRoc は設計書
    の既存の一覧にあるので level-list ({min: 2}・ordered・response)。asFactor・countsToBinomial の levels は別の意味で対象外。
  - L4 式の列の鍵は `keysFrom: "data"` と役割の文 (`appliesTo`)、valuesFrom なし (段階 (c) で役割の語彙と valuesFrom)。
  - L5 その overload で levels を受けない形は `keys: []` (空 = どの鍵もない)。
  - L6 valuesFrom / keysFrom の path は「引数 ID、続けて選択肢か record の欄の ID をドットで」(options.group・pilot.status)。
    契約が構造を書いていない引数の下 (pilot の CTPilot は typescript-type) は検査せず認める。
  - L7 使われなくなった factor-level-map は残す (仕様は加えるだけの方針)。
  - L8 glm・glmer の式の 2 項の応答は reference-first・{min: 1} (3 水準以上でも 1 番目が失敗、残りが成功)、geeglm の 2 項の
    応答は TSDoc どおり 2 つちょうどで binary。tableOneSmd の group は count 2・ordered (SMD は向きによらない)。

## 2026-12-16 (セッション 85) — 仕様の Choices とその後 (メインのセッション)

- **ユーザーの決定 (1 件ずつ)**: S1・S2・L1・L2・L4・L5 は推奨どおり。L3 (roc・rocTest の型) は ③ と一緒に決める。
  **L7 は推奨と違い「消す」**: 使われなくなった共通の型 factor-level-map を common-types.json から削除 (この repo と
  rstats-ui に参照がないことを確かめた)。範囲の外の 2 件は今直す。
- glmNb の行列の形に levels を渡すと glm の名前で "binomial and quasibinomial families only" が出ていた → glmNb の名前で
  「levels は式の形だけ (行列の形の応答は数)」のエラーに (levels146Binary に試験)。
- tapply と aggregate の TSDoc に @param options (英日の訳 3 件)。spec:scaffold を流し直して契約の保留が外れた。
- spec:validate・scaffold --check (差 0、既存の tTest の paired の drift 警告だけ)・typecheck、関係する 16 ファイル
  (1021 件) 通過。glmNb は入口の検査を足しただけなので全体の試験は省いた。

## 2026-12-16 (セッション 85) — 段階 (a) の独立レビュー (Sonnet のエージェント、ユーザーの決定)

- 対象: origin/main からの src の差分 (experiments/levels146-review.diff、約 66 ファイル)、報告 experiments/levels146-review.md。
  確認 5 件、ほかは手で付け替えたデータの呼び出しと一致。
- L1 (medium): jonckheereTest に論理値の群と levels を与えると、データ側は levelText ("true")、並び側は levelKey ("TRUE") で
  照合して止まった → levels があるときはデータ側も levelKey で。
- L2 (medium): chisqTest の度数 (表・p の形) と mcnemarTest の表の形が levels を受け付けて無視 → エラー
  (「levels は 2 つの因子の形だけ」)。
- L3 (medium、ユーザーの決定は「データにない列名はエラー」→ 全体の試験で 23 件が落ちて決め直し、**警告**に。下の追記): 式の形で levels の鍵を打ち間違えても黙って既定の並び (1.45.1 以前の
  lm・glm も同じ) → src/internal/levels.ts の checkDataLevelsKeys: 鍵がデータの列でも式の変数 (factor(dose) など) でもなければ
  LevelsError (levels.unknownKey)。データにあって式で使わない列は許す (step・drop1 が同じ選択肢で項を減らして当てはめ直す)。
  予測の新しいデータ (応答の列がない) では調べない (design() の formulaState がある呼び出し)。入れた所: design()
  (式の当てはめのほとんど・生存時間・混合)、survSplit、2 標本の式の検定 (twoSampleData)、aggregate の式、xtabs、loglm の
  データフレーム。levels146Same に 28 関数の試験と、使わない列・予測の新しいデータの試験。
- L4 (low): btm で文字にすると同じ選手 (1 と "1") の重複が通った → R の factor と同じく重複はエラー。
- L5 (low): 重複の検査が O(k²) (3 万水準の tapply で 1.5 秒) → Set で O(k) (levels.ts・formulaExpr.ts・modelFrame.ts・
  jonckheereTest の 4 か所)。
- **L3 の決め直し (ユーザーの決定 2026-12-16)**: エラーにすると全体の試験で 2 ファイル・23 件が落ちた (mixed1443 は 1 つの
  levels { f, h, k, o } を列のないデータにも使い回す、clmm の網羅の配列はデータにない列 A の水準を渡し R は値を返す)。1 つの
  辞書を使い回すのは利用者もする形なので、ユーザーの決定で**警告**に: levelsKeyWarnings (src/internal/levels.ts) の文
  "levels has the key 'zz', which is not a column of the data (nor a variable of the formula): it is not used"。R の警告では
  ない (R に levels の選択肢はない)。design() の warnings (式の当てはめ・生存時間・混合) と geeglm・lda (design の警告を
  持たないので個別に)、2 標本の式の検定 6 本 (withLevelsKeyWarnings: 結果の warnings に足し、ハンドラーにも)、loglm の
  データフレーム。survSplit・aggregate・xtabs は結果に warnings がないので警告のハンドラーだけ。予測の新しいデータでは出さない。
  levels146Same の 25 関数 + ハンドラーの 3 関数 + 結果が鍵なしと同じこと + 使わない列・予測では出ないことの試験。

# 1.46.0 段階 (b): `dataUsage`

設計書: briefs/levels/design-b-datausage.ja.md (7 節の 3 点はユーザーが推奨どおりに決定)。監査: briefs/levels/datausage-audit.md。

## 2026-12-16 (セッション 86) — 重い項目の必要性 (ユーザーの決定、すべて推奨どおり)

- 網羅の確認 (設計書 6 節): 新しい fuzz1351 の配列は作らない。既存の契約の監査 (scripts/contract-run.mjs、R なし、全体で約
  25 分) の「NA の行」の書き換えに dataUsage の検査 (nInput = nUsed + 除いた数 (重み 0 を除く)・行の番号) を足して全関数で流す。
- R との照合: 数え方が R で決まる所だけ、代表 10 関数ほどの小さな probe (重み 0 の lm・glm の nobs、対の検定、Friedman の
  ブロック、メタ分析の研究、生存時間の counting process の対象者など)。数えるだけの所は R なしの試験で足りる。
- 既存の試験: 欄を足した後に全体の試験を流し、落ちたファイルだけを機械で書き換える (113 ファイルを先に一括では直さない)。
- 実装は独立エージェント 1 体 (この worktree で、区切りごとにコミット)。

## 2026-12-16 (セッション 86、実装のエージェント) — 区切り 0: R の probe (06-datausage/01-counts)

開始時の HEAD 4b300def4 を確認。probe は `experiments/levels146/06-datausage/01-counts.R` (検査器を通過)、出力は同 `.txt`。
1 回目は Friedman の NA のブロック名で `$` がエラーになり途中で止まった (外れ、スクリプトを直して 2 回目で全部出た)。

- lm・glm (重み 0 が 2 行、NA が 3 行、10 行): `nobs` = 5、`naprint` は「3 observations deleted」(NA だけ)、残差は 7 個
  (重み 0 の行を含む)。→ `nUsed` = nInput − NA の行 − 重み 0 の行 = R の nobs。重み 0 は naAction の omitted に入らない。
- nls (重み 0 が 1 行): `nobs` = 7 (8 − 1)、残差は 8 個。nls も重み 0 を nobs から外す (D1447 の残差の扱いとは別)。
- 対の t (7 対、欠けた対 3): df = 3 → 使った対 4。2 標本 (var.equal) df = 9 → x 6 + y 5 (NA は標本ごとに除く)。
- cor.test: df = 2 → 完全な対 4。
- Friedman: 行列の NA のブロックを除く (完全な行と同じ統計量)。長い形でブロック名・群名の NA は R ではエラー
  ("NAs are not allowed in 'groups' or 'blocks'") → missingLabel ではなくエラーのまま (rStats.js の今の挙動を確かめる)。
- Quade: R は NA のブロックを除くのに b に数える (既知の差異 D0280、報告 R032)。rStats.js は完全な行と同じ 0.1667 で正しい
  → dataUsage は incompleteBlock で 1 ブロックを除く。
- 式の検定 (kruskal): complete.cases と同じ。**並びにない値 + na.fail**: t.test の式・lm・kruskal.test の式のすべてで
  "missing values in object" のエラー (R では factor() が NA にするため)。→ 持ち越しの TODO を直す根拠。
- chisq.test(x, y): 合計 7 = 完全な行 (10 − 3)。
- rma: k = 4 / k.all = 6 (yi の NA・vi の NA)、mods の NA を足すと k = 3。警告 "2 studies with NAs omitted from model fitting."
- coxph の counting process (9 行・6 人、x の NA 2 行): `n` = 7 (行)、`n.id` = 5 (対象者: 唯一の行が除かれた 1 人が消える)、
  `nobs` = 2 (イベント数、R の慣習)。survfit (NA なし): n = 9、n.id = 6。→ unit row、parts.subject に対象者の数。
- lmer: nobs 9 (12 − 3)、ngrps 4 (応答がすべて NA の群 z が消える)。
- Wilcoxon の符号順位の差 0 は R が順位から外す (V = 17.5)。dataUsage では除外に数えない (Choice U で扱う)。

## 2026-12-16 (セッション 86、実装のエージェント) — 区切り 1〜4: 型・仕組み・modelFrame・検定の補助・単位と派生の結果

### 区切り 1: 型と仕組み (src/internal/dataUsage.ts、新規)
- 公開の型 `DataUsage`・`DataDrop`・`DataUsageUnit`・`DataDropReason`・`DataUsageResult` (TSDoc 英語、@category Hypothesis
  tests)。`HTest` と `NaActionResult` が `DataUsageResult` を継ぐ (結果の型に `dataUsage?` が出る)。他の結果の型への追加は
  未 (下の「次に渡すこと」)。
- その場の受け皿 `Usage` (行ごとに最初の理由と変数の並び、`parts`、`Usage.ofSamples` = 別々に与えた標本 x・y・リストの和)。
  `build()` は除いた行を昇順に、(理由, 変数の並び) ごとにまとめる。`nUsed = nInput − 除いた行の数` (重み 0 も数える)。
- 集め方の判断 (設計書 3 節からの変更、Choice U1): 警告と同じく**関数が受け皿を作って渡す**形にした。設計書は「出口の
  reported() が付ける」だったが、JavaScript には入口の印がないため、throw した呼び出しの記録が次の呼び出しに混ざる (例:
  tTest([1, NaN]) が dropNaN の後で「not enough observations」)。warnings.ts の `withWarnings` と同じく try/finally の
  `withUsage(sink, f)` で、遠い所 (design の中の modelFrame) だけがその場の受け皿に書く。出口の付け方は 3 つ:
  - `attachUsage(result, usage)` (検定の出口)、`recordNaAction(...)` (当てはめの出口、既存の naAction と同じ行から作る)、
  - `reported(source, result, ...given)` が given (渡された当てはめ) の dataUsage を写す (`inheritUsage`、複数なら parts
    "1"・"2"…)。これで summary・anova・predict など reported に当てはめを渡す派生の結果は自動で埋まる。
  - 入れ子: `unreported(f)` の間は受け皿を外す (内側の行は外側の入力の行ではない)。内側の公開関数の結果に付いた
    dataUsage は外側が `attachUsage` で置き換える (式の検定 → ベクトルの形、など)。
- 対象の関数の一覧: `experiments/levels146/06-datausage/{list-exports,classify,targets}.mjs` → `targets.json`。全 923 関数の
  うち **299 関数** (検定 109・当てはめ 55・派生 135)。分類は型の形 (p 値・係数・naAction・当てはめを受ける引数) で機械に
  出し、境目を手で決めた (Choices U2〜)。

### 区切り 2: modelFrame の経路
- modelFrame が、受け皿があり行数が同じとき、除いた行に理由を記録: 変数ごとの missing、並びにない値は notInLevels、
  重みの NaN は missingWeight、重み 0 (行は残る) は zeroWeight。重みの変数名は R の model frame と同じ "(weights)"。
- 当てはめ: `withNaAction` が関数 (thunk) を受けたら受け皿の中で当てはめる (12 の当てはめを `() =>` に機械で書き換え)。
  自前の frame を持つ当てはめ (nls・survreg など) のために `formulaMissing` (式の列から理由を補う) を `explain` で渡す。
  `recordNaAction` は naAction (R と同じ形、変えていない) と dataUsage を**同じ rows・nInput から**作る (`fitUsage`:
  使っていない行 = 除いた行、理由は受け皿から、無ければ "missing")。lm・glm・aov は design を `frameUsage` で包む。
  行列の形 (lm・glm) は `rowUsage`。
- 持ち越しの TODO (並びにない値 + naAction "fail"): R の probe で t.test・kruskal.test の式・lm がすべてエラーと確認。
  当てはめは既に naFail でエラーだった。検定の式は `testFormulaData` (受け皿つき) で「fail かつ 1 行でも除いた」ときに
  "missing values in object"。modelFrame の TODO コメントは消した。
- 式を受ける検定 (13): 受け皿の数え方 (データの行) で、内側のベクトルの呼び出しの数え方を置き換える。対の式
  (Pair(a, b) ~ 1) は unit "pair"・incompletePair に変換 (`asPairs`)。Friedman・Quade・Page の式はデータの行を上に、
  内側のブロックの数え方を parts.block に (`rowsWithInner`)。

### 区切り 3: 検定の補助と、その場の除去
- `dropNaN(x, sink?, variable?)`・`completePairs(x, y, sink?, reason?, names?)`・`completeRows(y, sink?)` に受け皿の引数
  (省略可、既存の呼び出しは不変)。`labelledGroups` は結果に `usage` (x, g の形: 入力の行と群ごとの parts、群名の欠測は
  missingLabel。リストの形: 標本ごとの parts、行番号は標本の中)。`keptValues`・`pairUsage`・`labelPairUsage`・
  `sampleUsage`・`columnsUsage`・`keptUsage` (使った行が分かる当てはめ)・`countEntries` を足した。
- その場の除去は、計算を変えないよう**元のフィルタはそのまま残し、横で数える**形にした (挙動を変えない方)。
- 多重比較は `Layout` に usage を持たせ、`allPairs`・`manyOne` が付ける (14 関数が一度に埋まる)。
- 数の表 (分割表・成功数と試行数) の単位は**与えた数の個数** (セル・群) にした (Choice U3)。

### 区切り 4: 単位と、当てはめから作る結果
- 対 (pair)・ブロック (block)・メタ分析 (study: meta の TE/seTE から `withStudies`、metafor は k、rmaMv は行、
  netmeta は比較の行)・生存時間 (row と parts.subject: coxph・survfit の counting process。R の n.id と一致)・混合モデル
  (parts に群の因子ごと、unit subject、R の ngrps と一致)・aovEz (行と parts.subject、欠けたセルの ID の行は
  emptyGroup)。
- 派生の結果: reported(…, fit) は自動。渡さないもの (confint・emmeans 一族・influence・clm 系・mixed の confint/predict・
  step など 60 余り) は出口の return を機械で `inheritUsage(…, [fit])` に包んだ (`/tmp` の補助、return の解析は入れ子の
  関数を除く)。ranktest は reported に内側の corTest の結果を渡していたため、写すと corTest の行が付く。外側で計算し直した
  (この型の given は他に無いことを機械で確かめた: given の一覧は fit・...fits・m・model・grid など渡された当てはめだけ)。
- 一時的な事故: 機械で import を足す所が option-keys.mjs の生成ブロックの中だった。ブロックの外へ移す修正の 1 回目は、
  生成ブロックにもとからある import (isOptionsObject など) まで外へ出し、触っていない 6 ファイルも変えた → 6 ファイルを
  戻し、開始時 4b300def4 の生成ブロックと突き合わせて全ファイルを直した (ブロックは開始時とすべて同一を確認)。

### 区切り 4 の続き (分野ごとの付け方の要点)
- 検定 (htest): 2 標本は `Usage.ofSamples` (parts x・y、行番号は標本ごと)、x・g は入力の行と群の parts、対は pair、
  分割表・成功数と試行数は与えた数の個数 (U3)。ROC は曲線に付け、auc・coords・ciAuc・varRoc・covRoc・smoothRoc・
  ciCoords・rocTest は曲線から写す (rocTest のデータの形は応答と 2 つの予測子の行)。timeROC 一族・survivalROC・
  seSpPPVNPV は time・delta・marker の行。
- 当てはめ: 生存の配列の形 (coxph・survfit・survreg・cuminc・crr・survdiff・clogit) は使った行 (keep) と変数ごとの理由
  (`keptUsage`)。rmst2 は共変量の欠測・0/1 以外の arm (notInLevels)・符号化できない status (invalidValue)。
  glmnet・cvGlmnet・svyglm・match・weightit・balTab は欠測がエラーなので行すべて。btm は対戦の行、loglm は表のセルまたは
  データの行、mauchlyTest・ppr・naiveBayes・lda も付けた。
- 時系列の検定 11 (U16)、qccOverdispersionTest、ranktest・regtest。
- 見落としの点検: 対象の検定と当てはめの return を機械で全部列挙し、付け方の印がない 35 個を目で確かめた
  (多くは allPairs/manyOne の展開や内側の呼び出し)。本当に抜けていたのは icc と kappamFleiss の早い return の 2 つで、
  直した。派生 135 は reported(…, 当てはめ) か inheritUsage を静的に確かめ、配列を返す 5 つ (predictCrr・coxmePredict・
  geePredict・nlsVcov・mle の 2 つ) を対象から外した。
- 結果の型: 対象 299 関数の結果の interface 168 個に `extends DataUsageResult` を機械で足した
  (`06-datausage/types-check.mjs`)。名前のない型 (confint の { lower, upper }・predict・glmConfint・predictRma・regtest・
  netmeasures・predictRmaMv・boxTest・dmTest・checkresiduals など) と netsplit の Record は、実行時には付くが型には
  出ていない (次に渡すこと)。公開の型は tests と mixed の入口から export。

## 2026-12-16 (セッション 86、実装のエージェント) — 区切り 5: 試験

- 新しい試験 `test/dataUsage146.test.ts` (19 件): R の probe の値 (lm・glm の nobs 5・naprint 3、nls 7、対の t 4 対、
  2 標本 6 + 5、cor.test 4、Friedman・Quade のブロック、kruskal の式、t の式と並びにない値 (df 4)、na.fail のエラー、
  chisq 7、メタ分析 k 4 / 6、coxph n 7・n.id 5、survfit n 9・n.id 6、lmer nobs 9・ngrps 4) と、R なしの数え方 (不変式
  `nInput = nUsed + Σ count`、行番号、複数の変数、群の parts、派生の結果の写し、比較の parts、入れ子、throw の後、roc、
  format に出ないこと)。最初の実行で 3 件落ちた (外れ): nls の重み 0 が数えられていない (自前の frame の当てはめでは
  modelFrame が記録しない → `formulaMissing` が重み 0 も記録するよう直した)、metagen は NaN をエラーにする (metamean に
  替えた)、群の parts の行番号は入力の行なので part の nInput より大きくてよい (試験の不変式を直した)。
- 全体の試験 1 回目 (Node 24、欄を足した後): 13291 件のうち 68 件・24 ファイルが落ちた。内訳:
  - 結果を丸ごと比べる (toEqual) 15 ファイル → 補助 `test/helpers/ignoreDataUsage.ts` (vitest の equality tester で、
    どちらかに dataUsage があれば両方から外して比べる) を import する 1 行を機械で足した。
  - 手で直した 6 ファイル: ttest (R の値を結果の展開から作る所)、tdroc119Edge (Object.values)、issue44 (内部の
    labelledGroups → toMatchObject)、gee (geeQIC の欄の一覧と統計量の分け方)、fuzz1351-regression-ordinal.shared
    (predict の欄を flat する所)、coxph は補助で足りた。
  - src 側を直した: emmeans・emtrends の「グリッドのリスト」(EmmList) には付けない (各グリッドに付く。format1442・
    emmeans135 が欄の一覧で落ちた)、rmst2 の除外の理由 (fixture の「完全な行」の比較)。
  - unknownOptions: option-keys.mjs の出力と違う 2 ファイル (lda の生成行の位置、naiveBayes のキーの順) → スクリプト
    自身の --write の出力を採用 (生成ブロックの中だけ、試験で確認)。fuzzCoverage: naiveBayes のキーの順が変わり todo の
    hash が変わった → `fuzz-coverage.mjs --write-todo` (変わったのは naiveBayes の 1 行と coverage.json の同じ所だけ)。

### Choices (ユーザーが後で 1 件ずつ決める。実装は推奨どおり)
- **U1 集め方**: 推奨 = 関数が受け皿 (`Usage`) を作って補助に渡し、遠い所だけ `withUsage` (try/finally) の受け皿に書く。
  出口は attachUsage・recordNaAction、派生は reported(…, fit) の given から写す。他の案 = 設計書どおり出口の reported() が
  その場の受け皿から付ける。理由: 入口の印がないため、throw した呼び出しの記録が次の呼び出しに混ざる。reported を通らない
  出口 (tTest など) も多い。
- **U2 対象の範囲 (299 関数、targets.json)**: 推奨 = 検定 109 (htest のデータを取る関数すべて: 効果量・一致度・ROC・
  Bland-Altman を含む、時系列の検定 11 を含む)、当てはめ 55 (回帰・GLM・混合・生存・メタ分析・lda/manova/naiveBayes・
  loess/ppr・match/weightit/balTab)、派生 135。付けないもの: 検出力・標本サイズ・デザイン (データの行がない)、
  tsumTOST (要約統計量)、分布・特殊関数・線形代数・数値計算・記述統計の要約、描画のデータ (plot)、時系列の当てはめ
  (arima・ets など、NaN の扱いが別)、多変量の当てはめ以外 (pca・kmeans・cancor・factanal・ca)、平滑化の loess/ppr 以外、
  mle (行がない)、escalc・vcalc・pairwise・netconnection (データの変換)、splines・modelMatrix・aggregate・xtabs、
  thetaMd/Ml/Mm、配列・数・名前つきの Record を返す関数 (残差・てこ比・netrank・netleague・dummyCoef・tsSmooth:
  欄を足すと値と区別できない)。他の案 = 時系列の検定も外す、描画のデータにも付ける。
- **U3 数の表の単位**: 推奨 = 与えた数の個数 (分割表のセル、成功数と試行数の群; binomTest(7, 20) は 1)。欠測の群を除く
  propTest と行番号が合う。他の案 = 数えた観測の総数 (表の合計)。表示 (次のエージェント) で「n = 4」が紛らわしいなら、
  表の検定は行を出さない手もある。
- **U4 重み 0**: 推奨 = 重みを取るすべての当てはめで zeroWeight (R の lm・glm・nls の nobs と一致を probe で確認。
  rq・生存・free1way なども同じ扱い)。他の案 = lm・glm だけ。
- **U5 Wilcoxon の差 0**: 推奨 = 除外に数えない (方法の一部)。対の Inf − Inf は nonFinite で除外。
- **U6 式の形の parts**: 推奨 = 式の形はデータの行だけ (群ごとの parts なし)、ベクトルの形は標本・群ごとの parts。
  他の案 = 式の形にも群の parts (群の列の値から作る)。
- **U7 当てはめの比較の parts**: 推奨 = 位置で "1"・"2"…、上の欄は最初の当てはめ。mediate などの 2 つのモデルも同じ。
- **U8 重みの変数名**: 推奨 = いつも "(weights)" (R の model frame の名前)、列名で与えても。
- **U9 群名の欠測**: 推奨 = ベクトルの形は missingLabel (g)、式の形は missing (列名)。
- **U10 式の中の関数の NaN (log(-1))**: 推奨 = missing と式の中の名前 ("log(x)")。他の案 = invalidValue。
- **U11 メタ分析の情報のない表 (drop00)**: 推奨 = invalidValue、変数 "table" (rmaMh・rmaPeto・rmaGlmm)。
- **U12 混合モデルの群**: 推奨 = parts に因子の名前で unit "subject" (union に "group" がない)、rows は入力の初出順の
  水準の番号。入れ子の項 (g1/g2 など列名でないもの) は parts なし。
- **U13 propTrendTest の score の欠測**: 推奨 = 除外に数える (傾きの回帰から外れる。合わせた割合には入る、R と同じ)。
- **U14 aovEz**: 推奨 = 欠けたセル・応答の ID の行は emptyGroup、parts.subject に ID。
- **U15 naiveBayes (naAction なし = R の na.pass)**: 推奨 = クラスの欠測の行だけ除外 (説明変数の欠測は変数ごとに飛ばす
  ので行は使う)。
- **U16 時系列の検定**: 推奨 = 単位 row (時点)、NaN を missing に数える (kpss は欠測を扱う)。
- **U17 不変式**: 推奨 = `nInput = nUsed + Σ dropped.count` (重み 0 を含む)。作業記録の「除いた数 (重み 0 を除く)」は
  「重み 0 による除外も含む」と読んだ。契約の監査の検査はこの式で。
- **U18 ICC (REML、欠けたセルあり)**: 推奨 = 対象者はすべて使った (セルの欠測は除外の単位ではない)。
- **U19 対の pairwise (pairwiseTTest/WilcoxTest の paired)**: 推奨 = x の NaN の行は missing (すべての比較から外れる)。

- 全体の試験 2 回目 (Node 24、`npx vitest run`、すべての修正の後): **1132 ファイル・13310 件、失敗 0** (成功 13276・
  skip 34)。typecheck (`tsc --noEmit`、試験を含む) も通る。書き換えた既存の試験は 20 ファイル (補助の import 15、手で 5)
  と、新しい試験 1・補助 1。Node 22・Linux の試験は流していない (この依頼の範囲外、公開の前に)。

### 差異の候補 (差異の DB には次のエージェントが足す)
- 新しい数値の差異はない。dataUsage は R の物ではない (R の nobs()・naprint・n.id・ngrps と数え方を probe で確かめ、
  一致)。既知の差異と整合する所: quade.test の不完全なブロック (D0280: R は b に数える、rStats.js は除いて
  incompleteBlock を報告)、rma の NA (D1335: rStats.js はエラー、R は k / k.all → dataUsage は k 研究すべて)。
- 説明の候補 (差異ではなく注記): R の nobs(coxph) はイベント数だが、dataUsage.nUsed は使った行 (R の fit$n)。

### 範囲外の所見 (直していない)
- metagen は NaN の TE・seTE をエラーにする (meta の metagen は NA の研究を k.all に数えて残す)。他の meta 系 (metamean
  など) は残すので、metagen だけ扱いが違う。既知かどうか未確認。
- pageTest の式の形には naAction がない (他の式の検定にはある)。
- coxph の式の形には id がない (R の coxph(..., id =) の n.id は配列の形でだけ出せる)。
- reported() の given に、渡された当てはめでなく内側の結果を渡している所が 1 つあった (ranktest の corTest)。
  警告の扱いとしては問題ないが、given の意味 (関数が受け取った物) とずれる。

### 次のエージェントに渡すこと
- format: `src/format/generic.ts` で dataUsage を既知の欄にした (今は何も出さない)。8 言語の 1 行を足し、設計書 7.3 の
  とおり naAction の行 (naDeleted) と重なるときは新しい行だけにする。数の表の検定 (U3 の単位) の行の出し方に注意。
- 仕様 (rStats-CS): 共通の型 data-usage、対象は `experiments/levels146/06-datausage/targets.json` の 299 関数
  (class: test/fit/derived)。名前のない結果の型 (上の一覧) は型に dataUsage が出ていない。
- 日本語の API: 新しい型 5 つと、168 の interface の継承で増えた dataUsage の欄 (TSDoc は DataUsageResult のもの)。
- 契約の監査の検査: targets.json の関数の結果に dataUsage があること、不変式 nInput = nUsed + Σ count (U17、重み 0
  を含む)、各 DataDrop の rows が昇順・重複なし・count と同じ長さ。行番号 < nInput は上の段だけ (x・y を別々に与えた
  標本の和 (`parts` の nInput の和 = nInput、単位が同じ) は標本ごとの番号なので重なってよい。群の parts は入力の行番号を
  使うので part の nInput を超えてよい。subject の parts は水準の番号)。naAction があるとき、zeroWeight 以外の rows の
  和集合 = naAction.omitted。
- 既存の試験の補助 `test/helpers/ignoreDataUsage.ts` (import 1 行で、そのファイルの toEqual が dataUsage を無視する)。

## 2026-12-16 (セッション 86、メイン) — rStats Studio の format() の依頼を (b2) に

- Studio の依頼 6 件 (glmSummary の項名と共分散・forecast の表・cuminc の表と Gray 検定・metainf/metacum の研究名 (studlab)・
  metaSubgroup の内部名・trimfill の補完後の推定値と backtransf) は、ユーザーの決定で 1.46.0 の段階 (b) の後に段階 (b2)
  「format の改善」として入れる (選択肢・欄を足すので minor)。1.45.1 の残り ({rows, cols, values} の表を並べない 6 関数) も一緒に。
- 原文と読んだ結果 (origin/main の src、format は動かしていない): ~/.claude/plans/levels-146/studio-format-request.ja.md。
- backtransf はユーザーの指示で私が決定 (Studio に返事を求めない): meta の既定どおり、比の指標は既定で指数変換、選択肢で止める。

## 2026-12-16 (セッション 86、メイン) — Choices U1〜U19 の決定 (ユーザー)

- U1 (関数が受け皿を作って渡す、設計書 3 節からの変更)・U2 (299 関数の範囲)・U4〜U11・U13〜U19 は推奨どおり。
- **U3・U12 は推奨と違い、単位の種類に `cell` と `group` を足す** (私の案、ユーザーの決定): 度数の表 (分割表のセル) は `cell`、
  成功数と試行数の群 (propTest など)・混合モデルの群の因子の parts は `group`。数え方は変えない。まだ公開前なので型の和に
  足すだけで済み、表示が「n = 4 行」と紛らわしくならず、学校などの群を「対象者」と呼ぶ誤りもなくせる。段階 (b) の 2 体目が直す。
- 範囲外の所見 3 件 (metagen だけ NaN をエラー、pageTest の式に naAction なし、coxph の式に id なし) は記録のまま (未決)。

## 2026-12-16 (セッション 86、2 体目のエージェント) — 段階 (b) の後半: 単位・表示・仕様・文書・契約の監査

開始時の HEAD 8c96c7696 を確認。

### 区切り 1: 単位 cell・group (U3・U12 の決定)
- `DataUsageUnit` に `"cell"`・`"group"` を足した (TSDoc も)。数え方は変えていない。
- cell: 表を受ける所の `countEntries(x)` (単位 row の数) を新しい補助 `cellUsage(x)` (unit cell、除外なし) に機械で置き換え
  (chisqTest・fisherTest・gTest・mantelhaenTest・mcnemarTest・boschlooTest・goodmanKruskalGamma・lblTest・
  stuartMaxwellTest・diagnosticTests・oddsRatio・polychor の表の形)、loglm の表の形も cell。
- group: binomTest・binomCI (1 群)、binomDiffCI・binomRatioCI・binomDiffEquivalenceTest (2 群)、propTest・
  pairwisePropTest・propTrendTest、混合モデルの群の因子の parts (`withGroups` → `subjectUsage(…, "group")`;
  lmer・glmer・clmm・coxme)。生存の対象者と aovEz の対象者は subject のまま。
- **数え違いを 1 つ直した (前の段の配線の漏れ)**: propTest は欠測の群を除いた後の xs・ns から数えていて、
  propTest([15, NaN, 20, 12], …) が nInput 3・除外なしだった → 除く前に数える (nInput 4、x の missing 1 群)。新しい試験で
  見つかった。
- **Choice U20 (poissonTest・qccOverdispersionTest の単位)**: 推奨 = group (poissonTest は 1〜2 群の事象数と時間、
  qccOverdispersionTest は管理図の群 (サンプル) ごとの数)。他の案 = row のまま。理由: binomTest・propTest と同じく
  「与えた数の個数」で、行と呼ぶと表示が紛らわしい。
- 試験: test/dataUsage146.test.ts に単位の試験 1 件 (cell 4 関数・row の対照・group 7 関数)、lmer の parts は group に。
  関係する 25 ファイル (200 件) と typecheck が通る。

### 区切り 2: 表示 (format・toBlocks の 1 行、8 言語)
- `src/format/generic.ts` に `usageLine(u)` (行の Block) と `dataUsageOf(x)` (形を確かめて読む。利用者のデータの印がある物は
  対象外)。`src/format/walk.ts` の `walkObject` が、結果の dataUsage を外してから形を判定し (表の結果は表のまま、結果のリストは
  リストのまま)、最後に 1 行を足す。置き場所は結果の本文の後、警告などのリストと開発者向けの注の前 (`withLineAtEnd`)。
  explain の説明 (fields) はこの行の後。generic は `usageShown` のとき naDeleted の行を出さない (決定 (b)-3: 重なるときは新しい
  行だけ)。toBlocks では `{ type: "line", text: { msg: "usageLine", ... } }` の 1 ブロック。
- 例: 「n = 48 (欠測で 2 行を除外: x 1 行、group 1 行)」「n = 48 (2 rows left out for missing values: 1 row in x, 1 row in
  group)」「n = 50 (除外なし)」「n = 4 セル (除外なし)」「n = 3 対 (不完全な 2 対を除外: x 1 対、y 1 対)」
  「n = 5 (欠測で 2 行を除外: y 1 行、x 1 行; 重みの欠測で 1 行を除外; 重み 0 の 2 行を除外)」。
- 辞書: 35 の message (行の型 usageLine・usageN・usageNUnit・usageNone・usageDetail・usageVar、区切り 3、単位 8 × 単複 2、
  理由 10) を自分で訳して `experiments/levels146/07-format/datausage-messages.tsv` (列は en・ja・zh-Hans・ko・es・de・fr・pt-BR)
  に書き、`scripts/format-labels-merge.mjs` で 8 つの辞書に入れた。スクリプトは messages と注釈の文 (5 番目の引数) を受けるよう
  小さく直した。ロマンス語は性数の一致を避けて名詞句 ("exclusion de 2 lignes pour valeurs manquantes")、incomplete は
  "por datos incompletos" の形。英語との placeholder の一致は formatLocales の試験が見る ({units} と {vars} を全言語で使う)。
- 試験: 新しい `test/formatDataUsage146.test.ts` (7 件: 設計書の例の日英、naDeleted と重ならない (8 言語)、単位と単数、理由の順と
  重みの名前、toBlocks のブロックと警告の前、dataUsage のない結果 (power・データ) には出ない、8 言語の全キーと英語が残らない)。
  format・formatLocales のスナップショットを更新 (差は「n = …」の行の追加と naDeleted の行の置き換えだけを機械で確かめた)。
  手引き 12 章 (英日) の出力のブロックを format から作り直した (10 行の追加だけ)。手引き 14 章の試験と本文のコメントは
  naDeleted の行 → 新しい行に。関係する 35 ファイル (1926 件) と typecheck が通る。
- 1 回目の試験の外れ: toBlocks を 2 回呼んでブロックを includes で探した (別の物なので -1)。wilcoxTest は警告を出さなかった
  ので、小さな表の chisqTest (近似の警告) に替えた。

### Choices (区切り 2)
- **U21 1 行の形**: 推奨 = 「n = 使った数」の後に括弧で理由ごとの除外。単位は行なら書かず (設計書の例のまま)、行以外は
  「n = 4 セル」と書く。理由が 1 組の変数だけなら変数名だけ (「欠測で 1 群を除外: x」)、複数なら変数ごとの数。重みの理由
  (missingWeight・zeroWeight) は変数名 "(weights)" を書かない。理由の順は固定 (欠測・群名・水準・無限大・無効・対・ブロック・
  群ごと・重みの欠測・重み 0)。上の段だけを出し、parts (標本・群・当てはめ・対象者) は出さない。他の案 = 単位をいつも書く、
  parts も出す。理由: 例の形に合わせ、1 行に収める。
- **U22 置き場所**: 推奨 = 結果の本文の後、警告などのリストと explain の説明の前。結果のリスト (emmeans の {emmeans,
  contrasts}) は、部分の数が同じなら最後に 1 回、違えば部分ごと。他の案 = naDeleted の今の位置 (fields の直後)。理由: 「末尾」
  の行がリストの項目に見えないように。
- **U23 形の判定**: 推奨 = dataUsage を外してから表・族・結果のリストを判定する。他の案 = 今のまま (dataUsage があると表だけの
  結果 (confint など) が表と判定されず、generic の表示に変わっていた)。理由: 1.45 までの表示を保つ (「表示のほかの部分は
  変えない」)。結果のリストの判定でも dataUsage を部分に数えない。

### 区切り 3: 仕様 (rStats-CS)
- 調べたこと: 契約の結果の欄は `result: { type, fields: [{ id, type, description, required?, conditional?, provenance?,
  pending? }] }`。対象 299 のうち 290 は scaffold の契約で `fields: []`・provenance fields "scaffold"・pending ["fields"]
  (機械の値で毎回作り直される)。9 は手書き (draft) で、結果の型は共通の record 型 (t-test-result など、項目の集合が
  TypeScript と一致することを check-exports が見る)。開始時、`spec:validate` は 33 件の不一致で落ちていた (前の段で HTest などに
  dataUsage が入り、11 の record 型と食い違った)。生成物 (generated/ui-api-metadata.json) は 15:13 の古い物で、作り直した後の
  `scaffold --check` は 38 ファイルの差 (試験の参照に dataUsage146 が加わる 25・formatDataUsage146 13、effectSize の既定値の
  出どころ 3)。
- 共通の型 (common-types.json): `data-usage` (record: unit・nInput・nUsed・dropped・parts?)、`data-usage-unit` (semantic、8 値)、
  `data-drop-reason` (semantic、10 値)、`data-drop` (record)、`data-drop-vector`、`data-usage-map` (map、値は data-usage)。
  12 の record 型 (t-test-result・glm-result など 11 と test-result) に `dataUsage` (任意) を足した。
- 手書きの契約 9 つ: `result.fields` に dataUsage を足した (`experiments/levels146/07-format/spec-draft-fields.mjs`)。
- scaffold の契約: `scripts/rstats-cs/scaffold.mjs` が、全 overload の結果 (object) が TypeScript で `dataUsage` を宣言して
  いるとき、`result.fields` にその項目を書く (型 data-usage、required と説明は TypeScript・TSDoc から、provenance つき)。
  一覧の pending ("fields") は残る (ほかの項目は未定)。これで check-exports が全契約で項目の有無・任意・形を確かめる。
- TypeScript に dataUsage が出ていなかった 14 関数 (前の段の申し送り: confint・predict・glmPredict・glmConfint・confintRma・
  predictRma・regtest・predictRmaMv・netmeasures・netsplit・predictLoess・boxTest・dmTest・checkresiduals) の戻り値の型に
  `& DataUsageResult` を足した (型だけ、`07-format/type-results.py`)。最初は import を na-normalize.mjs の生成の印の直後に
  入れてしまい、印の前へ移した (生成の 1 行を割らない)。残る 3 関数は overload の一つが配列を返す (trimWeights の数値の形・
  polrPredict のクラス・rqAnova のリスト) ので項目を書かない。対象外の tsumTOST は共有の型に dataUsage を持つので項目が付く
  (任意、実行時は付かない)。`07-format/spec-coverage.mjs`: 契約に項目のある関数は 297 (対象 299 のうち 296 と、対象外の tsumTOST)。
- check-exports の再帰: data-usage の parts は data-usage の map (再帰) で、今の検査は再帰で「確かめられない」(null) に
  なり、record 型 (t-test-result など) 全体が確かめられないに落ちる。同じ TypeScript の型で同じ共通の型に戻ったときは一致と
  する (余帰納、外側の検査が決める) 3 行を足した。確かめられない形の検査は 465 → 84 (構文木の record も確かめられるように
  なり、新しい不一致は 0)。README に 1 文と「Data usage」の節。
- `npm run spec:validate` は通る。`scaffold.mjs --check` は差なし (exit 0、drift の警告は以前からの tTest の paired 1 件だけ;
  作り直しの 1 回目に 14 関数の「signature changed」の警告が出るのは型を変えたため)。関係する試験 6 ファイルと typecheck が通る。

### Choices (区切り 3)
- **U24 scaffold の契約への書き方**: 推奨 = scaffold が TypeScript から dataUsage の項目を書く (一覧は pending のまま)。
  他の案 = (a) 手で human として書く (scaffold の決まりでは「一覧は決まった」になり、他の項目が無いのに pending が消える)、
  (b) 契約には書かず README と共通の型だけ。理由: 決まり (機械の値は毎回作り直し、手書きは残す・未定は pending) に沿い、
  check-exports が全契約で確かめられる。
- **U25 型に出ていない 14 関数**: 推奨 = 戻り値の型に `& DataUsageResult` を足す (型だけ)。他の案 = 契約から外す。理由:
  実行時に付くので、型と契約に出すのが正しい (前の段の申し送り)。配列を返す overload のある 3 関数は書かない。
- **U26 check-exports の再帰**: 推奨 = 同じ TypeScript の型で戻った再帰は一致 (余帰納)。他の案 = 今のまま (dataUsage を
  持つ record 型の検査がすべて「確かめられない」に落ちる)。理由: 検査を弱めない。新しい不一致は出なかった。
- **U27 tsumTOST**: 推奨 = 契約に任意の項目が付くまま (共有の結果の型による)。他の案 = tsumTOST の型を分ける。理由: 型の
  変更が大きく、任意の項目なので誤りではない。

### 区切り 4: 文書
- **外れた試み (区切り 3 の型)**: 14 関数の戻り値の型に `& DataUsageResult` を足したところ、`api-ja-extract.mjs` (TypeDoc の
  JSON を歩く) が intersection の中の object literal を歩かず、confint・glmPredict などの結果の項目の説明 (en・ja) が 71 件
  消えた (docs/ja/api の 355 行の削除)。docs/ja/api を戻し、型は object literal の中に `dataUsage?: DataUsage` を TSDoc つきで
  足す形に替えた (`07-format/type-results.py members`)。2 回目の置き換えで、もとから DataUsageResult を import していた 5
  ファイルの import まで DataUsage に替えてしまい、typecheck で気づいて両方を import する形に直した。netsplit は Record との
  intersection のままなので、項目の説明は抽出されない (以前から同じ)。仕様は作り直して差なし・spec:validate 通過を再確認。
- TSDoc: `DataUsage` に R の数との関係 (lm・glm・nls の nobs と na.action、Cox の nUsed は fit$n で nobs (事象の数) ではない、
  subject は n.id、混合モデルは ngrps、メタ分析は k と k.all、quade.test の不完全なブロック (D0280)、format の行) を書いた。
  R と挙動が違う所は新しくないので、差異の DB には足していない (quade は D0280、rma の NA は D1335 で既出)。
- 日本語の API: `api-ja-extract.mjs` の未訳 29 件 (新しい型 5 つの 16 件と、14 関数の dataUsage の項目 13 件) を
  TRANSLATING.md に沿って訳した。自己チェック (⟦code⟧・{@link}・インラインコードの数と中身) は変えた 6 ファイルで 0 件。
  終わりに untranslated 0・stale 0。全ファイルにかけると、変えていない 4 件 (descriptive-statistics の ewma・qcc、
  multiple-comparisons の ScheffePostHocResult.names、regression の mleConfint) が不一致と出る (以前から、範囲外)。
  新しく決めた用語: data usage → 使った観測と除いた観測 (結果のフィールドの説明)、unit (dataUsage の単位) → 単位、
  subject (dataUsage の単位) → 対象者 (ユーザーの単位の一覧に合わせた。用語集の「被験者」は被験者間因子の文脈)、
  pair (dataUsage の単位) → 対 (用語集の pairs of observations「組」とは別。ユーザーの一覧に合わせた)。
- 手引き 14 章 (英日): 7 節「使った観測と除いた観測: `dataUsage`」(lm の nUsed 111 = R の nobs・dropped の 3 組・format の
  英日の行・2 標本の t の x と y・群ラベルの欠測 3 行、単位と重み 0・Cox の注意)。import に localeJa。`test/guide14.test.ts`
  に 7 節の試験 (行の番号をデータから数え、R の omitted と一致)。
- CHANGELOG: `## 1.46.0 - Unreleased` を作り、Added (dataUsage・format の行・rStats-CS・手引き) と Changed (14 関数の型)。
  段階 (a) の levels の項はまだ無い (メインのセッションが書く)。
- typecheck と、demo・手引き・dataUsage の試験 20 ファイル (641 件) が通る。

### 区切り 5: 契約の監査 (準備)
- 調べたこと: 契約の監査 (`test/helpers/contract.ts`、`scripts/contract-run.mjs`) は fuzz の表の call (多くは結果を
  `{ statistic, p }` などに作り直す) の値を比べるので、生の結果の dataUsage は見えない。また「NA の行」の比較は dataUsage の
  数 (nInput が 1 増える) を違いとして拾ってしまう。
- src に監査用の hook (`setUsageHook`・`noteUsage`、dataUsage.ts): attachUsage と inheritUsage が数を付けた結果と、
  warnings.ts の `reported` (unreported の外) が報告した公開関数の結果 (名前つき) を知らせる。ふだんは未設定で、null の確認
  だけ。kappa2 だけ結果の literal に直接 dataUsage を書いていたので、attachUsage を通す形にした (型は Required<KappaResult>
  のまま、値は同じ)。
- 監査の検査 (contract.ts): `data-usage` (各呼び出し (base・na-row・zero-weight・short・empty …) で数が付いた結果のすべてに、
  不変式 U17・各 drop の rows が増加・重複なし・count と同じ長さ・上の段の行は重複なしで nInput 未満 (別々に与えた標本の和と、
  同じ単位の parts の中は除く)・naAction.omitted = 重み 0 以外の dropped の行)、`data-usage-missing` (targets.json の関数が
  reported した結果に、base の後で dataUsage が無い)、`data-usage-none` (case の R の関数から届く対象の関数があるのに、base で
  どの結果にも数が付かなかった。R の名前から関数へは briefs/check-1.35.1/coverage.json の functions[名前].r と契約の
  verification.fuzz)。比べる値の SKIP_FIELDS に dataUsage を足した (数は行で変わるのが正しい)。
- 検査が働くことの確認 (わざと壊して、戻した): attachUsage の nUsed を +1 → na-vec で data-usage 58 件 (ad.test・t.test など
  27 関数)。binomTest の attachUsage を外す → fuzz135-htest で data-usage-none 3 件 (binom.test)。1 回目の none の確認は、
  fuzz1351 の表に binomTest が無く `grep` が空で、全ファイルの実行が始まってしまった (壊したまま約 3 分で止め、戻した。
  出力は捨てた)。また最初は R の名前から関数への対応を契約の verification.fuzz だけで作っていて、fuzz135 の実験が入って
  いなかった (scaffold は fuzz1351 だけを数える) → coverage.json の R の名前も使う形にした。

### 区切り 5: 契約の監査 (全体の実行と仕分け)
- 全体 (`node scripts/contract-run.mjs experiments/levels146/08-contract`、既定の 10 件/関数、2 並列): 189 ファイルすべて ok
  (timeout 0・fail 0)。所見 702 件: crash 79・data-usage 1・data-usage-missing 37・data-usage-none 13・length-mismatch-silent
  49・na-row 462・nondeterministic 5・null-vs-nan 51・zero-weight 5。生の出力はすぐコミット (33364689a)。
- dataUsage の所見の仕分け (51 件):
  - **本物 (配線の漏れ) 4 つ、直した**: `replications` (対象なのに数を付けていなかった。model frame の受け皿で、欠測で
    除いた行を数える; missing 10・none 10)、`clmmAnova` (reported に当てはめを渡しておらず数が無かった → 当てはめごとの
    parts、11)、`emmeans`・`emtrends` の両辺の式 ("pairwise ~ A") のリストの格子 (平均・傾きの格子が当てはめから数を
    受けておらず、contrasts も emmSummary も無かった。前の段の「各格子に付く」は片辺の式だけだった; emmSummary の missing
    8 + 3)、`regtest` のベクトルの形 (yi・vi: 当てはめが無く数が無かった → 研究の数、除外なし (欠測はエラー、D1335); 5)。
    ついでに `clmAnova` の比較の形を、[fit] だけでなく全部の当てはめの parts に (U7 に合わせた; 監査の所見ではない)。
  - **偽の警報 3 つ**: rocTest (1 件、na-row): controls・cases を別々に与えた 2 つの曲線の比較は、上の段が最初の曲線の
    数で、その dropped は標本ごとの番号 (controls と cases で重なる) なのに、parts は当てはめごと ("1"・"2") に置き換わる
    ので、検査の「別々に与えた標本」の見分けが効かない (U7 の形のまま、数は正しい)。trim (2 件): trimWeights の数値の重みの
    形は配列を返す (付けられない、仕様でも項目なし)。power.roc.test (1 件): データなしの検出力 (曲線を作らない)。
  - 直した後に 4 ファイル (fuzz1351-mixed-clmm・regression-aovtools・emmeans-new・fuzz135-meta) を流し直し
    (`08-contract-rerun`): dataUsage の所見 0 (残るのは以前からの clmm の na-row 2 件)。
  - 試験: dataUsage146 に 1 件 (replications の行・clmmAnova と clmAnova の parts・両辺の式の格子と contrasts と
    emmSummary・regtest のベクトル)。21 件と typecheck が通る。
- dataUsage 以外の所見は、前回の監査 (experiments/debug144-contract4、1.44.x) と関数ごとに比べた
  (`/tmp` の小さなスクリプト): length-mismatch-silent・zero-weight・nondeterministic は同じ、crash は 283 → 79 (残りは試験の
  補助 fuzzRealdata の復号 71 と mqcc 8、どちらも以前から)、na-row は減っただけ。null-vs-nan は qcc.groups の 10 件が新しい
  (NA の行の sample の id が NaN だと 1 群に数え、null だと除く; 1.45.1 の qccGroups の変更 (D1485) 以降と思われる。dataUsage の
  範囲外なので直していない)。predict.multinom・predict.rma.mv は 1 件ずつ増えた (同じ型の以前からの所見)。

### 区切り 6: 仕上げ
- typecheck (`tsc --noEmit`) 通過。`npm run spec:validate` 通過 (TypeScript の形の検査で確かめられないもの 84)。生成物を作り直した
  後の `scaffold.mjs --check` は差なし (試験の参照の更新 9 ファイルをコミット)。
- 全体の試験 1 回目 (Node 24): 1133 ファイル・13320 件のうち 1 件が落ちた: naaction143 が R の naprint の行
  "(2 observations deleted due to missingness)" を format に期待していた (決定 (b)-3 で新しい行に置き換わったため、予定どおり)
  → 新しい行を期待する形に直した。2 回目: **1133 ファイル・13286 成功・34 skip・失敗 0**。Node 22・Linux は流していない
  (公開の前に)。

### この段 (2 体目) の Choices の一覧 (推奨どおりに実装済み、ユーザーの確認待ち)
- U20 poissonTest・qccOverdispersionTest の単位は group。
- U21 1 行の形 (行は単位を書かない、行以外は「n = 4 セル」、1 組の変数は名前だけ、重みの理由は "(weights)" を書かない、理由の順は
  固定、parts は出さない)。
- U22 置き場所 (本文の後・警告のリストと explain の説明の前; 結果のリストは同じ数なら 1 回)。
- U23 dataUsage を外してから表・族・結果のリストを判定する (1.45 の表示を保つ)。
- U24 scaffold が TypeScript から result.fields に dataUsage を書く (一覧は pending のまま)。
- U25 型に出ていなかった 14 関数の戻り値の型に dataUsage を足す (object literal の項目として; intersection は API の文書の
  抽出から項目の説明を消したので不採用)。配列を返す overload のある 3 関数は書かない。
- U26 check-exports の再帰の型は、同じ TypeScript の型に戻ったら一致 (余帰納)。
- U27 tsumTOST の契約には任意の dataUsage が付くまま。
- (監査の hook) src に監査用の hook `setUsageHook` (ふだんは未設定) を足した。他の案 = 監査を試験側だけで (fuzz の表の call が
  結果を作り直すので生の結果が見えない)。

### 範囲外の所見 (直していない)
- 前の段の 3 件 (metagen だけ NaN をエラー、pageTest の式に naAction なし、coxph の式に id なし) は未決のまま。
- qccGroups: NA の行の sample の id が NaN だと 1 群に数え、null だと除く (契約の監査の null-vs-nan 10 件、前回の監査に無い)。
- docs/ja/api の自己チェックで、変えていない 4 件 (ewma・qcc・ScheffePostHocResult.names・mleConfint) のインラインコードの数が
  en と ja で違う (以前から)。
- rocTest の 2 つの曲線 (別々に与えた controls・cases) の比較の dataUsage は、上の段の dropped が最初の曲線の標本ごとの番号で、
  その説明になる parts (controls・cases) が当てはめごとの parts に置き換わる (U7 の形。数は正しいが番号の意味が読み取りにくい)。
- 段階 (a) の levels の CHANGELOG の項はまだ無い。

## 2026-12-16 (セッション 86、メイン) — 範囲外の所見 3 件の決定 (ユーザー)

- 3 件とも 1.46.0 で直す (ユーザーの決定)。
- **metagen の所見は逆だった**: コミット済みの src を esbuild で束ねて確かめると、metagen・metacont・metaprop・metabin・metarate・
  metacor・metainc は研究の値の欠測でエラー (D1425・D1335 の design-choice どおり)。例外は metamean で、NaN の平均の研究だけを
  黙って除く (sd・n の NaN はエラー)。→ ユーザーの決定 (推奨): **metamean の NaN の平均もエラーにそろえる** (D1425・D1335 を保つ)。
- pageTest の式の形に naAction を足す。coxph の式の形に id を足す (R で id が分散を変えるかを probe で確かめ R に合わせる)。
- 段階 (b) の 2 体目 (803633b59) の後、独立レビューの前に直す。

## 2026-12-16 (セッション 86、メイン) — Choices U20〜U27 と qccGroups の決定 (ユーザー)

- U20〜U27 と監査用の hook (setUsageHook) はすべて推奨どおり。
- qccGroups の群の id の欠測 (NaN は 1 群に数え、null は除く) は 1.46.0 で直す (推奨): R の qcc の挙動を probe で確かめ、NaN も
  null と同じく欠測として除く。範囲外の 3 件 (metamean・pageTest・coxph) と一緒に 3 体目のエージェントが直す。
- CHANGELOG の 1.46.0 に段階 (a) の levels の項がない → 同じエージェントが足す。

## 2026-12-16 (セッション 86、3 体目のエージェント) — 範囲外の 3 件・qccGroups の修正と CHANGELOG

開始時の HEAD 12f9473ee (dev/levels-1.46、worktree levels146) を確かめた。R の probe は experiments/levels146/09-fixes/。

### 1. metamean の NaN の平均
- 確かめた: `mean` だけ有限の検査が無く、NaN の平均の研究は TE が NaN になり、pool が黙って除いていた (sd・n の NaN は
  エラー)。metacont の "means must be finite" と同じ検査を足した (`metamean: means must be finite`、Infinity もエラー。
  metacont と同じ)。TSDoc に 1 文 (1.46.0 より前の挙動も)。
- 試験: dataUsage146 の meta の項は NaN の平均で研究を除く例だったので、sd 0 (seTE NaN、meta の「重みなし」) の例に替え、
  NaN・Infinity・null の平均がエラーの確認を足した。fuzz1351-na-vec の既知の説明 (D1425 の /finite/) がそのまま当てはまり、
  fuzz1351-na-vec・fuzz135-meta・meta の試験 6 ファイルが通る。
- D1425 の本文は「metamean も止まる」と書いていて、1.46.0 より前は metamean の平均について誤りだった → 1 文を足した
  (`metamean` は 1.46.0 より前は黙って除いた、以後 "means must be finite")。render・check 済み。
- 仕様: metamean.json の errors に平均の条件を手で足し (trigger は NaN の平均)、details の 1 行を直した。scaffold は
  summary を TSDoc から更新しただけ。spec:validate 通過。日本語の API は metamean#summary の 1 件を訳して stale 0。
- 範囲外 (直していない): sm "MLN" で平均 0 は log(0) = -Inf の TE で、pool が除く (dataUsage には nonFinite で残る)。

### 2. pageTest の式の形に naAction
- R の probe (09-fixes/01-pagetest): PMCMRplus の `pageTest` に式の形は無い (`pageTest(y ~ g | b, data)` は
  "argument "groups" is missing")。→ ほかの式の検定 (friedmanTest・quadeTest) に合わせた: `testFormulaData` を通し、
  "omit" (既定) は欠測の行を除いてから完全なブロックの検査、"fail" は "missing values in object" (R の friedman.test の
  na.fail と同じ。probe でも確かめた)。dataUsage は前から式の形で除いた行を数えていた (行と、内側のブロックの parts) ので、
  その記録の仕組みを testFormulaData に置き換えただけ。
- `PageTestOptions extends TestNaActionOptions` (moodTest と同じく、行列・長い形では使わない)。option-keys を --write で
  更新。TSDoc は式の形の説明と @param options。
- 試験 (test/pageTest.test.ts に 2 件): ブロック B2 の 3 行の y が欠測のとき、統計量が R の残りのブロックの値
  2.65165042944955 (probe の "vector form without block B2") と一致し、dataUsage は y の 3 行・ブロック 4、1 行だけ欠測は
  "not an unreplicated complete block design"、"fail" はどちらもエラー、完全なデータの "fail" は R の 3.00416377715996、
  不正な値は拒む。
- fuzzCoverage.test.ts が新しい選択肢 pageTest naAction で落ちた → exempt.json の options に理由つきで足した (corTest の
  naAction と同じ形: R に式の形が無いので網羅の配列で比べるものが無く、試験で R の値と friedman.test のエラーと比べる)。
  `fuzz-coverage.mjs --write-todo` で todo.json の pageTest の組の数だけが変わった (24 → 77、新しい因子 naAction の組)。
- 仕様: scaffold が 3 つの overload の options に naAction を足した (moodTest と同じ形)。validate 通過。日本語の API 2 件。
- 範囲外 (直していない): R の長い形 `pageTest(y, groups, blocks)` は y の NA があっても値を返し (2.68793601114312)、
  そのブロックを除いた値 (2.65165042944955) とも違う。rStats.js の長い形はエラーで、D0678・D1325 に記録済み。
- 範囲外 (直していない): scaffold は `@param options` の「`"omit"` (default)」を options 引数そのものの defaultExpression
  "omit" と読む (kruskal・friedman・quade・fligner・bartlett の式の形も同じ)。

### 3. coxph の式の形に id
- R の probe 1 回目 (09-fixes/02-coxph-id): id は係数・対数尤度を変えない。n.id を返し、print に "unique id= 8" の行が足される。
  分散は (A) 計数過程で 1 人のイベントが 1 回までなら変わらない (robust なし)。(B) 1 人に 2 回のイベントがあると既定で
  robust になり、cluster(id) と同じ値 (var 0.04066487482079、naive.var 0.0632310901442913、robust se の列が増える)。
  robust = FALSE で naive。id と cluster(cl) を両方与えると cluster の値。(C) 1 人 1 行で id が一意なら何も変わらない。
  **(D) start なし (右側打ち切り) で id を 2 行ずつ共有し、id 1 に 2 回のイベント → robust、id ごとのクラスター
  (var 0.466752940070207 = cluster(id))**。欠測の id は行を除く (na.fail ではエラー)、n.id は使った行の id の数
  (F: 10 行・n.id 7)、文字の id も同じ。
- rStats.js の配列の形は (D) で naive の分散だった (`repeatedIdEvents` と、id をクラスターにするのが start のときだけ)。
  式の形の id を R に合わせるには fitCoxph のこの規則を直す必要があり、配列の形も同時に変わる (公開済みの版の誤り)。
  止める条件 (「分散が変わるなど影響が大きく、R の出力だけでは規則が決まらない」) に当たるかを見るため、規則を決める
  probe を 1 回足した。
- R の probe 2 回目 (09-fixes/03-coxph-id-rule): (1) 右側打ち切りで id を共有しても 1 人のイベントが 1 回までなら robust に
  ならない、robust = TRUE と id なら id ごとのクラスター (= cluster(id))、id なしの robust = TRUE は行ごと。(2) robust = FALSE
  で naive。(4) id 1 の 2 回目のイベントの行を x の欠測で除くと robust にならない (使った行で数える)。(5) 計数過程でも同じ。
  (6) strata の例は収束せず判断に使わない。(7) 整数の重みと id は robust にならない。
  → 規則は R の出力で決まった: **既定の robust = (cluster がある) または (使った行の中で 2 回以上のイベントを持つ id がある)
  または (整数でない重み)、start の有無によらない。クラスターは cluster、無ければ id、無ければ行**。止める条件には当たらない
  と判断して実装した。
- 実装: fitCoxph の 2 か所から `start !== undefined` を外した (コメントに probe)。式の形の `id` (配列または列の名前、survfit の
  式の形と同じ型) を CoxphFormulaOptions に足し、survFrame が模型の枠の変数 "(id)" にする (欠測の行は枠が除き、dataUsage には
  variable "(id)"・reason "missing" で残る。cluster() の "(cluster)" と同じ)。fitCoxph に o.id として渡すので、nId・robust・
  クラスターは配列の形と同じ。dataUsage の parts.subject は配列の形と同じく start があるときだけ (withSubjects)。
  residualInputs.id も配列の形と同じく start があるときだけ。option-keys を更新 (COXPH_FORMULA_KEYS は手書きの方にも id)。
- TSDoc: CoxphOptions の id・robust・cluster と coxph の本文 (「counting-process `id`」を「使った行の中で 2 回以上のイベント
  を持つ id」に)、CoxphFormulaOptions.id。仕様は scaffold の後、coxph.json の details の 1 行 (LLM の文) を手で直した。
  日本語の API 5 件。
- 試験 test/coxphId146.test.ts (7 件): probe 2 の A・B・C・E・F・G と probe 3 の 1・4・5 の R の値 (係数・var・naiveVar・
  robustSe・z・p・rscore・n・nId)、dataUsage、naAction fail、エラー (列が無い・長さ・frailty・tt)、D は式と配列の両方。
  coxph を使う試験 51 ファイル (822 件) も通る。
- fuzzCoverage: 因子 coxph id の機械の水準が変わった (式の形で文字列を受けるため) → 指示どおり --write-factors は流さず、
  factors/tests.json の coxph の id に "edited": true を付けて据え置き (1 行だけの差。最初に JSON を書き直したら書式が全部
  変わったので戻し、sed で 1 行を直した = 外れの試み)。`--write-todo` で coxph の組と 3 つ組の hash だけが変わった (数は同じ)。
- Choice U28 (推奨で実装): 式の形の dataUsage の parts.subject は start があるときだけ (配列の形と同じ)。他の案: id を
  与えたら常に (R の n.id は start が無くても出る)。理由: 指示の「配列の形と同じ扱い」と DataUsageUnit の "subject" の説明
  (計数過程の被験者) に合わせる。1 人 1 行なら行の数と同じになる。
- Choice U29 (推奨で実装): id と frailty() または tt() の項の組み合わせはエラー ("the option 'id' together with a frailty() or
  tt() term is not supported")。他の案: id を無視する (nId だけ)、tt の分割した行に id を運ぶ。理由: frailty の当てはめと tt の
  分割は id を運ばず、R の挙動 (frailty と robust の関係、分割した行のクラスター) を確かめていないので、黙って違う値を返さない。
- Choice U30 (推奨で実装): id で robust になった当てはめ (式の形) に survfitCoxph を使うとエラー (cluster と同じ文)。他の案:
  id を外して当てはめ直す (今までの cluster 以外の扱い)。理由: survfitCoxph は id を外して当てはめ直すので、id のクラスターの
  分散が消える。R の survfit(coxph) が robust の分散を使うかは確かめていない。id が一意か 1 人 1 回のイベントなら今までどおり。
- 範囲外 (直していない): survfit の式の形で id の欠測の行は dataUsage の dropped に variable が付かない (reason "missing" だけ)。
  coxph の式の形の "(id)" とは書き方が違う。
- 差異の DB: D1493 (unsupported、1.46.0) に U29・U30 の 2 つの組み合わせ (id と frailty()・tt()、id で robust の fit への
  survfitCoxph) を足した。式の形の id そのものは R と同じなので差異ではない。配列の形の (D) は誤りの台帳 (段階 5) に。

### 4. qccGroups の欠測の群の id
- R の probe (09-fixes/04-qcc-groups): R の NA の id (数・文字) はその観測値を除く。R の NaN の id は "NaN" という名前の群に
  なり最後に並ぶ (1.44.1 の D2 の probe と同じ)。NA と NaN が両方あると NA は除き NaN は群。データの NA は群の中に残り、
  id も NA なら除く。唯一の id が NA の群は消える。id がすべて NA だと R は "invalid 'type' (list) of argument" で止まる。
- 実装: ユーザーの決定どおり NaN も null・undefined と同じく欠測として除いた (JavaScript では欠測の数を NaN で書き、
  naNumbers も null を NaN にするので、R の NA にあたる)。NaN の群の並べ替えと比べ方の特別扱いを消した。R の NaN の群と
  違うので差異 D1494 (design-choice) を足した (1.44.1〜1.45.1 は R の NaN と同じ群だったことも)。TSDoc に 1 文。
- 試験: test/qccGroups146.test.ts (3 件、probe の R の値。NaN・null・undefined が同じ結果)。debug144 の D2 の試験は
  NaN の行を「群 "NaN"」から「除く」に直した (説明に 1.46.0 と D1494)。qcc を使う試験 7 ファイルが通る。
- 契約の監査を qcc のファイルだけ流し直した (`contract-run.mjs experiments/levels146/09-fixes/contract-qcc
  test/fuzz1351-descriptive-qcc.test.ts`): qcc.groups の null-vs-nan 10 → 0、na-row 10 → 0 (同じ NA の行の所見)。
  残りの 17 件 (mqcc の crash 8 など) は前回と同じ。
- 仕様は scaffold が summary を更新しただけ。validate 通過。日本語の API 1 件。fuzzCoverage は通る。
- 範囲外 (直していない): id がすべて欠測のとき、rStats.js は空の結果 (names [] ・groups []) を返す (R はエラー、前から同じ)。

### 5. CHANGELOG と誤りの台帳
- CHANGELOG 1.46.0 (Unreleased): Added の先頭に段階 (a) の `levels` の項 (設計書と段階 (a) の記録から: 2 値と順序の対象、
  値の照合、欠測、配列はエラー・式は欠測 (notInLevels・fail でエラー)、鍵の警告、既存の levels の型の拡張、R との照合と
  levels146Same、D1488〜D1492、型、新しい options 引数)。rStats-CS の項に level-list などと factor-level-map の削除、手引き
  16 章、pageTest の naAction と coxph の式の id の項を Added に。新しい Fixed の節に EM1 (段階 (a) の emmeans。台帳には
  あったが CHANGELOG に無かった)・DU1 (metamean)・DU2 (coxph の id、start なし)・DU3 (qccGroups)。
- reliability/bugs.json に DU1〜DU3 (EM1 と同じ形、EM1 の 4 字下げの書式に合わせて末尾に文字で足した)。接頭辞 DU は
  「1.46.0 段階 (b) の dataUsage の後の修正で」の意味 (Choice U31)。
  - DU1 metamean: since 1.43.0 (D1425 でほかの meta の関数が欠測をエラーにした版。それより前は metamean の挙動も meta と
    同じで誤りではなかった)、low、foundBy review (段階 (b) のエージェントが読んで気づいた)。
  - DU2 coxph の id (start なし): since null (配列の形の id は 1.4.0 からだが、start なしで受け付けた最初の版は確かめて
    いない)、medium (黙ってモデルに基づく分散)、foundBy test (R の probe)。
  - DU3 qccGroups: since 1.44.1 (D2 で NaN を群にした版)、low、foundBy contract。
  - 段階 (a) で直した frdAllPairsConoverTest の levels の無視・jonckheereTest の論理値・chisqTest の度数の形などは、どれも
    1.46.0 で足した levels の中の誤りで、公開済みの版には無いので台帳に入れない。
- Choice U31 (推奨で実装): 台帳の接頭辞 DU。他の案: 分野ごとの新しい接頭辞 (MT10 のように既存の分野の続き)。理由: EV・OR・PF・
  EM のように、見つけた作業ごとにまとまった接頭辞にしてきたため。docs/reliability.md は公開の手順で生成するので触っていない
  (EM1 のときと同じ)。

### 6. 仕上げ
- typecheck (`tsc --noEmit`) 通過。spec:validate 通過、`scaffold.mjs --check` は差なし (既存の tTest の paired の drift 警告
  1 件だけ)。api-ja-extract は未訳 0・stale 0。differences check ok (1494 項目)。
- 全体の試験 (Node 24): **1135 ファイル・13298 成功・34 skip・失敗 0** (642 秒)。Node 22・Linux は流していない (公開の前に)。
- この段の Choices (推奨で実装、ユーザーの確認待ち): U28 式の dataUsage の subject は start があるときだけ、U29 id と
  frailty()・tt() はエラー、U30 id で robust の fit への survfitCoxph はエラー、U31 台帳の接頭辞 DU。

## 2026-12-16 (セッション 86、メイン) — (c)・(d) の設計書 (ChatGPT) の決定と、ChatGPT への分担

- token の節約のため、ユーザーの決定で「読んで書くだけ」の作業を ChatGPT に任せる。ChatGPT は一時ブランチ (chatgpt/**、
  Actions は動かない) で作業し、報告もブランチのファイルに書く (チャットに貼らせない)。依頼文と答えはクリーンルームの証拠として
  experiments/ と briefs/levels/ に残す。
- (c)・(d) の設計書の下書きは ChatGPT (chatgpt/levels-146-design、febeeddc、依頼文 experiments/levels146-chatgpt-request-design-cd.ja.md、
  指示書と報告 briefs/levels/chatgpt-design-cd*.ja.md) → briefs/levels/design-c-roles.ja.md・design-d-preflight.ja.md として取り込み。
  変更は指定の 3 ファイルだけ、クリーンルームの確認あり。
- 私の点検で足した Choice 2 つ: R9 (列の尺度の決め方がない) と P10 (エラーの条件の式を 1.46.0 でどこまで)。
- **ユーザーの決定**: R1〜R8・P1〜P9 は推奨どおり。R9 は推奨 (rstats-ui に列の尺度の推定の補助、アプリが上書き、推定できない
  列は未確認)。**P10 は推奨と違い「1.46.0 で全件」**: すべてのエラーの条件 (2597 件) に判定式を書くか、判定できない理由を書く。
- ユーザー「もっと重い作業を ChatGPT に」→ 分担 (ユーザーの了承): (1) 段階 (b) の独立レビュー、(2) (c)・(d) の仕様の側
  (schema・写すスクリプト・判定式の評価器と確かめ・全欄の役割と尺度・全条件の判定式)、(3) (b2) format の改善 (R の print の手本は
  私が用意)、(4) rstats-ui の側。私は R・試験・検査の実行と点検・取り込み。
- 3 体目のエージェントの Choices U28〜U31 はユーザーの確認待ち。
- U28〜U31 はユーザーが推奨どおりに決定 (2026-12-16)。ChatGPT への 1 つ目の依頼 (段階 (b) のレビュー) は chatgpt/levels-146-review
  (6f5c7343、差分は experiments/levels146-review-b/ に 8 つに分けた) を push してユーザーに渡した。

## 2026-12-16 (セッション 86、メイン) — ChatGPT のレビュー (1 回目) と B1 の修正

- 報告 experiments/levels146-review-b-chatgpt.md (chatgpt/levels-146-review 71a98910 から取り込み)。所見 1 件 (B1、medium)。
  ChatGPT 自身が「8 つの差分は全部取得したが、すべての変更を同じ深さで精読してはいない」と書いた (浅めのレビュー)。
- **B1 (本物、実行して再現)**: match の dataUsage が、マッチの見つからなかった単位を数えず「除外なし」(0 組でも nUsed = nInput)。
  ユーザーの決定 (推奨): 新しい理由 `unmatched` で除外に数える。どの対にも入らない単位 (caliper の有無によらず。caliper のとき
  R の index.dropped と同じ行) を 0 始まりで。型・仕様 (data-drop-reason)・表示の 8 言語 (usageUnmatched、TSV にも)・日本語の API・
  CHANGELOG・試験 (test/match.test.ts: 再現 3 例と R の全ケースで不変式と index.dropped との一致)。
- ユーザーの決定: ChatGPT に深い 2 回目のレビューを頼む (危ない所を 2〜3 ファイルずつ逐語的に)。
- ChatGPT への依頼を 2 つ用意 (ユーザーが渡す): 深い 2 回目のレビュー (chatgpt/levels-146-review2 03e0ff4e、4 回: 仕組みの中心は
  ファイル全体、生存時間・当てはめ・検定の補助は差分と関数の全体) と、(c)・(d) の仕様の側 (chatgpt/levels-146-spec 62b46fca、
  区切り A 仕組み → B 役割と尺度 → C 判定式。入力は experiments/levels146/11-cd/ に 44 ファイルと base-calls.json (814 関数・1225 の呼び出し))。
  ChatGPT は契約を直接書かず overlays に書き、私が写すスクリプトと検査を流して check-<番号>.md をブランチに置く往復。

## 2026-12-16 (セッション 86、メイン) — ChatGPT の深いレビュー (2 回目) の所見 2 件

- 報告 experiments/levels146-review-b2-chatgpt.md (chatgpt/levels-146-review2 562edda3 から)。回 1 (仕組みの中心の 4 ファイルを全体)・
  回 4 (検定の補助) は所見なし、回 2・回 3 に 1 件ずつ。どちらも実行して確かめた。
- **C2-1 (ChatGPT は high、私の判定は誤りではない・記録だけ)**: 式の形の coxph の id は値を文字にしてまとめる (1 と "1" が同じ対象者、
  nId 3)、配列の形は値と型で区別する (nId 6)。これはライブラリ全体の約束と同じ: 式の形は modelFrame が値を R の as.character の
  規則で文字にする (R でも c(1, "1") は同じ "1")、配列の形の群のラベルは値そのもの (Map<GroupLabel>)。coxph の id だけ変えると
  ほかの群のラベルと食い違うので変えない。
- **C3-1 (本物)**: emmeans・emtrends の両辺の式 ("pairwise ~ g") のリストに dataUsage がないのに、型 EmmList・EmtrendsList は
  DataUsageResult を継いでいた。リストにも付けると、R の emm_list と同じく欄を順に取り出す使い方 (Object.keys など) で
  グリッドと取り違える (既存の試験 4 件が Object.keys で落ちた) → U2 の「欄を足すと値と区別できない結果には付けない」に従い、
  リストには付けず、型から DataUsageResult を外して TSDoc に「各グリッドが数を持つ」と書いた。scaffold で契約 2 件を追随、
  日本語の API 2 件、試験 (test/dataUsage146.test.ts: リストの鍵は 2 つ、グリッドに数)。
- (b2) format の改善を 2 体目の ChatGPT に (ユーザーの提案 2026-12-17): chatgpt/levels-146-b2 (a29366b1a3a9ec0a16a022e6c6751cba94c4a5cd)、指示書 briefs/levels/chatgpt-b2.ja.md、依頼文 experiments/levels146-chatgpt-request-b2.ja.md。区切り 1 表の汎用・glmSummary の coefNames・forecast → 2 cuminc・metaSubgroup → 3 studlab・trimfill と backtransf → 4 仕上げ。
- rstats-ui 0.2.0 の側の指示書と一時ブランチを用意 (rstats-ui の repo の chatgpt/ui-146 21786e9d、指示書 experiments/ui-146/chatgpt-brief.ja.md、依頼文 experiments/levels146-chatgpt-request-ui-146.ja.md)。ChatGPT の手が空いたら渡す。区切り 4 (評価器の移植) は仕様の側の評価器が確定してから。rstats-ui の metadata/・locales/ は 1.46.0 の公開の後に私が作り直す (build-metadata.mjs は公開済みのタグを要る)。

## 2026-12-17 (セッション 86、メイン) — (c)・(d) の仕様の側 (ChatGPT) の完了と取り込み

- ChatGPT (chatgpt/levels-146-spec) と check-1〜9 の往復 (検査は私: experiments/levels146/chatgpt-tools/run-checks.sh)。区切り A 仕組み・
  B 役割と尺度・C 判定式。C は定型文の理由で逃げたので 3 回見直させた (式 256 → 587 → 950 → 906 (外れを未対応に戻した))。
  私の小さな直し: anyGreater の引数の数 (check-9)。評価器はこの版で確定 (語彙 15 の述語と四則演算、Q2 の与えていない入力の規則)。
- 結果: 役割と尺度 728 欄・columnRoles 94・mapKey role 38、エラーの条件 2597 件すべてに式 906 (verified 752) か判定できない理由
  1691 (choice-validation 610 はフォームの検査が拾う)。正しい呼び出しのない overload の 151 件と外れ 3 件は verified にならず警告どまり
  (私の決定、P5)。
- 取り込み: merge 70f03e7be、apply-overlays → verify-preflight --write → apply-overlays で契約に verified を写した。spec:validate・
  scaffold --check・spec:ui-metadata (schema) 通過。
- Choices Q1〜Q4 (Q1 selector の範囲、Q2 与えていない入力、Q3 述語、Q4 四則演算) はユーザーの確認待ち (ChatGPT の報告
  experiments/levels146/11-cd/chatgpt-report.md)。
- Choices Q1〜Q4 はユーザーがすべて確定 (2026-12-17)。

## 2026-12-17 (セッション 86、メイン) — rstats-ui 0.2.0 の実装 (ChatGPT) の完了

- rstats-ui の repo の chatgpt/ui-146 (先端 16bd21fa)、check-1〜7。区切り 1 型・役割と尺度・列の尺度の推定 (R9)・列の絞り込み、
  2 level-pair-picker・level-order-picker と入力エラー、3 preflight (判定式を除く)、4 サンプルの画面・案内・CHANGELOG と評価器の移植
  (src/preflightExpr.ts)。typecheck・試験 188・ブラウザの試験は通過。新しい文は私が訳の記憶と locales/ に入れた (日本語は既存の
  書き方に合わせて直した)。test/ui146.browser.mjs は 1.46.0 のメタデータとパッケージが要るので公開の後に流す。
- 公開の手順 (私): rStats.js 1.46.0 の公開 → rstats-ui の metadata/・locales/ の作り直し (build-metadata.mjs、公開済みのタグ) →
  依存の版 → ui146.browser → chatgpt/ui-146 を main に → 0.2.0。
- rstats-ui 0.2.0 の独立レビューを手の空いた ChatGPT に (ユーザーの決定 2026-12-17): rstats-ui の chatgpt/ui-146-review (c414c2839377484c4cde97f989dfa290b4a319e3)、指示書 experiments/ui-146/review-brief.ja.md、依頼文 experiments/levels146-chatgpt-request-ui-review.ja.md。

## 2026-12-17 (セッション 86、メイン) — (b2) の完了と取り込み、rstats-ui の独立レビュー

- (b2): ChatGPT (chatgpt/levels-146-b2、check-1〜5)。metagen のスナップショットは、情報 (重み・予測区間・SE・方法の行) が消えていたので
  一度見送って戻させた。残り (方法の行の見出しを訳す語に、prediction の 8 言語、日本語の API の古い印、スナップショット) は私が仕上げた。
  metagen に sm (V6、私の決定)。merge (b2) と scaffold の追随 (d46afef1)。全体の試験 (Node 24・22) を流し中。
- rstats-ui の独立レビュー (別の会話の ChatGPT、chatgpt/ui-146-review 59031aae): 6 件のうち本物 3 件 (R2 推定の条件で止める、
  R4 式の列の並びにない値、R5 列の読み直し) をユーザーの決定で私が直した (chatgpt/ui-146 cce49f1b、check-8)。R1・R3・R6 は設計どおり。
  ついでにサンプルが式の列の levels の部品を出せない誤りも直した (resolveUiDefinition は keysFrom の levels をアプリに任せる方針)。
- (b2) の独立レビューを ui の会話の ChatGPT に (ユーザーの決定 2026-12-17): chatgpt/levels-146-review-b2 (6258002f5d292776b6ae93fb6f27d375fd1119f2)、指示書 briefs/levels/chatgpt-review-b2fmt.ja.md、差分は (b2) の merge の前 (ab7f4193) から e3252be9 までの src。
- (b2) の独立レビュー (ui の会話の ChatGPT、chatgpt/levels-146-review-b2 b5e06076、experiments/levels146/12-b2/review-chatgpt.md):
  所見 1 件 F1 (確実、実行して再現): Mantel-Haenszel・Peto の fit に studlab を与えると metainf・metacum が "studlab must have the same
  length" で止まる (refitOf が全研究のラベルを部分集合の当てはめ直しに渡す)。ラベルを当てはめ直す行に合わせて直した (metaextra.ts)、
  試験 (formatB2146-stage3: MH・Peto でラベルが残り TE がラベルなしと同じ)。ほかの 6 項目は所見なし。
