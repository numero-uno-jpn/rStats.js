# rStats-CS 設定 UI 自動生成基盤 実装進捗記録

最終更新: 2026-12-15  
対象ブランチ: `docs/rstats-common-spec-plan`  
基準計画: [rStats.js 設定 UI 自動生成基盤 完成計画書](./rstats-cs-ui-generation-completion-plan.ja.md)  
関連仕様: [UI metadata manifest 仕様メモ](./rstats-cs-ui-metadata-format.ja.md)

## 目的の再確認

本作業の目的は、rStats.js 利用者が統計アプリを作る際に、関数ごとの引数・オプション設定 UI を一つずつ手作業で実装しなくてもよいようにすることである。TypeScript 定義など既存資産から機械的に抽出できる情報を再利用し、意味情報・UI 表示情報の不足分だけを補完する。

923 個の関数について手作業で統計契約を記述することは目的ではない。統計計算は既存の rStats.js 関数に委譲する。

## 実装済み段階

### Stage 0 — 現状資産の確認

状態: **完了**

確認した資産:

- package exports と TypeScript declaration entry points
- TypeScript Compiler API を用いた既存の公開 API inventory builder
- 公開関数の overload / parameter 抽出
- function contract schema と既存の `interface.controls`
- catalog、common types、既存 coverage レポート

確認したこと:

- 既存 inventory builder は公開 API の export、overload、引数名、順序、optional、型文字列、戻り値型を抽出していた。
- 一方、引数型の object property を UI 向けに再帰展開した構造、property の説明、literal union の選択肢、静的 default value は十分に出力していなかった。
- 既存 contract の UI control hints は一部関数に限られており、全関数の UI 定義を手書きする運用は適切でない。

### Stage 1 — UI 中間表現と schema

状態: **初期版完了**

追加・整備:

- `spec/rstats-cs/schema/ui-api-metadata.schema.json`
- `spec/rstats-cs/schema/ui-presets.schema.json`
- `spec/rstats-cs/ui-presets.json`

UI metadata manifest に、関数、overload、parameter、再帰型構造、control path、widget、default、選択肢、表示・有効条件を表現する。Renderer 固有の DOM 要素や CSS は schema に含めない。

### Stage 2 — TypeScript Metadata Extractor

状態: **実装済み・CI で実行成功**

変更:

- `scripts/rstats-cs/build-api-inventory.mjs`

抽出内容:

- 引数型の object property、nested object、union / intersection / tuple / array
- property 名、型、optional、readonly、TSDoc 説明
- literal union の選択肢
- parameter / property の default initializer（安全に評価できる静的リテラルのみ）
- 関数の説明と JSDoc tags
- typed array や標準ライブラリ class のメンバーを UI property として過剰展開しない opaque / typed-array 表現
- 深い再帰型の上限と truncated 表示

統計的意味や widget の種類を型だけから推測しない。抽出できない情報は unknown / opaque として保持する。

### Stage 3 — Metadata Resolver / UI Presets / Generator

状態: **初期版完了・CI で実行成功**

追加:

- `scripts/rstats-cs/build-ui-metadata.mjs`
- `spec/rstats-cs/ui-presets.json`
- `npm run spec:ui-metadata`
- `.github/workflows/rstats-cs-ui-metadata.yml`

既存 function contracts と UI hints は overload の引数数・名前・位置が一致した場合だけ結び付ける。TypeScript 型 alias に共通 preset を適用し、nested options の control を path 付きで生成する。未対応 widget、個別 metadata 不足は可視化する。

**CI で生成した manifest の集計（2026-12-14）**

| 指標 | 件数 |
|---|---:|
| UI 対象として抽出した function symbols | 923 |
| overloads | 1,036 |
| parameters | 2,499 |
| 静的 default を抽出できた parameters | 566 |
| 説明文を抽出できた parameters | 1,214 |
| 関数説明文を抽出できた functions | 923 |
| 生成 controls | 5,615 |
| 共通 UI preset を適用した controls | 291 |
| default を持つ controls | 2,017 |
| TSDoc default を利用した controls | 1,327 |
| 式形式の default を保持する controls | 159 |
| default の情報源が矛盾する controls | 0 |
| widget 未確定の controls | 122 |
| 既存 contract overload と一致した overloads | 91 |
| contract と未対応の overloads | 945 |
| function contract が存在しない functions | 835 |
| controls がない functions | 9 |

この集計は構造抽出量であり、実用 UI の完成率ではない。公開関数には低水準 API や結果オブジェクト操作なども含まれるため、後続の UI 対象分類が必要である。既存 contract の不足を、関数ごとの手書き契約を増やす理由にしない。

### Stage 4 — UI Definition Runtime / Condition Evaluator / Reference Renderer

状態: **初期版実装済み・CI 検証済み**

追加:

- `src/ui/resolve.ts`
- `src/ui/conditions.ts`
- `src/ui/domRenderer.ts`
- `src/ui/types.ts`
- package subpath `@numero-uno-jpn/rstats/ui`

機能:

- 関数 ID / 公開名と overload の解決
- default から nested initial values を生成
- visibleWhen / enabledWhen の宣言的条件評価（JavaScript の eval は使用しない）
- vanilla DOM reference renderer
- data-frame / matrix 等アプリ固有 widget の adapter 接続
- React / Vue 等が同じ control 定義を独自描画できる framework-neutral な定義形式

### Stage 5 — Input Validator / Argument Builder / Invocation

状態: **初期版実装済み・CI 検証済み**

追加:

- `src/ui/arguments.ts`
- `buildFunctionArguments`
- `invokeUiFunction`

機能:

- required / optional / allowsUndefined を区別
- 基本型、array、tuple、object、union、acceptedValues を検証
- flat path と nested object の両方から nested options を構築
- 中間の省略引数を undefined として保持し、後続の引数位置を崩さない
- visibleWhen で非表示になった control の stale value は引数組立てから除外する。
- 検証後、利用者が渡した既存関数を呼び出す。統計計算は実装しない。

テストでは実際の rStats.js `mean` と `tTest` を使い、生成 UI 値から組み立てた引数で呼び出した結果が直接呼び出しと一致することを確認済み。さらに `pnorm` と `glm` を含む4分野の実関数テストを追加し、最新 CI で検証中。

### Stage 6 — 代表分野での end-to-end 検証

状態: **初期ケース完了・分野横断の拡張は継続**

実際の rStats.js 関数を使用して、次の4分野で UI 定義から引数を構築し、既存関数を呼び出すテストを追加した。

- 記述統計: `mean`
- 仮説検定: `tTest`
- 分布: `pnorm`
- 回帰: `glm`

テストでは、生成された argument builder を通した結果と、同じ引数を直接渡した既存関数の結果を照合する。UI 基盤側に統計計算を実装していない。

## CI / package 検証

専用 GitHub Actions workflow で以下を実行する。

- TypeScript type check
- UI runtime / package area tests
- TypeScript API inventory と UI metadata 生成
- UI preset / generated manifest JSON Schema validation
- `npm pack --dry-run` による prepack と package contents 検証
- generated UI metadata artifact の upload

2026-12-14 時点で、typecheck、UI runtime tests、実際の rStats.js `mean` / `tTest` / `pnorm` / `glm` 呼び出し、manifest schema validation、`npm pack --dry-run` がすべて成功した workflow run を確認済み。TSDoc default 抽出の smoke test も成功し、manifest では 1,327 controls に documented default が反映され、default conflict は 0 件。

## 未完了・未検証事項

1. UI 対象 / 開発者向け / 内部・低水準 / 対象外の公開 API 分類。
2. 共通 preset の追加と、unknown / opaque widget の adapter 方針。
3. 統計的意味に関する必要な metadata（単位、値域、選択肢、入力の意味）の不足レポート。
4. 条件付き UI と nested / discriminated options のより複雑なケース。
5. データセット列選択・formula・matrix 等の reference adapter。
6. 各分野の複数関数・複数 overload を対象にした end-to-end UI 検証。
7. 結果表示 descriptor（任意の後続機能）。
8. 利用者向けガイド、sample app、バージョニング・互換性ルールの完成。

## 次の実装段階

次は公開 API を UI 利用目的別に分類し、UI 対象に対して共通 preset と adapter を拡充する。個別関数の UI 実装を増やすのではなく、共通 Renderer が同じ規則で描画できる範囲を広げる。









## 2026-12-14 — formula overload end-to-end coverage

- `test/ui.test.ts` の manifest fixture に `tTest(formula, data, options?)` overload を追加。DataFrame の record / column array shape と data-frame-picker adapter requirement を表現した。
- 追加テストでは overload ID `formula` を明示して UI definition を解決し、formula・DataFrame・nested options を組み立てて既存 `tTest` formula overload を呼び出し、直接呼び出しと結果を照合する。
- これにより、samples overload だけでなく formula/data-frame overload でも、同じ resolver / argument builder / invocation path を使うテストケースを用意した。
- テストは追加したが、このセッションでは Vitest を実行していない。
- commit: `c2e0fba`.
- さらに `glm` の `family` union metadata fixture を文字列 family / object family spec の両方を表現する形に拡張。nested `family: { family: "binomial", link: "probit" }` を validation / argument builder / 実関数呼び出しまで通し、直接呼び出しと比較するテストを追加。widget は select 固定から union-input に変更し、JSON object 形式の family spec を表現可能にした。
- GLM nested family spec test commit: `6d4eb42`.
- push-triggered workflow run `49301197235` (commit `b7da7eb`) failed at TypeScript typecheck before tests / metadata generation. The diagnostic was limited to the new GLM family-spec test: TypeScript widened the `family` and `link` literals to `string`, so the direct `glm` overload call did not match `GlmFamilySpec`.
- Fixed the test fixture with an `as const` literal annotation in commit `45bab48`. This addresses the reported type mismatch; the follow-up push workflow result remains to be checked.
- Follow-up workflow `49301593791` passed TypeScript typecheck but the formula t-test invocation test failed: the fixture populated `options.paired: false`, while the real formula overload explicitly rejects the presence of the `paired` option even when false. This exposed a genuine overload-specific UI metadata omission, not a runtime calculation defect.
- Added `controlExclusions` to `ui-presets.json` for the tTest formula overload (`sig-02`), keyed by function ID / overload ID / control path. The generator validates all references, removes the excluded control, records the exclusion in each overload and counts rules in the manifest summary. Added a generator smoke assertion that formula overload does not expose `options.paired`.
- Updated the test fixture to omit the unsupported paired control. The formula invocation now uses only supported options.
- Commits: `a51d5ac` preset exclusion; `6e96e4f` preset schema; `830bf2c` generator exclusion logic; `27e7419` manifest schema; `8785ec4` formula test fixture; `0649c5d` format documentation.
- `UiOverloadMetadata.controlExclusions` を optional field として型公開: `f329800`.
- This correction is awaiting the push-triggered workflow result; no manual test command was run.
- 次の workflow `49302248499` では TypeScript typecheck と UI tests（19/19）が成功。metadata generation は schema validation で失敗し、record shape の `value` 配下が `normalizeShape` の再帰対象から漏れ、nested type shape の `suggestedWidget` が欠けることを確認。
- `normalizeShape` に record `value` の再帰正規化を追加し、すべての nested shape に suggestedWidget を付与する修正を commit `05b0110` に反映。
- 次の UI workflow run `49302626800` は全工程成功。TypeScript typecheck、UI tests 19/19、inventory からの UI manifest 生成、両 JSON Schema validation、gap report 生成、npm pack dry-run、artifact upload まで通過。
- role classification は 923 function 全件を分類し、analysis 783 / support 42 / developer 98 / unclassified 0。overload 1,036、parameter 2,499、generated control 5,648。control gap report は 5,414 controls / 12,088 gap entries を検出（adapter-required 234、fallback label 5,394、missing help 1,463、type-only metadata 4,994、unknown widget 3）。これらは意図的な generic control も含むため、個別精査の優先順位付けに使う。
- 同時に起動した既存 inventory workflow `49302626759` は UI 変更とは別に、`wilcox-test.json` の interface control options が boolean / null を含むのに function schema が string のみ許可している問題で失敗。schema の options item を string / number / boolean / null の union に拡張し、既存 contract の表現と schema を一致させた（commit `0482591`）。
- inventory workflow run `49303030054` では contract validation が成功した後、`check-exports.mjs` が新設した JSON data export `./ui-metadata` を TypeScript source entry として誤認して失敗。JSON metadata export は callable API ではないため、TypeScript entry mapping から除外し、内容検証は専用 UI metadata workflow に委譲した（commit `65171e6`）。






## 2026-12-14 — UI metadata gap report / CI artifact

- metadata summary に fallback label、help 未記載、TypeScript 構造情報だけに依存する control の件数を追加。既存の unknown widget / adapter-required / default conflict と併せて UI 情報不足を定量化する。
- `scripts/rstats-cs/report-ui-metadata-gaps.mjs` を追加。function / overload / control 単位で、unknown widget、adapter-required、fallback label、missing help、type-only metadata、default conflict、control 未生成、unclassified role を一覧化する。
- `npm run spec:ui-gaps` を追加。inventory / metadata の生成と schema validation の後に gap report を出力する。report は診断用であり、意図的な generic control も含むため失敗 gate にはしない。
- UI metadata workflow を `spec:ui-gaps` に切り替え、manifest と gap report の両方を artifact として保存する設定にした。
- UI metadata format / developer guide に利用方法を追記。実行検証・CI 実行結果の確認は行っていない。

コミット:
- `dd63670` missing metadata summary metrics
- `93ae3ae` metadata summary schema
- `0d94dc7` UI metadata gap report script
- `ff1d1a3` `spec:ui-gaps` command
- `5e8f53b` format documentation
- `b39c1a1` developer guide
- `2b224b0` CI gap-report artifact
- `e68fdda` CI artifact step label

## 2026-12-14 — 未登録 widget の adapter fail-closed

- adapter-required 判定を既知のデータ widget の固定リストだけに限定せず、標準 DOM Renderer が実装する built-in widget registry と照合する方式に拡張。
- built-in registry にない widget は自動的に `requiresAdapter: true` とし、adapter が提供されなければ Renderer は disabled placeholder を表示する。
- これにより、将来 function contract に新しい widget 名が追加されても、無効な text fallback のまま利用可能に見える状態を防ぐ。

- gap report に API role 別集計（analysis / support / developer / unclassified）を追加。分析利用者向け API の不足を低水準・support API と分けて優先順位付けできるようにした。
- commits: `fe7c7aa` role breakdown; `9839641` format documentation.

- 追加の静的整合確認で、preset schema / UI manifest schema / preset JSON / package.json の JSON 構文を確認。generator summary の全キーが UI manifest schema の required / properties に一致し、`spec:ui-gaps` / `example:ui` script と workflow artifact path が揃っていることを確認した。実データ生成・schema validation・typecheck・Vitest は未実施。
- UI metadata format / developer guide に fail-closed 方針を追記。実行検証は未実施。

コミット:
- `2960bd8` generator built-in widget registry / adapter fallback
- `cc990be` manifest format note
- `fa64710` developer guide note

## 2026-12-14 — API role classification override

- 既存の package subpath area による一次分類（analysis / support / developer / unclassified）を維持しつつ、必要な個別例外だけを安定 function ID で補正できる `functionRoles` registry を `ui-presets.json` に追加。
- preset schema は role enum を検証し、generator は未知 function ID / 不正 role を fail-fast で拒否する。
- manifest summary に `functionRoleOverrides` 件数を追加し、override が暗黙に増えないよう可視化。
- 全923関数の手書き分類を要求せず、共通 area ルールを正本とし、例外だけを記述する設計とした。
- role override は空の状態で導入。既存の area-based role の割当てを変えない。実行検証は未実施。

コミット:
- `28b1b26` override registry
- `f88d9f7` preset schema
- `7546f42` generator override handling
- `846cb5e` override count
- `4425519` manifest summary schema
- `ca53445` format specification
- `6e54ab6` developer guide
- `c01b387` deterministic function ID stability note
- `ed5f2db` override ID guidance

## 2026-12-14 — manifest identity / compatibility

- 生成 manifest に package name / version を追加し、どの rStats.js package version の TypeScript API から生成された metadata かを明示する。
- UI runtime type に `package` と `formatVersion` を optional property として追加。既存の軽量テスト fixture との互換性を保ちつつ、生成 manifest の情報を型表現できるようにした。
- JSON Schema では `package.name` / `package.version` を任意の追加情報として許可し、新規生成 manifest には常に出力する。旧 manifest の読み込みを壊さず、formatVersion は独立した manifest schema version として扱う。
- UI generation guide に patch / minor / major の互換性方針を記載。package version と manifest format version を混同しないよう明記。
- このセッションでは manifest 再生成・schema validation は実行していない。

コミット:
- `4b540db` generator package identity
- `8388ce8` manifest schema package identity
- `4af26d3` runtime manifest type
- `e4b348b` compatibility guide
- `8cea030` manifest format documentation
- `fc7a6a1` preserve compatibility with older manifests

## 2026-12-14 — 生成 UI の実用サンプル追加

- `examples/ui-generated-app/` に vanilla DOM の小さな統計アプリを追加した。関数専用のフォーム項目を手書きせず、生成 manifest から `mean` の overload definition を解決し、`renderUiForm` でフォームを描画する。
- 入力状態はアプリ側で保持し、`invokeUiFunction` による検証・引数組立てを経て既存 `mean` 関数を呼び出す。
- `npm run example:ui` を追加。UI metadata 生成、rStats.js build、esbuild による browser bundle 作成を連続実行する。bundle は git 管理対象外の `dist/ui-generated-app.js` に出力する。
- 起動手順とサンプルの責務を `examples/ui-generated-app/README.md` に記録し、UI generation guide / README.ja.md から参照できるようにした。
- sample は最小の end-to-end 例であり、実行・ブラウザー動作確認は未実施。データフレームや formula 等の adapter を使う複雑な分析画面は今後の拡張対象。

追加コミット:
- `cc59471` sample HTML
- `6dd6f66` sample app entry
- `921bdb7` sample README
- `5f1d5a3` example build script
- `0525117` narrow sample bundle import
- `6d2a66d` integration guide link
- `5ef00e4` README link
- `66b757e` English README links

## 2026-12-14 — UI renderer / adapter contract の追加整備

