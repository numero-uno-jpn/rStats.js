# 1.45.0: rStats-CS (共通仕様) を全関数に — 作業の記録

計画: ~/.claude/plans/expressive-splashing-quilt.md (ユーザーの承認 2026-12-15)。作業ブランチ dev/cs-1.45 (手元だけ、worktree
.claude/worktrees/cs145)。UI の実行部分は別の repo (rstats-ui) へ (ユーザーの決定)。

## 2026-12-15 (セッション 83) — A1 取り込み

- 元のブランチ docs/rstats-common-spec-plan (外部のエージェント、1543 コミット、土台 0eb28f34 = 1.44.3 の記録、HEAD 8cc0727b) の
  点検: src の UI 以外 125 ファイルは型と TSDoc だけ (esbuild で型を除いた JS を新旧で比べ、違うのは api-reference.ts の ui の
  export だけ)。手元で typecheck・UI の試験 87・spec:validate・生成・サンプルのビルドは通り、ブラウザの試験だけ落ちた
  (既定値の初期値をそのまま渡し、emmeans の mode "latent" が lmer に渡る)。
- 取り込んだもの: spec/rstats-cs (generated/ は .gitignore)、scripts/rstats-cs (UI 専用の validate-ui-locales・copy-ui-metadata は
  除く)、src の TSDoc と型の名前付け、設計の記録 docs/design → briefs/cs/ (参照も書き換え)。
- 入れなかったもの: src/ui・entries/ui・api-reference の ui・/ui と /ui-metadata の export・prepack の変更・examples・UI の試験・
  UI の workflow 2 本・README と llms.txt の UI の節・scripts/areas.mjs の "ui"。
- ajv-cli@5.0.0 の npx (古い glob・js-yaml を毎回取得) をやめ、devDependency の ajv@8 で scripts/rstats-cs/ajv-validate.mjs。
  @typescript/typescript6 (抽出が使う compiler API) を devDependency に。ci.yml に spec:validate の 1 段。
- option-keys.mjs --write で metaother.ts の鍵の並びだけ変わった (interface の extends で自分の欄が先)。動作は同じ。
- 確認: typecheck、spec:validate (88 関数)、spec:ui-gaps (923 関数・不足のある入力欄 5417)、meta と選択肢の試験 16 ファイル。

## 2026-12-15 — A2 足場 (scaffold、エージェント)

- scripts/rstats-cs/scaffold.mjs (npm run spec:scaffold = spec:ui-metadata の後に実行): 公開の全 923 関数に仕様と catalog の
  項目を書く。入力は ui-api-metadata.json の TypeScript・TSDoc の部分だけ (契約から写した部分は読まない)、TypeScript の
  program (実装の options の既定値の literal、check-exports と同じ読み方)、test/**/*.test.ts、test/comparisons.json、
  test/fixtures/fuzz1351/。2 回目は差分なし (--check で確かめる、変わるなら exit 1)。
- 機械で埋めるもの: id (rstats.<prefix>.<kebab>、既存の 4 分野は既存の名前と置き場、ほかは export の subpath の名前。
  anova/Anova・icc/ICC は大文字を含む方に -upper)、overload・引数 (位置・必須・rest・既定値の literal)・options の欄
  (入れ子は 2 段まで)・型・結果の型・tsType/tsSignature・実装 (symbol・source・subpaths)・TSDoc (summary と引数・欄の説明、
  @category/@example/@returns/@throws は documentation.tsdoc にそのまま)・検証の参照 (tests: 関数を import して使う試験、
  comparisons/comparisonExempt: comparisons.json の項目、fuzz: fuzz1351 の実験・R の関数名・件数。R の名前と関数の対応は
  fuzz1351 の試験の振り分け表 (鍵・case・=== の分岐) を TS の構文木で読む)。
- 由来の仕組み: 書いた object ごとに provenance ({欄: 由来}) と pending (判断の要る欄)。由来 typescript・tsdoc・scaffold は
  毎回作り直し、記録のない欄は human、human・llm・verified は残す。手書きの object には足跡 (tsType・tsSignature・rest・
  subpaths・comparisons・comparisonExempt・fuzz) だけを足し、既定値・説明などの空きは埋めない (手書きの順も保つ)。pending は
  欄が空か機械の値の間は消えない (human・llm・verified で書けば消える)。TypeScript から消えた引数・欄・overload は、機械の
  値だけなら作り直しで消え、そうでなければ drift として報告しファイルを書き換えない (--accept-drift で消す)。手書きの値が
  TypeScript と違えば (位置・必須・rest・literal の既定値) 報告だけ。catalog の status に scaffold を足した (835 件)。
