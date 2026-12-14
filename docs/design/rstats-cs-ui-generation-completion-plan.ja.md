# rStats.js 設定 UI 自動生成基盤 完成計画書

- 対象リポジトリ: `numero-uno-jpn/rStats.js`
- 作業ブランチ: `docs/rstats-common-spec-plan`
- 文書状態: 完成に向けた実装計画
- 基本方針: 既存 API を維持する非破壊・追加方式
- 主目的: rStats.js の利用者が、統計関数ごとの設定 UI を手作業で実装せずに済むようにする

## 1. この計画の目的

本計画の目的は、rStats.js の統計関数を利用して統計アプリケーションを開発する人に対し、関数の引数・オプション・入力条件などに対応した設定 UI を自動生成できる基盤を提供することである。

現在、rStats.js を使って統計アプリを作る場合、アプリ開発者は関数の TypeScript 定義、ドキュメント、実装、テストなどを調べ、各関数の設定画面を個別に設計・実装しなければならない。この作業は重複が多く、オプションの漏れ、既定値の不一致、条件付き項目の表示ミス、入力検証の不一致などを生みやすい。

完成時には、開発者が関数を選ぶだけで、rStats.js の定義と UI メタデータから設定画面を組み立て、入力値を正しい関数呼び出しに変換できる状態を目指す。

**成功の基準は、関数仕様書の登録件数ではなく、利用者が関数ごとの設定 UI をどれだけ手作業せずに生成・利用できるかである。**

## 2. 目的とする利用体験

統計アプリ開発者は、次のような API を利用できることを目指す。

1. rStats.js の関数カタログから利用する関数を選択する。
2. その関数の引数・オプションに対応したフォーム定義を取得する。
3. UI Renderer がフォーム定義を画面に描画する。
4. 必須項目、既定値、選択肢、表示条件、入力制約が一貫して適用される。
5. 入力値を検証し、正しい引数構造に変換する。
6. rStats.js の既存関数を呼び出す。
7. 必要に応じて、戻り値の表示定義を使って結果 UI を構築する。

アプリ開発者は、統計関数ごとにフォームを一から記述する必要がない。アプリ固有のテーマ、レイアウト、操作フロー、データの読み込み方法などは Renderer / アプリ側で自由に設計できる。

## 3. 非目標と守るべき制約

### 3.1 非目標

この計画の中心目的ではないため、次の事項を UI 自動生成基盤の完成条件に含めない。

- 923 個の公開関数すべてについて、人手で詳細な統計的契約文書を作成すること。
- 全関数の数式・アルゴリズムを rStats-CS に重複記述すること。
- TypeScript の型定義をすべて手作業で共通型へ書き換えること。
- GUI の見た目や特定フレームワークのコンポーネントを rStats.js 本体に固定すること。
- 統計計算エンジンを新たに実装すること。
- C++ / Rust / Go 等への移植、Python ラッパー、rStats IR / MLIR をこの完成マイルストーンの必須条件にすること。
- 既存関数の引数、戻り値、既定値、エラー挙動を UI 基盤の都合で変更すること。

i18n の基本基盤（locale resource、message ID、fallback、Renderer への translator 注入、日本語・英語の参照例と検査）は本計画の対象に含める。ただし、全 923 関数の全説明を一度に翻訳することは完成条件にしない。IR との連携は将来拡張とする。

### 3.2 既存 API の保護

- 既存の関数名、引数順、オプション名、既定値、戻り値、警告・エラーの挙動を変更しない。
- 既存の import パスと package exports を維持する。
- 統計計算は既存の rStats.js 関数に委ねる。UI 基盤側で統計計算を再実装しない。
- 仕様・メタデータ・生成器は既存の計算関数の実行時依存にしない。
- 追加情報が不足していても、推測で既存 API の意味を決めない。不明点は未解決として検出する。

## 4. 基本設計

### 4.1 役割を分離する

全体を次の層に分ける。

```text
既存 TypeScript API / TSDoc / defaults / tests
                    |
                    v
       TypeScript Metadata Extractor
                    |
                    v
       Extracted API Metadata
                    |
          +---------+----------+
          |                    |
          v                    v
   Common UI Metadata     Semantic metadata
   (不足分だけ補完)       (必要な箇所だけ)
          |                    |
          +---------+----------+
                    |
                    v
          Resolved UI Definition
                    |
          +---------+----------+
          |                    |
          v                    v
      UI Renderer        Input Validator
          |                    |
          +---------+----------+
                    |
                    v
          Argument / Options Builder
                    |
                    v
             Existing rStats.js
                    |
                    v
          Result Presentation (optional)
```