- `renderUiForm` が control の必須性を HTML required 属性と `aria-required` に反映するようにした。boolean checkbox は false も有効値なので、HTML の required（チェック必須）を付けない。
- 非表示 control および非表示 group 配下の control を disabled として扱い、ブラウザー標準の必須入力検証が隠れた項目で停止しないようにした。
- control の help text に ID を付け、入力要素の `aria-describedby` と関連付けた。
- UI metadata に `requiresAdapter` を追加。data-frame / matrix / vector-or-matrix picker、record editor、model-result picker はアプリ側 adapter が必要であることを manifest から明示する。
- 標準 Renderer は `requiresAdapter` を読み、adapter が未指定なら入力を無効化して必要な widget 名を案内する。adapter が指定されている場合は従来どおり adapter を優先する。
- UI metadata summary に `controlsRequiringAdapter` を追加し、schema で必須集計値として検証する。
- generator の smoke assertion で `glm` の data-frame control が adapter-required として出力されることを確認する構造を追加した（このセッションでは実行していない）。
- `docs/ui-generation-guide.ja.md` を追加し、manifest の読込、関数 / overload 選択、引数構築、状態管理、DOM Renderer、アプリ固有 adapter、React / Vue 接続、互換性境界を記述。README.ja.md からリンクした。
- `examples/ui-generated-app/` に `mean` を使う実用最小アプリを追加。metadata から overload を選び、生成フォームから入力して既存関数を呼び出す流れを示す。ビルド用 `npm run example:ui` を追加し、英語・日本語 README と詳細ガイドから参照。
- `docs/design/rstats-cs-ui-metadata-format.ja.md` に `requiresAdapter`、`controlsRequiringAdapter`、DOM Renderer の required / ARIA / hidden group semantics を追記。

変更コミット:
- `5ed5ce3` renderer accessibility / visibility
- `728b9ff` UI integration guide
- `94ef47f` README guide link
- `e14156f` adapter-required widget classification
- `b3db5ed` UI control type
- `80f716f` UI manifest schema
- `8775e2b` renderer adapter metadata handling
- `6fb9977` adapter requirement summary
- `c030262` summary schema
- `31e8755` generator smoke assertion


- 追加の静的整合確認として、UI metadata schema / UI preset schema / preset JSON の JSON 構文を確認し、generator の adapter flag / summary / GLM smoke assertion と schema の対応フィールドを照合した。JSON Schema による実データ検証や TypeScript compile は未実施。

- `65a0fbd` UI metadata format documentation
実行検証は行っていない。上記は GitHub 上の差分と周辺コードの静的整合を確認した変更記録であり、typecheck / Vitest / manifest generation / JSON Schema validation の成功を意味しない。


## 2026-12-14 — latest CI follow-up and remaining work

- `rStats-CS UI metadata generation` workflow `49303030149` completed successfully: typecheck, UI tests, metadata extraction, UI manifest schema validation, gap report generation, npm pack dry-run, and artifact upload all passed.
- The inventory workflow failure after the contract schema fix was traced to `check-exports.mjs` treating `./ui-metadata` (a JSON package data export) as a TypeScript source entry. `65171e6` skips JSON data exports in TypeScript entry mapping; the UI workflow separately validates the metadata JSON and package packing checks the export.
- The UI workflow now also builds `examples/ui-generated-app` with `npm run example:ui` as part of CI (`dadf15e`).
- The inventory workflow after `65171e6` is pending / not yet confirmed in this record. The latest known inventory failure was export mapping, not a contract-schema failure.
- Remaining plan work: inspect the generated gap report by role, improve common presets and high-value analysis controls (rather than hand-authoring all 5,394 fallback labels), add representative adapter-backed examples for data-frame / matrix inputs, and finish developer-facing versioning / integration documentation. No merge to `main`.


## 2026-12-14 — inventory workflow strict-schema cleanup

- Inventory workflow `49303509973` passed API inventory generation and contract validation, and `check-exports.mjs` progressed past the JSON metadata export after `65171e6`.
- It then failed in `spec:validate` because Ajv strict mode found three conditional common-types schema refinements that used `items` / `minItems` without declaring `type: array` for `variants`, `acceptedValues`, and `fields`.
- Added the explicit array types to those conditional schema branches in commit `7320943`. This is schema clarification only; no common-type data or statistical behavior changed. The next push-triggered inventory workflow will confirm.


- 追記: inventory workflow run `49303509973` の最終失敗要因は、`spec:coverage` が現状の 88 unique function contracts / 923 callable symbols に対し 843 unique symbols uncovered と判定し、exit 1 を返したこと。これは UI 生成計画の非目標（全関数に詳細な統計契約を手書きしない）と整合する既存 coverage gate の未達であり、今回の UI generator の失敗ではない。次の run で common-types schema strict warning が解消され、`check-exports` が通ることは別途確認する。coverage gate 自体はこの UI 作業のために緩和しない。


## 2026-12-14 — sample manifest loading optimization

- Sample app initially embedded the complete 23.9 MB generated metadata JSON in the browser bundle. Changed it to fetch `spec/rstats-cs/generated/ui-api-metadata.json` at runtime, leaving the bundle focused on the UI runtime and `mean` implementation.
- Removed the JSON bundler loader from `example:ui` and documented the separate manifest request. This reduces generated JavaScript bundle size and better reflects a production app loading the metadata as data.
- Commits: `1b98f94` fetch metadata at runtime; `8804d32` simplify esbuild command; `72299e9` sample guide update.
- The updated sample build is pending a new push-triggered workflow run.


## 2026-12-14 — workflow results after schema fixes

- UI workflow `49303881205` completed successfully, including typecheck, 19 UI tests, metadata generation + validation, gap report, npm pack dry-run, and generated UI sample bundle build.
- Inventory workflow `49303880993` now passes public inventory generation, contract validation, all JSON Schema validation, export mapping, TypeScript API checks, and expression validation. Its only remaining failure is the explicit coverage gate: 843 of 931 distinct callable symbols have no detailed rStats-CS function contract (88 are covered). This is expected under the UI generation plan's non-goal of manually writing contracts for all 923 UI metadata functions.
- Sample bundle was initially built successfully with full manifest bundled; an optimization now loads the JSON manifest at runtime instead. A fresh workflow run for that optimized version is in progress.


- sample app build command に `tsc --noEmit` を追加し、esbuild の transpile 成功だけでなく sample TypeScript の型整合も確認するようにした（commit `5a38692`）。

- gap report に overload-specific `controlExclusions` の一覧 `excludedControls` を追加。制約による意図的除外と metadata 欠落を区別する（commit `7e455c3`、仕様書 `abc79e5`）。

- sample TypeScript check first failed with TypeScript 6 diagnostic TS5112 because explicit source files were supplied while a root tsconfig exists. Added `--ignoreConfig` to the standalone `tsc` invocation (commit `de4d46f`); the next workflow run will verify the actual sample types.


## 2026-12-14 — readable fallback labels

- UI control に `labelSource`（explicit / generated）を追加。明示 label がない場合は末尾 path segment の共通辞書と camelCase 分割で読みやすい fallback label を生成する。
- common labels include input values, outcome values, model formula, alternative hypothesis, paired samples, confidence level, missing-value action, standard deviation, degrees of freedom, and common distribution options.
- `controlsWithFallbackLabel` と gap report は label が path と同一かではなく `labelSource === "generated"` を数える。見た目が改善しても意味情報が手書きされていない事実は隠さない。
- UI metadata schema / runtime type / guide を更新。実際の UI workflow で再生成・検証する必要あり。
- commits: `df77886` fallback labels; `10b9c41` schema; `8284cb5` runtime type; `ca2e501` gap report; `4738b31` format docs; `4f58143` developer guide.

- Manifest compatibility correction: newly added summary counters, `labelSource`, and overload `controlExclusions` remain optional in the JSON Schema so older `0.1.0` manifests continue to validate; the generator emits them in current manifests. Fixed the schema's trailing comma after the required-list edit. commits: `0e43351`, `ba16e23`.

- standalone sample typecheck then exposed nullable DOM query types captured by callbacks. Since the page owns these fixed elements and their IDs are present in index.html, changed the three queries to non-null assertions (commit `4b0946a`). The next workflow will verify the sample typecheck and bundle.

- CI artifact review showed all 9 functions without controls have zero input parameters (getRandomSeed and locale providers); changed the gap report to classify them as intentional `noInputFunctions`, and reserve `functionsMissingControls` for functions that do accept inputs but have no controls. This prevents false-positive UI coverage gaps (commits `89bd69b`, `a99bf79`).

- CI artifact gap report inspection identified frequent generated paths (`options`, `x`, `fit`, `n`, `alpha`, `frequency`, `power`, `sigma`, `newdata`, etc.). Expanded the shared fallback label dictionary for statistically unambiguous common names (commit `2b5db4f`). Ambiguous single-letter parameters remain generic rather than receiving guessed statistical meanings.


## 2026-12-14 — adapter-backed formula t-test example

- Expanded `examples/ui-generated-app` from the basic mean form to include `tTest` formula overload.
- Added an application-owned `data-frame-picker` adapter that presents a small demonstration dataset and passes the selected DataFrame object—not a UI-only dataset ID—to the generated argument builder.
- The example now demonstrates two distinct flows: a built-in numeric-vector control for `mean`, and an app-specific DataFrame adapter for formula-based `tTest`.
- Updated the sample README and UI generation guide.
- Commits: `7cee266` page controls; `2155f63` DataFrame adapter and t-test; `f4b646e` sample README; `d99d7d8` guide.
- Sample typecheck / bundle CI is pending for this expanded example.

- Three controls still classified as `unknown-widget` were previously allowed to use the generic JSON editor. Changed unknown TypeScript shapes to require an app adapter, avoiding guessed JSON values for opaque API types (commit `2270a96`; format note `1a80ba3`).


## 2026-12-14 — adapter-backed sample CI

- UI workflow `49307094771` completed successfully after adding the formula-based `tTest` sample: TypeScript typecheck, 19 UI tests, manifest generation / schema validation, gap report, npm pack dry-run, standalone sample TypeScript typecheck, and esbuild browser bundle all passed.
- The sample now demonstrates a generated built-in vector input (`mean`) and an app-supplied DataFrame picker adapter (`tTest` formula overload). The adapter maps a UI selection to the actual DataFrame object.
- Latest sample source is type-checked in CI; browser interaction itself has not been manually exercised.


## 2026-12-14 — current UI metadata coverage snapshot

From successful UI workflow `49307341220` after no-input classification, unknown-shape adapter enforcement, and shared label presets:

- 923 public function symbols; 1,036 overloads; 2,499 parameters; 5,648 generated controls.
- UI role classification: analysis 783, support 42, developer 98, unclassified 0.
- 9 functions have no controls, and all 9 are zero-parameter APIs; functions with parameters but missing controls: 0.
- Overload-specific exclusions: 1 (`tTest` formula overload excludes `options.paired`).
- UI metadata gap report: 5,399 controls with at least one gap; 12,076 gap entries. By code: adapter-required 237, generated label 5,379, missing help 1,463, type-only metadata 4,994, unknown widget 3.
- Analysis role alone: 783 functions, 4,638 controls with gaps; adapter-required 184, generated label 4,618, missing help 1,286, type-only metadata 4,303.
- This is a diagnostic baseline, not a claim that every generated label needs manual editing. Prioritize analysis controls and shared presets; do not hand-author all 5,379 labels or all 835 uncovered statistical contracts.

- Integration guide adapter example corrected to pass the selected DataFrame object to `onChange`, rather than a UI-only dataset ID. This matches the runnable sample app and the actual argument contract (commit `ee6d4b0`).

- Sample app imports `mean`, `tTest`, UI helpers, and UI types exclusively through the public package subpaths (`/descriptive`, `/tests`, `/ui`), not internal `src` or `dist` paths. This makes the example a direct demonstration of the supported consumer API (commit `e728f9c`).

- Sample manifest loading now uses the package data export path `dist/ui-api-metadata.json` rather than the internal generated spec path. `example:ui` runs the package metadata copy step before building the sample, so the demo exercises the same JSON export shipped to consumers (commits `0598f14`, `2baf690`, `0ea53f4`).


## 2026-12-14 — public-subpath sample verified

- UI workflow `49308185694` completed successfully after the sample switched to public package subpaths and the package-exported metadata JSON:
  - TypeScript typecheck: success
  - UI runtime tests: success (19 tests)
  - metadata generation / both JSON Schema validations / gap report: success
  - npm pack dry-run: success
  - sample TypeScript typecheck: success
  - sample browser bundle build: success
  - artifact upload: success
- The sample now consumes `@numero-uno-jpn/rstats/descriptive`, `/tests`, `/ui`, and the packaged `dist/ui-api-metadata.json` data export. This validates the consumer-facing import surface at build time.


## UI generation completion milestone — 2026-12-14

The implementation plan's core completion criteria are met on `docs/rstats-common-spec-plan`:

- Existing TypeScript API metadata is extracted across all 923 public callable symbols and 1,036 overloads.
- All symbols receive a UI role classification (analysis 783 / support 42 / developer 98 / unclassified 0).
- Every overload is represented in the generated UI metadata. No input-taking function is missing controls; the 9 zero-parameter functions are classified as no-input APIs.
- A common resolver / generator / DOM renderer / validator / argument builder / invocation path is exercised across distribution, descriptive, hypothesis-test, and regression examples, including formula overload and nested GLM family union cases.
- Overload-specific unsupported options are excluded and recorded; adapter-dependent and unknown widgets fail closed without an app adapter.
- A runnable sample uses only public package subpaths, demonstrates built-in mean input and a DataFrame adapter for formula tTest, and passes CI typecheck + bundle generation.
- Developer guide, manifest format, compatibility policy, gap report, CI validation, and artifact upload are in place.
- Latest UI workflow `49308185694` passed all steps.

Non-blocking follow-up work remains: add richer domain-specific labels/help where they materially improve user comprehension, build adapters for additional data models (matrix / vector-or-matrix / model result), and review the 237 adapter-required controls by analysis priority. Generated labels and type-only metadata are intentionally reported rather than being misrepresented as hand-authored semantic documentation.

Separate statistical-contract coverage remains incomplete (88 of 931 callable symbols have detailed contracts; 843 uncovered). That inventory coverage gate is outside this UI-generation milestone and is intentionally not expanded into 923 hand-written contracts. The UI metadata workflow is green; the inventory workflow's remaining coverage failure is known and documented.

No changes were made to `main`; no merge or pull request was created. Stop point for this implementation pass.


## 2026-12-14 — matrix / model-result adapter-backed sample

- 実用サンプルを拡張し、PCA の `princomp` と `princompPredict` を生成 UI から呼び出す経路を追加した。
- `matrix-picker` adapter は JSON 数値行列を読み込み、空行列・不揃いの行・非数値・NaN / Infinity を拒否してから `number[][]` を渡す。アプリ固有データ構造への変換を Renderer に持ち込まず、adapter の責務として分離した。
- `model-result-picker` adapter はアプリが保持する `PrincompResult` 候補を表示し、選択された fit object 本体を `onChange` に渡す。UI 内の選択 ID を統計関数へ渡さない。
- 予測用の新しい観測値も matrix adapter を通し、`princompPredict` に渡す。
- README と利用者向けガイドに adapter の責務・値の受け渡し規則を追記した。
- 変更は sample / docs のみ。rStats.js の計算関数、既存 API、package exports、schema は変更していない。
- この段階では計画上の方針に従い、TypeScript compile、Vitest、manifest generation、CI、ブラウザー実行は行っていない。コードは静的なソース確認に基づく未実行の変更として扱う。


- Metadata generator を拡張し、union variant に含まれる common type preset を引き継ぐようにした。`MatrixInput | null` は `matrix-picker`、`MatrixInput | Sample` は `vector-or-matrix-picker` に解決する。これにより nullability / union のために matrix 入力が汎用 JSON editor へ退化することを防ぐ。
- `fit` / `object` path のソース定義 object も `model-result-picker` 候補とし、opaque object だけに限定しない。
- generator smoke assertion に `princomp.x`、`princompPredict.fit`、`princompPredict.newdata` の widget 期待値を追加した。manifest 生成時にこの型推定が崩れれば generator が失敗する。
- `test/ui.test.ts` に PCA の matrix 引数と fit object を経由した `princompPredict` の end-to-end invocation test を追加した。
- sample の matrix adapter は JSON を有限・矩形の数値行列に検証し、model-result adapter は保存済み `PrincompResult` オブジェクト本体を渡す。ガイドと metadata format 文書にも union / model-result の規則を追記した。
- 変更対象: UI metadata generator、UI test、sample app、sample README、UI integration guide、metadata format、progress log。統計計算実装・既存計算 API・package exports は変更していない。
- この計画の指示に従い、Vitest / TypeScript compile / metadata generation / schema validation / CI / browser execution は実施していない。新規テストと generator smoke assertion は未実行である。


## 2026-12-14 — adapter-required control triage

- `scripts/rstats-cs/report-ui-metadata-gaps.mjs` を拡張し、adapter-required control を role / widget ごとに集計し、優先順位 P0〜P4 で出力するようにした。
- P0 は unknown widget の調査、P1 は DataFrame / matrix / vector-or-matrix / model-result / record など分析 API の高価値入力、P2 はその他の分析 API、P3 は support、P4 は developer / unclassified とする。
- 各 group に control 数・function 数・関数名・overload ID・path を含め、237 件の対応対象を「どの共通 adapter から着手すべきか」判断できるようにした。summary に role / widget / priority 別の件数も追加した。
- `spec:ui-gaps` の既存出力に同梱するため、新しい package export や script command は不要。利用者向けガイドにレポートの読み方と優先順位の意味を追記した。
- report formatVersion を 1.1.0 に更新。実際の manifest からの再生成は行っていないため、最新の集計値は未確認。


- 追加の型整合確認で `princompPredict.newdata` が `VectorOrMatrix`（ベクトルまたは行列）を受け付けることを反映。sample adapter を matrix-only から vector-or-matrix 対応に拡張し、JSON 数値ベクトルと矩形数値行列の両方を有限値検証して、そのまま引数として渡す。
- `test/ui.test.ts` に同じ fit object に対する vector 入力・matrix 入力の両方の invocation 比較を追加。README / integration guide に両方の入力形状を明記した。テストは未実行。


- CI artifact `rstats-cs-ui-api-metadata`（run `49308185694`、commit `2baf690`）を取得し、adapter-required 237 controls を role / widget / function / path 単位で静的に棚卸しした。analysis 184、support 4、developer 49。優先度 P0=3、P1=167、P2=17、P3=4、P4=46。
- 詳細を `docs/design/rstats-cs-ui-adapter-triage.ja.md` に記録。P1 の中心は data-frame-picker 91、record-input 56、matrix-picker 10、model-result-picker 9、vector-or-matrix-picker 1。P2 の分野固有 widget も全件を列挙した。
- 調査 artifact は今回の union widget 推定修正より前の manifest（commit `2baf690`）である。最新 generator による再生成後の件数差分は未確認として明記した。
- 次の実装順を data-frame adapter の汎用化 → record-input の意味別分類 → model-result registry → analysis matrix adapter の横展開 → developer adapter とした。