- schema: function に $defs の source・provenance・pending (各 object に任意で)、引数の rest・tsType、欄の tsType・
  defaultExpression、overload の tsSignature、実装の subpaths、verification の comparisons・comparisonExempt・fuzz、
  documentation を閉じた形に。common-types の kind に opaque。
- 型の対応: 手書き 88 件で著者が選んだ組 (TypeScript の文字列が同じなら全員一致のものだけ、基本型は除く) → 構造 (数・
  文字列・真偽・null・ベクトル・行の行列と、その和) → ui-presets (VectorOrMatrix は numeric-vector-or-rows に上書き) →
  fallback。新しい共有の型 6: typescript-type (fallback、kind opaque、tsType が型を運ぶ)、numeric-scalar-or-vector・
  string-scalar-or-vector・numeric-vector-or-rows・string-or-number・label-vector (既存の同じ形の型は説明が関数固有だったため)。
  数: 引数 2499 のうち fallback 454 + options を持つ fallback 683、欄 3533 のうち fallback 330、結果 1036 のうち fallback 644
  (結果の型は文字列からの対応だけ)。fallback の型の文字列は 758 種類。
- tsType・tsSignature は union と intersection の並びを整列した正規形 (scripts/rstats-cs/lib/type-text.mjs)。checker の並びは
  program ごとに違い、inventory と check-exports で一致しなかったため。
- 数: 923 関数、1036 overload、2499 引数、3533 欄。試験の参照のない関数 0、comparisons.json にない関数 0 (exempt 17)、fuzz1351 の
  件のない関数 150。pending: semantics.details・errors・interface 各 835、結果の fields 587、引数の constraints 1592、欄の
  conditional・constraints 各 3212、説明なし 引数 276・欄 83、overload の説明 177、既定値 8。
- 検証: check-exports は全公開関数に仕様があること、tsType・tsSignature (6931 件)・rest・全引数の options の欄を TypeScript と
  比べる (既定値が pending の欄は比べない、7 件)。validate は provenance の名前が実在の欄か、pending の欄に human・llm・
  verified の値がないか、fallback に tsType があるか、新しい参照のファイルの存在。test-bootstrap に変異試験 4 つ。
  build-ui-metadata は由来が機械の契約の値を契約として扱わない (TSDoc の既定値が "contract" に化けた)。共通の部分を
  scripts/rstats-cs/lib/ts-program.mjs に。spec:validate は 11 秒 (前は 5.7 秒、check-exports 1.6 秒、test-bootstrap 4.7 秒)。
- 手書き 88 件: 機械の欄と provenance を除くと HEAD と同一 (pweibull・qweibull は空白の行だけ整形)。足したのは tsType 552・
  tsSignature 97・subpaths 88・comparisons 88・fuzz 83・documentation 88。
- 残り・要確認: TSDoc と実装の既定値が違う 4 関数 (escalc add、forwardsolve upperTri、kappa norm、survregPredict type: 実装を
  採用)、型に合わない既定値 8 件 (null の番兵・tmerge tstart の "default 0" など、pending)。tTest の formula の overload の
  paired は手書きで意図的に外してあり drift の警告が 1 件出続ける。結果の fields (587) は抽出していない。Node 22 では未実行。

## 2026-12-15 (セッション 83) — sampleInt の確保の順 (SI1)

- ユーザーの別マシン (rStats-Studio 開発用) の未 push のコミット bb533c99 の指摘 (ブランチ keep/sampleInt-alloc、こちらには
  取り込まず書き直した、ユーザーの了承)。sampleInt1 の重みなし・非復元で `new Array(k)` が n < 2^31 の検査より前にあり、
  k ≥ 2^32 (`sampleInt(2**32)`、`sampleInt(2**33, { size: 2**32 + 1 })`) で V8 の "Invalid array length" が先に出た。
  2^31 ≤ k < 2^32 は sparse な配列で通り、正しいエラーだった。値と乱数は不変 (修正前の main と同じ抽出を試験で確認)。
- 修正: 復元の経路は自分で確保、非復元は検査の後で確保。試験 test/sampleIntAlloc145.test.ts (修正前で 2 件落ちることを確認)。
  CHANGELOG 1.45.0、台帳 SI1 (since 0.8.0 = 検査が入った版)。1.44.8 は出さず 1.45.0 に入れる (ユーザーの了承)。