- **TypeScript Metadata Extractor**: 既存宣言から機械的に得られる情報を抽出する。
- **Common UI Metadata**: 型だけでは決まらない表示名、入力部品、選択肢の説明、表示順などを追加する。
- **Resolved UI Definition**: 抽出情報と補足メタデータを解決し、Renderer が扱う UI 中間表現を作る。
- **UI Renderer**: UI 中間表現を HTML / React / Vue / その他の画面に描画する。rStats.js は特定 UI フレームワークに依存しない。
- **Input Validator / Argument Builder**: 入力を検証し、既存関数が要求する引数と options の形に組み立てる。
- **Result Presentation**: 戻り値の意味に応じた結果表示を補助する。設定 UI の完成を優先し、結果表示は後続の拡張として分離する。

### 4.2 情報の正本と自動抽出

既存 API の挙動を変更しない移行期間は、現行 TypeScript 宣言・実装・TSDoc・テストを既存 API の事実を確認する基準とする。

次の情報は、可能な限り TypeScript Compiler API 等で自動抽出する。

- 公開 entry point、export 名、実装シンボルとの対応
- 関数の引数名、順序、数、型
- 必須・省略可能の区別
- overload と各 overload の引数・戻り値
- options object のプロパティ、入れ子構造、必須性
- 型宣言から分かる有限 union / literal の候補
- 宣言や実装から安全に静的判定できる既定値
- 戻り値の型・構造（機械的に確定できる範囲）
- TSDoc の説明・引数説明

自動抽出できない情報を、抽出器が推測して埋めてはならない。たとえば、数値型だけから「標準偏差」「自由度」「有意水準」のどれかを決めたり、数値入力をスライダーにするかテキスト入力にするかを決めたりしない。

### 4.3 手書きメタデータは差分に限定する

手書き情報は、TypeScript から取得できない UI 上の意味情報に限定する。

代表例:

- 利用者向け表示名、短い説明、詳細ヘルプ
- widget の選択（number input / select / radio / checkbox / variable selector 等）
- 選択肢の利用者向けラベルと説明
- グループ、表示順、高度な設定への格納
- 単位、プレースホルダー、入力例
- 表示・有効化条件
- 入力間の依存関係
- データ列や式エディターなど、アプリ側のデータモデルに依存する入力方法

型・既定値・options キーなど、既存定義と重複する情報を二重に手書きしない。手書きメタデータと TypeScript 抽出結果が矛盾した場合は、上書きして隠すのではなく検査エラーまたは明示的な例外として報告する。

## 5. UI 自動生成スキーマの要件

スキーマは Renderer に依存しない UI 中間表現を定義する。現行の `spec/rstats-cs/schema/` と function contracts を活用し、同じ情報を別形式で重複管理しない。

最低限、次の能力を備える。

| 領域 | 必要な情報・機能 |
|---|---|
| 関数識別 | 安定 ID、公開名、カテゴリ、overload |
| 引数 | 名前、位置、型、必須性、既定値 |
| options | キー、型、必須性、既定値、入れ子 object |
| 表示 | ラベル、説明、ヘルプ、順序、グループ |
| widget | 数値、文字列、選択肢、真偽値、ベクトル、行列、式、列選択等 |
| 選択肢 | 値、表示ラベル、説明、既定選択 |
| 条件 | 表示条件、有効条件、条件付き選択肢 |
| 制約 | 範囲、長さ、形式、相互依存、統計的入力制約 |
| データ入力 | データセット、列、カテゴリ水準、formula 等の論理入力 |
| 呼び出し | 入力値から位置引数・options を復元する規則 |
| 拡張 | Renderer 固有属性を安全に追加できる拡張領域 |

### 5.1 統計的制約と UI 条件を分離する

- **統計的制約**は、API を直接呼び出す場合も含め、入力が有効かを決める。
- **UI 条件**は、選択状態に応じて画面項目を表示・非表示、または有効・無効にする。

画面で隠れていることを理由に、API の引数や統計的制約を変更してはならない。

### 5.2 条件式は宣言的にする

任意の JavaScript を仕様 JSON 内で実行しない。既存の制限付き条件式パーサーを基礎に、必要な比較、論理演算、存在判定、配列長、選択状態などを安全に表現できるようにする。

条件式は次の用途を区別する。

- UI の表示条件
- UI の有効条件
- 選択肢の利用可能条件
- 入力値の妥当性制約

条件式の構文検証と、条件が正しい意味を持つかの検証は別の責務とする。

### 5.3 overload と条件付き options

overload が異なる引数構造を持つ場合、関数名だけで一つのフォームにまとめない。選択された overload に応じて入力項目・検証規則・呼び出し方法を切り替える。

options の入れ子、discriminated union、条件付きプロパティを表現し、無効な組み合わせを画面と呼び出し直前の両方で防げるようにする。

## 5.4 オプション説明 metadata と国際化（i18n）

関数の options key や短縮された選択値（例: `"BH"`）を利用者が理解できるように、各 control / option key と各選択値に対して、機械可読な説明 metadata を用意する。説明は tooltip、inline help、詳細ヘルプ、API reference で共用し、Renderer ごとに説明文を再定義しない。

### 説明情報の単位