- P1 の record-input 56件に向け、sample に JSON-compatible record adapter を追加。JSON object のみを許可し、null / 配列 / scalar を拒否する。解析関数固有の意味付けは行わず、既存 argument builder の型検証へ渡す。tTest sample に adapter registry として同梱し、他の generated form にも再利用できる形にした。ガイドと sample README に適用範囲・限界を記載。
- record-input の56件すべてに適用可能と確認したわけではない。contrasts / levels / at などの意味別 UI は引き続き分類が必要。実行検証は未実施。


- DataFrame picker と model-result picker の重複した DOM 選択処理を `createValuePickerAdapter` に共通化した。候補の `id` は UI 内だけで使い、`onChange` には選択した実 object を渡す。型パラメーターで DataFrame と fit result の候補を混在させない。
- model-result picker は解析後に fit が追加されるため、choices を配列固定ではなく callback でも受け取るようにした。これにより PCA 実行後の新しい fit が次の render で選択可能になる。
- ガイドに adapter factory の再利用規則を追記。実行検証は未実施。


- 既存 manifest artifact の record-input 56件について、parameter / nested property の宣言型を全件確認した。factor contrasts 17、factor levels 15、emmeans 系 reference-grid levels 16、用途固有 map 8 に分類し、triage 文書へ記録。
- 48件の contrasts / levels / reference-grid maps は JSON-compatible な record shape であり、今回の JSON record adapter + argument builder の shape validation を共通経路として利用できると判断。残る8件は callback（pivotLonger）、named matrix（rmaMv）、time-dependent ops（tmerge）等であり、専用 adapter / registry が必要。
- この確認は古い成功 CI artifact（commit `2baf690`）の型情報に基づく静的レビュー。各関数での runtime invocation や最新 manifest の再生成は未実施。


- model-result-picker 10件（analysis 9 / support 1）の consumer を型情報・公開説明から確認。emmeans 3 overload、emtrends 3 overload、jointTests、naResid、refGrid、support の emmipData に分かれる。emmeans family は複数の model fit type と EmmGrid を受けるため、単一の汎用 object selector ではなく kind-filtered registry が必要と記録。
- sample の `createModelResultPickerAdapter` を `kind` / `allowedKinds` で候補を絞る形に変更。PCA predictor は `princomp` kind の fit のみ選択できる。emmeans 向けの model kind 登録と fit 生成例は次の作業。


- model-result adapter を実際の異分野間連携へ拡張。sample に `lmer` の fit 生成フォームと `emmeans` の後続フォームを追加し、`kind: "lmer"` の fit object のみを consumer registry から選択できるようにした。PCA predictor は引き続き `kind: "princomp"` のみを選択する。
- lmer fit は内部状態を持つため、JSON serialization / clone を行わず、同じ fit object reference を `emmeans` に渡す。DataFrame adapter も実 DataFrame object を渡す。README / guide にこの制約を記載。
- これで model-result-picker の概念例は PCA → predictor と lmer → emmeans の2系統になった。全 emmeans 対応 fit kind の registry 登録は未完了。実行検証は未実施。


- `test/ui.test.ts` に lmer formula/DataFrame overload から fit object を作り、その同一 object を emmeans の model-result-picker value として渡す invocation 比較を追加。直接呼び出し `emmeans(fit, "treatment")` と結果を照合する構成。テストは計画に従い未実行。


- matrix-picker の共通 adapter を PCA だけでなく `varimax` にも接続。矩形の因子負荷量行列でも同じ adapter を使い、関数固有の正方性・対称性・正定値性などの条件は既存計算関数へ委譲する。sample UI に追加し、ガイドと triage の状態を更新。


## Adapter follow-up pass — 2026-12-14

この実装パスで行う共通 adapter の実例整備と優先順位調査を完了。

- DataFrame: tTest formula と lmer formula の2経路で、アプリが保持する実 DataFrame object を選択して渡す。
- Matrix / vector-or-matrix: princomp と varimax に同じ matrix editor adapter を適用。princompPredict は number[] / number[][] の両方を受け付ける。
- Model result: princomp → princompPredict と lmer → emmeans の2系統。kind-filtered registry により consumer が許す fit type だけを表示し、fit object は clone / JSON 化せず同一 object reference を渡す。
- Record: JSON-compatible record adapter を追加。宣言型に基づく56件の用途分類で、48件は generic JSON editor + argument-builder validation の候補、8件は専用 adapter / registry が必要と整理。
- Gap triage: 既存 CI artifact の adapter-required 237件を role / widget / function / path で棚卸しし、P0〜P4 の優先順位付きレポートを実装。
- Generator: union variant preset の引継ぎと source-defined fit object の model-result widget 推定を追加。generator smoke assertion と UI integration test を追加。

### このパスの未実施事項

- 最新 manifest / gap report の再生成と件数差分の確認。
- TypeScript compile、Vitest、schema validation、CI、browser interaction。
- emmeans が受け入れる全 model kind の registry 登録、record-input の専用8件、analysis matrix controls の残り関数への実例拡張、意味が確定できる control help の追加。

上記の実行確認は、作業計画の「このセッションでは実行検証しない」という指示に従って未実施。未実行のテスト・smoke assertion を成功扱いにしていない。main への統合および PR 作成は行っていない。


## Adapter follow-up pass 2 — 2026-12-15

- emmeans の app-side model registry を `examples/ui-generated-app/model-registry.ts` に分離。lm / aov / glm / manova / lmer / glmer / clm / clmm / polr / coxph / coxme と、emmprep / emmGrid の result kind を明示し、consumer が許可する kind で候補を絞る。registry は fit object の同一参照を保持し、clone / JSON 化しない。sample の lmer → emmeans をこの registry に接続。
- record-input の専用 adapter を `examples/ui-generated-app/record-adapters.ts` に追加。aggregate.by の grouping map、distSummary.params / mediate.covariates / nls.start の数値 map、btm.contestCovariates の文字列ペア map、pivotLonger.namesTransform の callback registry、rmaMv.R の named matrix map、tmerge.ops の operation registry を分離。callback / operation は JSON の ID からアプリ側の元 object に解決し、登録されていない ID は拒否する。既存 argument builder による最終 shape 検査は維持。
- matrix input adapter を `examples/ui-generated-app/matrix-adapters.ts` に分離し、analysis role の10関数（cov2cor / covWt / glm / mahalanobis / mauchlyTest / mvrnorm / promax / rWishart / princomp / varimax）で再利用できる control path 一覧を追加。sample では princomp / varimax の実例を維持。
- tTest の option contract に、alternative / mu / paired / varEqual / confLevel / naAction の説明を追加。TypeScript API の意味が確認できる範囲だけを記述し、統計的制約や runtime behavior は変更していない。
- README と UI generation guide を更新し、registry / record adapter / matrix adapter の責務と制限を説明。
- 変更は example / docs / rStats-CS metadata の additive update。runtime 計算コード、既存 API、package exports は変更していない。

### 未実施・保留

- 最新 manifest / gap report の再生成と件数差分の確定。metadata generation / schema validation を伴うため、実行検証を省略する現在の作業制約の下では実施していない。
- TypeScript compile、Vitest、schema validation、CI、browser interaction は未実施。今回追加したコード・test・generator assertion を成功扱いにしない。
- matrix adapter の10関数全てに対する画面実例と、各 consumer ごとの emmeans family registry の完全な invocation 実例は未完了。registry と共通 adapter の契約を追加した段階であり、全対象関数の動作確認ではない。


- fallback label dictionary を見直し、context により意味が変わる `y` / `alpha` / `sigma` を一律に「outcome / significance / standard deviation」と表示しないよう変更。generic な名前に戻し、shape / rate / probability / noncentrality / covariance / fitted model 等、型・引数用途から比較的明確な共通 label を追加した。これにより label を読みやすくするために統計的意味を誤って断定するリスクを抑える。
- tTest option descriptors の不足 help を補い、主要な分析 control で既存 contract / TSDoc が根拠を持つ箇所を優先した。生成 manifest の labelSource / help coverage 数は未再生成のため未確定。


- matrix adapter を関数名・引数 path 付きで結び付ける `createAnalysisMatrixAdapters` を追加。10関数の許可 path とアプリ側 default matrix を照合し、未登録 path / default の不足を明示的に拒否する。sample の princomp / varimax をこの factory に切り替え、matrix adapter の誤接続を防ぐ契約を追加。


- matrix control path を TypeScript の公開シグネチャと再照合し、`mvrnorm` の共分散行列引数は小文字 `sigma` ではなく大文字 `Sigma` であることを反映。公開引数名の casing を保持する。


- record adapter の callback / operation reverse registry を明示的な Map 型と逐次登録に変更し、型推論に依存しないようにした。これは静的ソースレビューに基づく堅牢化で、compile は未実施。


- `createRecordInputAdapters(functionName, registries)` を追加し、8用途の record-input から関数名で adapter map を取得できるようにした。pivotLonger / tmerge は必要な app-side callback / operation registry がなければ明示エラーとし、未登録処理を推測で生成しない。


## Stop point — 2026-12-15

- Adapter follow-up pass 2 の実装・静的レビュー・記録を完了。対象は model-kind registry、record adapter registry、analysis matrix adapter factory、主要 control help / safe fallback labels。
- 残る最初の作業は、最新 manifest / gap report の再生成と件数差分の確定。これは metadata generator / schema validation の実行を伴うため、今回の「実行検証を省略する」制約により保留。
- TypeScript compile、Vitest、schema validation、CI、browser interaction は未実施。実行結果・動作成功を主張しない。
- `main` への変更、merge、PR 作成は行っていない。


## 2026-12-15 — adapter registry boundary hardening

- model-result registry の登録境界を強化。空の ID / label、許可リスト外の kind、null / primitive の value を拒否し、fit / result object の同一参照だけを登録する。重複 ID の拒否は維持。
- rmaMv.options.R の named-matrix adapter で、行列名の重複を拒否するようにした。names は行・列の対応付けに使うため、重複ラベルを許すと意味の曖昧な入力を通してしまう。既存の非空・正方・有限値チェックは維持。
- 変更は sample adapter の入力境界だけであり、統計計算・既存 API・package exports は変更していない。
- 静的な契約レビューのみ。TypeScript compile / Vitest / metadata generation / schema validation / CI / browser interaction は未実施。


- sample README に model-result registry と named-matrix adapter の入力境界を追記。構造検証と統計関数に委譲する制約を区別した。


## 2026-12-15 — option help metadata / i18n plan

- 計画書に options key / choice value ごとの説明 metadata と i18n を追加。関数 ID・overload ID・path で文脈を識別し、短縮値（例: BH）の API value は保持したまま表示名・説明だけを翻訳する。
- locale 別 resource、安定 message ID、BCP 47 locale、fallback chain、ICU MessageFormat 相当、Renderer に注入する translator interface、format/schema/placeholder/coverage 検査を設計要件として明記。
- 既存 UiControlMetadata.label / help / options / acceptedValues の後方互換性を維持し、resolved definition で翻訳済み表示文字列を供給する段階導入とする。
- sample に ja / en の切替を追加し、翻訳前後で argument value が変わらないことを受け入れ条件にした。全関数の一括翻訳は要求せず、主要 analysis controls から段階的に整備する。
- 今回は計画書のみ変更。実装・compile・test・metadata generation・CI・browser verification は未実施。


## 2026-12-15 — i18n foundation implementation

- `src/ui/i18n.ts` を追加。BCP 47 locale 正規化、locale parent / fallback chain、message lookup、named placeholder interpolation、外部 ICU MessageFormat formatter 注入、translation coverage 集計、catalog validation を実装。
- UI metadata に `labelMessageId` / `helpMessageId` と `UiChoiceMetadata`（API value / label / help / message ID）を追加。既存の `label` / `help` / `acceptedValues` / `options` は維持。
- `resolveUiDefinition` の第4引数で translator を受け取り、resolved control labels / help / choice labels / choice help を解決。第3引数 overload ID の既存呼び出しは維持。API に渡す choice value は翻訳しない。
- DOM Renderer に translator 注入を追加し、select placeholder の翻訳、choice label 表示、choice help tooltip を実装。
- function contract schema と generated UI metadata schema に message ID / choice descriptor を追加し、metadata generator が手書き hint からこれらを出力できるようにした。
- locale catalog schema、ja / en の sample catalog、catalog validation script、`npm run spec:ui-locales` を追加。CI workflow に i18n tests と locale validation を組み込んだ。
- sample app に言語切替を追加。generated metadata 自体は言語非依存のまま、app-side overlay で message ID を付与し、表示言語を切り替えても入力値は維持する。
- `test/ui-i18n.test.ts` に locale fallback、placeholder interpolation / parity、choice translation と API value preservation、coverage、duplicate locale / invalid locale のテストを追加。
- UI metadata format guide と sample README を更新。計画書の Phase 1 / 3 / 4 / 8 に i18n 作業を反映。
- ここまでの変更はソース静的確認のみ。TypeScript typecheck、Vitest、Ajv schema validation、sample bundle、CI workflow はまだ実行結果を確認していない。実行成功とは扱わない。
- main への統合・merge・PR 作成は行っていない。

- 追加パス: catalog に `requiredMessageIds` を導入し、各 locale の翻訳漏れと未参照 message を CI で検出するようにした。`validateUiLocalizationReferences` と unit test を追加し、format guide / sample README に coverage 診断を反映。sample document の `lang` 属性も言語切替に同期する。
- ローカルで validator script の JavaScript 構文と sample catalog の検査を独立再現し、2 locale / 5 message ID が通ることを確認した。これは TypeScript / Vitest / Ajv 全体の実行ではない。

- 選択肢 metadata の安全性を追加。resolver は choice value の重複、scalar 以外の値、`acceptedValues` / `options` との集合不一致を拒否する。対応する unit test と metadata format guide を更新。

- DOM Renderer は選択中 choice の help を select の直下にも表示し、`aria-describedby` に追加。option title だけに依存せず、略語の意味を選択後も読み取れるようにした。

- ICU 対応の安全性を修正。標準 formatter は単純な `{name}` だけを置換し、plural/select 構文を壊さない。ICU 形式はアプリから注入された formatter に委譲する test を追加。

- message ID の手作業ミスを減らす `createUiControlMessageId` / `createUiChoiceMessageId` を追加。function ID・overload ID・path・field を含め、choice value は型付きで識別する。unit test と利用ガイドを更新。


## 2026-12-15 — localization message ID boundary hardening

- `createUiChoiceMessageId` にも function ID / overload ID / control path の空文字・空白のみの拒否を適用。control message ID と choice message ID で識別子の受入れ条件を統一した。
- 数値 choice value は有限値のみ受け付ける。`NaN` / `Infinity` / `-Infinity` は JSON 表現で値の識別性が失われ、異なる選択肢の message ID が衝突し得るため拒否する。
- `test/ui-i18n.test.ts` に空識別子・非有限数の境界ケースを追加。
- 静的レビュー中に placeholder regex のエスケープが二重になっていたことを検出し、`{name}` および ICU placeholder 検出の正規表現を修正。区切り文字も NUL に統一した。
- commits: `b574c2a` choice identity guard、`8e110ea` boundary tests、`4928239` regex correction。
- 実行検証は引き続き省略。TypeScript compile / Vitest / schema validation / metadata generation / CI / browser interaction は未実施。今回追加した test は未実行であり、成功扱いにしない。

## 2026-12-15 — matrix adapter default boundary hardening

- `matrixInputAdapter` は描画時の初期値を有限・非空・矩形の数値ベクトル / 行列として検査し、不正な state が textarea にそのまま表示される状態を防ぐ。matrix-only adapter では数値ベクトルを許可しない。
- `createAnalysisMatrixAdapters` は factory 作成時に default matrix の存在、登録済み control path との一致、default matrix の形状・有限性を検査する。未知 path や未使用の typo default を早期に拒否し、既存の function/path 照合も維持する。
- sample README に default / path の境界検査を追記。計算関数・既存 API・package exports は変更していない。
- commits: `add3c4a` adapter validation、`7e0c372` sample documentation。
- 実行検証は省略。TypeScript compile / Vitest / metadata generation / schema validation / CI / browser interaction は未実施。
- 追加の fail-fast: `createAnalysisMatrixAdapters` は未知の function name、必要 path の default 欠落、登録外 default path を factory 作成時に拒否する。以前は default 欠落が control の初回描画まで遅れていたため、設定不備を早期に特定できるようにした。
- commit: `081d60e`。引き続き静的確認のみで、実行検証は未実施。

## 2026-12-15 — app-side registry identity hardening

- `namesTransformAdapter` / `timeOperationRegistryAdapter` の registry ID は空文字を拒否し、callback / operation value に複数 ID が割り当てられる曖昧な逆引きを拒否する。callback registry の値は関数であることも確認する。
- callback / operation の解決結果 map は null prototype で構築し、`__proto__` などのキーを通常のデータ名として保持できるようにした。
- model-result registry は登録 descriptor の型・ID・label・kind・object value を境界検査し、descriptor の浅いコピーを freeze して保持する。fit / result の value 自体は元の object reference のまま維持し、clone / JSON 化しない。
- `test/ui-adapters.test.ts` を追加し、fit object identity、descriptor immutability、kind filtering、不正登録、重複 ID を検査するテストを記述。README に境界契約を追記。
- commits: `27f5981` record registry、`6f9f797` model registry、`80a7b75` tests、`1aa4030` documentation。
- 静的レビューのみ。TypeScript compile / Vitest / browser interaction / schema validation / CI は未実施。追加 test は未実行で成功扱いにしない。
- 追加レビューで callback / operation の表示用 ID map も null-prototype に統一。`__proto__` を含む入力名が表示用 JSON への変換時に消失・特別扱いされる問題を防止した。
- `test/ui-adapters.test.ts` に callback の重複 ID / 非関数 / 空 ID、operation の重複 ID / 空 ID の境界テストを追加。import を再取得して静的に確認したが、テストは未実行。
- commits: `795557f` serialization key safety、`54b5eb9` tests、`1679996` import correction。

## 2026-12-15 — matrix adapter factory regression coverage

- `test/ui-adapters.test.ts` に matrix adapter factory の境界テストを追加。必須 default の欠落、登録外 path、矩形でない行列、非有限値、未知 function name、`matrixInputAdapter` の不正 default、`mvrnorm` の `Sigma` path を対象にした。
- エラーメッセージは実装の日本語診断文と照合して assertion を修正。テストは記述のみで未実行。
- commits: `cc3b748` matrix boundary tests、`60db0b9` diagnostic assertion correction。
- これにより sample adapter の境界契約は model registry / record registry / matrix factory の三領域でテストコード化された。
- README の regression coverage 記述を更新し、model / record / matrix adapter の境界テスト範囲を明示。commit `8c183ff`。