## 2026-12-15 — A3 LLM の記入と A4 照合の道具、3 モデルの試行 (エージェント)

- scripts/rstats-cs/llm-fill.mjs (A3): 関数ごとに 1 つの prompt。材料はこの repo の文だけ (TSDoc の要約・引数と欄の説明・
  @throws・@example、TypeScript の型、docs/ja/api の訳 (英文の一致で引く)、入力を検査する実装の行、引数の型を返す他の公開関数の
  署名と例)。system prompt は固定 (provider の cache 用) でクリーンルームの規則を毎回書く。答えは厳密な JSON (controls の label
  英日・applies・constraint・testValue・choices の説明、details、errors と発生させる呼び出し)。項目ごとに検査し、悪い項目だけ
  捨てる (answers/<名前>.json の rejected)。書くのは pending の欄だけ、由来 llm と llmModel。help は機械 (英語 TSDoc・日本語
  docs/ja/api)、widget は generated/ui-api-metadata.json から。型を言い直しただけの許容集合 (選択肢・true/false) は書かない。
  --out-dir で写しに、--dry-run で大きさだけ、--reapply で保存した答えを書き直す (呼び出しなし)。
- 検査する行の抜き出し (lib/validation-lines.mjs、構文だけ): 関数の本体の throw (`if (条件) throw …` の形) と check 系の helper
  の呼び出し、2 段まで helper・関数名を含む callee・`return f(...)` だけの委譲の先へ (checkOptions など共通の規則は prompt に 1 回)。
- OpenRouter (lib/openrouter.mjs、glm-fix.mjs の作法): 鍵は表示・記録しない、3 回まで、応答のモデルが違えば拒否、max_tokens は
  各モデルの上限 (131072 で頭打ち)、glm だけ reasoning effort low、usage.include の費用を ledger (1 行 1 呼び出し) に足し予算で止める。
- schema (加えるだけ): `llmModel`、option/argument の `conditional` に "always" (条件なし) と適用条件の式 (overload・fitClass・
  引数と欄の ID、lib/expressions.mjs、validate-expressions が llm・verified の値を検査)、制約の述語 isInteger・allInteger、
  エラー条件の `trigger` (位置引数の JSON、$num・$undefined・$call) と `observedMessage`、control と choice の `localized`
  (ja の label・help) と項目ごとの provenance。scaffold の作り直しで llm・verified の値が残り、--check で差がないことを確認。
- scripts/rstats-cs/verify-claims.mjs (A4): ライブラリを esbuild で 1 つにまとめ、関数ごとに worker、要求ごとに時間制限
  (超えたら worker を作り直す)。基準の呼び出しは @example の中の呼び出し (関数を記録係に差し替えて実行)、なければ fuzz1351 の
  試験を vitest で流し定義の module を vi.mock した記録係が引数を v8 serialize で残す。fitClass は最初の object 引数を返した
  公開関数の名前。制約: 境目の内外・非整数・集合外を、選択肢が当てはまる基準の呼び出しに入れ、外は throw・内は通ること。適用
  条件: 基準で偽なら testValue を入れて throw か結果 (数値だけの hash、選択肢の名前の欄は除く) が不変。"always" は照合不能
  (結果が変わった数だけ数える)。エラー: 呼び出しが throw し、言葉が主張と合う (含む、または語の 6 割) こと。別のエラー・engine の
  エラー・準備の呼び出しの失敗は照合不能。ラベル: 機械の点検だけ (両言語・長さ・日本語の文字・placeholder・型との矛盾)、通っても
  由来は llm のまま (verified は実行で確かめた値の意味)。
- 試行の標本 (scripts/rstats-cs/pilot-cs145.mjs の頭に規則): scaffold の関数だけ、10 群 (tests・distributions・descriptive・
  regression/glm・mixed・emmeans・multivariate・timeseries・meta・survival/other) で sha256("cs145-pilot|名前") の順、群ごとに
  1 本目は options と fuzz1351 のあるもの (emmeans 群は emmeans、survival/other は surv|cox)、2 本目は次のもの
  (distributions・regression/glm・timeseries・survival/other では fuzz1351 なし)。20 関数、fuzz なし 4・例なし 3 (fuzz の記録で照合)。
