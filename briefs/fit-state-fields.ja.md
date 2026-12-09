# 指示書: fit に付随する状態を WeakMap から結果オブジェクトへ移す (移植性)

作成 2026-12-10 (Claude、rStats.cpp 側のセッションから)。基準は origin/main `5b4aa183` (1.40.2)。ブランチ名・Issue 番号は依頼の文で指定します。

## 0. なぜやるか

rStats.js は、fit (lm、glm、lmer、coxph、…) に付随する情報 (formula の情報、使った行、QR の重みの指数、内部状態、
キャッシュ) を結果オブジェクトの中ではなく、モジュール内の `WeakMap` に **オブジェクトそのものを鍵として** 保存している
(39 箇所、下の一覧)。`predict(fit, …)` や `lmerAnova(fit)` は受け取った fit で WeakMap を引く。

この形は他言語への移植で最も扱いにくい:

- 鍵がオブジェクトの同一性 (参照) なので、移植先で「すべてのオブジェクト型の値が参照として振る舞う」必要がある。C++ 移植
  (rStats.cpp、TypeScript → C++ の機械変換) では、`unknown` / `object` 型を経由した値がコピーになる経路があり、同一性が
  崩れる。別の言語に移すたびに同じ問題が出る
- 記録・再生のテスト (rStats.js の vitest の呼び出しを JSON で記録し、移植側で再生して比較) では、JSON から復元した fit で
  WeakMap を引けないため、約 1,400 呼び出し (lmerAnova、emmeans、predict の formula 版、glmHatvalues など) が検証できない
- `sharedWeakMap` (`src/internal/sharedWeakMap.ts`) が存在する理由 (バンドル間で WeakMap が共有されず、`dist/rstats.js` の
  lm の fit を `dist/emmeans.js` の emmeans に渡すと formula の情報が消える) も、状態が fit の中にあれば根本から消える

状態が結果オブジェクトの中にあれば、JSON にして渡しても壊れず、どの言語でも「struct のフィールド」で済む。

## 1. 書き込んでよい場所 (これ以外には書かない)

- 依頼の文で指定するブランチだけ。main には push もコミットもしない
- `src/` の下の一覧 (§3) に挙げたファイルと、新しい共通ヘルパー 1 ファイル (`src/internal/fitState.ts` を提案)、`src/internal/sharedWeakMap.ts` (最後に削除)
- テスト: 一覧の機能の既存テストの **期待値の修正** と、新しいテスト `test/fitState.test.ts` (§6)
- `CHANGELOG.md` の `## Unreleased` (無ければ作る)、`docs/differences-from-r.md`・`docs/ja/differences-from-r.md` は **変えない** (R との違いは増えない)
- 書かない: `HANDOFF.md`、`test/fixtures/`、生成のブロック (`*_KEYS`・`checkOptions` の import と呼び出しの行)、`docs/r-functions*`、`demo/`、`scripts/`、`.github/`、`package.json`
- 関数の名前・引数・**既存の戻り値のフィールド** は変えない。足すだけ

## 2. 方針 (決定済みの部分と、作業者が選ぶ部分)

### 2.1 置き場所は結果オブジェクトの中

WeakMap を無くし、状態は fit を作る関数が fit の **自分のプロパティ** として付ける。読む側はプロパティを読む。
`sharedWeakMap` は最後に削除する (使う場所が無くなる)。

### 2.2 プロパティの見え方は 2 通り。値の性質で選ぶ

| 種類 | 見え方 | 使う場合 |
|---|---|---|
| **A. 明示的なフィールド** (列挙される、JSON に出る、`{ ...fit }` で写る) | 結果の型 (interface) にフィールドを足し、TSDoc に `@internal` ではなく「後続の関数が使う」と書く | 値が **平文のデータ** (数値、配列、文字列、それらのオブジェクト) で、後続の呼び出しに **必要な情報** のとき。例: formula の情報、使った行、重みの指数、分散行列 |
| **B. 隠しプロパティ** (`Object.defineProperty(fit, key, { value, enumerable: false, configurable: true })`。列挙されず、JSON に出ず、`{ ...fit }` で **写らない**) | 共通ヘルパー `attachState(fit, name, value)` / `stateOf(fit, name)` 経由 (§4) | 値が **関数 (クロージャ) や巨大な作業領域** で JSON にならないとき、または純粋な **キャッシュ** (無くても同じ結果を計算し直せる) のとき。例: lmer の内部状態、スパース系のキャッシュ、Kenward-Roger のキャッシュ |