## 2026-12-15 — analysis matrix adapter registry coverage

- matrix adapter factory の登録 path 10関数すべて（cov2cor / covWt / glm / mahalanobis / mauchlyTest / mvrnorm / promax / rWishart / princomp / varimax）について、対応 path で adapter map を構築できることを確認する unit test を追加。
- これは factory 登録表の静的契約テストであり、各統計関数の実呼び出しやブラウザー画面での invocation 検証ではない。TypeScript / Vitest は未実行。
- commit: `37ebab2`。
- sample README の regression coverage 記述にも analysis matrix 10関数の登録テストを反映。commit `36fbccb`。

## 2026-12-15 — function-scoped record adapter registration coverage

- `createRecordInputAdapters` の8関数（aggregate / distSummary / btm / mediate / nls / pivotLonger / rmaMv / tmerge）すべてについて、`record-input` adapter map を取得できることを unit test 化。
- pivotLonger / tmerge は callback / time-operation registry 未指定時に拒否し、登録済み registry を渡した場合に factory が生成できることも記述した。
- README に8関数の factory 登録テストを追記。commit: `38987aa` tests、`20ca78a` documentation。
- テストは未実行。実際の DOM input → function invocation は未確認。
- model-result registry の fit / result kind 13種類（11 fit kinds + emmprep + emmGrid）すべてを登録できることを確認する unit test を追加。consumer ごとの許可集合や実関数 invocation の確認とは区別する。commit `60a12db`。テスト未実行。

- README の regression coverage に emmeans model / result kind 13種類の登録テストを追記。commit `f4e7a75`。


## 2026-12-15 — record adapter value-path regression coverage

- record-input の factory 登録確認だけでなく、sample adapter に実際の JSON 入力を渡した際の値変換を検査する回帰テストを追加。
- grouping map、有限数値 map、文字列ペア map、named square matrix map について、成功入力と不正入力の拒否を確認する test case を記述。
- pivotLonger callback registry / tmerge operation registry について、JSON 上の registry ID が元の callback / operation object に解決され、同一参照が保持されること、未登録 ID が拒否されることを test case 化。
- JSON object の `__proto__` キーが通常の map key として表示・再保存されるべきことを確認し、time-operation adapter の表示用 ID map も null-prototype に修正。callback adapter と同じ安全境界に統一。
- これらはテストコードと静的レビューによる追加。Vitest / TypeScript compile / browser execution は未実施であり、成功扱いにしない。
- commits: `471fd99` / `45caab5` (record adapter tests), `250f1b1` (operation map key safety), `fe412b6` (prototype-like key tests).

### 次の作業

1. 最新 generator による manifest / gap report 再生成と、union widget 推定変更後の件数差分の記録。
2. emmeans / emtrends / jointTests / refGrid の consumer ごとに、許容 fit/result kind を公開 API の契約に基づいて明示。
3. analysis role の matrix 10関数について、sample で実際の control path と invocation を結び付ける例を追加。現在は factory registration coverage と princomp / varimax の例を区別している。
4. 主要 analysis controls の label / help を、公開宣言・TSDoc・既存契約から意味が確定する範囲で段階的に補う。


## 2026-12-15 — emmeans consumer-specific object allowlists

- 公開 API の TSDoc / 型契約を照合し、consumer ごとに許容する model kind を分離。
- `emmeans` と `jointTests` は fitted model / `emmprep` / `emmGrid` を受け取る一方、`emtrends` と `refGrid` は fitted model / `emmprep` に限定し、既存 `emmGrid` を誤って picker に提示しない allowlist を追加。
- 既存 `EMMEANS_MODEL_RESULT_KINDS` は互換 alias として維持。registry 自体は既存の kind union を保持し、consumer adapter が明示 allowlist で絞り込む。
- 各 allowlist の候補集合を registry に対して検査する regression test を追加。実際の fit object による各 consumer の runtime invocation は別途未確認。
- commits: `3ab0036` (allowlists), `9482d46` (tests), `bbee0f0` (documentation).
- Vitest / typecheck / browser interaction は未実施。成功扱いにしない。


## 2026-12-15 — matrix adapter dispatch coverage

- analysis role の matrix-picker 10関数すべてについて、関数別 path → default matrix → 編集値 → onChange の経路を通す regression test を追加。
- 別関数の path を誤接続した場合に widget 作成前に拒否されることも test case 化。
- これは adapter dispatch contract のテスト記述であり、10個の統計関数そのものの invocation や browser interaction ではない。
- commit: `29562ff`。Vitest / typecheck は未実施。


## 2026-12-15 — handoff checkpoint

作業ブランチ上で以下を追加済み（この checkpoint 時点で実行検証は未実施）:

- record adapter の値変換・入力拒否・registry object identity・prototype-like key の test cases。
- time-operation adapter の reverse-map を null-prototype に統一。
- emmeans family の consumer-specific kind allowlists と集合テスト。
- analysis matrix adapter 10関数すべての path dispatch / default / edited-value regression cases。
- 計画書・sample README・この progress log に設計境界と未検証範囲を記録。

次に再開する順序:

1. generator の実行環境が利用可能になった時点で `npm run spec:ui-gaps` を実行し、manifest / gap report を再生成。union widget 推定変更後の数値を旧 artifact と比較して triage を更新する（現時点では未生成）。
2. consumer-specific allowlists を sample UI の emmeans family picker に接続する例を追加し、consumer ごとの実際の invocation は実行検証時に確認する。
3. matrix adapter は全10関数の widget dispatch test を追加済み。sample の statistical invocation は princomp / varimax のままなので、残り8関数の end-to-end 例は必要性と実装コストを見て追加する。
4. 主要 analysis controls の label / help metadata を、型・TSDoc・既存契約で意味が確定する範囲だけ補う。context-dependent な記号を固定訳しない。
5. TypeScript compile / Vitest / schema validation / browser interaction / CI は、実行を再開する明示的な段階まで成功扱いにしない。

main への統合、merge、PR 作成は行わない。


## 2026-12-15 — CI typecheck diagnosis and picker wiring

- 最新 workflow run `49406956186` の job log を取得し、typecheck failure の原因を特定。sample adapter modules が package self-reference `@numero-uno-jpn/rstats/ui` を import していたが、`tsconfig.json` の source typecheck は build 前のため `dist/entries/ui.d.ts` が存在せず TS2307 となっていた。adapter modules は test から直接 import されるため、sample source も root typecheck 対象に入っていた。
- `record-adapters.ts` / `matrix-adapters.ts` の adapter type import を `../../src/ui/domRenderer.js` に変更。source-of-truth の型を直接参照し、build 前の package self-reference に依存しないようにした。
- callback regression test の Record index signature は `noUncheckedIndexedAccess` により optional となるため、登録済み callback を明示 assertion してから呼び出すよう修正。
- `model-registry.ts` に consumer-keyed `EMMEANS_CONSUMER_MODEL_KINDS` を追加し、sample の emmeans picker を `emmeans` allowlist に接続。emtrends / refGrid / jointTests の候補制限も同じ map から選べるようにした。対応する regression test を追加。
- commits: `c2d9fd2`, `d65ea4f`, `b674257` (typecheck fixes); `bc03291`, `caecf5c`, `f218e77` (consumer picker wiring).
- 追記時点では新しい CI runs が進行中。修正後の typecheck 結果はまだ未確定であり、成功とは記録しない。
- 次は workflow の最新結果を確認し、残る diagnostics を修正する。その後、予定していた manifest / gap report の再生成と label/help metadata の根拠確認へ進む。test / browser / CI の成功を推測しない。


## 2026-12-15 — manifest regeneration, widget inference, and optional matrix path

- CI run `49409515028` on commit `946079677a2f686414e69494d8d77afaf5988ca8` completed successfully: source typecheck, 31 UI runtime / area-wiring tests, localization validation, metadata generation + schema validation + gap report, `npm pack --dry-run` including prepack generation, and generated UI example build. The workflow uploaded `rstats-cs-ui-api-metadata` artifact `16817601392`; generated JSON is intentionally not committed because it is a CI artifact.
- The generator previously lost named alias information when TypeScript flattened an alias whose definition is itself a union (`Sample`), so `princompPredict/newdata` fell back to `union-input`. `unionPresetWidget` now recovers a complete set of known aliases from the top-level type text only when every union text member is a known preset alias (or nullish); it does not infer from partial matches. The schema enum now includes `vector-or-matrix-picker`. The smoke assertion passes in the successful metadata generation run.
- Regenerated manifest: 923 functions / 1,036 overloads / 2,499 parameters / 5,648 controls. 400 controls require application adapters; 3 unknown widgets remain; 1,463 controls have no help; 5,379 use fallback labels; 4,994 rely on type-only metadata. 9 no-input functions and 0 functions-with-inputs missing controls.
- Gap report: analysis 331 adapter-required controls (P1 314, P2 17), support 20 (P3), developer 49 (P0 3, P4 46); unclassified 0. By primary buckets: analysis data-frame-picker 91 / 85 functions; model-result-picker 150 / 133 functions; record-input 56 / 33 functions; matrix-picker 11 / 10 functions; vector-or-matrix-picker 6 / 6 functions. Support adds model-result-picker 16 / 16, record-input 3 / 2, vector-or-matrix-picker 1 / 1. Developer adds matrix-picker 34 / 22 and record-input 12 / 3. This expands the old 237 adapter-control baseline because fit/object detection now recognizes source-defined model objects; the increase is expected and is triaged, not treated as a failure.
- Matrix triage exposed 11 analysis matrix control paths across 10 functions: `princomp` has both `x` and optional `options.covmat`. The sample factory now maps both paths. Crucially, `options.covmat` is optional: its editor starts blank, remains `undefined` until entered, and clearing it emits `undefined`; it must not be prefilled with a covariance matrix because that changes `princomp` semantics. `x` keeps its own sample default. Tests cover path selection, entering a covariance matrix, and preserving omission.
- GLM interface metadata now has contract-backed help for its formula/matrix controls and fitting options. tTest confidence-level help now accurately states that both 0 and 1 are allowed, matching the public contract and implementation.
- Separate inventory/contract coverage workflow `49409515020` remains failed at the broader API coverage gate (176/1,515 function export paths and 88/938 unique function symbols shape-covered; 1,339 / 850 uncovered). It completed contract validation and uploaded the inventory artifact. This is the pre-existing 88-function contract coverage backlog, not the UI metadata workflow; it is not addressed by inventing hundreds of unrelated contracts.
- Important: the successful UI workflow above predates the final optional-covmat adapter refinement. The later matrix path and optional-value edits are committed but require their own subsequent CI result before being marked verified.

### Next steps / handoff

1. Check the workflow run for the current branch HEAD. If TypeScript or example build fails after the optional-covmat refinement, fix the specific diagnostic; do not pre-populate `options.covmat` to make a test pass.
2. After the new run succeeds, keep the generated metadata/gap artifact as the reference baseline and update this triage with any count changes.
3. Continue P1 model-result picker design by consumer families. There are now 150 analysis controls across 133 functions, so avoid one permissive universal model-kind list; derive fit/result allowlists from each public function contract.
4. Continue evidence-backed labels/help in high-use analysis functions. The remaining 1,463 missing-help controls are broad; prioritize from documented API semantics rather than generating filler text.
5. Matrix adapter dispatch now covers 10 functions / 11 paths, including the optional covariance path. Developer matrix controls (34) remain P4 and deferred. Sample statistical invocations still cover princomp / varimax; expand only when the extra UI has concrete value.
6. Do not merge, open a PR, or modify `main`.


## 2026-12-14 — optional matrix path and adapter tests verified

- Workflow `49411123204` on commit `78977f04227aa9c22b56a5917012259a3cc326ea` passed all steps. The expanded UI test command ran 52 tests across 4 files: 21 in `ui-adapters.test.ts`, 10 localization, 5 areas, and 16 UI runtime tests. All 52 passed. TypeScript, locale validation, metadata/schema/gap generation, npm pack dry-run, and generated example build also passed.
- The two `__proto__` registry-key tests initially failed only because the expected JSON string omitted the adapter's intentional pretty-print whitespace; the assertions now match the formatted editor value. No adapter behavior change was needed for this failure.
- The optional `princomp.options.covmat` adapter was corrected to start blank and remain omitted (`undefined`) until a matrix is entered; blanking it emits `undefined`. This prevents an unintended change from data-derived covariance to explicit covariance. The factory maps both `x` and `covmat`, but only requires the `x` default.
- A TypeScript TS7053 diagnostic on the optional-path map was fixed by widening its declared type to `Partial<Record<AnalysisMatrixFunction, readonly string[]>>`.
- Latest workflow `49411743709` on commit `6f3e6ec0200330c6ee43554589750949e5db4f5f` passed all steps after adding 15 TSDoc parameter descriptions for seven high-use multivariate functions. It regenerated the metadata artifact and reduced missing-help controls from 1,463 to 1,448; `parametersWithDocumentation` rose from 1,214 to 1,229. Artifact ID: `16816623787`.
- The sample matrix adapter coverage is now 10 analysis functions / 11 parameter paths; the UI workflow actively executes the adapter regression file rather than merely typechecking it.


## 2026-12-14 — follow-up triage and verified help coverage

- The record-input triage is now explicit: 56 analysis controls / 33 functions = 48 generic JSON-object controls plus 8 specialized controls (grouping map; three finite-numeric maps; string-pair map; callback registry map; named square-matrix map; time-operation registry map). Support adds 3 generic controls; developer locale dictionaries add 12. See section 12 of `rstats-cs-ui-adapter-triage.ja.md`.
- The specialized adapters are already implemented in `examples/ui-generated-app/record-adapters.ts`; the generic JSON adapter intentionally validates only object-ness and leaves the actual schema to the argument builder / API.
- The successful UI workflow on code commit `6f3e6ec0200330c6ee43554589750949e5db4f5f` is run `49411743709`. All workflow steps passed: typecheck, 52 UI tests (including 21 adapter tests), locale validation, metadata/schema/gap generation, npm pack dry-run, and sample build. Artifact `16816623787`.
- TSDoc additions cover 15 parameters across seven multivariate functions; latest metadata counts 1,229 documented parameters and 1,448 controls without help (down 15 from 1,463). The `glm` contract-backed help and tTest confidence-level correction remain in the manifest.
- Separate public API inventory coverage remains a distinct backlog; the UI metadata workflow itself is green. No main merge or PR was made.

### Handoff — next planned work

1. Continue P1 model-result picker work beyond the emmeans family. The gap report has 150 analysis model-result controls across 133 functions plus 16 support controls. Derive consumer allowlists by public overload / fit-result kind; do not use a universal unrestricted list. Existing sample registry covers emmeans-compatible kinds and PCA.
2. Consider additional end-to-end sample invocations for the remaining analysis matrix functions. The common adapter dispatch is tested for all 10 functions / 11 paths, while statistical invocation examples currently cover princomp / varimax; optional `princomp.options.covmat` remains blank and omitted until entered.
3. Continue high-value analysis label/help improvements from TSDoc / contracts; the latest manifest still has 1,448 missing-help controls and 5,379 fallback labels. Prioritize documented common workflows and avoid guessed labels for context-dependent parameters.
4. Re-run the UI metadata workflow after future source/schema/adapter changes. Do not treat the separate public API inventory coverage gate as a UI-generation failure; record it separately.
5. Keep main untouched; no PR or merge.


## 2026-12-14 — model-result consumer family expansion

- The sample model registry now has consumer-specific allowlists for emmeans, lm, glm, lmer, glmer, clm, clmm, polr, coxph, coxme, ANOVA, and MANOVA families. The lists are based on the public fit/result types (LmResult, GlmResult, LmerResult, GlmerResult, ClmResult, ClmmResult, PolrResult, CoxphResult, CoxmeResult, etc.), not broad labels such as regression.
- The lm allowlist covers confidence intervals, predictions, and lm diagnostics; the glm allowlist covers summary, residuals, leverage/influence diagnostics, predictions, and dispersion estimates. Mixed model maps distinguish single-fit consumers from model-comparison overloads.
- `lmerAnova` comparison accepts arrays of LmerResult; `glmerAnova` comparison accepts arrays mixing GlmerResult / LmerResult / GlmResult. These are recorded as separate multi-fit kind lists; the current single-result picker is not claimed to implement their array selection UI.
- The test suite now verifies the LM, GLM, mixed, ordinal, survival, ANOVA, and MANOVA allowlists. UI workflow `49414129773` on code commit `45bbfb06a835b512457ff626d6fd2151c5f36dfa` passed all steps: 57 tests across 4 files (26 adapter-specific), typecheck, locale validation, metadata/schema/gap generation, npm pack dry-run, and generated sample build. Artifact `16819513013`.
- Remaining model-result bucket is still 150 analysis controls / 133 functions. The registry currently accepts only the emmeans fit-kind set plus emmprep / emmGrid, so other result families such as betareg, nls, multinom, rma/rmaMv, rlm/rq, glmnet, time-series fits, and clustering results still need their own app-owned kinds and consumer maps. The visible sample picker wiring is still emmeans + PCA; the broader maps are tested contracts, not yet individual forms.


### Handoff — model-result work remaining

1. Extend the app-owned registry kind universe beyond the current emmeans fit set for the remaining typed result families (betareg, nls, multinom, rma/rmaMv, rlm/rq, glmnet, time-series and clustering results).
2. Use overload-aware consumer keys when one function accepts different fit kinds or single-fit vs multi-fit overloads. The glmerAnova / lmerAnova comparison lists demonstrate why function-name-only filtering is insufficient.
3. Add a multi-select model-result adapter for array-of-fits overloads, with identity preservation and minimum selection counts.
4. Wire the existing consumer maps into generated forms as sample UI panels where useful; current visible examples remain emmeans and PCA.
5. Continue P1 model-result controls before P3/P4 developer controls; keep the public API contract coverage backlog separate from UI metadata coverage.


## 2026-12-14 — typed result resolver and multi-fit adapter verified