- 結果 (experiments/cs145-pilot/comparison.md、verified/refuted/unverifiable、20 関数、並行 4):

  | モデル | 成功 | 解析失敗 (試行) | label | 制約 | 適用条件 | エラー | エラーが別の throw | 費用 US$ | 時間 |
  |---|---|---|---|---|---|---|---|---|---|
  | z-ai/glm-5.3-flash | 20/20 | 0 (1) | 118/0/0 | 9/3/6 | 3/0/76 | 45/2/12 | 10 | 0.0114 | 51 秒 |
  | deepseek/deepseek-v4.1-flash-1214 | 20/20 | 0 (0) | 118/0/0 | 11/1/7 | 6/1/73 | 46/1/8 | 6 | 0.0241 | 118 秒 |
  | anthropic/claude-haiku-5.5 | 20/20 | 0 (0) | 118/0/0 | 11/1/8 | 6/0/74 | 49/0/8 | 3 | 0.0361 | 85 秒 |

  choice の説明は 3 モデルとも 52/0/0、details は 20 件とも照合不能、制約なしの主張 89〜99。費用は試行全体で US$0.0716、
  事前の試し (deepseek 2 回) を足して US$0.115。
- 否定された例: mvrnorm の n は 1 以上の整数 (glm) → 1.5 が通る。clmm の nAGQ は [-100, 100] (deepseek) → ±100.0001 が通る。
  glmResiduals の type の適用条件 "not type" (deepseek) → glm の基準で偽なのに "pearson" で結果が変わる。aov の「応答に有限でない
  値」・getRandomSeed の「種が未設定」のエラー (glm) → 投げない。emmeans の mode・rescale・lmerDf・multLevs の fitClass の条件は
  3 モデルとも lm の基準で確かめられた。
- 問題: deepseek は事前の試しで emmeans の思考が 131072 token で切れ (264 秒、US$0.04)、再試行で成功。deepseek の provider は
  呼び出しごとに替わる (StepFun など十数社)。適用条件の大半は "always" で照合できない。overload の ID が sig-01 のような名前の
  関数では overload を式に書けない (aov では "formula" と書かれ照合不能)。照合の基準は例の 1〜3 呼び出しに限られ、配列の欄に
  基準の値がないと制約は照合不能。clean な main でも scaffold --check が runif・sampleInt・setSeed の 3 件で差を出す (f433886f の
  TSDoc の変更の後に scaffold を流していない、この作業とは別)。

## 2026-12-15 (セッション 83) — A3 全件 (claude-haiku-5.5)

- ユーザーの決定: haiku-5.5、上限 $3 (流すときは同時の 4 本の超過を見込み --budget 2.85)。923 関数すべて ok (切れ 0・失敗 0)、
  $1.2964 + 埋め直し 7 関数 $0.006。答えは spec/rstats-cs/generated/llm-fill/ (git の外)。
- 流す前に直した: 答えのファイル名が関数名だと anova/Anova・icc/ICC が macOS で 1 つになる → 仕様の場所の名前に。verify-claims が
  仕様に直接書いた回の答えを探せなかった。
- 流した後に直した: spec:validate の失敗 66 件 (8 関数)。(1) validate.mjs は `options` という名前の引数の選択肢しか入力欄として
  認めていなかった (optimHess の control) → 選択肢を持つどの引数も。(2) データか選択肢を受ける引数 (zTest の y、rma の viOrOptions
  など 7 関数) の選択肢も展開され、入力欄が二重になった → llm-fill の controlsOf は最後の選択肢の引数だけを展開、7 関数の
  interface を戻して埋め直した。test-bootstrap の変異「保留の欄に LLM の値」は details がもう保留でないので保留に戻してから。
- spec:validate 通過 (条件式 4779)。

## 2026-12-15 (セッション 83) — A4 全件

- verify-claims を全件に流したら、165 関数目の後の pretty で Node ごと落ちた (n < 2^31 の主張の内側の値 ≈ 2^31 で V8 の
  "invalid table size")。worker のヒープ上限だけでは防げないので verify-all.mjs (40 関数ずつ別プロセス、落ちた塊は 1 関数ずつ、
  それでも落ちる関数は crashed と記録)。crashed: pretty、tabulate。
- 結果 (experiments/cs145-verify-summary.md): 表示名 4262 / 選択肢 1353 は機械の検査で全通過、出す条件 確かめ済み 156・誤り 7・
  確かめられず 2607 (大半は "always")、値の範囲 516・230・341、エラーの条件 2092・43・182、details 833 は確かめられず。
  1 回目の 165 関数の分の誤り (範囲 2・エラー 2) は表に入っていない (その回に消えた)。