- control / key 単位: 表示ラベル、短い tooltip / help、必要に応じた詳細説明。
- 選択値単位: API に渡す値（変更しない識別値）、利用者向け表示名、値の意味・効果の説明。
- 必要に応じた補足: 使用上の注意、推奨用途、例、関連リンク。初期実装では任意項目とし、必須化しない。
- 説明は関数 ID・overload ID・引数 path に結び付ける。同名 key（例: `method`）でも関数や overload によって意味が異なるため、key 名だけを全域で共有しない。

### i18n のデータ設計

- 言語に依存しない UI metadata / API metadata と、locale ごとの翻訳リソースを分離する。
- metadata には安定した message key（または message ID）を保持し、翻訳文字列を locale 別 resource（例: `ja`、`en`）に格納する。小規模な補足定義では、locale を明示した map を利用してもよいが、単一言語の文字列を唯一の正本にしない。
- message ID は function ID / overload ID / path / value identity から安定して解決できる構造とする。翻訳ファイルの並び順や表示ラベルを識別子に使わない。
- locale は BCP 47（例: `ja`、`en`、`zh-Hans`）を用いる。翻訳のない場合は、アプリ指定の fallback chain（例: `ja-JP → ja → en`）で解決し、最後まで見つからない場合は安全な既定ラベル / 原文を表示する。存在しない翻訳を推測して生成しない。
- 文中の可変値・複数形・数値・単位を扱えるよう、翻訳メッセージは ICU MessageFormat 相当の表現を許容する。翻訳エンジンは core の統計計算コードから分離し、依存ライブラリを core に強制しない。
- Renderer に locale と translator（例: `t(messageId, params?)`）を注入できる契約を用意する。Renderer が特定の i18n ライブラリに依存することは避ける。
- API に渡す option value（例: `"BH"`、`"holm"`）は翻訳しない。画面表示用 label / help だけを翻訳し、選択値の復元・検証・argument builder は元の値を保持する。
- metadata / translation resource の format version を管理し、欠落 key・重複 key・未使用 key・不正 locale tag・placeholder 不整合を検査できるようにする。

### 推奨する論理モデル

- control metadata: `path`、`labelMessageId`、`helpMessageId`、任意の `descriptionMessageId`。
- choice metadata: API value（型を含めた厳密な値）、`labelMessageId`、`helpMessageId`。
- translation resource: locale ごとの `messageId → translated message` map。
- 共通の意味を持つ説明は再利用可能な共通 message ID を参照してよい。ただし、文脈で意味が変わる key は関数・overload 単位で別 message ID にする。

既存の `UiControlMetadata.label` / `help` と `options` / `acceptedValues` は後方互換性を維持する。導入時は locale resource から解決した表示文字列を既存 Renderer が使える resolved definition に供給する方式を優先し、既存 consumer を一斉に移行させない。既存の単一言語文字列は fallback として扱えるようにする。

### 実装順と受け入れ条件

1. option key / choice ごとの説明 descriptor と message ID の規則を定義する。
2. locale resource schema と locale fallback resolver / translator interface を追加する。
3. control label / help / choice label / help を resolved UI definition に解決する。
4. sample UI で locale 切替と tooltip / help の表示を示す。少なくとも日本語・英語を用意する。
5. API に渡る値が locale 切替前後で同一であること、fallback、欠落翻訳、placeholder、重複 ID を test する。
6. CI で translation resource の schema と message coverage / placeholder 整合性を検査する。

i18n は UI metadata の利用層で実現し、統計関数の引数名・option value・計算結果・既存 API の意味を変更しない。最初の段階で全 923 関数の全説明を翻訳することは完了条件にせず、主要な analysis controls と短縮選択値から段階的に充実させる。

## 6. UI Generator と実行時 API

完成する基盤は、少なくとも次の論理機能を提供する。

1. **Catalog Resolver**: 利用可能な関数・カテゴリ・overload を検索する。
2. **Metadata Resolver**: TypeScript 抽出情報と補足メタデータを統合する。
3. **UI Definition Generator**: 関数と overload に対応する UI 中間表現を生成する。
4. **Condition Evaluator**: 宣言的条件式を評価する。
5. **Input Validator**: 必須性、型、範囲、選択肢、相互制約を検証する。
6. **Argument Builder**: UI の値を既存関数の位置引数と options object に変換する。
7. **Function Resolver**: 公開 API の安定 ID から既存関数を解決する。
8. **Result Descriptor Resolver（後続）**: 戻り値の表示に必要な意味情報を取得する。

API 名や具体的なモジュール境界は既存リポジトリの構成を確認して決める。上記は責務の定義であり、無条件に 8 個の独立パッケージを作る指示ではない。

## 7. 実装フェーズ

### Phase 0: 現状資産の棚卸しと要件固定

**目的:** 既存の成果物を捨てず、UI 自動生成に使えるものと不足分を明確にする。

作業:

- 現在の `spec/rstats-cs` schema、88 件の draft contracts、common types、catalog、validator、coverage / inventory scripts を調査する。
- TypeScript API から取得可能な情報と、現在の仕様ファイルに手書きされている情報を分類する。
- GUI metadata、条件式、nested options、overload の現在の表現能力を整理する。
- UI 自動生成に直接関係しない統計的契約情報は、維持するが当面の優先度を下げる。
- 生成器が必要とする入出力の境界を決める。

成果物:

- UI 自動生成要件一覧
- 現行 schema / metadata の再利用・拡張・不要項目の対応表
- 既存 API を壊さないことを確認する基準

完了条件:

- 「TypeScript から自動抽出する情報」「手書きで補う情報」「今回対象外」を区別できる。

### Phase 1: UI 中間表現とスキーマの確定

**目的:** Renderer が統一的に扱える UI 定義を確立する。

作業:

- 引数、options、nested options、overload の UI 表現を確定する。
- widget 種別と widget ごとの必須属性を定義する。
- 表示名・説明・グループ・順序・既定値の扱いを決める。
- visible / enabled / choices 条件と統計的制約を区別する。
- データセット・列選択・formula 等の論理入力を定義する。
- UI 中間表現の JSON Schema と静的検査を整備する。
- 表示文字列と API value を分離し、locale-independent な message ID と choice descriptor を表現できるようにする。
- 未指定の widget を安全な既定表示にできるルールを定義する。推測不能なものは未解決として返す。

成果物:

- UI Definition schema
- widget registry
- 条件式仕様
- schema validator / regression tests

完了条件:

- 代表的な単純関数・nested options・複数 overload の UI を、曖昧さなく表現できる。

### Phase 2: TypeScript Metadata Extractor

**目的:** 既存定義から取得できる情報を一括抽出し、手作業をなくす。

作業:

- TypeScript Compiler API を用い、全公開 entry point を走査する。
- export path、関数シンボル、overload、引数、型、optional、options、戻り値を抽出する。
- literal union、配列、tuple、record、nested object 等を共通型へ写像する。
- 宣言から直接確定できる既定値と、実装本文の静的解析で確定できる既定値を区別する。
- TSDoc を抽出し、引数説明と関数説明を UI metadata の候補にする。
- 型解決不能、動的 default、複雑な union、循環参照などを診断情報として出す。
- 生成結果を決定的に出力し、同じ入力から差分のない成果物を生成する。

成果物:

- API metadata extractor
- 抽出結果の中間 JSON
- 未解決項目・例外のレポート
- 抽出器の単体テスト

完了条件:

- 公開 API 全体を走査でき、抽出可能な情報が網羅的に機械出力される。
- 抽出不能項目を黙って省略せず、理由付きで列挙できる。
- 手書きの関数別引数定義を新たに増やさない。

### Phase 3: Metadata Resolver と不足情報の補完方式

**目的:** 抽出結果と最小限の UI metadata を統合する。

作業:

- TypeScript 抽出結果と UI metadata の優先順位・マージ規則を定義する。
- UI に必要な表示名、widget、選択肢ラベル、グループ、順序、単位などの不足項目を検出する。
- 同じパターンに適用できる共通 preset / template を用意する。
- 関数個別の補完は、本当に固有の情報に限定する。
- 不明な統計的意味や値域を推測で補完しない。
- 抽出結果と手書き metadata の矛盾を検出する。
- locale resource、message ID、fallback、翻訳 coverage を解決・診断する。

成果物:

- metadata resolver
- 共通 UI presets
- 不足 metadata レポート
- metadata authoring guide

完了条件:

- 大部分の一般的な options UI を共通規則で表現できる。
- 個別 metadata の必要箇所と理由が明確になっている。

### Phase 4: UI Definition Generator と Renderer 接続

**目的:** 実際にフォームを生成し、異なる UI 技術で利用可能にする。

作業:

- 関数 ID と overload から UI 中間表現を生成する。
- nested options、条件付き項目、初期値、選択肢を解決する。
- Renderer が解釈する widget contract を定義する。
- 少なくとも一つの参照 Renderer を実装する。
- Renderer 固有のスタイル・レイアウト・テーマはアプリ側で差し替え可能にする。
- locale と translator を Renderer に注入し、control / choice の label・help と renderer-owned message を解決する。
- 条件式の評価と入力状態の更新を連動させる。

成果物:

- UI Definition Generator
- Renderer interface
- reference Renderer
- 動作例

完了条件:

- 関数を指定すると、対応する設定フォームが実際に表示される。
- UI 描画ロジックに関数ごとの特別扱いを埋め込まなくても代表ケースが動く。

### Phase 5: 入力検証・引数組立て・rStats.js 呼び出し

**目的:** 自動生成フォームを実際の統計関数呼び出しにつなぐ。

作業:

- UI 値から位置引数・options object を復元する。
- 省略値と明示的な null / undefined / missing の区別を維持する。
- overload の選択と関数解決を行う。
- 必須性、型、範囲、選択肢、条件付き制約を検証する。
- UI から渡せない入力形式について、アプリ側 adapter の契約を定義する。
- 検証エラーを UI 項目に結び付けて返す。
- 既存 rStats.js 関数を呼び出し、計算を委譲する。統計計算を Generator / Validator に実装しない。

成果物:

- Input Validator
- Argument Builder
- Function Resolver
- end-to-end 使用例

完了条件:

- 生成フォームから入力した値が、既存関数へ正しい引数として渡される。
- 既存 API を直接呼び出した場合と同じ計算結果になることを確認できる。
- 不正入力は計算関数に渡す前に、理由を特定できる形で報告される。

### Phase 6: 代表分野での実用性検証

**目的:** 異なる構造の関数で、共通基盤が実際に役立つことを示す。

最低限、次の異なる性質の領域を使う。

- 分布関数: 数値引数、既定値、tail / log 関連 options、vectorized input
- 仮説検定: alternative、paired / unpaired、複数 overload、条件付き options
- 回帰・モデル: formula / data-frame / matrix、nested options、family / link 等の条件付き選択
- 記述統計: 単純な引数、欠損値 policy、vector / matrix 入力

作業:

- 代表関数の UI を生成する。
- 初期値、表示条件、選択肢、必須性を既存 API と照合する。
- UI から組み立てた引数と、手動で作った既知の呼び出しを比較する。
- 特定関数だけの if 文が Generator / Renderer に増えていないか確認する。
- 不足が共通スキーマの問題か、関数固有 metadata の問題かを分類する。

完了条件:

- 少なくとも 4 分野で同じ Generator / Renderer を再利用できる。
- 代表的な複雑ケースでも、関数ごとの画面実装を必要としない。

### Phase 7: 公開 API 全体への展開

**目的:** 公開 API のうち UI 生成対象となる関数を体系的にカバーする。

作業:

- 既存の public API inventory を更新する。
- 全 export を「UI 生成対象」「内部・低水準 API」「UI 生成対象外」「要調査」に分類する。
- UI 生成対象関数について extractor を適用する。
- 共通 preset で自動生成できるものを優先して展開する。
- 例外・不足 metadata だけを補う。
- overload ごとに生成可能性を判定する。
- 対象外の理由を記録し、単純な関数数だけで coverage を誤認しないようにする。

完了条件:

- UI 生成対象の全公開関数について、生成可能・不足情報あり・対象外のいずれかが明示される。
- 未分類関数が残らない。
- coverage は「公開関数契約の登録率」ではなく「UI 生成対象関数の生成可能率」と「自動抽出率」「個別 metadata 依存率」で報告される。

### Phase 8: 開発者向け公開・CI・保守

**目的:** rStats.js 利用者が継続的に使える基盤として仕上げる。

作業:

- 利用者向け API / ガイド / サンプルアプリを用意する。
- 関数追加時に extractor と coverage check が自動実行される CI を整備する。
- TypeScript 宣言と抽出結果の差異、metadata の欠落・矛盾、条件式・schema の不正を CI で検出する。
- 生成物の決定性と不要な差分がないことを確認する。
- localization catalog の schema、BCP 47 locale、重複 locale、message placeholder 整合性を CI で検査する。
- UI metadata の変更が既存 API の挙動に影響しないことを確認する。
- バージョニングと互換性ルールを定義する。

完了条件:

- 新しい公開関数を追加した際、UI 生成に必要な情報の不足が CI で検出される。
- 利用者が公開 API だけでフォーム生成から関数呼び出しまで実装できる。
- 少なくとも一つの実用的なサンプル統計アプリが、関数ごとの手書きフォームなしで動作する。

## 8. 完成判定指標

関数数だけで進捗を表さない。次の指標を別々に計測する。

| 指標 | 定義 | 完成時の目標 |
|---|---|---|
| 公開 API inventory coverage | 全公開 export の分類済み割合 | 100% |
| UI 対象分類 coverage | UI 対象候補の分類済み割合 | 100% |
| TypeScript extraction coverage | 抽出対象フィールドの自動抽出成功割合 | 可能な限り 100%。未対応構造は理由付きで可視化 |
| UI generation coverage | UI 対象 overload のうち UI 定義を生成できる割合 | 100% |
| Metadata automation ratio | UI 定義情報のうち自動抽出・共通 preset で供給できる割合 | 最大化し、継続計測 |
| Per-function metadata burden | 関数ごとに個別記述が必要な項目数 | 最小化。例外理由を記録 |
| Invocation correctness | UI 値から組み立てた引数が既存 API 契約に一致する割合 | 代表ケース・対象 API で 100% |
| Regression safety | 既存 API の型・呼び出し・計算テストへの影響 | 既存テストを維持し、回帰なし |

UI 生成対象外の低水準関数や開発者向け内部関数を、UI 対象の分母に混ぜない。除外は理由とともに inventory に残す。

## 9. 優先順位

作業の優先順位は次のとおりとする。