A が本命。B は「A にできない理由」があるときだけ使い、一覧 (§3) の「提案」欄に無い所で B を選ぶなら報告に理由を書く。
A の値が大きい (model frame の写しなど) ときも A にする。lm / glm の結果は既に `model` (設計行列や応答) を持っていて、
R の lm オブジェクトが model frame を持つのと同じ考え方である。

### 2.3 挙動の変化

- 「fit のコピーを渡すとエラー (`… must be a result returned by lmer (not a copy of one)`)」は、A のフィールドにした所では
  **コピーでも動く** ようになる。これは意図した変化で、その旨を CHANGELOG に書く。B のままの所 (lmer の内部状態など) は
  従来どおりエラー。既存のテストで `{ ...fit }` が TypeError になることを確かめている所 (例 `test/glmerSummary.test.ts`
  の「needs the result of glmer itself (not a copy …)」) は、その fit の状態が A になったなら期待値を「動く」に変え、
  B のままなら残す
- 結果の形が増える (A のフィールドが増える)。`toEqual` で結果全体を比べているテストは、新しいフィールドの分だけ期待値を
  直す。**既存のフィールドの値は 1 つも変わらない** ことを、修正の前後で全テストを流して確かめる (fixtures は触らない)
- 数値は一切変わらない。変わったらそれはバグ

### 2.4 名前の付け方

- A のフィールド名: 保存している値を表す名前 (`formulaInfo`、`inputRows`、`usedRows`、`qrWeightExponent`、`residualInputs`、
  `survInfo`、`measure`、`refit`、`tables`、`scaledTable` …)。既存のフィールドと衝突しないことを型で確かめる
- B のキー名: `Symbol.for("rstats.js:<name>")`。ヘルパーの中だけで扱う

## 3. 一覧 (39 の WeakMap と 6 の隠しプロパティ)

書き手 (set) と読み手 (get / has) は `src/` の関数名。「提案」は §2.2 の A / B。
B の提案は、値に関数や巨大な作業領域が入っている (入っていそうな) もの、または純粋なキャッシュ。実物の型を確かめて違えば A にする。

### 3.1 formula の情報と入力の行 (lm / glm / 共通)

| 場所 | 鍵 → 値 | 書き手 | 読み手 | 提案 |
|---|---|---|---|---|
| `src/models/formulaPredict.ts:33` `INFO` (shared) | fit → `FormulaModelInfo` (parsed、design、frame data、contrasts、offsetColumn) | `attachFormulaInfo` (lm.ts、glm.ts、他の formula 版から) | `formulaInfoOf`、`predictionState` | A: `formulaInfo` |
| `src/models/formulaPredict.ts:110` `STATES` (shared) | fit → `FormulaState` (poly / ns / bs などの呼び出しの状態) | `setFormulaState` | `predictionState` | A: `formulaState` |
| `src/models/inputRows.ts:10` `INPUT_ROWS` | fit → number (入力の行数) | `setInputRowCount` | `inputRowCount` | A: `inputRows` |
| `src/models/glm.ts:962` `USED_ROWS` (shared) | GlmResult → boolean[] (使った行) | `withUsedRows` | `glmFormula`、`unscaledResult`、`glmHatvalues`、`glmQrRows` | A: `usedRows` |
| `src/models/lm.ts:424` `QR_WEIGHT_EXPONENT` (shared) | QR → number (重みのスケールの指数) | `fitLmUnit` | `qrWeightExponent`、`predict` | A: QR オブジェクトに `weightExponent` |
| `src/models/fitOptions.ts:8,12` (隠しプロパティ `Symbol.for("rstats.js fit options")`) | fit → 与えられた options の凍結コピー | `setFitOptions` | `fitOptions` | A: `fitOptions` (または B のヘルパーに統一) |
| `src/models/glm.ts:844,953` (隠しプロパティ `scaled`) | GlmFormulaResult / GlmResult → スケール済みの fit | `glmFormula`、`unscaledResult` | `scaledView` | B のヘルパーに統一 (値は fit で大きい。平文なので A も可) |

### 3.2 生存時間解析