- 直した: verify-claims が「LLM が空と答えたエラーの条件」も保留に戻し、出所を消したため 177 件で spec:validate が落ちた → 消した
  ときだけ保留に戻し機械の印 (scaffold)。177 件を修復 (167 件は llm の空に戻し、10 件は保留)。build-ui-metadata は契約の選択肢を
  manifest の形 (value・label・help・message ID) に写す (localized・provenance で manifest の schema が落ちた)。
- UI の不足 (spec:ui-gaps): 不足のある入力欄 5417 → 1749、表示名が引数名のまま 5397 → 1240、型だけ 5012 → 516、説明なし 343。
  残りの表示名は (1) options などの入れ物の欄そのもの (約 700、llm-fill は入れ物を除いた)、(2) 契約の overload と manifest の
  overload が対応しない入力欄 (source typescript、約 500: emmeans sig-02 など)。B (rstats-ui) で manifest の対応づけと合わせて直す。
- ライブラリ側の候補 (未調査): 落ちる pretty・tabulate、正しい範囲の値でエンジンの "Invalid array length" (smoothSpline nknots、
  diffinv lag・differences)、「無効のはずの値を受け付けた」約 110 件 (多くは R も NaN を返す挙動の可能性、R の probe で仕分ける)、
  試走の mvrnorm n・pairs ref・clmm nAGQ の非整数。

## 2026-12-15 (セッション 83) — 候補の仕分けの後、取り込みの文書の誤り

- 仕分けと修正 (エージェント、320da744・b3edeb2d・dc555c0a、記録 experiments/cs145-lib-log.md): LB1〜LB18、差異 D1475〜D1480。
  エージェントは全体の試験の 7 件の落ちを「既存」と報告したが、main では 4 ファイルとも通る → 取り込み (A1) の誤り。元のブランチが
  後の overload に TSDoc を足し、@category と R の名前の文が 2〜3 個になった (glmnet・rq・naiveBayes・trimWeights・cov・cor・split・
  kernapply・powerRocTest)、thetaMl・thetaMd・thetaMm の overload の順を変えた。計算のない 8 ファイルを main の版に戻し、rocVar.ts
  は LB15 を残して誤った 2 つの文書だけ外した。metacont・metainc の網羅の todo は選択肢の鍵の並び (option-keys の再生成) で
  hash が変わっただけ → fuzz-coverage.mjs --write-todo。scaffold を作り直し (TSDoc の @param が減った分)、spec:validate・typecheck 通過。

## 2026-12-15 (セッション 83) — 独立コードレビュー (Sonnet のエージェント、ユーザーの決定)

- 対象: main から実行時の動きが変わった src の 19 ファイル (型を除いた JS の比較で選んだ)、差分 experiments/cs145-review.diff、
  報告 experiments/cs145-review.md。確認 2 件:
  R1 (high) funnelPlotData の LB14 が matchChoice の結果を捨て、略記 "ran" が検査を通って common として使われた → 結果を使う。
  R2 (medium) lmDiagnosticsData の LB13 で、使う点が 2 つ以下の当てはめが既定の idN 3 でエラーになった (前は動いた) → 既定は
  点の数で切る、与えた idN の範囲外はエラー (R の plot.lm は既定でも止まる)。
- 試験 test/cs145Lib.test.ts に 2 件、plot の試験 5 ファイル通過。
- 日本語の API の訳: A1 の @param で未訳 899・古い 17 (21 ファイル)。訳し方はユーザーに確認中 (作業ツリーに extract の結果、未コミット)。

## 2026-12-15 (セッション 83) — 日本語の API の訳 (claude-haiku-5.5、ユーザーの決定)

- scripts/translate-api-ja.mjs (TRANSLATING.md と用語集を cache される system prompt に、60 件ずつ、記号の一致しない訳は書かない)。
  916 件 (未訳 899・古い 17) のうち 915 件、$0.0744。退けた 1 件 (glmerAnova の fits: 原文にないコードの印を付けた) は手で訳した。
  「X を参照。」8 件を既存の 184 件の「X を参照してください。」にそろえた。api-ja-extract: stale 0・未訳 0。記号の不一致 4 件は
  main からのもの (ewma・qcc・ScheffePostHocResult.names・mleConfint、今回は触れない)。新しい訳語 94 件は
  experiments/cs145-translate-ja-report.json (用語集への追加は未決)。抜き取り 12 件を読んで問題なし。

## 2026-12-16 — B: rstats-ui のための抽出の直し (エージェント、作業ブランチ dev/ui-meta)