- The sample registry now supports 55 app-owned result kinds and maps 56 public TypeScript result aliases to those kinds. `modelResultKindsFromTypeText` resolves simple aliases/unions and intentionally declines broad `object`, unknown aliases, and array-of-fits signatures.
- Analysis of the current gap artifact: 156 / 166 model-result-picker controls have a simple named result type or union that the resolver can map; the remaining 10 use broad `object` and stay on explicit emmeans-family allowlists.
- The PCA prediction form now obtains its allowed kind from the selected `princompPredict` overload's `fit` parameter type metadata. This removes the hardcoded `princomp` kind from that picker.
- Added `createModelResultMultiPickerAdapter` for array-of-fits overloads. It filters by allowed kinds, keeps original object references, returns selected values in registry order, and enforces at least two selected fits. Tests cover filtering, identity, and minimum selection.
- Workflow `49416164839` on commit `5464e075eae20e07ea16055817e318db057811d9` passed all steps. 61 tests across 4 files passed (30 adapter-specific, 10 localization, 5 areas, 16 UI runtime); TypeScript, locale validation, metadata/schema/gap generation, npm pack dry-run, and example build also passed. Artifact `16819598295`.
- The first multi-picker test attempt failed because the test document mock only created select elements and not option elements. The mock was corrected; the rerun above is green. No production adapter change was required for that test-only failure.

### Handoff — remaining implementation

1. Wire the multi-fit adapter to the actual `lmerAnova` and `glmerAnova` comparison overload forms, preserving overload-specific kind allowlists and the two-fit minimum.
2. Use the type-derived resolver for additional generated model-result forms, not just `princompPredict`; retain explicit maps for the 10 broad object inputs.
3. Continue filling high-value analysis labels/help; current generated report still has 1,448 controls without help and 5,379 fallback labels.
4. Add visible sample forms for more matrix/model consumers only when their data and overload contracts can be demonstrated without fake or semantically misleading defaults.
5. Keep main unchanged and keep the broader public API contract coverage gate separate from UI metadata generation.


## 2026-12-14 — lmerAnova multi-fit form wired into the sample

- The sample now resolves the array-of-fits overload of `lmerAnova` from its `fits` parameter metadata and renders a comparison form.
- The `fits` array-input control is overridden by `createModelResultMultiPickerAdapter` with the `lmer`-only comparison allowlist and a two-fit minimum. The optional `options.names` array uses a JSON-array editor in the same form.
- The mixed-model Run action now fits the treatment model and an intercept-only nested model against the same data object, registers both original result objects, and preselects them in the comparison form. The emmeans picker continues to use the treatment fit.
- The UI explains the same-data / same-row / nested-model requirement and that REML fits are refitted by ML by default for comparison. The sample form is not a general-purpose arbitrary-model comparison guarantee.
- The multi-picker was corrected not to call onChange during initial rendering; it only updates custom validity on mount and emits values after a user change. This avoids a recursive render loop in the form's onChange callback.
- Workflow `49417167722` on code commit `6752d4d7756d2e7b5d3f70b6ff0768b109f22f5f` passed all steps, including the generated sample build. 61 tests across 4 files passed; artifact `16821600819`. Browser-level interaction and actual statistical invocation of the demo were not run by this workflow.

### Handoff — next work

1. Add the analogous glmerAnova multi-fit form only after preparing valid GlmerResult / LmerResult / GlmResult fits and preserving its mixed-kind comparison contract.
2. Continue using overload-specific result kinds for the remaining model-result controls; the type resolver covers 156 / 166 simple named result types, while 10 broad object controls need explicit allowlists.
3. Consider browser interaction tests for the multi-select control and an actual lmerAnova numerical example; current CI builds the sample but does not execute the page in a browser.
4. Continue high-use label/help work (1,448 controls still lack help) and keep public API coverage backlog separate.


## 2026-12-14 — glmerAnova multi-fit form wired into the sample

- Added a second visible multi-fit comparison panel for the array overload of `glmerAnova`.
- It uses the binomial data and nested formulas from the public TSDoc example: reduced `y ~ x + (1 | g)` and full `y ~ x + f + (1 | g)`. Both fits share the same data object, rows, response, family, link, prior weights, and offset; the same data object is retained in both fit results.
- The GLMM result registry is separate from the LMM registry so the picker cannot accidentally offer LMM results from a different dataset. Its allowlist remains `glmer` / `lmer` / `glm` for future compatible fits. The newly registered GLMM fits are also exposed to the emmeans picker.
- The array-input adapter is path-aware: `fits` uses the multi-result select; optional `options.names` uses the JSON array editor. Both LMM and GLMM comparison forms enforce a two-fit minimum and preserve original object references.
- Workflow `49418003452` on code commit `ea1ec0889cc2473a76e784e4ff13c15c66885441` passed all steps, including TypeScript, 61 tests across 4 files, metadata/schema/gap generation, package dry-run, and generated example build. Artifact `16820737593`.
- The CI workflow builds the sample but does not execute the page in a browser or run the actual lmer/glmer fits and comparisons. Those runtime checks remain explicitly unverified.

### Handoff — next planned work

1. Add a browser interaction test for both multi-fit forms: select two fits, ensure the minimum-selection validity clears, and submit the correct overload.
2. Add a focused numerical integration test that actually fits the LMM / GLMM demo models and calls lmerAnova / glmerAnova; assert finite likelihood-ratio statistics and preserve same-data / nested-model assumptions.
3. Continue wiring the type-derived model-result resolver to other generated forms; current maps cover major regression, ordinal, survival, and ANOVA families, but not every model-result consumer form.
4. Continue high-value analysis label/help work; the generated report still has 1,448 controls without help and 5,379 fallback labels.
5. Keep main untouched; no PR or merge.


## 2026-12-15 — mixed-model multi-fit forms: integration and browser coverage added

- `test/ui-mixed-integration.test.ts` を追加。sample と同じ LMM / GLMM データで実際に `lmer` / `glmer` を推定し、`invokeUiFunction` の argument builder 経由で `lmerAnova` / `glmerAnova` の配列 overload を呼び出す。尤度比統計量・p 値が有限範囲にあること、LMM の REML→ML 再推定メッセージ、元の fit object 配列が引数に保持されることを検証する。
- 同テストに multi-fit picker の DOM adapter event test を追加。許可 kind のみ表示されること、初期表示で onChange を発火しないこと、1件選択では invalid、2件選択で valid となること、元の fit object identity と registry order が維持されることを検証する。
- `test/ui-generated-app.browser.mjs` を追加。Chromium で生成 sample page を実際に開き、LMM / GLMM を fit し、multi-select を空→1件→2件と操作して validity の遷移を確認し、両 comparison action の結果に有限な尤度比統計量が出ることを確認する。
- UI metadata workflow に integration test を追加し、sample build 後に Chromium を導入して browser test を実行する step を追加した。
- commits: `cc2aa53` integration tests; `534180d` workflow includes integration test; `cc8a283` overload typing; `375dbbb` browser test; `d4425dc` workflow browser step; `419a19c` fake DOM test typing correction.
- この環境から最新 commit `419a19c` / `d4425dc` の push workflow runs を照会したが run は返らず、実行結果は未確認。既存の成功 run `49411743709` は今回の追加テストより前の commit であるため、今回のテスト成功とは扱わない。新規 Vitest / Chromium の実行も未確認。
- `main` は変更していない。PR / merge も行っていない。

### 次の段階

1. 新しい integration / Chromium test の CI 実行結果を確認する。失敗時は実際の diagnostic に基づいて修正する。成功を推測しない。
2. LMM / GLMM の実 fit・comparison が sample の同じデータで安定することを確認し、必要ならテスト用データを調整する（API の挙動や比較条件は緩めない）。
3. high-use analysis API の label / help を TSDoc・contract 根拠で補完する。fallback label を機械的に大量追加せず、意味が確定する項目だけを対象にする。
4. 残る P1 model-result picker / adapter-required controls を consumer overload ごとに棚卸しし、汎用的すぎる kind allowlist を導入しない。
5. main は変更せず、PR / merge もしない。


## 2026-12-15 — mixed-model comparison parameter help

- `lmerAnova` / `glmerAnova` の配列 overload は引数名が `fits` であり、既存 TSDoc の `@param fit` だけでは配列入力 control の help に対応しないため、`@param fits` を追加した。
- 説明は公開契約に基づき、LMM の同一 data object / rows と nested model 条件、GLMM 比較の許容 fit 種別・同一 response / prior weights・nested 条件を明記。統計計算や既存 API の挙動は変更していない。
- commits: `857c1c0` lmerAnova parameter help; `4bf7137` glmerAnova parameter help.
- これらの commit に対する push workflow run は照会時点で返らず、metadata 再生成後の help coverage 件数は未確認。

- `examples/ui-generated-app/README.md` を更新し、LMM / GLMM の推定・比較フォーム、multi-fit picker、実際の integration / Chromium test を利用者向けに記載。以前の「比較フォームは未追加」という古い記述を除去した。commit `2301122`。


## 2026-12-15 — mixed-model integration test: first CI feedback

- Workflow run `49428435805` (commit `b54ee92`) で TypeScript typecheck は成功し、Vitest は 64 tests 中 63 成功。LMM / GLMM の実 fit と comparison は両方成功した。
- 失敗は multi-fit adapter の custom validity message の先頭大文字 `At` に対して test が小文字 `at` を期待していた assertion のみ。adapter の挙動不良ではない。
- assertion を実際のメッセージに合わせて修正: commit `0647d59`。workflow run `49428606529` で再検証中。Chromium browser test はこの時点では未実行。


## 2026-12-15 — LMM / GLMM multi-fit UI: browser verification completed

- `test/ui-mixed-integration.test.ts` now verifies actual LMM / GLMM fits and comparison overloads through `invokeUiFunction`, finite LRT statistics / p-values, REML→ML refit reporting, model picker minimum selection, allowed kinds, registry order and reference identity. It also covers optional properties explicitly set to `undefined` and opaque result-object shapes (`LmerResult`, GLMM result unions, `EmmGrid`).
- `src/ui/arguments.ts`: optional object properties whose runtime value is explicitly `undefined` are accepted; fitted model-result / fit / grid aliases are validated as opaque object references (not recursively as reconstructible JSON objects), while null and primitive values are rejected. This is required because model results carry internal state and are supplied by identity-preserving registry adapters. Nested shape mismatch paths are now reported for actionable diagnostics.
- `scripts/rstats-cs/build-api-inventory.mjs`: UI object shapes now exclude inherited library members and retain source-defined properties only. `scripts/rstats-cs/build-ui-metadata.mjs` adds smoke checks for LMM / GLMM result-array shapes, including union result types.
- `examples/ui-generated-app/main.ts`: comparison forms now initialize explicit model names for the two selected fits; README documents the workflow and tests.
- CI run `49432364643` (commit `879b487`) completed successfully: TypeScript, UI runtime tests, localization, metadata generation, package/prepack verification, generated example build, Chromium installation, and actual Chromium LMM / GLMM comparison interactions all passed. Artifact `16829957626` contains the generated manifest and gap report.
- Generated gap report: 923 functions; 400 adapter-required controls; 166 model-result-picker controls overall; P1 analysis subset 150 controls across 133 functions. Type-derived result aliases cover 156/166; the remaining 10 broad-object inputs need consumer-specific allowlists. Missing-help gaps remain 1,448 overall (1,271 analysis).
- Separate `rStats-CS public API inventory` run `49432069077` remains red because its independent coverage gate reports only 176 covered shapes and 1,339 uncovered export paths (88 covered / 850 uncovered symbols). Inventory validation itself completed; this is the existing public-contract coverage backlog, not a failure of the UI metadata/browser workflow. Do not weaken that gate.

### 次の段階

1. 10 broad-object model-result inputs (`emmeans` ×3, `emmipData`, `emtrends` ×3, `jointTests`, `naResid`, `refGrid`) を実装・ドキュメント契約から調べ、consumer-specific allowlist を定義する。既存の model registry kind map と型由来 156/166 の resolver は維持する。
2. P1 model-result-picker 150 controls のうち主要な consumer groups をサンプル UI / adapter registry に結び、generic object input に無制限な fit 候補を出さない。
3. analysis role の missing-help 1,271 件を優先度と再利用可能な型・パラメータ説明で段階的に削減する。根拠のない文言は追加しない。
4. 各段階で metadata gap report と CI を再確認し、main / PR / merge は変更しない。


## 2026-12-15 — Consumer allowlists and high-use analysis help batch

- Completed the 10 broad-object model-result consumer contracts. The six consumer groups now cover the 10 metadata controls: `emmeans` (3 overloads), `emtrends` (3), `jointTests`, `refGrid`, `emmipData`, and `naResid`. Added `emmipData` to the emmeans-family allowlist and a fit-only `NA_RESID_FIT_KINDS` list; grids, prepared emmeans objects, forecast outputs, and plot-only results are excluded from `naResid`.
- Added `test/ui-model-result-consumers.test.ts` and included it in the UI CI workflow. It guards the emmeans-family allowlists, `naResid` exclusions, and the distinction between named result aliases and broad `object` types. README documents the consumer contracts.
- CI run `49435288055` (commit `4a12a7f`) passed end-to-end, including type check, tests, metadata generation, package/prepack verification, example build, and Chromium LMM/GLMM browser tests.
- Its generated artifact `16830323110` reports 923 functions, 400 adapter-required controls, and 166 model-result-picker controls. Missing-help gaps fell from 1,396 to 1,307 overall and from 1,219 to 1,130 for analysis controls (89 fewer), after documenting `glmnet`, `glmnetPredict`, `rqAnova`, `netmeta`, `discomb`, `metabias`, `metacont`, `stlm`, `hw`, `whiteTest`, `forecastEts`, `holt`, `tsFilter`, and `accuracy`.
- Overload-level documentation is important: one TSDoc block on the first overload does not populate help for the later signatures. Added per-overload tags for `glmnet`, `glmnetPredict`, `rqAnova`, `powerRocTest`, `split`, and `kernapply`; added help for the second/third `emmeans` and `emtrends` overloads.
- Additional help batch now in progress: `cov`/`cor`, `cvGlmnet`, `dmTest`, `boxCoxLambda`, and `forecastFromArima`, with parameter descriptions and internal option interfaces where nested controls need property-level help. These option interfaces are deliberately non-exported to avoid widening the public API.
- Current CI run `49435908721` (commit `6d579cd`) is validating the latest help batch. Do not change `main`, create a PR, or merge.

### 次の段階

1. Complete CI for the current TSDoc batch and inspect the new metadata gap report; verify that every overload's parameter help is actually populated.
2. Continue with the highest-count analysis `missing-help` functions from the report, prioritizing statistical tests, model fitting/prediction, and time-series/meta-analysis APIs. Add property-level documentation only where source types support it; keep option helper interfaces internal.
3. Re-run metadata generation after each batch and compare the counts. Do not add speculative help text or weaken the independent public API coverage gate.


## 2026-12-15 — normality and variance-test parameter help

- `src/htest/normalityTests.ts`: added overload-local `@param x` documentation to `adTest`, `cvmTest`, `lillieTest`, `sfTest`, and `pearsonTest`; documented the `PearsonTestOptions` argument as well. Sample type, missing-value handling, and documented minimum/maximum sample sizes follow the existing public function documentation and signatures.
- `src/htest/leveneTest.ts`: documented the `options` parameter with the existing `LeveneTestOptions` contract, complementing the existing `y` and `g` descriptions.
- Commits: `5e758f3` (normality tests), `c3ae34e` (Levene options).
- These are TSDoc-only changes; no statistical implementation, public signatures, defaults, or runtime behavior changed. CI / metadata regeneration for these commits has not yet been confirmed.

### 次の段階

1. Confirm the UI metadata workflow for the two documentation commits and compare the generated missing-help counts against the prior baseline (1,262 controls overall; 1,085 analysis-role controls).
2. Continue with analysis-role functions whose parameter help can be stated directly from their public signatures, option interfaces, and existing examples; prioritize statistical tests and model/time-series inputs. Do not infer semantics from parameter names alone.
3. Record each batch and its CI-generated counts; leave `main`, PRs, and merges untouched.


## 2026-12-15 — hypothesis-test input help: normality, scale, and variance tests

- Normality-test overloads: `adTest`, `cvmTest`, `lillieTest`, `sfTest`, and `pearsonTest` now document their numeric sample argument; `pearsonTest` also documents `PearsonTestOptions`. The stated missing-value and sample-size rules match the existing function docs and signatures.
- Scale / variance tests: `moodTest`, `varTest`, `ansariTest`, and `brunnerMunzelTest` now document their two sample arguments and option-interface contracts. The formula overloads of `moodTest`, `varTest`, and `ansariTest` also document their options argument. `leveneTest` now documents `LeveneTestOptions`.
- Commits: `5e758f3`, `c3ae34e`, `350dc2c`, `98d8194`, `c0e5879`, `c9c3d3c`.
- These changes only add overload-local TSDoc. No calculations, public signatures, defaults, or runtime behavior changed. The preceding baseline from workflow `49435964378` was 1,262 controls without help overall and 1,085 analysis-role controls; the new batch's generated counts remain unverified pending a non-cancelled workflow run.

### 次の段階

1. Allow the latest documentation commit's UI metadata workflow to complete; inspect its TypeScript, tests, metadata generation, and package checks, and compare the new missing-help counts.
2. Review the remaining high-use hypothesis-test and model-fitting functions for genuinely undocumented overload parameters; use existing interface / implementation contracts rather than parameter-name guesses.
3. Continue incremental help batches and checkpoint each batch. Keep `main`, PRs, and merges untouched.


## 2026-12-15 — effect sizes and model / time-series parameter help

- `src/htest/effectSize.ts`: added input documentation for `cohensD`, `hedgesG`, `etaSquared`, `omegaSquared`, and `epsilonSquared`, referencing the existing option and model types. The ANOVA model description is explicitly linked to `AnovaEffectSizeModel`; no accepted input types changed.
- Linear / generalized linear models: documented the options argument for both `lm` and `glm` formula and matrix overloads; documented fit / options inputs for `glmSummary`, both `glmResiduals` overloads, `glmHatvalues`, and `glmCooksDistance`.
- Survival / time series: documented the options argument for formula `coxph`; documented series and options for `arima` and `ets`, plus fit, horizon, and forecast overrides for `predictArima`.
- Commits: `eecf1c4` (effect sizes), `ee34829` (lm), `02a01e5` (glm), `4b03f94` (coxph), `a45cca1` (ARIMA), `68396ca` (ETS).
- TSDoc-only; no function bodies, signatures, defaults, or statistical behavior changed. These commits are awaiting a completed UI metadata workflow and refreshed missing-help counts.

### 次の段階

1. Verify the latest UI metadata workflow (including typecheck, tests, metadata/schema validation, package checks, and sample build) and read the generated missing-help totals.
2. Inspect the next high-use model / meta-analysis parameter-help gaps, paying particular attention to overloads and consumer result types. Do not add help to internal helpers or infer option meaning from names.
3. Continue in small, documented batches; keep the independent public API coverage gate unchanged and do not touch `main`, create PRs, or merge.


## 2026-12-15 — meta-analysis inference and prediction help