1. UI 自動生成のためのスキーマと中間表現
2. TypeScript からの自動抽出
3. metadata の統合・不足検出・共通 preset
4. Generator と参照 Renderer
5. 入力検証・引数組立て・既存関数呼び出し
6. 代表分野での end-to-end 検証
7. UI 対象 API 全体への展開
8. 利用者向けドキュメントと CI

統計的意味の詳細監査や、全関数の数値 oracle 検証は重要だが、設定 UI 自動生成の直接のブロッカーでない限り、この順序を逆転させない。必要な入力制約・選択肢・既定値については、UI の誤生成を防ぐ範囲で優先して確認する。

## 10. 既存成果物の扱い

現在の rStats-CS の成果物は捨てず、役割を整理して再利用する。

- `catalog.json` / function contracts: 関数識別、overload、options、既存の interface metadata の基盤として利用する。
- `common-types.json`: 言語非依存型と UI 入力種別の対応に活用する。不足型は実際の UI 対象から追加する。
- `schema/`: 現行の検証機構を維持し、UI 中間表現と metadata の必要な制約を拡張する。
- TypeScript Compiler API による整合性検査: extractor の基礎として再利用する。
- inventory / coverage scripts: UI 対象分類と UI generation coverage の測定に拡張する。
- 既存の統計的意味・verification references: 必要な入力 UI の正しさを判断するために利用する。UI 生成とは独立して維持する。

88 件の draft contracts が存在することは初期資産であり、完成を意味しない。一方、923 個の callable symbols すべてに詳細な手書き契約を追加することも完成条件ではない。

## 11. リスクと対策

| リスク | 対策 |
|---|---|
| TypeScript 型だけでは UI の意味が分からない | 自動抽出と UI metadata の責務を分け、未知を明示する |
| metadata と実装の二重管理が増える | 抽出可能情報を手書きさせず、差分だけを補う |
| options の複雑な union / overload を誤って単純化する | overload 単位の UI 定義と未対応構造の診断を必須にする |
| UI 条件と統計的制約が混ざる | 別フィールド・別 evaluator として管理する |
| Renderer が特定フレームワークに固定される | UI 中間表現と Renderer interface を分離する |
| Generator が統計計算を抱え込む | 引数構築までを責務とし、計算は既存 rStats.js に委譲する |
| API 変更が UI metadata に隠れてしまう | TypeScript 抽出結果との整合性を CI で検査する |
| 対象外 API の扱いで coverage が歪む | 全公開 API を分類し、分母と除外理由を明示する |

## 12. 最初に着手する作業

計画の最初の実装単位は、全関数の手書き契約追加ではない。既存資産を利用して、次の縦断的な流れを最小構成で成立させる。

1. 既存 TypeScript 定義から一つの関数の引数・options・既定値・overload を抽出する。
2. 抽出結果と既存 UI metadata を解決して UI 中間表現を作る。
3. その中間表現からフォームを生成する。
4. 入力値を元の引数・options に復元する。
5. 既存 rStats.js 関数を呼び出す。

この流れを、単純な関数だけでなく、nested options と複数 overload を持つ関数でも成立させる。その後に分野を増やし、最後に公開 API 全体へ適用する。

この縦断的な実装が成立すれば、以後の拡張は「関数ごとに UI を作る」作業ではなく、「抽出器と共通スキーマで自動処理できる範囲を増やし、残る意味情報だけを補う」作業になる。

---

## 計画の最終原則

**rStats-CS は、統計関数の説明を蓄積すること自体が目的ではない。rStats.js の利用者が、正しい設定 UI を少ない記述で自動生成できるようにするための機械可読な基盤である。**

実装の優先順位、スキーマ設計、カバレッジ指標、完了判定は、常にこの利用者価値に照らして決める。


---

## 2026-12-14 — 完成マイルストーン後の adapter 拡張

当初の Phase 0〜8 の中核完成条件は既に満たしている。追加の利用者価値を高める follow-up として、次を実装した。

- `princomp` の matrix input と `princompPredict` の model-result input を sample app に追加。vector-or-matrix input は number[] / number[][] の両方を保持する。
- TypeScript union の variant preset を統合し、`MatrixInput | null` → matrix-picker、`MatrixInput | Sample` → vector-or-matrix-picker とする。
- source-defined object の fit / object path も model-result-picker 候補とし、generator smoke assertions を追加。
- sample に JSON-compatible record-input adapter を追加。JSON object のみを許可し、型検証は既存 argument builder に委譲する。
- DataFrame / model-result の選択処理を typed value-picker factory に共通化。UI ID ではなく object 本体を関数に渡し、model result 候補は動的に追加できる。
- gap report に adapter-required controls の P0〜P4 優先順位、role / widget 別件数、関数・overload・path の内訳を追加。
- 237 controls の既存 CI artifact を静的に棚卸しし、`docs/design/rstats-cs-ui-adapter-triage.ja.md` に分類と対応順を記録した。

### 残作業