| 場所 | 鍵 → 値 | 書き手 | 読み手 | 提案 |
|---|---|---|---|---|
| `src/models/survivalFormula.ts:430` `SURV_INFO` | fit → `SurvFormulaInfo` | `attachSurvInfo` | `survInfoOf` | A: `survInfo` |
| `src/models/coxph.ts:852` `COX_RESIDUAL_INPUTS` (shared、export) | fit → `CoxphResidualInputs` | `coxph`、`coxphFormula` (3 箇所) | `coxphResiduals` (coxphResiduals.ts) | A: `residualInputs` |
| `src/models/coxph.ts:1104` `COX_FRAMES` (shared) | fit → { frame, options } | `coxphFormula` | `coxphFrameOf` | A: `frame` と `fitOptions` に分ける (options は 3.1 の fitOptions と統一) |
| `src/models/coxph.ts:1644,1649` (隠しプロパティ `varUnits`、`coxZphData`) | result → 単位・スケール、coxZph 用のデータ | `coxph` の仕上げ | `coxZph` ほか | A (平文) |
| `src/models/coxme.ts:1101` (隠しプロパティ `varUnits`) | result → 単位・スケール | `fitCoxme` | 同上 | A |
| `src/models/coxme.ts:1121` `FITS` (shared) | fit → { lhs, fixedTerms, strataTerms, bars, data, options } | `fitCoxme` | `coxmeAnova` | A: `formulaInfo` 相当 (3.1 と形を揃える) |
| `src/models/survreg.ts:234` `survregNumericState` | SurvregResult → { V, xExponent } | `responseUnscaled`、`survregArraysAsIs` | `survregScaledState`、`survregPredict`、`survregResiduals` | A: `numericState` |
| `src/models/survSplit.ts:245` `TMERGE` (shared) | **データフレーム (列のオブジェクト)** → `TmergeState` (eventVars、名前、counts: 平文) | `tmerge` | `tmergeCounts`、`tmerge` | 戻り値はデータフレームなので列として持てない。B (データフレームのオブジェクトに隠しプロパティ。列の列挙に影響しない) |
| `src/models/tobit.ts:12` `waldState` | fit → { V, exponent, b } | `tobit` | `tobitSummary` | A |

### 3.3 混合モデル (lmer / glmer)

| 場所 | 鍵 → 値 | 書き手 | 読み手 | 提案 |
|---|---|---|---|---|
| `src/models/lmer.ts:467` `internalsByFit` | LmerResult → `LmerInternals` (structure、data、snapshot、theta、beta …) | `lmerWithCriterion` | `lmerInternals` | 型を見ると平文 (関数は無い) なので A 可 (`internals`)。ただし data の写しを含み大きい。大きさを理由に B にするなら報告に書く |
| `src/models/glmer.ts:257` `internalsByFit` | GlmerResult → `GlmerInternals` (structure、data、snapshot、options、theta、beta) | `fitGlmer` | `isGlmerFit`、`glmerInternals` | lmer と同じ (A 可、大きさで B も可)。`isGlmerFit` は `"internals" in fit` などに置き換える |
| `src/models/lmerTest.ts:74` `satterthwaiteByFit` | LmerResult → `LmerSatterthwaite` | `lmerSatterthwaite` | `lmerSatterthwaite` | B (キャッシュ) |
| `src/models/kenwardRoger.ts:56` `CACHE` | LmerResult → `KenwardRoger` (`ddf` は関数) | `kenwardRoger` | `kenwardRoger` | B (キャッシュで、関数を含む) |
| `src/models/mixedConfint.ts:609` `lmerCache` | LmerResult → Map<number, IntervalCache> | `confintLmerImpl` | 同 | B (キャッシュ) |
| `src/models/mixedDeviance.ts:154` `systemCache` | MixedModelStructure → `SparseSystem` | `sparseSystemOf` | 同 | B (キャッシュ) |

### 3.4 順序・最尤・平滑化