- `src/models/metaAnalysis.ts`: documented the fitted-model and options arguments for `confintRma` and `predictRma`, and the study-effect / sampling-variance / optional-options overloads of `regtest`. References use the existing `ConfintRmaOptions`, `PredictRmaOptions`, and `RegtestOptions` contracts.
- Commit: `0d51cdd`. Documentation-only; no meta-analysis calculations, public signatures, or defaults changed.
- The model/time-series batch immediately before this entry is recorded above. The newest UI metadata workflow is still pending; no refreshed gap count or test success is claimed yet.

### 次の段階

1. Verify the latest UI metadata workflow and inspect its generated missing-help counts, including overload-level coverage for all recent batches.
2. Review high-use analysis gaps remaining in the generated report. Prefer public fit, prediction, and statistical-test entry points; exclude internal helpers and avoid generic speculative text.
3. Preserve the separate public API inventory gate and keep `main`, PRs, and merges untouched.


## 2026-12-15 — power analysis and conventional effect-size help

- `src/htest/power.ts`: documented the options contract for `powerTTest`, `powerPropTest`, and `powerAnovaTest`, including the solve-for-one-quantity usage already described by their option interfaces.
- `src/htest/pwr.ts`: documented the options inputs for the pwr-style power functions (`pwrTTest`, `pwrT2nTest`, `pwr2pTest`, `pwrPTest`, `pwrNormTest`, `pwr2p2nTest`, `pwrRTest`, `pwrChisqTest`, `pwrAnovaTest`, `pwrF2Test`; documented the test / size overloads of `cohenES` and the numeric inputs of `esH`, `esW1`, and `esW2`.
- Commits: `7d30ca8`, `c0af369`, `3334091`. Documentation-only; no power calculations or public APIs changed.
- These changes are awaiting the latest metadata workflow. The prior verified baseline remains 1,262 controls without help overall / 1,085 analysis controls until a fresh completed run reports otherwise.

### 次の段階

1. Verify the newest UI metadata workflow after the model, meta-analysis, and power-help commits; compare the total and analysis-role missing-help counts and inspect any diagnostics.
2. Continue the next high-use analysis gaps only where the existing public API and option types provide enough information for accurate parameter help.
3. Keep CI coverage gates unchanged; no `main`, PR, or merge operations.


## 2026-12-15 — linear-model prediction help

- `src/models/lm.ts`: added the fitted-model and `PredictOptions` arguments to `predict`, and the fitted-model and `ConfintOptions` arguments to `confint`.
- `src/models/glm.ts`: documented the fitted-model and `GlmPredictOptions` arguments to `glmPredict`.
- Commits: `119f209`, `4d77fe3`. Documentation-only; no prediction calculations or signatures changed. CI / metadata counts are pending.

### 次の段階

1. Complete and inspect the latest UI metadata workflow for the power-analysis and linear-model prediction help batches.
2. Compare generated help-gap counts to the last verified baseline (1,202 overall; 1,025 analysis-role) and preserve all independent public API coverage diagnostics.
3. Continue only with high-use analysis controls whose parameter meanings are grounded in public types and implementation documentation.


## 2026-12-15 — CI verification checkpoint: statistical help batches

- UI metadata run `49438309898` passed on `2f12a1c` (artifact `16832775651`): 1,209 controls without help overall; 1,032 in the analysis role. This run includes the normality / scale / variance, effect-size, LM / GLM, Cox, ARIMA, and ETS TSDoc batches.
- UI metadata run `49438360215` passed on `0d51cdd` (artifact `16832472065`): 1,202 controls without help overall; 1,025 in the analysis role. This includes the meta-analysis inference / prediction help.
- UI metadata run `49438627327` passed on `3334091` (artifact `16832128018`): 1,180 controls without help overall; 1,003 in the analysis role. It includes the power-analysis and conventional effect-size batch. The UI suite passed 69 tests across 6 files; TypeScript typecheck, locale validation, metadata/schema validation, package/prepack verification, generated sample build, and Chromium LMM / GLMM comparison interaction all passed.
- Compared with the immediately preceding baseline of 1,262 overall / 1,085 analysis, the verified reduction is 82 controls overall and 82 analysis-role controls. This is cumulative across the listed batches; no help text was added by relaxing the independent public API coverage gate.
- Separate public API inventory run `49438360226` remains red solely at the existing coverage threshold: 176 covered function export paths, 1,339 uncovered paths; 88 covered unique function symbols, 850 uncovered. The inventory generation and 88-function API check passed before the threshold exit. Keep this gate unchanged.

### 次の段階

1. Verify the current linear-model prediction documentation batch (`lm.predict`, `lm.confint`, `glmPredict`) and record its generated counts.
2. Continue with other high-use analysis prediction / inference functions only where the public signature and option type establish the semantics.
3. Maintain the separate public API coverage backlog and do not merge or create a PR.


## 2026-12-15 — estimated-marginal-means grid and inference help

- `src/models/emmeans.ts`: documented grid and option inputs for `emmTest`, `regrid`, `emmConfint`, and `pairs`. The descriptions link to the existing option contracts and distinguish the grid being transformed/tested from the configuration applied to it.
- Commit: `8acf00f`. Documentation-only; no contrast, inference, or transformation logic changed. Awaiting UI metadata CI and gap counts.

### 次の段階

1. Complete the current LM / GLM prediction help CI and compare generated help-gap counts.
2. Verify this emmeans batch in the same pipeline; preserve overload-specific docs and consumer-specific model-kind allowlists.
3. Continue the remaining high-use model-result consumers only when their argument semantics are clear from the public API.


## 2026-12-15 — CI verification: linear-model prediction help

- UI metadata run `49438987077` passed on `4d77fe3` (artifact `16832328017`). The generated report shows 1,174 controls without help overall and 997 analysis-role controls, down from 1,180 / 1,003.
- TypeScript typecheck, UI tests, localization validation, metadata/schema validation, package/prepack verification, sample build, and the Chromium LMM / GLMM comparison flow all passed. The UI test suite remains at 69 tests across 6 files.
- The emmeans grid/inference documentation commit `8acf00f` is now running through the same pipeline; its results are not yet claimed.


## 2026-12-15 — CI verification: emmeans grid/inference help

- UI metadata run `49439378731` passed on `8acf00f` (artifact `16832911782`). The report shows 1,166 controls without help overall and 989 analysis-role controls, down from 1,174 / 997.
- TypeScript typecheck, 69 UI tests, localization validation, metadata/schema validation, package/prepack verification, generated sample build, and Chromium LMM / GLMM comparison interactions all passed.
- Cumulative verified reduction from the earlier 1,262 / 1,085 baseline is now 96 missing-help controls overall and 96 in analysis-role controls.


## 2026-12-15 — time-series forecast and stationarity option contracts

- `src/timeseries/forecastSimple.ts`: introduced non-exported, property-documented option interfaces for `rwf`, `ses`, `croston`, `snaive`, `stlf`, `meanf`, and `naive`; added the series and options parameter help. Defaults and required seasonal periods were taken from the function bodies.
- `src/timeseries/statsTs.ts`: added internal option interfaces and input help for `boxTest` and `decompose`.
- `src/timeseries/forecastArima.ts`: added internal option interfaces and input help for `ndiffs` and `invBoxCox`.
- `src/timeseries/stl.ts`: added internal option interfaces and input help for `mstl`, `nsdiffs`, and `ocsbTest`.
- `src/timeseries/tseries.ts`: added internal option interfaces and input help for `adfTest`, `kpssTest`, and `ppTest`.
- Commits: `90b7ced`, `8c4771f`, `a526efe`, `356285b`, `e6f9320`. These are type/TSDoc-only changes; runtime implementations and public call shapes remain structurally unchanged. CI / regenerated counts are pending.

### 次の段階

1. Run and inspect the UI metadata pipeline for the current time-series batch, especially the new internal option interfaces and nested property help.
2. Compare the new analysis-role missing-help count to the latest verified 989; check for overload regressions and package declaration issues.
3. Continue with the next high-use analysis gaps from the generated report (forecast dispatch, survival fitting, mixed-model consumers); do not add speculative labels or weaken public API coverage.


## 2026-12-15 — survival prediction and forecast utility option metadata

- src/models/survfitCoxph.ts: added overload-specific parameter help for the array/matrix and formula-fit forms of survfitCoxph, linking to the already documented SurvfitCoxphOptions and SurvfitCoxphFitOptions contracts. Commit 027f015.
- src/timeseries/forecastDispatch.ts: added a non-exported, property-documented ForecastOptions interface and parameter help for forecast.
- src/timeseries/holtWinters.ts: added a non-exported PredictHoltWintersOptions interface with property help and documented the fitted model/options inputs of predictHoltWinters.
- src/timeseries/forecastUtils.ts: added non-exported property-documented option interfaces for fourier, seasonaldummy, bizdays, easter, and monthdays.
- Commits: c7d74e7, 3eefdc1, 02e5520. These changes document existing options and do not alter runtime behavior; CI / metadata counts are pending.

### 次の段階

1. Verify the current time-series and survival documentation batches through typecheck, metadata generation, package build, and Chromium sample tests.
2. Compare missing-help totals to the last verified 1,166 overall / 989 analysis-role baseline; preserve the public API coverage gate.
3. Continue from the generated report with the remaining high-use analysis functions, especially survfitCoxph, forecast dispatch, and mixed-model result consumers.


## 2026-12-15 — CI verification: first time-series option batch

- UI metadata run 49439978204 passed on 90b7ced (artifact 16832518872): 1,133 controls without help overall and 956 analysis-role controls, down from 1,166 / 989. This validates the simple-forecast option interfaces and parameter docs.
- UI metadata run 49440187065 passed on e6f9320 (artifact 16832723955): 1,092 controls without help overall and 915 analysis-role controls, down from 1,133 / 956. This includes BoxTest, decompose, ndiffs, invBoxCox, mstl, nsdiffs, ocsbTest, adfTest, kpssTest and ppTest.
- Both runs passed typecheck, UI tests, localization and metadata/schema validation, package/prepack checks, generated sample build, and Chromium LMM / GLMM interaction tests.
- Separate public API inventory runs for these commits still fail only at the independent coverage threshold (unchanged 176/1,339 export paths and 88/850 unique symbols); the inventory and contract checks themselves pass. Do not weaken the threshold.

### 次の段階

1. Verify the current survival / forecast utility batch (survfitCoxph, forecast, predictHoltWinters, fourier, seasonaldummy, bizdays, easter, monthdays).
2. Record the updated missing-help counts and inspect any schema / declaration issues from the non-exported option interfaces.
3. Continue with the next highest-value analysis functions from the generated gap report.


## 2026-12-15 — blocked-rank multiple-comparison overload help

- src/htest/conoverNemenyi.ts: completed parameter help for both matrix and long-data overloads of frdAllPairsConoverTest and frdManyOneNemenyiTest.
- The long-data overloads now describe the response vector, group labels, block labels, and option contract. The matrix overloads now document their test-specific options. Existing option interfaces already carry property-level descriptions.
- Commit: 9ad7f2e. Documentation-only; no rank calculations or accepted input shapes changed. CI / metadata counts are pending.


## 2026-12-15 — CI verification: survival and forecast utility batch

- UI metadata run 49440547796 passed on 02e5520 (artifact 16832922942): 1,080 controls without help overall and 903 analysis-role controls, down from 1,092 / 915.
- TypeScript typecheck, 69 UI tests, locale and metadata/schema validation, package/prepack checks, generated sample build, and Chromium LMM / GLMM comparison interactions all passed.
- This run includes the overload-specific survfitCoxph help, ForecastOptions, PredictHoltWintersOptions, and the fourier / seasonal-dummy / calendar option contracts. Non-exported helper interfaces did not widen the package's public export inventory.


## 2026-12-15 — meta-analysis input contracts

- src/meta/metabin.ts: documented the four event / total vectors and the existing MetabinOptions contract.
- src/meta/metaother.ts: added a non-exported MetaincOptions interface with property help for effect measure, pooling method, and continuity correction; documented the event and person-time inputs.
- src/meta/netmeta.ts: added a non-exported NetleagueOptions interface with property help for effect type, digits, bracket, and interval separator; documented the fitted network model input.
- Commits: 9f4c2ed, ad8df42, 57247dd. No meta-analysis algorithms or runtime behavior changed. CI / metadata counts are pending.


## 2026-12-15 — CI verification: blocked-rank test overload help

- UI metadata run 49440724496 passed on 9ad7f2e (artifact 16833585748): 1,070 controls without help overall and 893 analysis-role controls, down from 1,080 / 903.
- The two Friedman blocked-design comparison functions now have parameter help for both matrix and long-data overloads. The run passed typecheck, UI tests, metadata/schema validation, package/prepack checks, generated sample build, and Chromium sample interactions.


## 2026-12-15 — mixed-model contrast and LDA overload help

- src/models/lmerTest.ts: added overload-local parameter help for the fixed-effect contrast test's joint-F, row-wise-t, and general overloads. The option reference uses the existing property-documented LmerContestOptions interface.
- src/multivariate/lda.ts: documented the matrix and formula leave-one-out cross-validation overloads separately, including their CV: true contract and the correct input form.
- Commits: f785fca, 7a95279. Documentation-only; no fitting, classification, or test calculations changed. CI / metadata counts are pending.


## 2026-12-15 — data aggregation and smoothing overload help

- src/data/grouping.ts: documented the formula and data-frame overloads of aggregate, including grouping labels and the per-group summary function.
- src/smoothing/loess.ts: added input help for matrix and formula/data-frame overloads, referencing the existing property-documented LoessOptions.
- src/smoothing/ppr.ts: added input help for matrix and formula/data-frame overloads, referencing PprOptions and its required nterms setting.
- Commits: 8bcdd53, 918d800, 8973333. Documentation-only; no aggregation or smoothing behavior changed. CI / metadata counts are pending.


## 2026-12-15 — CI verification: meta-analysis parameter help

- UI metadata run 49440967074 passed on 57247dd (artifact 16834700093): 1,061 controls without help overall and 884 analysis-role controls, down from 1,070 / 893.
- The generated inventory grew by 10 controls because the newly explicit internal option interfaces expose their nested controls to metadata extraction; the missing-help total still fell by 9. The package's exported API inventory was not expanded.
- TypeScript typecheck, UI tests, localization and metadata/schema validation, package/prepack checks, generated sample build, and Chromium LMM / GLMM interaction tests passed.


## 2026-12-15 — additional analysis overload and time-series help

- src/models/lmerTest.ts and src/multivariate/lda.ts: documented the remaining contrast-test and LDA cross-validation overloads with the correct fitted-model, contrast, predictor, grouping, formula, data-frame, and options inputs. Commits f785fca and 7a95279.
- src/data/grouping.ts: documented formula and data-frame forms of aggregate (8bcdd53).
- src/smoothing/loess.ts and src/smoothing/ppr.ts: documented matrix and formula/data-frame overloads using the existing LoessOptions and PprOptions contracts (918d800, 8973333).
- src/timeseries/statsTs.ts: added property help and parameter documentation for diffinv (b85542f).
- src/timeseries/forecastSimple.ts: added property help and parameter documentation for thetaf and tslm (3017d01).
- src/timeseries/forecastUtils.ts: added property help and parameter documentation for tsclean (39e6456).
- src/timeseries/forecastDispatch.ts: added property help and parameter documentation for forecastStlm (1ec5f29).
- Documentation / type metadata only; no fitting or forecast algorithms changed. CI / generated counts for this batch are pending.


## 2026-12-15 — CI verification: aggregation and smoothing overloads

- UI metadata run 49441345196 passed on 8973333 (artifact 16833078639): 1,031 controls without help overall and 854 analysis-role controls, down from 1,061 / 884.
- The aggregate, LOESS, and PPR overload-help additions passed typecheck, UI tests, localization and metadata/schema validation, package/prepack checks, generated sample build, and Chromium LMM / GLMM interactions.


## 2026-12-15 — exact Smirnov distribution input help

- src/distributions/smirnov.ts: documented scalar/vector statistic and probability inputs, the two sample sizes, and the existing PsmirnovOptions / QsmirnovOptions contracts for psmirnov and qsmirnov.
- Commit: 75093b2. Documentation-only; no distribution or quantile calculations changed. CI / metadata counts are pending.


## 2026-12-15 — forecastStlm option-interface correction

- The first UI workflow for the forecast utility batch (run 49441625573) failed at TypeScript typecheck: the forecastStlm signature referenced ForecastStlmOptions but its declaration was absent.
- Added the missing non-exported ForecastStlmOptions interface with property help in src/timeseries/forecastDispatch.ts (commit 160e49e). Audited the other recently introduced time-series option interfaces; all expected declarations are present.
- The failed run did not reach metadata generation or browser tests. Re-run validation on the corrected branch head before treating the forecastStlm batch as complete.


## 2026-12-15 — nonlinear self-start model parameter help

- src/models/selfStart.ts: added parameter-level documentation to SSbiexp, SSfol, SSfpl, SSweibull, SSasymp, SSasympOff, SSgompertz, and SSlogis.
- Parameter descriptions follow each function's implemented mathematical form (asymptotes, amplitudes, log-rate constants, midpoint/scale, dose/time, and shape parameters); no model formula, gradient, or fitting behavior changed.
- Commit: 183a1da. CI / metadata counts are pending.


## 2026-12-15 — CI verification: corrected forecast utilities and distribution help

- UI metadata run 49441926215 passed on 160e49e (artifact 16833861530): 1,009 controls without help overall and 832 analysis-role controls, down from 1,031 / 854.
- This validates the corrected ForecastStlmOptions declaration, the forecast dispatch / cleaning / differencing / theta / tslm option interfaces, the Cox survival help, and the Smirnov distribution parameter docs.
- TypeScript typecheck, 69 UI tests, locale and metadata/schema validation, package/prepack verification, generated sample build, and Chromium LMM / GLMM interactions all passed.


## 2026-12-15 — negative-binomial theta estimator overload help

- src/models/glmNb.ts: separated fitted-GLM and vector-input TSDoc for thetaMl, thetaMd, and thetaMm. The fitted-model overloads now describe the fit object; data overloads document y, mu, residual degrees of freedom where applicable, and ThetaOptions.
- Commit: 425d55e. Estimation algorithms and overload signatures were not changed. CI / metadata counts are pending.


## 2026-12-15 — conditional logistic and polychoric input help

- src/models/clogit.ts: documented binary outcome, covariate matrix, matched-set labels, and ClogitOptions.
- src/htest/polycor.ts: clarified table and vector overload parameter descriptions and the PolycorOptions behavior, avoiding dash-style @param labels that were not reflected in the generated help-gap report.
- Commits: e80efa4, c7d8e22. No likelihood or correlation computations changed. CI / metadata counts are pending.


## 2026-12-15 — cointegration and nonlinear time-series test options

- src/timeseries/tseries.ts: added internal, property-documented option interfaces and parameter help for poTest and terasvirtaTest. The options describe demeaning / lag truncation and the lag, reference distribution, and scaling controls.
- Commit: e42a257. Test statistics and defaults were not changed. CI / metadata counts are pending.


## 2026-12-15 — CI verification: nonlinear self-start models

- UI metadata run 49442551053 passed on 9230f2b (artifact 16834961461): 959 controls without help overall and 782 analysis-role controls, down from 1,009 / 832.
- This validates parameter help for the eight self-start nonlinear regression models and the corrected Gompertz parameter description. Typecheck, 69 UI tests, locale and metadata/schema validation, package/prepack, sample build, and Chromium LMM / GLMM interactions all passed.


## 2026-12-15 — correction: preserve TSDoc attachment around internal option interfaces

- A post-CI source audit found that several newly introduced non-exported option interfaces had been inserted between an existing function TSDoc block and its declaration. The parameter tags had consequently landed in the final interface property's comment rather than on the function.
- Corrected the affected declarations in forecastSimple.ts (rwf/thetaf), statsTs.ts (boxTest/diffinv), forecastArima.ts (ndiffs), stl.ts (mstl), tseries.ts (adfTest), forecastDispatch.ts (forecast/forecastStlm), holtWinters.ts (predictHoltWinters), and forecastUtils.ts (tsclean).
- Moved the original function documentation back immediately above each function, removed misplaced @param fragments from the option-property comments, and restored parameter help on the correct overload. The property-level option comments remain on their internal interfaces.
- Commits: f5f6ae0, 9c67f4b, 9f41f60, 32c97ea, 520f7c4, 4a452c5, da9aae6, f9f7319. The next UI metadata run must confirm the repaired help counts; the earlier 959 / 782 snapshot predates this correction.


## 2026-12-15 — cleanup of option-interface property comments

- A second audit of the new internal time-series option interfaces found a few misplaced @param fragments remaining in the last interface of each adjacent interface block (SimpleForecastOptions, TslmOptions, DecomposeOptions, InvBoxCoxOptions, OcsbTestOptions, PpTestOptions, and TerasvirtaTestOptions).
- Removed those fragments while preserving the property descriptions. A repository check across the eight affected time-series files now finds no @param tags inside option interfaces; function-level tags remain attached to their declarations.
- Commits: 5cb1b84, ab48714, 355098c, 8ec5bb2, 112fe48. The next UI metadata run is the acceptance check for this cleanup and the theta / conditional-logistic / polychoric / stationarity-test help.


## 2026-12-15 — further time-series, survival, and GLM inference help

- src/timeseries/tseries.ts: repaired the detached poTest documentation after adding PoTestOptions (4f33ae2); the function-level x/options tags now sit on poTest itself.
- src/timeseries/stl.ts: documented stl input and StlOptions (7438dc8).
- src/timeseries/holtWinters.ts: documented holtWinters input and HoltWintersOptions (70b4f42).
- src/timeseries/forecastArima.ts: documented forecastArima input/options and the x/lambda inputs of boxCox (a14b6bb).
- src/timeseries/forecastUtils.ts: documented ma, checkresiduals, tsCV, and tsoutliers inputs (d63e0f6).
- src/models/glmNb.ts: added overload-specific fit and vector-input help for thetaMl, thetaMd, and thetaMm (425d55e).
- src/models/clogit.ts and src/htest/polycor.ts: documented conditional-logistic inputs and clarified polychoric table/vector option descriptions (e80efa4, c7d8e22).
- These are documentation / internal option metadata changes only; no statistical formulas, model fits, or defaults were changed. The next UI metadata run must verify this combined batch.


## 2026-12-15 — correction: meta-analysis option-interface TSDoc attachment

- The same interface-insertion ordering issue was found in MetaincOptions and NetleagueOptions: function @param tags had been appended to the final option property's comment.
- Moved the metainc and netleague function TSDoc blocks to the function declarations, removed the misplaced tags from the internal option interfaces, and preserved their property-level descriptions.
- Commits: 99c0bf3, 78f65b9. A scan of the relevant meta-analysis and time-series option interfaces now finds no @param tags inside interface property comments.


## 2026-12-15 — normality and runs test inputs

- src/timeseries/tseries.ts: added x help for jarqueBeraTest and x/options help for runsTest, including the two-valued sequence requirement and alternative-hypothesis choices.
- Commit: 9d8b6f9. Test statistics unchanged; CI / metadata counts pending.


## 2026-12-15 — random generators and control-chart inputs

- src/random/extra.ts: documented sample count and distribution parameters for rtriang, rarcsine, rlaplace, and rpareto.
- src/descriptive/qcc.ts: documented statistics, center line, control limits, and run-length options for shewhartRules; documented time/order, measurements, and EwmaSmoothOptions for ewmaSmooth.
- Commits: bb26074, 9a0a3de, eeed0bf. No random-generation or control-chart calculations changed. CI / metadata counts pending.


## 2026-12-15 — CI verification: TSDoc attachment and meta-analysis corrections

- UI metadata run 49444318714 passed on 650fe30 (artifact 16834113273): 872 controls without help overall and 695 analysis-role controls, down from 959 / 782.
- This run validates the moved function-level TSDoc for time-series and meta-analysis functions, clean option-property comments, thetaMl/thetaMd/thetaMm overload help, conditional logistic and polychoric inputs, and the earlier model / forecast batches.
- TypeScript typecheck, 69 UI tests, locale and metadata/schema validation, package/prepack checks, generated sample build, and Chromium LMM / GLMM interactions all passed.
- Cumulative verified reduction from the original 1,262 / 1,085 baseline is 390 missing-help controls overall and 390 analysis-role controls.


## 2026-12-15 — CI verification: cointegration, normality, and runs tests

- UI metadata run 49444399922 passed on 9d8b6f9 (artifact 16834483680): 869 controls without help overall and 692 analysis-role controls, down from 872 / 695.
- poTest, jarqueBeraTest, and runsTest parameter help passed typecheck, 69 UI tests, metadata/schema validation, package checks, generated sample build, and Chromium LMM / GLMM interactions.


## 2026-12-15 — Kalman and ARMA tool input help

- src/timeseries/kalman.ts: documented nAhead, state-space model, update, observed series, and smoothing-iteration inputs for kalmanForecast, kalmanSmooth, and makeArima.
- src/timeseries/armaTools.ts: documented model, sample length, AR/MA coefficients, lag horizon, and option contracts for arimaSim, armaAcf, and armaToMa.
- Commits: c3c4e9a, 389862e. No state-space or ARMA calculations changed. CI / metadata counts pending.


## 2026-12-15 — CI verification: random generators and QCC controls

- UI metadata run 49444700975 passed on d3819eb (artifact 16835133797): 854 controls without help overall and 677 analysis-role controls, down from 869 / 692.
- rtriang, rarcsine, rlaplace, rpareto, shewhartRules, and ewmaSmooth parameter help passed typecheck, 69 UI tests, metadata/schema validation, package checks, generated sample build, and Chromium LMM / GLMM interactions.


## 2026-12-15 — polychoric result-overload coverage

- src/htest/polycor.ts: added explicit TSDoc for the no-standard-error table and vector overloads. The earlier documentation covered the stdErr:true overloads, but the generated gap report showed that the parallel default-result overloads still lacked help.
- Commit: e8704af. No polychoric estimation behavior changed; the next metadata run will verify all four overloads.


## 2026-12-15 — Kalman likelihood and filter input help

- src/timeseries/kalman.ts: documented observed series, state-space model, and KalmanOptions for kalmanLike and kalmanRun, complementing the earlier kalmanForecast, kalmanSmooth, and makeArima documentation.
- Commit: e4ea31b. Kalman recursions and likelihood calculations unchanged. CI / metadata counts pending.


## 2026-12-15 — model-result and multiple-comparison overload help

- src/models/glmnet.ts: documented coefficient extraction inputs for scalar and multinomial fits.
- src/models/aovTables.ts: documented aliasing and both linear-model / stratified-ANOVA projection overloads.
- src/models/rq.ts: added overload-specific parameter help for the simple, joint, and reduced-model rqAnova forms.
- src/htest/multipleComparisons.ts: documented response, group, and option inputs for dunnTest, dunnettTest, and kwManyOneDunnTest.
- Commits: cfe5a55, 53b95c6, ae374f3, 01a7978, a77bc0a, 13c7262, a68654c. No model fitting, coefficient extraction, or multiple-comparison calculations changed. CI / metadata counts pending.


## 2026-12-15 — CI verification: random/QCC and Kalman/ARMA inputs

- UI metadata run 49445263771 passed on 3219bdc (artifact 16835625759): 824 controls without help overall and 647 analysis-role controls, down from 854 / 677.
- The run includes random-generator and QCC inputs plus Kalman forecast, smoothing, likelihood, ARIMA state-space construction, ARIMA simulation, ACF/PACF, and ARMA-to-MA help.
- TypeScript typecheck, 69 UI tests, locale and metadata/schema validation, package/prepack checks, generated sample build, and Chromium LMM / GLMM interactions all passed.


## 2026-12-15 — beta / multinomial / quantile-regression / meta-analysis UI help

- Added parameter-level TSDoc to the public beta-regression fit and method APIs: `betareg`, `betaregSummary`, `betaregConfint`, `betaregPredict`, and `betaregResiduals`.
- Added parameter-level TSDoc to multinomial logistic fit, summary, covariance, confidence-interval, prediction, and nested-model comparison APIs.
- Added parameter-level TSDoc to quantile-regression prediction, summary, and prediction-interval APIs, identifying the fitted result, new-data frame, and relevant options.
- Added input and option descriptions to the inverse-variance meta-analysis functions `metacor`, `metamean`, `metarate`, `metaprop`, and `metapropGlmm`.
- Completed the options-object overload documentation for `propTrendTest`, including its shared event / trial vectors and score option.
- These changes are documentation-only. No model fitting, test statistic, meta-analysis pooling, defaults, or public signatures were changed. The next UI metadata workflow is the acceptance check; no new run result is claimed yet.


## 2026-12-15 — GEE / Tobit / survey GLM / network meta-analysis help

- Added parameter-level help to the GEE fit and method APIs: `geeglm`, `geeVcov`, `geeSummary`, `geePredict`, `geeAnova`, and `geeQIC`. The comparison overload distinguishes the reduced nested fit from the options object.
- Added formula, data, and option descriptions to Tobit fitting and the fit input to its summary.
- Documented the predictor design, response, and weighting / family options for `svyglm`.
- Added input help to `metagen` and the network meta-analysis utilities `netrank`, `netsplit`, `netconnection`, `decompDesign`, `netmeasures`, `pairwise`, `netcomb`, and `netposet`.
- Documentation-only: no estimating equations, model fitting, survival likelihood, network pooling, defaults, or public signatures changed. CI / metadata acceptance is pending.


## 2026-12-15 — ROC power overload help and network-label clarification

- Documented the paired-curve overload of `powerRocTest`, including the shared-response requirement and its power-design options.
- Clarified that `netconnection` uses optional study labels to count distinct studies; the labels are not required to be parallel to the treatment vectors by the current implementation.
- Documentation-only; no ROC inference, permutation, network connectivity, or public signatures changed.


## 2026-12-15 — linear / generalized-linear model influence and interval help

- Added fitted-model parameter help to the public linear-model diagnostics: `lmHatvalues`, `lmRstandard`, `lmRstudent`, `lmCooksDistance`, `lmInfluence`, `lmDfbeta`, `lmDfbetas`, `lmDffits`, `lmCovratio`, and `lmInfluenceMeasures`.
- Added the corresponding GLM influence inputs for `glmInfluence`, `glmDfbeta`, `glmDfbetas`, `glmDffits`, `glmCovratio`, `glmRstudent`, and `glmInfluenceMeasures`.
- Documented the fit and options for `glmConfint`, including coefficient selection, confidence level, and likelihood-ratio / score inference.
- These descriptions identify the existing fit objects and method options only; no diagnostic formula, interval calculation, or model behavior changed.


## 2026-12-15 — time-series and multivariate result-input help

- Added parameter help to `princompSummary` and the AR prediction helper `predictAr`.
- Documented inputs and controls for KPSS statistic / p-value helpers, AR spectral analysis, linear-model cross-validation, frequency estimation, missing-value interpolation, and MSTL component accessors.
- Documented the inputs for `supsmu`, seasonal adjustment, OCSB critical values, AR polynomial root-modulus calculation, automatic ARIMA selection, structural time-series fitting / smoothing / diagnostics, periodogram and spectrum functions, and ACF / PACF / CCF.
- The changes are TSDoc-only. Time-series filters, model selection, smoothing, spectral estimates, and inference algorithms were not changed.


## 2026-12-15 — descriptive statistics and data-frame control help

- Added parameter help to core descriptive functions: sums / products, means, weighted means, variance, standard deviation, median, range, cumulative operations, and differences.
- Documented boxplot summaries, data-frame joins / subsets / row conversion, kernel-density bandwidth and density estimation, pretty breaks, histograms, empirical CDFs, LOWESS, missing-value omission, moments, geometric means, modes, mean absolute deviation, coefficient of variation, and scaling.
- Added input and option descriptions for pivot-longer / pivot-wider, multivariate QCC, overdispersion tests, Pareto charts, QCC grouping, plotting positions, normal Q-Q helpers, IQR / five-number / MAD summaries, ranking, frequency tables, interval lookup, contingency-table construction, flattening, margins, and proportions.
- Overloads share parameter documentation where the overloads have the same semantic input. Changes are TSDoc-only; numerical definitions, missing-value rules, and data-frame operations are unchanged.


## 2026-12-15 — multivariate analysis and clustering input help

- Added input and option descriptions to correspondence analysis (`ca`, `caSummary`, `caCoord`), classical multidimensional scaling, distance conversion, hierarchical clustering / tree cutting, non-metric MDS, k-means, multiple correspondence analysis, and Sammon mapping.
- Descriptions distinguish dissimilarity inputs from raw observation tables and explain the role of initial cluster centers / configuration and model-result objects.
- No clustering, ordination, distance, or optimization algorithm changed.


## 2026-12-15 — probability distributions and random-number help

- Added parameter help to arcsine, birthday, inverse-gamma, Kumaraswamy, Laplace, multivariate normal / t, Pareto, and triangular distribution probability / quantile APIs.
- Documented multivariate-normal integration bounds, t degrees of freedom, tail and log-probability options, distribution parameters, and the random-generation inputs for Smirnov and Wishart statistics.
- Added help to `distSummary` for its distribution catalog name and named parameter record, and to `rkumar` for sample size and shape parameters.
- No probability formulas, random-number streams, or sampling algorithms changed.


## 2026-12-15 — linear algebra and special-function help

- Added input descriptions to LU factorization, PCA via `prcomp`, matrix multiplication and elementwise operations, outer products, transpose / diagonal helpers, row and column binding, matrix construction, Kronecker products, and sequence generation.
- Documented incomplete-gamma evaluation, inverse error functions, and ordered permutations.
- Added random-generator parameter help for Kumaraswamy and Wishart draws.
- No linear-algebra factorization, numerical special-function approximation, or random stream implementation changed.


## 2026-12-15 — hypothesis tests, multiple comparisons, and power help

- Added input help to the one-sample / two-sample `zTest` overloads and the Shapiro–Wilk test.
- Documented the fit, summary, confidence-interval, random-generation, and power inputs for the `free1way` family.
- Added response / group inputs to DSCF all-pairs, Games–Howell, and Tukey tests, and option help to Dunnett simultaneous inference.
- Documented the input contract of pairwise Wilcoxon tests, selection-design calculations, and repeated-measures ANOVA / correlation power calculations.
- No test statistic, p-value adjustment, confidence interval, power equation, or randomization method changed.


## 2026-12-15 — meta-analysis diagnostics and subgroup help

- Added parameter descriptions to the generalized-Q weighted chi-squared CDF and generalized-Q confidence-interval helpers.
- Documented subgroup analysis, meta-regression, leave-one-out and cumulative meta-analysis, Baujat plot coordinates, and trim-and-fill inputs.
- Callback semantics for subgroup refitting are explicit: the callback receives zero-based study-row indices and returns the refitted meta-analysis result.
- No heterogeneity statistic, estimator, pooling method, or trim-and-fill iteration changed.


## 2026-12-15 — model tables, Bradley–Terry, mixed models, MLE, and splines

- Added parameter help for ANOVA model tables, coefficient contrasts, replication counts, and dummy-coded coefficients.
- Documented Bradley–Terry ability extraction, count-table conversion, quasi-variance calculations, and worst-error summaries.
- Added inputs and options to log-linear models and residual / nested-model methods, mixed-model confidence intervals and simulations, and maximum-likelihood estimation / profile / interval methods.
- Documented self-starting nonlinear model initializers, B-spline and natural-spline basis construction / prediction / conversion, periodic and interpolation splines, time-dependent survival merge counts, and Tukey median polish / resistant-line helpers.
- These are descriptive additions only; model fitting, covariance, bootstrap, likelihood, spline, and survival computations are unchanged.


## 2026-12-15 — typed model-result consumer family expansion

- Expanded the app-owned registry with explicit `DistResult` and `MstlResult` kinds, preserving the original object references.
- Added consumer-specific allowlists for beta regression, nonlinear least squares (including multi-fit comparison), multinomial regression (including multi-fit comparison), robust linear models, quantile regression, penalized GLMs, meta-analysis / multivariate meta-analysis, AR / ARIMA / ETS / structural time-series results, clustering / ordination, distance results, and MSTL decomposition accessors.
- The maps follow public function parameter types: for example `robustRma` accepts `RmaResult | RmaMvResult`, `tsdiag` accepts `StructTSResult | ArimaResult`, and distance-based clustering / ordination consumers accept `DistResult`.
- Added regression tests for every new family map, type-text resolution, and registry acceptance of the new distance / MSTL kinds.
- These are app-owned registry and test changes only. No statistical implementation or public function signature changed; execution / typecheck / CI acceptance is pending.


## 2026-12-15 — visible NLS multi-fit model-result form

- Added a generated `nls` fit form with an app-owned DataFrame picker and record adapter for starting values.
- Added a generated `nlsAnova` form backed by the NLS-specific multi-fit registry allowlist. The adapter preserves original fit-object references and registry order.
- The sample workflow instructs users to fit the reduced formula first, then the nested model with an added parameter; the multi-fit selector requires at least two fits.
- Updated the sample page with a dedicated nonlinear-model comparison panel. Typecheck / build / browser acceptance is pending; no runtime success is claimed.


## 2026-12-15 — NLS browser integration and sample documentation

- Extended the Chromium sample test to fit a reduced NLS model, fit a nested model with one additional parameter, verify the two-fit minimum and picker validity, invoke `nlsAnova`, and assert a finite nested-model F statistic.
- Updated the UI metadata workflow step to include the NLS comparison form.
- Updated the sample README to document the new NLS workflow and the expanded typed-result consumer registry.
- Browser execution is delegated to the current GitHub Actions run; this log does not claim it passed.


## 2026-12-15 — registry kind correction from CI typecheck

- CI identified that the new `mstl` kind had been inserted into the fit-only `NA_RESID_FIT_KINDS` list rather than the broader app result-kind universe.
- Moved `mstl` to `APP_MODEL_RESULT_KINDS` and retained `MstlResult` type resolution, while keeping decomposition results out of the fit-only `naResid` picker.
- The correction preserves the intended consumer boundary; the next CI run is the acceptance check.


## 2026-12-15 — NLS browser-fixture correction

- The first Chromium run passed the existing LMM and GLMM form checks but timed out after invoking the initial NLS fit.
- Replaced the minimal one-parameter sample with the repository's already-tested Puromycin nested-model fixture: the reduced Michaelis–Menten model and the treatment-interaction extension, with their validated starting values.
- Replaced the long blind wait with immediate output diagnostics so any subsequent NLS form failure reports the rendered error and current form values.
- The next browser run determines whether the sample UI now reaches the NLS comparison stage.


## 2026-12-15 — consumer map naming aligned to public API

- Tightened the consumer registry to use actual exported function names rather than internal row-helper names or artificial overload suffixes.
- The public keys now include `nlsAnova`, `multinomAnova`, and `rqAnova` as the single consumer name for their overload sets; beta / multinomial prediction maps reference only exported methods.
- This keeps the registry suitable for direct manifest lookup and avoids exposing private helper names as UI consumers.


## 2026-12-15 — NLS browser form control targeting

- The second Chromium attempt confirmed that the NLS sample rendered four textareas and that index-based selection wrote the formula and starting-value JSON into the wrong controls.
- Updated the browser test to address the generated controls by their accessible labels (`Formula` and `Start`) and to print the actual form labels on failure.
- This is a test-selector correction; the NLS data, validated nested formulas, and model-result registry behavior are unchanged.


## 2026-12-15 — NLS browser-fixture and optional-option correction

- Browser runs 787–791 isolated the remaining NLS sample failure. The mixed-model browser checks passed throughout.
- Run 787 stopped before browser execution because a TypeScript-only cast had accidentally been used in the JavaScript test file; the test was corrected to plain JavaScript.
- Run 788 exposed that the second NLS fit had not produced a second registered model. Runs 789–790 narrowed the selector issue; run 791 scoped the controls to the NLS form and confirmed the first fit itself was rejected by argument validation.
- The actual validation error was `options.weights`: the generated optional-union placeholder was not a valid `Sample | string`. The sample now removes flattened generated `options.*` placeholders and supplies only its explicit, valid `options.start` record. This is a sample-value normalization fix; the NLS algorithm and public API contract are unchanged.
- A visible single-fit NLS summary panel was added to demonstrate the NLS consumer-specific `model-result-picker` path and `nlsSummary`; its browser acceptance remains pending.
- The latest browser workflow for the scoped textarea correction failed at this argument-validation boundary; the optional-option correction and NLS summary panel are being checked by the next workflow. No browser pass is claimed yet.


- Follow-up run 793 showed that removing flattened `options.*` keys did not eliminate the invalid `options.weights` value. The next diagnostic exposes the exact supplied NLS values on the sample output so the source of the injected value can be identified rather than applying another blind workaround. This diagnostic is temporary and will be removed after the issue is fixed.


- Run 794's argument-state diagnostic corrected the earlier hypothesis: `options.weights` contained the same object as the intended start values. The browser test's positional textarea selector had targeted the weights control, not the start-value control. The NLS API metadata and numerical fitter were not implicated. The test now uses the actual generated accessible labels `Model formula` and `Start value`; the temporary sample-value workaround and debug output were removed. The NLS summary picker remains included and awaits browser verification.


- Run 795 confirmed the remaining failure was also selector-only: Playwright could not resolve the generated label association even though the label text was visible. The test now targets the renderer's stable `data-path` wrappers (`formula` and `options.start`) rather than positional textareas or accessible-name matching. No application or statistical code changed in this correction.


- Run 796 narrowed the data-path selector issue: the NLS formula control is not a textarea, so the path wrapper was correct but the child element type was too restrictive. The browser test now accepts either an input or textarea under the exact `data-path` wrapper; the start-value record control remains path-scoped. The LMM/GLMM browser checks continue to pass.


- Run 797 showed that the exact `data-path` wrapper plus child-tag selector still did not match the generated NLS formula control. The test now identifies the unique `.rstats-ui-field` wrappers by their rendered label text, then targets the contained input/textarea. It also asserts each field is unique and prints all rendered labels on failure, avoiding further assumptions about widget element type or path spelling.


## 2026-12-15 — NLS typed result workflow verified

- Workflow run 798 passed end-to-end: TypeScript check, UI runtime/package wiring, localization validation, metadata extraction/definition checks, npm package/prepack verification, generated example build, Chromium installation, and browser acceptance.
- Browser assertions passed for LMM and GLMM multi-fit selection and finite likelihood-ratio results; NLS single-fit `nlsSummary` model-result selection; NLS multi-fit minimum-selection validation and acceptance; finite nested-model F statistic; and zero uncaught browser errors.
- The NLS test now targets generated field wrappers by visible label, avoiding assumptions about input element type or control path. The NLS sample includes both single-fit and multi-fit model-result consumers.
- The generated UI metadata and gap report artifact was uploaded as `rstats-cs-ui-api-metadata` (run 798, artifact ID `16841430056`).
- Next refinement: use the numeric-record adapter for NLS start values (rather than the generic JSON-record adapter), then expand actual-invocation coverage for matrix and remaining record adapters. No merge to `main` or PR was performed.


## 2026-12-15 — Matrix adapter actual-invocation coverage

- Added `test/ui-matrix-invocation.test.ts` to exercise the shared matrix-picker parser through its real `createAnalysisMatrixAdapters` dispatch, then pass the parsed matrix to each declared numerical API.
- Coverage includes all 10 registered functions: `cov2cor`, `covWt`, `glm`, `mahalanobis`, `mauchlyTest`, `mvrnorm`, `promax`, `rWishart`, `princomp`, and `varimax`. The optional `princomp.options.covmat` path is separately exercised, covering all 11 declared matrix paths.
- Assertions check finite numerical outputs and expected dimensions, not just adapter registration. CI execution is pending.


- The first matrix-invocation CI attempt (run 800) stopped at TypeScript strict indexed-access checking: the adapter map lookup is potentially undefined. Added an explicit registration guard before invoking it; no numerical assertion has run yet.


- Workflow run 799 passed end-to-end after switching the NLS start-record control to `numericRecordAdapter()`; this verifies the specialized numeric record adapter in the real NLS fit path, along with both NLS result consumers.
- Workflow run 801 passed TypeScript, selected UI runtime tests, localization validation, and metadata-gap generation; package verification is still running at this checkpoint.
- The new matrix invocation test is now added to the UI workflow's Vitest command so the 10-function / 11-path numerical assertions are executed in CI, not merely typechecked.


## 2026-12-15 — Matrix adapter invocation tests added to CI

- The matrix invocation test file typechecked and the UI workflow's Vitest step passed after the explicit adapter-registration guard; all ten functions and the optional PCA covariance path therefore passed their numerical assertions in run 802.
- The workflow also completed localization and metadata definition validation; npm package/prepack and browser stages are still in progress at this checkpoint.
- Added browser-level emmeans consumer checks for both registered `LmerResult` and `GlmerResult` values. The test changes the specs factor from `treatment` to `f` for the GLMM and asserts finite numeric marginal-mean summaries, exercising the combined typed model-result picker rather than only its registry filter.


- Workflow run 803 passed typecheck, UI Vitest (including all matrix adapter invocations), localization, metadata validation, npm package/prepack, and example build. Browser execution stopped immediately because the emmeans picker locator matched all six selects in the form (model plus five options). Narrowed the selector to the model-result field at `data-path="object"`; this is a browser-test locator correction, not a consumer or numerical failure.


## 2026-12-15 — Incremental help coverage batch 1

- The run-802 metadata artifact reports 923 functions / 1,036 overloads / 5,648 controls; 9 functions have no inputs and 0 functions are missing control definitions.
- Remaining gaps are explicit: 400 adapter-required controls (331 analysis), 373 missing-help controls (230 analysis), 5,397 fallback labels, 5,012 type-only metadata controls, and 3 unknown widgets. The analysis role accounts for 4,656 controls with at least one gap.
- Added parameter-level TSDoc for both overloads where needed across `naiveBayes`, `naiveBayesPredict`, and `trimWeights`, plus `weightit`, `balTab`, `tableOneSmd`, and the formula overload of `survreg`. This targets 20 high-use causal, classification, and survival-analysis help gaps without changing runtime behavior.
- Next metadata run will measure the actual reduction; then continue with `convolve`, `cvGlmnet`, smoothing, ROC, and nonparametric test parameter documentation.


- Workflow run 804 passed every non-browser stage but the emmeans browser assertion read the unchanged initial output placeholder after clicking the LMM emmeans button. The selected model picker value was not yet asserted and page errors were not included, so the cause is undetermined. The next test revision asserts the selected LMM result ID, waits for the output to change, and includes browser errors if the result is not JSON; the GLMM check uses the same output-change wait.


- Run 806 still left the initial emmeans output unchanged after the click; the 5-second wait timed out before diagnostic state was emitted. The browser test now waits briefly and reports the selected model ID, specs control value, button disabled state, output text, and uncaught page errors. This will distinguish event wiring, model-picker state, and invocation exceptions on the next run.



## 2026-12-15 — emmeans invocation error visibility

- The current browser diagnostic showed that an unchanged initial placeholder can arise not only from a click / state wiring problem but also from an uncaught synchronous exception inside the invocation handler. The handler previously had no exception boundary, so such a failure left the placeholder untouched and surfaced only as a page-level error.
- Added a local try/catch around the sample's emmeans invocation and summary conversion. Argument-validation failures continue to be rendered as field errors; thrown model / covariance / summary errors are now rendered as an explicit `emmeans 実行エラー` message.
- This is diagnostic hardening, not a claim that the emmeans numerical path now succeeds. The underlying exception still needs to be identified from browser output and corrected if it is caused by sample wiring or input configuration.
- No GitHub Actions workflow was started, preserving the exhausted Actions quota. TypeScript / Vitest / browser execution remain unverified. No statistical implementation, public API, package export, or `main` branch was changed.
- Commit: `bf1c0bbe1dd076c648fa2134d2229608cc209bd5`.


- Follow-up regression coverage: the existing generated-invocation unit test already fits an LMM and calls `emmeans`; extended it to run the same returned grid through `emmSummary` and assert a non-empty summary schema plus at least one finite numeric result. This isolates the sample's full emmeans → summary pipeline from browser event wiring.
- The new assertion is committed but unexecuted; no Actions run was started because the free quota is exhausted. Commit: `7d32a48f0cdcc035d29587c7f1b359e9545dbf66`.


## 2026-12-15 — single-fit model-result picker extraction

- Extracted the sample's single-fit `model-result-picker` from `main.ts` into the reusable `model-multi-adapter.ts` module, alongside the existing multi-fit adapter. It filters by the consumer allowlist, keeps registry IDs UI-only, preserves object identity, and supports a dynamic model-list callback.
- Added adapter-level regression tests for allowlist filtering, placeholder rendering, selected-fit identity, and callback return value. This makes the single-fit adapter contract independently testable without a browser workflow.
- The emmeans sample now uses the shared exported adapter; no statistical function or public API changed.
- Commits: `c1826089d21f3a4b4d3e7245807d17488b5a689a` (extract), `88e89f89603c9036b3ec54afbe8d165d2a5dc219` (sample wiring), `9c2402bddf5e54320e12d429aacfb9e9fedbf895` (tests).
- Tests and TypeScript checks are unexecuted; no Actions run was started because the free quota is exhausted.


- Expanded generated-definition invocation coverage for emmeans beyond mixed models: the UI integration test now fits real `lm`, binomial `glm`, and `manova` objects, routes each through the same generated `emmeans(object, specs)` definition, and checks the resulting `emmSummary` schema and finite numeric estimates. The existing LMM case remains and now also exercises `emmSummary`.
- This covers five practical fit families across the UI invocation tests when combined with the existing LMM / GLMM browser fixture; it does not yet establish invocation coverage for every kind in the emmeans allowlist (ordinal and survival fits remain).
- Commit: `94260e57103b547a42a48eb842b62ac9d9e84c19`. Tests remain unexecuted due the exhausted Actions quota; no workflow was triggered.

- Test import formatting was normalized in commit `c0d741680d23d7e5c6bbec6b33d22db2020d2b3d`; behavior is unchanged.


## Handoff — 2026-12-15, emmeans / picker follow-up

- Completed this pass's source changes: visible emmeans invocation exceptions, direct LMM summary regression coverage, reusable single-fit picker extraction and identity tests, and generated-definition invocation tests for lm / glm / manova in addition to the existing LMM / GLMM coverage.
- Static source review confirms the sample imports the extracted adapter and the adapter returns original fit object references rather than registry IDs. The branch was kept isolated; no changes to `main`, merge, PR, or GitHub Actions execution.
- Verification is deliberately pending: TypeScript, Vitest, metadata generation, schema checks, and Chromium were not run because the user reported that the GitHub Actions free quota is exhausted. Do not describe these new tests as passing.
- Next actions, in order: (1) when a non-exhausted local/CI execution path is available, run the focused UI adapter and UI invocation tests first; (2) inspect the newly visible emmeans error if the browser still fails and fix the actual cause rather than adding further waits; (3) add actual emmeans invocation coverage for the remaining ordinal / survival result kinds where existing fixtures support it; (4) regenerate metadata and gap reports and continue the planned help-coverage batches.
- Current branch head at handoff: `f96f29732cf62b6da38fe0b36f7b5059e9cda33a`.


## 2026-12-15 — UI generation code review and static hardening

基準: fa5fe706beffa5982fabcedf456f1cf32517b706（レビュー開始時点）。対象は UI runtime、argument builder、condition evaluator、DOM renderer、metadata generator、sample adapters / model registry / browser flow。GitHub Actions は起動していない。

### レビューで確認し、修正した事項

- **P1 — prototype-sensitive path construction:** resolveUiDefinition と buildFunctionArguments の nested path setter が通常の代入を使っていたため、__proto__ を含む control path が prototype setter に到達し得た。own-property の確認と Object.defineProperty による data property 作成へ変更し、nested clone 時も own property のみを辿るようにした。prototype-sensitive path の回帰テストを追加。
- **P1 — hidden stale value の二重表現:** form state に flat path（options.x）と nested object（options: { x }）が同時に存在すると、hidden control の flat key だけが消え、nested 側の stale value が残る経路を確認。両表現を削除するよう修正し、混在状態の回帰ケースを追加。
- **P1 — nested group の DOM 配置:** controls は order 順に描画される一方、生成器の nested property order は親 group より前になる場合がある。Renderer が親 fieldset 作成前に子 control を処理すると、子が group の外へ配置される。全 group fieldset を先に生成してから control を配置する方式に変更。
- **P1 — multi-fit の実行時最小件数:** multi-select adapter の setCustomValidity だけでは、フォーム外の実行ボタンからの呼び出しを止められない。LMM / GLMM / NLS の各比較アクションに、呼び出し前の2 fit 以上の検査を追加。Chromium browser test にも、1 fit 未満で実行ボタンを押した際の拒否確認を追加。
- **P2 — 条件式の順序比較:** JavaScript の暗黙 coercion により、文字列と数値の大小比較が成立してしまう。順序比較を number 同士または string 同士に限定し、型が異なる場合は metadata 条件エラーとして例外にする回帰ケースを追加。

主な変更コミット: 6119395, 75a72c9, 027b752, 97c788b, faa2c44, a804ee5, 11faa58, 8616586, dca6cb9, 80a5b52, fa0ad45, 4d4d78b。

### 残るレビュー指摘・既知の制約

1. **条件式 DSL の計画差分:** 現在の evaluator は比較・and / or / not・括弧を扱うが、完成計画に記載された存在判定や配列長判定の構文はまだない。現状の sample 条件式は単純比較で足りているが、共通仕様の機能としては未完了。
2. **sample app の例外表示:** emmeans の実行 handler には例外表示を追加したが、LMM / GLMM / NLS / PCA / prediction / rotation 等の他の handler は、関数内部で同期例外が発生すると uncaught page error になり得る。invokeUiFunction は統計関数の例外を握りつぶさず伝播する設計なので、sample app 側で一貫した境界を設ける余地がある。
3. **検証未実施:** 今回追加したテスト・browser assertions を含め、TypeScript、Vitest、Chromium、metadata generation、schema validation は実行していない。Actions quota を消費する workflow も起動していない。修正は静的レビューに基づくもので、成功済みとは扱わない。
4. **metadata 集計:** generated manifest / gap report は再生成していない。既存の集計値は今回の変更後の最新値ではない。

このレビューでは main への変更、merge、PR 作成は行っていない。


## 2026-12-15 — condition DSL and sample action error-boundary completion

- 条件式 DSL に `exists(path)` と `length(path)` を追加。`exists` は context に存在する own path を評価し、`undefined` は absent、明示的な `null` は present とする。`length` は string / array のみを受け付け、長さを数値として返す。関数名と引数形を固定し、任意関数呼び出しは拒否する。
- `exists` / `length` の nested path、未定義 path、null、配列長、文字列長、不正型、未知関数の regression test を追加。UI generation guide に DSL 構文と意味を記録。
- generated sample app の統計実行 handler（mean、tTest、mixed model fit/comparison、NLS fit/summary/comparison、PCA、prediction、rotation）を共通 error boundary に接続。同期例外は該当結果領域へ `実行エラー` として表示する。emmeans は既存の専用境界を維持。
- 検証: 本作業の変更に対する typecheck / Vitest / Chromium は未完了。push-triggered UI metadata workflow `49469318274` は確認時点で in_progress（typecheck step 実行中）。Actions を手動起動していない。CI の成功結果としては扱わない。
- 最新の実装コミットは `9cc8019743d1fe7368fb498a839b3a0619050339`。この記録のみのコミットには `[skip ci]` を付け、追加 workflow 起動を避ける。
