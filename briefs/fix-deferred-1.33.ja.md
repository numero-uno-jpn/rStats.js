# 後回しにしていた 4 件の修正 (報告)

作業ブランチ dev/docs-check、コミットなし。R・GPL のソースは読んでいない。

## 1. TypeDoc の警告 (1492 件 → 0 件)
- `npx --yes typedoc@0.28.20 --emit none` の出力は空 (警告 0)。分野ごとに 5 つのエージェントが担当 (src/models と meta の rma 系、meta の netmeta・metagen・metaextra と plot/meta.ts、plot の残り、models の clm・clmm・生存・sampleSize・free1way など、timeseries・smoothing・descriptive ほか)。
- 1 行にまとめた共有コメントはフィールドごとに分け、名前のない入れ子の型・戻り値のフィールドにも 1 つずつ書いた。そのため一部のインターフェースと戻り値のオブジェクトの書式が複数行に変わった (型・順序・値は同じ)。
- 確認: コメントを除いてコンパイルした JS (HEAD と今の作業木) を空白無視で比べると、違いは項目 3 の文言だけ (plot/meta.ts などの `y` → `y: y,` は同じ意味)。`optionKeys` の生成行は変えていない (`node scripts/option-keys.mjs` は 0 changed files)。
- 途中でエージェントが `AutoArimaOptions.nmodels` の行を落としたが、本人が戻して `tsc` は通る。

## 2. 「referenced but not included」の 7 件
型のみの export を追加:
- `EtsError`・`EtsTrend`・`EtsSeason` → src/entries/timeseries.ts (ets.ts の @category を統合)
- `MleParams` (内部の `Params` から改名して公開、挙動なし) → src/entries/regression.ts
- `SurvregTable` → src/entries/tests.ts
- `FnValue` → src/entries/numerics.ts
- `SmirnovAlternative` → src/entries/distributions.ts
各型に TSDoc と @category を付けた。

## 3. エラーメッセージの版・「yet」
- grubbs.ts (3 か所): `Grubbs type N is not supported (type 10 only)`
- gee.ts: `std.err = "..." is not supported; use "san.se"`
- rq.ts (2 か所): `... is not supported; ...`
- aovTables.ts の警告: `SEs for type 'means' are not implemented`
- 試験: test/gee.test.ts、test/rq.test.ts、test/rest133strata.test.ts を更新。他に版を名指す・「yet」を含むメッセージは src にない (コメントの "not yet decided" 等はメッセージではないので残した)。

## 4. 既定値の文書
- `Free1wayConfintOptions.test`: 既定は `"Permutation"`、ただし `MPL_Jeffreys` の当てはめでは `"Wald"` (その場合 Wald のみ)。
- `line` の `iter` (既定 1、正の整数)、`alias` の `complete` (既定 true)・`partial` (既定 false) をオプション型の中に書いた (1 行のまま。複数行にすると option-keys の生成行のインデントが変わるため)。

## CHANGELOG
`## Unreleased` に `### Added` (新しい型) を `### Documentation` の前に、Documentation に TSDoc とメッセージの 2 項目を追加。

## 日本語訳
`node scripts/api-ja-extract.mjs`: 0 untranslated、0 stale (訳した数は約 1259 件: meta 486、時系列ほか 263、描画と生存 329、回帰ほか 181)。翻訳もエージェント (分野ごと) が担当し、プレースホルダー・{@link}・インラインコードの一致検査は通っている。用語集にない語の選択は各エージェントの判断 (例: 描画の layers を層、rug をラグ、futility を無効、イノベーション、情報量規準)。気になる語は docs/ja/api-glossary.md への追加を検討してほしい。

## コードから判断できなかった項目 (保守的な文言にした)
- `confintRma` の `digits`・`ci.null`・`lb.sign`・`ub.sign`・`tau2.min` (定数で、どこでも使われていない: 「固定の表示設定」とした)
- `RmaMvOptions.phi`、`RmaMvResult.g.names`/`h.names` の内外の順、各 `warnings` ("The warnings of the call")
- `RegtestOptions.predictor "ninv"` (名前のみ)
- `SurvregOptions.confLevel` (使われていない)、`SurvregResidualsOptions.type`、`CumincCurve.var`、`CrrResult.res`・`bfitj`、`ClmPredictResult` の eta の限界、`SimonDesign.qLo`/`qHi` の q の意味、`coxphForestData` の `meta.log`
- 既存の不一致: regression.json の `mleConfint#summary` で en の改行が ja で空白 (extract は通る、触っていない)

## 確認結果
- `npx tsc --noEmit`: 問題なし
- `npx --yes typedoc@0.28.20 --emit none`: 警告 0
- vitest: docExamples・rNames・unknownOptions・rIndexDoc・gee・rq・rest133strata・grubbsTest・competingRisks の 9 ファイル 738 件が通過
- `node scripts/api-ja-extract.mjs`: 0 untranslated、0 stale (一時的にできた other.json は削除済み)
- `npm run build` そのものは実行していない (他のセッションの dist と衝突しないよう、`tsc -p tsconfig.build.json` を /tmp へ出力して通ることだけ確認)
- r-functions.md は「Equivalent to」の文を変えていないので再生成していない