1. 最新の generator で manifest / gap report を再生成し、union widget 推定変更後の adapter-required 件数と triage 差分を確定する。
2. record-input 56件のうち、汎用 JSON editor で扱えるものと、contrasts / levels / at / covariates など専用 metadata が必要なものを用途別に分類する。
3. emmeans / emtrends / jointTests / refGrid などの model-result-picker に、fit kind を識別する app-side registry を追加する。
4. matrix-picker を analysis role の全10関数で使える入力パターンに広げる。developer role の34件は後回し。
5. 主要な analysis controls の label / help を、統計的意味がソースから確定できる範囲で補う。

今回の作業では依頼に従い、TypeScript compile、Vitest、metadata generation、schema validation、CI、browser interaction は実施していない。追加した smoke assertion / test は未実行であり、成功扱いにしない。main への統合・PR 作成も行っていない。


### 2026-12-14 — emmeans fit registry example

- sample app に `lmer` → `emmeans` の実際の fit-object 受け渡しを追加した。
- `model-result-picker` は fit kind をフィルタし、lmer consumer には lmer fit のみを、PCA predictor には princomp fit のみを提示する。
- fit object の内部状態を保持するため、model-result adapter は JSON 化や clone をせず同一 object reference を返す。
- 全 emmeans 対応 fit type の登録は引き続き拡張候補。compile / test / browser run は未実施。


- UI integration test に lmer fit → emmeans の呼び出しを追加し、生成 UI argument builder を通す経路と直接呼び出しを比較する test case を用意した。実行検証は未実施。


- matrix-picker の再利用例を `princomp` に加えて `varimax` にも拡張。共通 adapter は有限値・矩形性だけを検証し、関数固有の行列制約は統計関数に委譲する。


### 2026-12-15 — adapter follow-up pass 2

完了した追加作業:

- emmeans model kind registry を sample app に追加。fit kinds は lm / aov / glm / manova / lmer / glmer / clm / clmm / polr / coxph / coxme、result kinds は emmprep / emmGrid。fit object は同一参照で保持する。
- record-input の用途別 adapter factory を追加。8つの用途（grouping map、3種の numeric map、string-pair map、callback map、named-matrix map、time-operation map）を区別し、callback / operation は registry ID から元 object に解決する。
- matrix adapter を共通モジュール化し、analysis role の matrix control 10関数で再利用する parameter path を明示。sample の実例は princomp / varimax。
- tTest の option help を公開型・既存契約から確定できる範囲で補足。
- sample README / UI generation guide / progress log を更新。

未完了:

- 最新 manifest / gap report の再生成は、metadata generation と schema validation を実行する必要があるため未実施。件数差分は未確定。
- 全10 matrix functions の実画面を用いた invocation、emmeans 全 consumer の model kind 互換性確認、専用 record adapter の関数別 invocation は未確認。
- TypeScript compile / Vitest / schema validation / CI / browser interaction は実施していない。

この段階は静的なソース変更と文書化であり、動作確認済み・完成済みとは扱わない。main への統合および PR 作成は行わない。


- fallback label dictionary から context-dependent な `y` / `alpha` / `sigma` の誤解を招く固定訳を外し、型・用途から意味が明確な共通 parameter label を追加。label の可読性よりも意味の誤表示を避けることを優先した。


- matrix adapter は `createAnalysisMatrixAdapters(functionName, defaults)` で関数名と入力 path を照合して接続する方式にし、sample の princomp / varimax を切り替えた。10関数の共通許可 path にない control や default matrix 未指定を誤って通さない。


- 公開シグネチャとの照合で `mvrnorm` の matrix path を `Sigma`（大文字）に修正。callback / operation registry の逆引き map は明示的な型で構築する。


- `createRecordInputAdapters(functionName, registries)` を追加し、8用途を関数名から選べるようにした。pivotLonger / tmerge は app-side registry を必須にし、未登録 callback / operation を拒否する。


---

## 2026-12-15 — adapter follow-up implementation note

The record-input follow-up now includes concrete value-path regression cases in addition to adapter-factory registration checks. The sample covers the JSON-compatible grouping / numeric / string-pair / named-matrix shapes and the application-owned callback / time-operation registry paths. Registry identity is preserved; JSON IDs are resolved to the original callback or operation object rather than serialized substitutes.

A static review also found that the time-operation adapter's display-only reverse map used an ordinary object while callback maps already used a null-prototype object. This could treat a user key named `__proto__` as prototype mutation and omit it from the editor representation. The time-operation display map now uses the same null-prototype strategy, with regression cases for both registry adapters.

These are implementation and test-authoring results only. No test, typecheck, browser interaction, metadata generation, or CI run is claimed. Remaining planned work is unchanged: regenerate the current manifest / gap report when the prescribed generation step is resumed, establish consumer-specific model-kind allowlists from public API contracts, extend matrix invocation examples beyond princomp / varimax, and continue evidence-based analysis-control help metadata.


