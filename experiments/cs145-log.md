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