rstats-ui (`~/repos/EMUYN/rstats-ui`、0.1.0) のメタデータを作るための、`scripts/rstats-cs` だけの変更。src と仕様の中身 (人・llm・verified の欄) には触れていない。`git diff v1.45.0 -- src` は空のまま。

- **overload の対応 (build-ui-metadata.mjs):** 引数の名前と位置が同じ overload が複数あると、仕様の overload が一意に決まらず 87 overload が仕様なしだった (emmeans の sig-01〜03、cor、chol、lda など)。名前と位置 → 宣言の文 (union の順を無視) → overload ID → 順番 の順に決める (`contractMatch`: names 949・signature 82・id 5)。全 1036 overload が対応した。
- **表示名:** options の入れ物は機械で "Options" / "オプション" (`labelSource: container`)。仕様の欄がない引数は、よくある名前の辞書 (英日、約 100 語、`dictionary`)。最初の UI 案の手書きの hint の英語の表示名 94 語に日本語の表を足した。分析と補助の関数で、表示名のない欄 (generated) は 1086 → 0、日本語の表示名のない欄も 0。
- **説明:** hint → TSDoc → 仕様の説明 → 入れ物の決まった文。日本語は仕様の `localized.ja`、TSDoc から取った文は docs/ja/api の訳を英文で引く (日本語のない説明 1711 → 306)。説明のない欄 332 → 149 (TSDoc も仕様の help もない欄。一覧は gap report)。
- **当てはめ結果の型の option** (MatchResult、RobustResult など) は欄の入れ物に展開せず model-result-picker にした。
- **出す条件:** 仕様の `conditional` を manifest の `visibleWhen` に写す。識別子は欄の path に直し、`overload` は生成時に決める (仕様の overload ID と比べて真偽、ID でない語 ("formula") は真)。他の overload の引数はこの overload では「ない」(null) とする (ansariTest の `formula != null` は x, y の overload で偽 = 隠す、17 件は diagnostics に `condition-never-applies`)。interface の条件 (glm の `overload == formula`) も同じく生成時に決める。456 欄 (verified 169・llm 286・contract-control 1)。変換できない条件は 0。
- **値の範囲:** constraints の式から min / max / exclusiveMin / exclusiveMax / integer と `constraintSource` (verified / llm)。809 欄。and の各項は必要条件なので、読める項だけを使う。
- **選択肢:** acceptedValues ごとに 1 つ (仕様の説明があればそれ)。acceptedValues にない仕様の選択肢は diagnostics (survfit の confType 1 件)。
- **文書の既定値 (build-api-inventory.mjs):** rstats-ui の往復の試験 (既定値と同じ値を渡さない) で見つけた読み違い 2 種。
  - 「R's default "response"」を survregPredict の type の既定と読んでいた (本当は "lp")。R の既定を述べる句を除いて読む。
  - 「Default 8 or 4.685」(rlm の c)、「(default 1e-9) ... (default 20)」(clogit の control)、「readTable's default false, readCsv's and readDelim's true」(read 系 5 関数の header・fill・commentChar、型を共有)、「mcr's default is "bootstrap"」(mcreg の methodCi): 既定が 2 つ以上、または他の関数の既定の句がある説明は「既定なし」にした。readDelim で header を省くと 1 行目が列名になり、rowNames の指定が通らなくなっていた。
  - scaffold --check: 変更前から 1 ファイル (tTest の paired の drift 警告)。変更後は 10 ファイル (tsdoc 由来の `default` が消える 9 契約)。仕様のファイルは書き換えていない (scaffold の再実行は別の判断)。CI の spec:validate は実装の literal の既定値だけを比べるので影響しない。
- **base calls の書き出し (export-base-calls.mjs、lib/calls-worker.mjs):** verify-claims の基本の呼び出し (TSDoc の @example、--fuzz で fuzz1351 の記録) を JSON にする。当てはめ結果は作った呼び出し `{ $call, args }`、-0・NaN・無限大・undefined・typed array は印つき。JSON から戻した引数で同じ結果になる呼び出しだけを残す。examples だけで 673 関数 916 呼び出し (10 秒)、--fuzz で 815 関数 1230 呼び出し (約 16 分)。残り 108 関数の理由: fuzz1351 の記録なし・再現できない 99、例なし 79 (fuzz と重複)、関数の引数 17、例が呼ばない 10、戻した呼び出しが投げる 2。
- ui-api-metadata.schema.json に新しい欄、report-ui-metadata-gaps.mjs に日本語の不足・diagnostics・対応の数。