## 2026-12-15 — consumer allowlists and matrix dispatch coverage

The model-result sample now exposes consumer-specific allowlists grounded in the public API documentation: `emmeans` / `jointTests` may receive an existing grid, whereas `emtrends` / `refGrid` accept fitted models or `emmprep` results and must not offer an existing grid. The prior `EMMEANS_MODEL_RESULT_KINDS` name remains as a compatibility alias.

Regression cases now exercise the matrix widget adapter dispatch for all ten analysis-role functions, checking each function's registered parameter path, its own default matrix, edited matrix propagation, and rejection of a path belonging to another function. This verifies the adapter dispatch contract in test code; it is not an invocation of all ten statistical functions or a browser test.

No Vitest, typecheck, browser run, manifest generation, or CI result is claimed.


## 2026-12-15 implementation checkpoint — regenerated UI metadata

The UI metadata pipeline now successfully regenerates a 923-function / 1,036-overload manifest and a 12,239-entry gap report (5,399 controls with at least one gap). The latest successful run is recorded in `docs/design/rstats-cs-ui-generation-progress.ja.md`, including role/priority breakdowns and the separate public API contract coverage gate. Named aliases flattened by TypeScript union extraction are recovered conservatively from complete known-alias unions, and the metadata schema accepts the vector-or-matrix picker.

The matrix adapter sample now accounts for 10 analysis functions / 11 paths, including `princomp.options.covmat`. That covariance input is optional and must remain blank/omitted until explicitly entered; it is not initialized to a matrix default. The adapter supports blank-to-undefined semantics. This final refinement was committed after the successful metadata workflow and is awaiting its own workflow result. See the progress log for the exact current handoff and unverified boundary.


## 2026-12-14 implementation checkpoint — CI-verified optional matrix and help metadata

The final `princomp.options.covmat` adapter path is optional and remains omitted until explicitly entered. The UI metadata workflow now runs the adapter regression test file and passed 52 tests. The multivariate API parameter documentation was expanded for seven functions, reducing the generated missing-help count by 15. Exact run IDs, artifact ID, and the current handoff are recorded in `docs/design/rstats-cs-ui-generation-progress.ja.md`.


## 2026-12-14 follow-up status — current handoff

- Regenerated manifest / gap report: complete; 923 functions, 1,036 overloads, 5,648 controls, 400 adapter-required controls, 3 unknown widgets, 1,448 controls without help.
- Record-input triage: complete for the 56 analysis controls (48 generic JSON records + 8 specialized function-scoped shapes); support and developer records are separately counted.
- emmeans consumer-specific model-kind allowlists: implemented and tested; the broader model-result bucket (150 analysis controls / 133 functions) remains the next P1 family-expansion task.
- Matrix adapter dispatch: complete for 10 analysis functions / 11 paths; optional princomp covariance omission is preserved. Full statistical invocation examples are still limited to princomp / varimax.
- High-use parameter help: improved for glm, tTest, and seven multivariate functions; remaining generated help gaps are 1,448.
- UI metadata CI: run `49411743709` passed all steps and uploaded artifact `16816623787`. See the progress log for test counts and exact boundaries.

Next work should prioritize consumer-specific model-result kinds, then additional matrix invocation examples where useful, then incremental high-use help coverage. Keep generated artifacts in CI, not committed; do not merge or create a PR.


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


## 2026-12-14 checkpoint — typed model-result resolver and multi-fit adapter

The sample app registry now supports 55 result kinds and maps 56 public TypeScript result aliases. The conservative type-text resolver covers 156 of the 166 model-result-picker controls in the current artifact; 10 broad object inputs retain explicit allowlists. The PCA prediction picker uses the resolver, and an identity-preserving multi-select adapter for array-of-fits overloads has been implemented and tested. Run `49416164839` passed all steps with 61 tests; artifact `16819598295`. The next step is to connect the multi-select adapter to the lmerAnova / glmerAnova comparison forms and use type-derived filtering across additional generated forms.


## 2026-12-14 checkpoint — lmerAnova multi-fit sample form

The multi-fit adapter is now connected to a visible lmerAnova comparison form. The demo fits two nested LmerResult objects on the same data, registers the original objects, and preselects them. The form enforces a two-fit minimum and keeps optional names as JSON array input. The successful UI workflow is `49417167722` (61 tests, sample build passed; artifact `16821600819`). Browser execution and the statistical comparison itself remain unverified; see the progress log for next steps.


## 2026-12-14 checkpoint — both mixed-model multi-fit forms wired

The sample now contains visible lmerAnova and glmerAnova array-overload forms, each using the identity-preserving multi-fit adapter and a two-fit minimum. The LMM example compares nested models on one data object; the GLMM example follows the documented binomial example and uses a separate registry to avoid cross-dataset choices. Both new forms compile in the generated sample build. Run `49418003452` passed all CI steps with 61 tests; artifact `16820737593`. Browser interaction and actual numerical fitting/comparison remain unverified and are the next verification tasks.