| 場所 | 鍵 → 値 | 書き手 | 読み手 | 提案 |
|---|---|---|---|---|
| `src/models/clm.ts:208` `STATE` | ClmResult → `ClmState` (problem、psi、free、vInternal、exps、M、cov: 平文) | `clm` | `clmState`、`stateOf`、`isClmFit` | A: `state` (`isClmFit` は `"state" in fit` に) |
| `src/models/clmm.ts:183` `STATE` | ClmmResult → `ClmmState` (problem、A、q、psi、cov、exps、nFixed、covNames: 平文) | `clmm` | `clmmState`、`stateOf` | A: `state` |
| `src/models/mle.ts:96` `STATE` | MleFit → `MleState` (`f` は負の対数尤度の関数) | `mle` | `mleProfile`、`mleConfint` | B (関数を含む。`f` 以外の平文の部分だけ A にしてもよい) |
| `src/models/polr.ts:835` `COVARIANCE` | PolrResult → number[][] | `polr` | `polrSummary`、`polrVcov`、`polrConfint` | A: `vcov` (R の polr は vcov() で出す) |
| `src/models/polr.ts:573` `CENTRED` | `PolrModel` → number[][] (中心化した x) | `centredModelX`、`polr` | `centredModelX` | キャッシュ (model から毎回作れる)。B にするか、キャッシュを止めて毎回計算する |
| `src/models/betareg.ts:41` `standardErrors` | fit → number[] | `betareg` | `betaregSummary`、`betaregConfint` | A: `standardErrors` |
| `src/smoothing/loess.ts:118` `STATE` | LoessResult → `LoessState` | `loess` | `predictLoess` | A (平文なら。loess の予測に要る kd 木などは配列で表せる) |
| `src/models/emmGrid.ts:111` `MODEL` | fit → `EmmModel` (bhat、cov、nullBasis …: 平文) | `emmModelOf` | `emmModelOf` | キャッシュ (fit から毎回作れる)。B にするか、キャッシュを止めて毎回作るかのどちらか。fit は他モジュールの結果なので A にはしない |

### 3.5 分散分析の表とサンドイッチ分散

| 場所 | 鍵 → 値 | 書き手 | 読み手 | 提案 |
|---|---|---|---|---|
| `src/models/scaledTables.ts:18` `scaledTables` (export) | 表のオブジェクト (AnovaTable など) → `ScaledTable` または配列 | `sequentialTable`、`anova`、`aovSummary`、`aovEz` (2)、`aovStrataFit` | `anovaEffectSize`、`strataEffectSize` (effectSize.ts)、`anova`、`aovSummary` | A: 表に `scaled` |
| `src/models/sandwich.ts:245` `scaledVcovs` (export) | **行列 `number[][]` そのもの** → { mant, exp } | `withScale` | `rescaled`、`scaledStandardError` | 鍵が配列なので A のフィールドは付けられない。案: (1) 配列に B の隠しプロパティ (JS では可能だが、移植先で「配列に付随する値」は扱いにくい)、(2) `mant` と `exp` を返す内部関数に分け、スケールの情報は呼び出し側 (fit やテーブル) のフィールドに置く。(2) を優先し、難しければ (1) と理由を報告 |
| `src/models/aovStrataTables.ts:38` `strataState` (export) | fit → `StrataState` | `aovStrataFit` | `stateOf` (aovTables.ts) | A |
| `src/models/anovaSequential.ts:148` `strataSummaryWarnings` (export) | AovStrataFit → string[] | `aovStrataFit` | `aovSummary` | A: `summaryWarnings` |

### 3.6 メタ解析

| 場所 | 鍵 → 値 | 書き手 | 読み手 | 提案 |
|---|---|---|---|---|
| `src/internal/metaRefit.ts:16` `META_REFITS` (shared、export) | result → `MetaRefit` (**関数**: 行の部分集合で再フィット) | `metabin`、`metainc` | `sequenceOf` (metaextra.ts) | B。または関数の代わりに「再フィットに要る入力 (元の表と options)」を A のフィールドにして `sequenceOf` が再フィットを呼ぶ形に (移植にはこちらが良い) |
| `src/meta/rmaMh.ts:27` `TABLES` (shared) | RmaMhResult → `RmaTables` | `finish` | `rmaTablesOf` | A: `tables` |
| `src/meta/rmaMv.ts:291` `MODELS` (shared) | RmaMvResult → `RmaMvModel` (y、V、X、theta、params …: 平文、Float64Array を含む) | `rmaMv` | `rmaMvModel` | A: `model` |
| `src/models/metaAnalysis.ts:1205` `RMA_MEASURE` (shared) | result → `EscalcMeasure` | `rma` | `rmaMeasureOf` | A: `measure` |

### 3.7 ROC と時系列

| 場所 | 鍵 → 値 | 書き手 | 読み手 | 提案 |
|---|---|---|---|---|
| `src/htest/roc.ts:125` `ROC_DATA` | RocResult → `RocData` | `buildRoc` | `rocData` | A: `data` (元の値と群) |
| `src/htest/timeROC.ts:177` `fitData` | result → { time, delta } | `timeROC` | `timeROCCompare` | A |
| `src/timeseries/arima.ts:552` `ARIMA_SCALED` | result → { fit, c } | `unscaleArima`、`registerScaledArima` | `scaledArima`、`predictArima` | A: `scaled` (3.1 の glm の `scaled` と同じ考え) |
| `src/timeseries/ets.ts:532` `ETS_SCALED` | EtsResult → { fit, c, sh } | `unscaleFit` | `forecastEts` | A: `scaled` |
| `src/timeseries/statsTs.ts:255` `AR_SCALED` | ArResult → { varPred, c } | `ar` | `predictAr` | A: `scaled` |

### 3.8 WeakMap ではないが同じ性質のもの

| 場所 | 内容 | 扱い |
|---|---|---|
| `src/internal/warnings.ts:27,67` | 警告ハンドラを `globalThis[Symbol.for(HANDLER_KEY)]` に置く | 対象外 (モジュールの状態で、fit に付随しない)。そのまま |
| `src/descriptive/dataFrames.ts:69,105` | `__proto__` 列のための defineProperty、欠測の印の Symbol | 対象外。そのまま |

## 4. 共通ヘルパー (B の実装、1 ファイル)

`src/internal/fitState.ts` (名前は提案):

```ts
/** 結果オブジェクトに付随する状態 (列挙されず、JSON に出ず、スプレッドで写らない) */
export function attachState<T>(target: object, name: string, value: T): void;  // defineProperty, enumerable: false, configurable: true
export function stateOf<T>(target: object, name: string): T | undefined;
```

キーは `Symbol.for("rstats.js:" + name)`。既存の `fitOptions.ts`、glm の `scaled`、coxph / coxme の `varUnits`・`coxZphData`
もこのヘルパーに寄せる (A にするものは寄せない)。`sharedWeakMap` は全部の置き換えが済んだら削除し、export していた
`META_REFITS`・`COX_RESIDUAL_INPUTS`・`scaledTables`・`scaledVcovs`・`strataState`・`strataSummaryWarnings` の import 先も直す。

## 5. 進め方

1. §3 の順 (3.1 → 3.7) に、1 節ごとに (a) 値の型を確かめて A / B を決める、(b) 書き手が結果に付ける、(c) 読み手がそこから読む、
   (d) WeakMap の宣言を消す、(e) その節の機能のテストを流す。1 節 = 1 コミット
2. A にした所は、結果の interface にフィールドを足し、TSDoc に「`predict` / `anova` などが使う。R には対応する要素は無い」と書く。
   `docs/api-reference.md` などの生成物は触らない (こちらで生成する)
3. 最後に `sharedWeakMap.ts` を削除し、`grep -rn "WeakMap\|sharedWeakMap" src/` が 0 件 (§3.8 を除く) になることを確かめる
4. CHANGELOG の `## Unreleased` に、A にしたフィールドの一覧 (結果の型ごと) と「fit のコピーを渡しても動くようになった」機能の一覧を書く
5. 全テスト (`npm test`) と型検査 (`npm run typecheck` 相当) が通ること。フィクスチャの値は変わらない

## 6. 新しいテスト `test/fitState.test.ts`

- A の代表 (lm の formula 版、glm、coxph、polr、rma): `JSON.parse(JSON.stringify(fit))` を後続の関数 (`predict`、`anova`、`coxphResiduals`、`polrSummary`、…) に渡しても元の fit と同じ結果になる
- `{ ...fit }` でも同じ結果になる
- B の代表 (lmer): `stateOf` が付いていること、`{ ...fit }` を渡すと従来どおり TypeError
- 別バンドル間の共有 (`sharedWeakMap` の存在理由) の代わり: `dist/` を使うテストがあれば、lm の fit を別の入口の `emmeans` に渡す
  テストを 1 つ (無ければ省く)

## 7. 報告に書くこと

- 各 WeakMap について、A / B のどちらにしたかと、提案と違えた理由
- 結果の形が変わった型と足したフィールドの一覧
- 期待値を直したテストの一覧 (ファイルと理由)
- コピーで動くようになった機能の一覧
- 全テストの結果 (件数)、`grep -rn "WeakMap" src/` の結果

## 8. クリーンルーム (いつも通り)

R の GPL のソースは読まない・思い出して書かない。この作業は数値を変えないので R との照合は要らないが、§6 のテストで
「元の fit と同じ結果」を確かめる。ウェブ検索は使わない。
