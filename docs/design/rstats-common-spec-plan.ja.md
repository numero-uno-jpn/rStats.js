# rStats Common Specification（rStats-CS）導入計画書

- 状態: 設計提案
- 対象: numero-uno-jpn/rStats.js
- 導入方式: **非破壊・段階的な追加**
- 初期対象: 現行 1.x 系
- 初期形式: JSON + JSON Schema（Draft 2020-12 を候補とする）
- 仕様データ・スキーマ・ツールのライセンス方針: MIT

## 1. 要約

rStats.js の統計関数を TypeScript / JavaScript だけでなく、将来の C++・Go・Rust 実装や Python ラッパーからも同じ意味で利用できるようにするため、言語に依存しない関数仕様 **rStats Common Specification（rStats-CS）** を導入する。

rStats-CS は、統計関数の公開契約を機械可読に記述する共通仕様である。関数の引数・型・既定値・制約・統計的意味・結果構造・エラー条件・GUI 表示情報を、関数単位の仕様ファイルにまとめる。GUI、API ドキュメント、入力検証、各言語実装の適合性検査は、この共通仕様を参照する。

最重要方針は、**既存の rStats.js を壊さずに導入すること**である。

- 既存の関数名、引数順、オプション名、既定値、戻り値、エラー・警告の挙動を変更しない。
- 既存の import パスと package exports を維持する。
- 既存の計算コードを一括で書き換えない。
- 既存の TypeScript 型・TSDoc・テスト・R oracle を活用しながら、仕様ファイルを段階的に整備する。
- 初期段階では仕様を参照する機能を追加するだけにとどめ、仕様から既存実装を自動生成することを必須にしない。
- 仕様ファイルやメタデータを通常の計算関数の実行時依存にしない。

これは rStats.js 2.0 のための破壊的移行ではない。現行 1.x 系に、独立した仕様レイヤーと開発ツールを追加する計画である。

## 2. 現状のリポジトリを踏まえた設計

本計画は 2026-12-13 時点の main ブランチを確認して作成した。現状には、すでに活用できる資産が多く存在する。

### 2.1 現在の構造と再利用する資産

| 現在の資産 | 現状の役割 | rStats-CS での扱い |
|---|---|---|
| src/ | 分野別の統計関数実装 | 原則変更しない。適合性検査の対象 |
| src/entries/*.ts | 公開関数・型を分野別に export | 関数と実装の対応表を作る際の基準 |
| src/index.ts | メインエントリーポイント | 変更しない |
| src/api-reference.ts | TypeDoc 用の全分野エントリーポイント | 既存ドキュメント生成を維持 |
| TypeScript の Options / Result 型 | 現在の API 契約を表現 | 初期抽出・照合・型適合性検査に利用 |
| TSDoc | 関数・引数・結果の説明 | 説明文を整備する際の移行元 |
| scripts/option-keys.mjs | TypeScript Compiler API で options 型を調べ、未知キー検査コードを生成 | 既存検査を維持し、将来仕様との照合を追加 |
| docs/ja/api/*.json | TypeDoc の説明文の日本語訳 | 既存用途を維持。rStats-CS の関数仕様とは分離 |
| test/*.test.ts | 関数・境界条件・回帰テスト | 維持し、仕様適合テストを追加 |
| test/fixtures/ と test/comparisons.json | R との数値比較・照合台帳 | 数値的適合性の検証基盤として再利用 |
| oracle/・scripts/oracle.sh | R の参照値・警告などを生成 | 結果・警告・エラー仕様の確認に活用 |
| package.json の exports | 現在の ESM サブパス API | 既存 export を維持。追加は必要性を検証してから |

特に docs/ja/api/*.json は TSDoc の翻訳データであり、引数型・既定値・入力制約・GUI 構成を一体として記述する仕様ではない。これを拡張して別用途まで背負わせず、翻訳データとして維持し、rStats-CS は別ディレクトリに置く。

### 2.2 現状から導かれる設計上の注意

1. 公開関数には単純な数値関数だけでなく、fit / predict、formula、data frame、行列、カテゴリ変数、結果オブジェクトを扱うものがある。単純な JSON Schema の型だけでは表現できない。
2. options の型には union、overload、条件で意味が変わる引数、ユーザーのデータそのものを受け取るオブジェクトがある。すべての object を GUI options と見なしてはならない。
3. 現在の API ドキュメント生成と翻訳には既存の仕組みがある。rStats-CS の導入によって同じ説明を別々に管理する状態を増やさない。
4. R oracle と fixture は数値的な正しさの検証に強い。rStats-CS はこれを置き換えず、引数・制約・結果構造・実装間の意味の一致を追加で検証する。

## 3. 目標と非目標

### 3.1 目標

- 統計関数の意味を実装言語から独立した形式で定義する。
- TS/JS、C++、Go、Rust、Python ラッパーが同じ関数仕様を参照できるようにする。
- 統計アプリの GUI を関数仕様から自動構築できるようにする。
- GUI の項目名、型、既定値、選択肢、条件表示、入力制約の不一致を減らす。
- API リファレンス、ヘルプ、入力検証、関数カタログを同じ仕様から生成できるようにする。
- 各言語実装が同じ公開契約を満たしているか検査できるようにする。
- 既存の計算実装と開発ワークフローを維持しながら段階的に導入する。

### 3.2 初期導入で行わないこと

- 既存の TypeScript 実装を全面的に書き換えること。
- 既存関数の引数形式を一斉に変更すること。
- 既存の公開 API を新しい API に置き換えること。
- すべての関数を一度に仕様化すること。
- JSON Schema だけで統計的な意味を完全に表現しようとすること。
- GUI の見た目やアプリ固有の操作フローを統計ライブラリに固定すること。
- rStats-CS とコンパイラ用 IR を同一のデータ構造にすること。
- 仕様導入時点で各言語のコードを自動生成すること。

## 4. 全体アーキテクチャ

~~~text
                 rStats Common Specification
                    (関数ごとの共通仕様)
                              |
          +-------------------+--------------------+
          |                   |                    |
     GUI Generator       Docs Generator      Contract Validator
          |                   |                    |
   統計アプリ GUI       API / Help / Catalog   実装適合性の検査
          |                   |                    |
          +-------------------+--------------------+
                              |
                     Specification Resolver
                              |
       +----------------------+----------------------+
       |             |             |          |       |
     TS / JS        C++           Go         Rust   Python wrapper
       |             |             |          |       |
       +-------------+-------------+----------+-------+
                              |
                       共通の統計的契約
~~~

rStats-CS は各言語実装の上位に置く公開契約である。各言語の内部データ構造や実装方法は自由にできるが、外部から観測できる関数の意味・入力・出力・エラー条件は共通仕様に適合させる。

## 5. 単一の情報源（Single Source of Truth）

### 5.1 論理的な単一情報源

関数仕様を、引数定義・GUI 定義・統計的意味・結果型・ヘルプの独立ファイルに分散させない。一つの関数について、これらを一つの仕様オブジェクトにまとめる。物理的には関数ごとに JSON ファイルを分けてよい。**論理的には一元管理し、物理的には分割して管理する。**

### 5.2 仕様と実装コードの二重管理を避ける

長期的な正本は rStats-CS とする。TypeScript の型定義と JSON の両方を独立した正本にしてはならない。

ただし既存 API を守るため、移行期は次の順序を取る。

1. 既存の TypeScript 型・TSDoc・実装・テストから現在の公開契約を抽出する。
2. 抽出結果を rStats-CS の初期仕様として整理する。
3. 統計的意味、条件付き制約、結果構造、GUI 情報を補完する。
4. 仕様と TypeScript の既存宣言を照合する検査を作る。
5. 十分に安定した関数から rStats-CS を契約の正本として扱う。
6. 必要に応じて TypeScript 型の一部を仕様から生成する。ただし既存ソースに無条件で上書きしない。

移行中に不一致が見つかった場合、どちらかを機械的に正しいと決めつけない。現行の公開 API と実際の挙動を調べ、意図された契約か実装上の問題かを判断してから仕様を確定する。

## 6. rStats-CS のデータモデル

一つの関数仕様は次の情報を含む。

| セクション | 内容 |
|---|---|
| identity | 安定した関数 ID、表示名、分野、別名 |
| contract | 引数、順序、位置引数 / options、必須性、既定値、overload |
| types | 言語非依存の型、nullable / missing、配列・行列・表などの構造 |
| constraints | 値域、長さ、相互依存、条件付き制約 |
| semantics | 統計的な意味、仮説、推定対象、既定手法、単位・尺度 |
| result | 戻り値の構造、各フィールドの意味、条件付きフィールド |
| errors | エラー条件、警告条件、入力不正時の扱い |
| interface | GUI 用ラベル、説明、入力ウィジェット候補、表示条件、順序 |
| documentation | 説明、数式、使用例、参考文献、注意事項 |
| implementations | 各言語の関数名、実装場所、対応状況、既知の差異 |
| compatibility | 仕様バージョン、関数契約バージョン、互換性情報 |

### 6.1 言語非依存の型

言語固有の型名を共通仕様に直接書かない。共通型の例：

- number / integer / boolean / string
- numeric-vector / integer-vector / string-vector
- matrix
- data-frame
- formula
- categorical-vector
- survival-response
- model-fit
- test-result
- distribution-specification
- structured-object

これらは単なる名前の集合にせず、形状、欠損値、カテゴリ水準、順序、行名・列名、型変換、シリアライズ方法を定義する。

特に data-frame は言語ごとの表現が大きく異なるため、列指向の論理モデル、列型、カテゴリ変数、欠損値、行順序を明確にする。TypeScript のオブジェクト、C++ の列コンテナ、Python の pandas DataFrame などは、それぞれ共通モデルへのアダプターで接続する。

### 6.2 統計的制約と GUI 表示条件を分ける

次の二つは混同しない。

- **統計的制約**: 入力が有効な解析として成立する条件。例: 信頼水準が 0 より大きく 1 より小さい、群数が必要数以上、共分散行列が対称である。
- **GUI 表示条件**: 画面で項目を表示する条件。例: paired=true のときだけ対応データの説明を表示する。

GUI の都合で統計的な有効性を決めてはならない。GUI を使わない API クライアントにも統計的制約は適用できるようにする。

### 6.3 宣言的な条件式

条件付き引数や相互制約を表すため、任意の JavaScript 式を JSON に埋め込まない。初期仕様では、比較・論理演算・存在判定・配列長などに限定した宣言的な条件式を定義する。

これにより TS/JS・C++・Go・Rust・Python で同じ条件を評価でき、仕様ファイルの読み込み時に任意コードを実行する危険も避けられる。

## 7. ファイル配置案

~~~text
rStats.js/
├── spec/
│   └── rstats-cs/
│       ├── README.md
│       ├── schema/
│       │   ├── catalog.schema.json
│       │   ├── function.schema.json
│       │   └── common-types.schema.json
│       ├── catalog.json
│       ├── types/
│       │   ├── numeric-vector.json
│       │   ├── matrix.json
│       │   ├── data-frame.json
│       │   └── formula.json
│       └── functions/
│           ├── distributions/
│           ├── descriptive/
│           ├── hypothesis-tests/
│           ├── linear-models/
│           ├── regression/
│           ├── mixed-models/
│           ├── survival/
│           └── ...
├── scripts/
│   ├── option-keys.mjs        # 既存。維持
│   └── rstats-cs/             # 新設候補
│       ├── validate.mjs
│       ├── check-exports.mjs
│       ├── check-types.mjs
│       └── report-coverage.mjs
├── test/
│   └── spec/                  # 新設候補
│       ├── schema.test.ts
│       ├── catalog.test.ts
│       └── contract.test.ts
└── docs/
~~~

初期段階では仕様データを既存の src/ に混在させない。統計計算コードのビルド・実行と、仕様ファイルの検証・生成を分離する。

関数仕様は原則として一関数一ファイルとする。複数関数が一体の契約を持つ場合は、共有型定義を参照して重複を避ける。

## 8. 関数仕様の記述例（概念例）

以下は構造を説明するための模式例であり、現行 API の完全な仕様を転記したものではない。実際の関数 ID、引数、型、既定値、説明は現行ソースとテストから確定する。

~~~json
{
  "specVersion": "0.1.0",
  "function": {
    "id": "rstats.hypothesis.t-test",
    "name": "tTest",
    "area": "hypothesis-tests"
  },
  "contract": {
    "arguments": [
      {
        "id": "x",
        "position": 1,
        "type": "numeric-vector",
        "required": true
      },
      {
        "id": "y",
        "position": 2,
        "type": "numeric-vector",
        "required": false
      },
      {
        "id": "options",
        "position": 3,
        "type": "object",
        "required": false,
        "properties": {
          "alternative": {
            "type": "enum",
            "values": ["two.sided", "less", "greater"],
            "default": "two.sided"
          }
        }
      }
    ]
  },
  "constraints": [],
  "semantics": {
    "description": "統計的な意味を自然言語と数式で定義する"
  },
  "result": {
    "type": "test-result",
    "fields": {}
  },
  "interface": {
    "controls": []
  },
  "implementations": {
    "typescript": {
      "symbol": "tTest",
      "source": "src/htest/tTest.ts"
    }
  }
}
~~~

この例は、GUI 項目だけでなく、位置引数・options の位置・必須性・値の候補を含む公開契約を表せることを示す。実際の tTest の引数と既定値をこの例から推測してはならない。

## 9. GUI 自動生成の設計

GUI Generator は rStats-CS を読み、関数ごとにフォームを構築する。GUI 描画ライブラリには依存しない中間的な UI 定義を出力する。

### 9.1 UI コンポーネントの抽象化

- number-input
- text-input
- select
- radio-group
- checkbox
- data-vector-input
- data-frame-input
- matrix-input
- formula-editor
- file-input
- variable-selector

最終的な HTML、React、Vue、ネイティブ GUI などへの変換はアプリ側の Renderer に任せる。

### 9.2 GUI 仕様に含める情報

表示ラベル・説明・ヘルプ、コントロール種別、初期値、選択肢と説明、表示順序・グループ、条件付き表示、入力例・単位・プレースホルダー、高度な設定として折りたたむかどうか、入力エラーの表示方法を含める。

GUI 情報は統計的意味を上書きしない。GUI に項目が表示されない場合でも、API 契約上の引数が消えるわけではない。

### 9.3 解析結果の表示

関数の戻り値も仕様に記述するため、結果ビューアを自動構築できる。

- 数値・文字列・配列・行列・表の表示
- 推定値、標準誤差、信頼区間、検定統計量、自由度、p 値などの意味づけ
- 警告・収束情報・注意事項
- 条件付きで存在するフィールド
- 可視化に適したデータと、その軸・系列の意味

結果の解釈文や臨床上の判断を自動で断定しない。統計量の意味と利用上の注意を明示する。

## 10. 多言語実装との接続

### 10.1 実装マッピング

各関数仕様には言語ごとの実装先を記録する。同じ関数 ID に複数言語の実装を対応付け、言語ごとに別の関数仕様を作らない。

| 言語 | 役割 |
|---|---|
| TypeScript / JavaScript | 現在の基準実装。ブラウザ・Node.js で実行 |
| C++ | 数値計算エンジン候補。既存の TS→C++ converter と段階的に接続 |
| Go | 共通仕様に適合する独立実装 |
| Rust | 共通仕様に適合する独立実装 |
| Python | 原則ラッパー。必要に応じて C++ / Rust 等のエンジンを呼び出す |

### 10.2 言語固有の表現へのアダプター

共通仕様の型を各言語にマッピングする層を用意する。これは内部実装の自由を奪わず、外部契約を揃えるための境界である。

numeric-vector は JavaScript の配列・TypedArray、C++ の span / vector、Go の slice、Rust の Vec / slice、Python の list / NumPy array などで表現できる。ただし受け入れる形式・コピーの有無・欠損値・メモリ所有権などは言語アダプターの契約として明示する。

### 10.3 適合性検査

1. **仕様検査**: JSON Schema、参照 ID、重複 ID、未定義型、条件式の妥当性。
2. **API 契約検査**: 関数名、引数順、必須性、options のキー、既定値、overload。
3. **入出力検査**: 結果構造、欠損値、警告、エラー条件。
4. **統計的検査**: 既存の R fixture / oracle と数値比較。必要に応じて高精度参照値も使う。
5. **言語間検査**: 同一入力を各実装に渡し、共通仕様で定義した許容差・例外条件で比較する。

数値の完全一致だけを適合基準にしない。関数の種類に応じて絶対誤差・相対誤差・対数確率・構造一致などの比較規則を定める。

R との既存比較は引き続き独立して実行する。rStats-CS への適合は、R との数値的な適合を代替しない。

## 11. コンパイラ IR との関係

rStats-CS と、別途構想している rStats IR / MLIR は関連するが同一ではない。

| 層 | 目的 |
|---|---|
| rStats-CS | 外部に公開する統計関数の契約。引数・意味・結果・GUI・言語間互換性 |
| Statistical IR | 統計解析の意味を保った中間表現。モデル・検定・推定などの意味を表現 |
| Generic Compute IR | 行列演算・配列演算・ループなど汎用計算を表現 |
| MLIR / LLVM 等 | 最適化・コード生成・実行基盤 |

rStats-CS から Statistical IR への変換は将来の接続点として設計する。ただし GUI メタデータや説明文を IR に持ち込まない。反対に、コンパイラの内部最適化表現を公開 API の契約として露出させない。

既存の TS→C++ converter は維持する。現行の変換経路を保ち、共通仕様と IR の間に必要なマッピングを段階的に設ける。rStats-CS の導入を理由に converter や既存 C++ 実装を全面的に作り直さない。

## 12. rStats.js への非破壊的な導入方法

### 12.1 変更しないもの

初期導入では以下を変更しない。

- src/index.ts の既存 export
- src/entries/*.ts の既存 export
- 関数の公開名・引数順・options のキー
- 既定値と既存の計算結果
- 戻り値のフィールド・型
- 既存のエラー・警告の意味
- 既存の package exports
- 既存のビルド・テスト・oracle の基本フロー

仕様導入に合わせた「ついでの API 整理」は行わない。必要な API 改善が見つかった場合は別の変更として扱う。

### 12.2 追加するもの

- spec/rstats-cs/ 以下の仕様ファイルと JSON Schema
- 仕様を検証する開発用スクリプト
- 既存の TypeScript 宣言と仕様を照合する検査
- 仕様適合性テスト
- 将来の GUI Generator / Docs Generator の基礎
- 導入手順・仕様記述規約

### 12.3 実行時依存を増やさない

初期段階では通常の関数呼び出しに仕様 JSON を読み込ませない。統計関数のバンドルサイズ、起動時間、tree-shaking に影響を与えない。

GUI や仕様参照が必要なアプリは別途仕様ファイルをロードする。将来 npm から仕様を配布する場合も、計算 API と独立したサブパスまたは別パッケージを優先する。

既存 package exports への追加が必要になった場合は、既存 export を変更せず新しい export を追加する。追加による型解決・配布物・tree-shaking への影響をテストする。

## 13. バージョニングと互換性

バージョンは一つにまとめない。

- **rStats.js package version**: 現行の SemVer を維持。
- **rStats-CS format version**: 仕様フォーマット自体の互換性。
- **function contract version**: 関数ごとの公開契約の変更。
- **implementation version**: 各言語の実装状態・版。

rStats-CS の追加だけでは rStats.js のメジャーバージョンを上げない。

- 既存 API を変えず仕様ファイル・検証ツールを追加: 現行 1.x 系で実施可能。
- 既存 API と互換性のある機能追加: 通常の SemVer の minor。
- バグ修正: patch。
- 公開関数の削除・改名、引数の意味や既定値の破壊的変更、戻り値構造の破壊的変更: それを行う場合に限り major を検討。

仕様形式の major 更新と rStats.js の major 更新は別々に判断する。仕様ファイルを追加することを理由に、既存利用者に移行作業を求めない。

## 14. MIT ライセンスと由来の管理

rStats-CS の仕様ファイル、スキーマ、生成ツールは MIT ライセンスで管理する方針とする。

仕様に含める文章・数式・例・データの出典と権利関係は個別に確認する。特定の GPL パッケージのソースコードや説明文を転記・翻案することを仕様作成の手段にしない。統計的な定義は数学的・自然言語的に独立して記述し、必要な文献・規格・参考資料を明示する。

各関数の documentation.references には論文・書籍・標準規格等を記録できるようにする。仕様データのライセンスと参照先の著作権・利用条件は区別する。

## 15. 導入ロードマップ

### Phase 0: 設計と現状調査

- 現在の公開関数・Options 型・Result 型・TSDoc の構造を把握する。
- 関数 ID の命名規則を確定する。
- 共通型と欠損値モデルを定義する。
- JSON Schema の最小仕様を作る。
- 既存 docs/ja/api/*.json と役割が重ならないことを確認する。

**完了条件:** 仕様フォーマット案、ID 規則、互換性方針が文書化されている。

### Phase 1: 最小プロトタイプ

複雑さの異なる少数の関数を選び、仕様モデルの表現力を検証する。候補は単純な分布関数または検定、中程度の tTest、複雑な lm / glm / 生存時間解析など。実際の関数名・引数・型は現行コードから確定する。

実装項目:

- JSON Schema
- 関数仕様 3〜5 件
- カタログ
- 仕様検証スクリプト
- TypeScript 公開宣言との照合の試作
- GUI の静的モック生成

**完了条件:** 同じ仕様から GUI 用情報・ドキュメント情報・契約検査情報を取り出せる。既存 API に変更がない。

### Phase 2: 開発時の契約検査

- src/entries/*.ts の export と関数 ID の対応を確認する。
- options のキー・値候補・overload を検査する。
- 必須引数・引数順・既定値を検査する。
- 仕様に存在しない export、実装のない仕様を報告する。
- CI に仕様検証を追加する。

この段階では既存の scripts/option-keys.mjs を置き換えない。必要な機能だけを連携させる。

**完了条件:** 仕様と公開 API の不一致を CI で検出できる。仕様未整備の既存関数は明示的に未対応として扱い、導入途中で CI を不必要に壊さない。

### Phase 3: 仕様カバレッジの拡大

- 分野ごとに関数仕様を追加する。
- 既存 TSDoc と翻訳を活用し、説明の重複入力を減らす。
- Result 型と警告・エラーの仕様化を進める。
- GUI 生成で必要な UI メタデータを追加する。
- 仕様 coverage レポートを作る。

**完了条件:** 対象関数・未対応関数・仕様の充足度が一覧できる。

### Phase 4: GUI Generator と外部利用

- GUI 中間表現を定義する。
- ブラウザ用 Renderer を実装する。
- 関数選択、入力フォーム、条件付き項目、結果表示を生成する。
- 統計アプリ側から必要な仕様だけをロードできるようにする。
- ライブラリの計算コードを変更せず GUI を構築できることを確認する。

**完了条件:** 仕様ファイルだけを読み込んで、代表的な関数の GUI を生成できる。

### Phase 5: 多言語実装と共通適合性テスト

- C++ 実装と共通関数 ID のマッピングを追加する。
- 既存 TS→C++ converter と接続できる箇所を検討する。
- Go / Rust 実装を追加した場合も同じ仕様を参照する。
- Python wrapper は共通仕様に沿って引数・結果を変換する。
- 言語間の適合性テストを追加する。

**完了条件:** 同一の関数仕様と共通テストケースで、複数言語の実装を比較できる。

### Phase 6: IR・最適化基盤との連携

- rStats-CS の統計的意味と Statistical IR の対応を整理する。
- 必要な関数・モデル操作を IR に lower する。
- Generic Compute IR / MLIR への変換を段階的に追加する。
- GUI メタデータ・文書情報は IR から分離したまま保持する。

**完了条件:** 公開契約からコンパイル・最適化経路までの対応が追跡できる。

## 16. CI と品質ゲート

最初からすべてを必須にせず、段階的に導入する。

| チェック | 初期 | 拡張後 |
|---|---:|---:|
| JSON Schema 検証 | 必須 | 必須 |
| 関数 ID 重複・参照切れ | 必須 | 必須 |
| カタログと仕様ファイルの整合 | 必須 | 必須 |
| TypeScript export との対応 | 対象関数のみ | 全対象関数 |
| options 型との照合 | 対象関数のみ | 全対象関数 |
| 結果構造・エラー仕様との照合 | 対象関数のみ | 全対象関数 |
| R oracle / fixture | 既存 CI を維持 | 既存 CI を維持 |
| 言語間数値比較 | 未導入 | 複数実装が揃った関数 |
| GUI 生成テスト | 小規模 | 対象範囲を拡大 |

仕様化されていない既存関数が残っていること自体を、初期段階でビルド失敗にしない。新規関数や変更関数から仕様を必須にする方式を検討する。

## 17. リスクと対策

| リスク | 対策 |
|---|---|
| TS 型と JSON の二重管理 | 移行期は照合し、長期的には rStats-CS を正本にする。独立した正本を二つ作らない |
| 仕様が巨大化する | 共通型を参照し、関数単位で分割する |
| 統計的意味が曖昧 | 制約・仮説・推定対象・欠損値・警告を自然言語と数式で明示する |
| GUI 専用仕様になる | UI 情報を契約・統計的意味と分離したセクションに置く |
| 言語ごとのデータ構造差 | 共通データモデルと各言語アダプターを定義する |
| 既存 API の破壊 | 既存 export・引数・戻り値を変更せず、契約検査を追加する |
| バンドルサイズ増加 | 通常の計算コードから仕様を分離ロードする |
| 仕様と実装が乖離 | CI で差分を検出し、未対応・既知差異を明示する |
| 任意コードの実行 | 条件式は宣言的な限定 DSL とし、仕様 JSON 内のコード実行を禁止する |
| 仕様の権利問題 | MIT で独立記述し、出典・ライセンスを管理する |

## 18. 最初に実施する具体的な作業

最初の実装 PR では計算コードを変更せず、以下に限定する。

1. spec/rstats-cs/README.md に目的・原則・仕様の読み方を定義する。
2. spec/rstats-cs/schema/ に最小 JSON Schema を置く。
3. 安定した関数 ID とカタログ形式を定義する。
4. 単純・中程度・複雑な関数を各 1 件以上選び、仕様サンプルを作成する。
5. scripts/rstats-cs/validate.mjs を追加する。
6. test/spec/ に仕様の妥当性を確認するテストを追加する。
7. 既存の npm run typecheck、npm test、npm run build の実行経路を変えず、必要な仕様検証だけを追加する。
8. 既存の src/、src/index.ts、package.json の exports は変更しない。

最初の PR で仕様設計が現実の関数に適用できるか確認する。プロトタイプで型・overload・data frame・結果構造を表現しきれない場合は、関数数を増やす前に仕様モデルを修正する。

## 19. 採用判断の基準

rStats-CS の採用は次を満たすことを条件とする。

- 同じ関数仕様から GUI・ドキュメント・契約検査に必要な情報を取得できる。
- TS/JS 固有の型表現に依存しない。
- C++ / Go / Rust / Python から同じ意味で解釈できる。
- 統計的な制約と GUI 表示条件が区別されている。
- 欠損値・カテゴリ変数・formula・data frame・行列を表現できる。
- 既存の公開 API を変更せず導入できる。
- 通常の関数呼び出しにメタデータの読み込みを要求しない。
- 既存の R oracle / fixture を維持できる。
- 仕様と実装の不一致を自動検出できる。
- 将来の rStats IR / MLIR と接続できる一方、両者を不必要に結合しない。

## 結論

rStats-CS は、rStats.js の既存 API や計算エンジンを置き換えるものではなく、その上に置く**言語非依存の公開契約レイヤー**として導入する。

まず仕様ファイルと検証ツールだけを追加し、既存の TypeScript 実装・型・TSDoc・R oracle を活用して少数の関数から始める。GUI 自動生成や多言語実装への展開は、その仕様モデルが十分な表現力を持つことを確認してから進める。

この順序なら、現行 1.x 系の利用者に破壊的変更を求めず、既存の計算資産を保ったまま、将来の多言語統計基盤へ段階的に発展させられる。


---

## 付録 A. 初期実装の進捗（2026-12-13）

設計提案をリポジトリ上で検証可能な形にするため、専用ブランチで初期実装を開始した。

### A.1 追加済み

- `spec/rstats-cs/README.md`: 仕様ディレクトリの運用方針と暫定的な検証方法。
- `spec/rstats-cs/schema/`: カタログ、関数契約、共通型レジストリの JSON Schema Draft 2020-12。
- `spec/rstats-cs/catalog.json`: 最初の関数仕様を登録するカタログ。
- `spec/rstats-cs/common-types.json`: 言語非依存の共通型 ID の初期レジストリ。
- `spec/rstats-cs/functions/hypothesis-tests/t-test.json`: 現行の公開宣言・TSDoc・実装を確認して記述した tTest の初期契約。サンプル形式と formula 形式の二つの overload、オプション、既定値、結果フィールド、エラー条件を含む。
- `scripts/rstats-cs/validate.mjs`: 外部依存を追加せずに JSON 構文、カタログ参照、ID 重複、必須セクション、共通型参照を確認する初期検証スクリプト。

### A.2 現時点の制限

初期検証スクリプトは **JSON Schema Draft 2020-12 の完全なバリデーターではない**。スキーマファイルの JSON 構文と dialect 宣言を確認し、rStats-CS 固有の基本的な整合性を検査する段階である。完全な JSON Schema 検証を CI に組み込む前に、依存パッケージとライセンス、実行環境を確認して採用する。

tTest の仕様は初期サンプルであり、すべての境界条件・メッセージ・欠損値の細部まで確定した安定仕様ではない。レビューを経て `draft` から昇格させる。実装と仕様の差異が見つかった場合は、既存 API の変更を自動的に行わず、別途判断する。

### A.3 次の作業

1. tTest の契約をテストケースと照合し、入力・出力・エラーの記述を精査する。
2. 単純な分布関数と、複雑なモデル関数を追加し、共通スキーマの過不足を検証する。
3. JSON Schema 準拠バリデーターを導入するか判断し、CI に接続する。
4. TypeScript 宣言との契約照合を、公開 API を変更せずに追加する。
5. GUI 定義と統計的制約を分けた宣言形式を、実際の複雑な関数で検証する。


### A.4 第2段階の進捗（2026-12-13）

共通仕様モデルの表現力を確認するため、性質の異なる二つの関数仕様を追加した。

- `dnorm`（`spec/rstats-cs/functions/distributions/dnorm.json`）
  - スカラー・配列・Float64Array の入力形式と、入力形状を保つ出力。
  - 平均、標準偏差、対数密度のオプションと既定値。
  - 標準偏差がゼロ、負、無限大の場合を含む境界挙動。
- `glm`（`spec/rstats-cs/functions/models/glm.json`）
  - formula/data-frame 形式と matrix 形式の二つの overload。
  - family と link の組み合わせ、および family オブジェクト内の入れ子オプション。
  - weights、offset、naAction、収束許容値、反復上限、factor coding。
  - formula 形式だけに存在する結果フィールド、収束状態、警告、モデル状態。

この検証で、当初のスキーマには不足していた入れ子オプション、family ごとに異なる選択肢、結果フィールドの条件付き存在、統計的制約と GUI 表示条件の分離を明示的に扱えるよう拡張した。共通型レジストリは 41 型となった。

検証スクリプトも入れ子オプションの型参照を再帰的に検査するようにした。現時点でカタログの 3 関数（tTest、dnorm、glm）について、全 overload の引数型、入れ子オプション型、結果フィールド型に未登録参照がないこと、および引数位置・IDと結果フィールドIDの重複がないことを確認した。

なお、この確認は仕様データの構造・参照整合性の確認であり、GitHub Actions 上での実行や JSON Schema Draft 2020-12 準拠バリデーターによる完全検証を意味しない。また、各仕様は引き続き `draft` であり、安定契約として確定したものではない。

### A.5 次の検証課題

1. JSON Schema の実バリデーターを導入し、3つの仕様を Draft 2020-12 として検証する。
2. TypeScript の公開宣言と rStats-CS の引数・既定値・戻り値の差分検出を追加する。
3. glm の family/link 条件、欠損値処理、formula 形式と matrix 形式の差異をテストケースと照合する。
4. GUI 条件式と統計的制約式を別々にパース・検証する仕組みを設計する。
5. 仕様からテストケースの入力・期待結果を生成する方法を検討する。ただし数値オラクルの根拠は既存 fixture / R oracle に保ち、仕様ファイルに根拠のない期待値を追加しない。


### A.6 Draft 2020-12 バリデーターの導入（2026-12-14）

初期の独自チェックだけでは JSON Schema のキーワード・制約・参照解決の妥当性を保証できないため、標準準拠バリデーターを検証経路に追加した。

- Ajv CLI **5.0.0** を採用。Ajv 8 系に基づき、JSON Schema Draft 2020-12 をサポートする。
- `npm run spec:validate` は、既存の rStats-CS 固有チェックを実行した後、カタログ・共通型レジストリ・全関数仕様を Draft 2020-12 として検証する。
- Ajv CLI は `npx` からバージョンを固定して呼び出す。rStats.js の実行時依存、公開 export、ビルド対象には追加しない。
- `package.json` のスクリプトだけを変更し、依存関係一覧と lockfile、計算コード、既存 API は変更しない。
- 仕様データをスキーマに照らす事前チェックで、GLM の入れ子オプションにある `notes` が関数スキーマで許可されていない不整合を検出した。オプション定義にも `notes` の文字列配列を許可するよう修正し、カタログ・共通型・3関数仕様すべての構造チェックが通ることを再確認した。

この変更を GitHub Actions で実行して初めて、3件の仕様がスキーマに適合するか確認できる。ローカル環境から GitHub Actions の実行ログを取得できていないため、CI 成功を確認済みとは扱わない。

### A.8 TypeScript 公開 export の照合基盤

`scripts/rstats-cs/check-exports.mjs` を追加した。package.json の `exports` に記載された型宣言エントリから対応する `src` のエントリポイントを特定し、TypeScript Compiler API で各モジュールの export symbol を解決する。カタログに登録された関数名が、少なくとも1つの公開エントリポイントから実行時値として export されていることを検査する。

照合対象は公開到達性に加えて、overload 数、各 overload の引数数・名前・位置・必須/任意の別まで拡張した。型だけの export を関数として誤認しないよう、alias 解決後に value symbol であることを確認する。package.json の公開 export を起点とするため、内部モジュールに存在するだけの関数は合格しない。

`npm run spec:validate` にこの照合を組み込んだ。TypeScript は既存の開発依存を利用し、新たな依存は追加していない。CI・ローカルでの実行結果は未確認であり、最後の一括検証で確認する。

### A.7 検証基盤の実装状況と次の作業（2026-12-14 更新）

この節の初版に記載した Ajv 導入、TypeScript 公開 API 照合、制約式 parser は後続節のとおり実装済みである。現在の `npm run spec:validate` は、bootstrap 検査、Ajv による Draft 2020-12 検証、schema regression probes、TypeScript Compiler API による公開 API / options / result / 直接 literal default 照合、制約式と UI 条件式の構文検査を順に実行する。

現在の自動照合範囲：

- カタログと関数仕様の ID・名前・ファイル参照、実装 symbol/source path の整合性。
- overload と引数の数・順序・名前・必須性、option の名前・必須性・基本型・有限文字列受理値・nested object 構造。
- 実装関数本体に直接記述された一部の literal default。
- object-shaped result のフィールド存在・基本型・明示された optionality、および単純な overload 条件。
- UI control の引数/option 参照、選択肢と acceptedValues、option prerequisite の参照。
- 制約式と UI 表示/有効条件の構文・識別子 allowlist。

次の段階では、次の項目を優先する。

1. scalar / vector / matrix / record の型形状と要素型を、言語非依存の共通型定義に沿って段階的に照合する。
2. helper 経由の default や条件付き default を、推測ではなく明示的な default metadata / source evidence に基づいて扱う。
3. error / warning 条件と既存テスト・fixture の対応を記録し、契約の説明漏れを減らす。
4. 仕様対象関数を増やし、分布・検定・回帰・モデルの異なる API 形状でスキーマを検証する。
5. 仕様由来の適合テストを追加する場合も、数値期待値は既存 fixture / R oracle などの根拠あるデータを参照する。統計計算を検証ツールに独自実装しない。

検証スクリプトは追加・変更されているが、ユーザーの Actions 利用枠を消費しないよう、この作業中はローカルテストも GitHub Actions も実行していない。現時点で検証成功とは扱わず、最終一括検証を保留している。

### A.9 TypeScript options-property comparison

The TypeScript Compiler API checker now inspects each overload's `options` parameter when the contract describes its properties (either as an `options` array or a `properties` map). It compares the property-name set and required/optional status. For contract types `number`, `integer`, `boolean`, and `string`, it also compares the corresponding TypeScript primitive category; `integer` is treated as a TypeScript `number` because TypeScript has no distinct integer primitive.

This is deliberately conservative. Semantic contract types (for example, family names, alternatives, vectors, matrices, and structured family specifications) are not inferred from TypeScript declarations. Accepted-value sets, numeric constraints, defaults, nested union branches, and result-field shapes remain separate checks. In particular, defaults must be sourced from explicit contract evidence and implementation behavior, not guessed from a TypeScript optional property. The checker reports mismatches; it does not modify runtime code or perform statistical calculations.

Validation remains deferred to the final batch run, as requested; no GitHub Actions workflow has been started.

### A.10 TypeScript result-field presence check

The API checker now also compares documented result-field IDs with the TypeScript return type for object-shaped returns. For union return types, a documented field is accepted when it is present on at least one constituent, which accommodates formula-specific result extensions. Scalar/vector returns are not treated as object records; their shape remains described by the language-neutral result contract.

This check currently verifies field presence only. It does not yet compare field types, optionality, conditional semantics, aliases, or nested record structures. These require explicit rules for discriminated unions and language-neutral type references; they must not be approximated by ad hoc JavaScript calculations or by assuming that a TypeScript type name proves statistical semantics. Runtime statistical calculations remain the responsibility of rStats.js itself.

Validation is still deferred to the final batch run. No Actions workflow has been started.

### A.11 Result-field primitive categories

For documented object result fields whose contract type is the primitive `number`, `integer`, `boolean`, or `string`, the checker now compares the TypeScript property category as well as field presence. As with options, `integer` maps to the TypeScript `number` category. Semantic IDs and vector/record types are not guessed from structural resemblance.

The check remains intentionally limited: it does not yet verify optionality, aliases, nested records, vector element types, or whether a conditional field is available under the correct overload. The next stage should formalize those rules from the contract schema before expanding the checker. No statistical formula or calculation is implemented in this validation tooling; calculations remain delegated to rStats.js.

No local tests or Actions workflows have been run; the full validation is reserved for the final batch as instructed.

### A.12 Declarative constraint-expression parser

A dependency-free parser now validates every `constraints[].expression` in all catalogue function specs. It implements the documented grammar (identifiers, numeric/string/boolean literals, comparisons, boolean operators, parentheses, and the three fixed predicates) and rejects property access, assignments, arbitrary calls, malformed syntax, and trailing tokens. The script includes valid/invalid parser probes and is part of `npm run spec:validate`.

This parser deliberately does not evaluate expressions. It is a syntax and allowlist boundary, not a constraint solver and not a statistical engine. It must never reimplement statistical calculations; any numerical evaluation in the future belongs to rStats.js. The current expression set in the three draft contracts is covered by the grammar.

The parser and its probes have not been executed in this session. As requested, all validation remains queued for the final batch; GitHub Actions has not been triggered.

### A.13 Option contract normalization and schema hardening

The two `tTest` overloads now express option descriptors through the same `options` array used by `dnorm` and `glm`, rather than the older untyped `properties` map. The function schema explicitly validates additional descriptor metadata already used by the contracts: unambiguous abbreviations, prerequisites, minimum/maximum bounds, inclusivity, and applicability. This preserves the existing semantics while making malformed metadata detectable.

The Ajv regression probe now mutates a canonical function contract in two additional ways and requires rejection: an unknown property inside an option descriptor, and a non-boolean `required` value. These are schema regression cases, not statistical tests. The bootstrap checker continues to verify unique nested option IDs and registered type references.

No tests have been executed; the final batch validation remains pending and no GitHub Actions have been triggered.

### A.14 Contract schemaの厳格化

受理値メタデータの配列要素を文字列に限定し、`acceptedTypes`、`allowedValuesBy`、GUI の選択肢にも同じ型制約を適用した。現行3仕様の受理値はすべて文字列であり、数値などを誤って混入させないための構造的検証である。また、エラー条件と警告条件のオブジェクトに `additionalProperties: false` を設定し、未定義フィールドを拒否する。

Ajv 回帰プローブには、受理値配列への数値混入とエラー条件への未定義プロパティ追加を拒否するケースを追加した。これは仕様文書の型安全性を高める変更であり、統計計算ロジックには触れていない。

まだ実行検証はしていない。最終一括検証まで Actions は起動しない。

### A.15 Overload 条件付き result field

GLM のように overload ごとに戻り値の構造が異なる関数では、共通の result 定義に含まれる全フィールドを各 overload に一律要求すると誤検出になる。そこで result field の `conditional` が単純な `overload == name` 形式の場合、該当 overload に限ってフィールド存在を照合するようにした。formula 専用フィールドは formula overload のみで確認し、matrix overload には要求しない。

この段階では上記の単純な条件形式だけを認識する。任意の条件式を評価したり、統計計算を実行したりはしない。条件式の一般化は別途文法を定義してから行う。

### A.16 制約式の符号付き数値リテラル

制約式パーサーが正負の符号を持つ数値リテラル（小数・指数表記を含む）を扱えるようにした。単項符号は数値リテラルの直前に限り、任意の式に対する単項演算には拡張していない。回帰用の有効式に負の指数表記を追加した。

### A.17 受理値と nested option の型照合

TypeScript Compiler API チェッカーを拡張し、TypeScript 側の型が有限の文字列リテラル union として表現される場合、仕様書の `acceptedValues` を照合するようにした。仕様側が `acceptsUnambiguousAbbreviations` を明示する場合は、仕様の完全名が TypeScript の受理集合に含まれることを確認し、略語の追加分は許容する。それ以外は受理値集合の一致を要求する。型が広い `string` やオブジェクトとの union の場合は推測せず、この比較をスキップする。

さらに、`options` の中にネストしたオブジェクト定義がある場合、TypeScript の object constituent からプロパティ名、必須性、基本型カテゴリを照合する。GLM の family specification を対象とし、文字列 family 名との union はオブジェクト部分だけを検査する。統計的な意味や制約式の真偽は推論しない。

### A.18 ネストした受理値集合の照合

ネストした option record 内の `acceptedValues` も、TypeScript の有限文字列リテラル union と照合するようにした。これにより GLM family specification の variance など、入れ子になった設定値の集合も契約と型宣言の間で検出できる。広い string 型や複数の異なる構造を持つ union は引き続き推測せずスキップする。

### A.19 カタログ・UI参照の整合性

bootstrap validator に以下の横断検査を追加した。

- カタログの関数名と仕様書の `function.name` が一致すること。
- overload ID が仕様書内で一意であること。
- 引数 position が配列順と一致し、1 から連続していること。
- UI control の `argument` が実在する引数または option（`options.foo` 形式を含む）を参照すること。ネストした option も参照候補に含める。

これらは宣言的な仕様データの整合性検査であり、実行時コードや統計計算には介入しない。

### A.20 パス検証のクロスプラットフォーム化

bootstrap validator の spec root containment check を、`/` の文字列 prefix 比較から Node.js の `path.relative` / `isAbsolute` / `sep` による判定へ変更した。Windows の区切り文字でも正しく動作し、root 外へのパス参照を引き続き拒否する。

### A.21 option 定義の単一形式化

現行3仕様の確認により、旧形式の `argument.properties` map は使用されていないことを確認した。曖昧な二重表現を残さないため、function schema からこの未使用フィールドを削除し、全 option を `options` 配列に統一した。TypeScript checker と UI control 参照検査からも旧 map の fallback を削除した。これにより option descriptor の必須 ID・型・必須性などを一貫して schema 検証できる。

### A.22 overload-level constraint schema の統一

overload に直接付与する `constraints` が、option の `constraints` と異なり自由形式の object として扱われていたため、共通の `$defs/constraint` を参照するよう統一した。回帰プローブでは、正しい overload-level constraint が受理されることと、未知フィールドを追加したものが拒否されることを両方確認する。

### A.23 制約式 validator のパス境界

制約式 validator にも bootstrap validator と同じ spec root containment check を追加した。カタログに記載された spec path が root 外を指す場合、ファイルを読み込む前に拒否する。validator を単独実行した場合も同じ境界を守る。

### A.24 discriminated union の誤照合防止

nested option 型に複数の object constituent がある場合、プロパティ集合を単純に合成すると、別 variant のフィールドを同時に必須と誤認する可能性がある。checker は object constituent がちょうど1つの場合に限って nested record を照合し、複数 variant は未対応としてスキップする。現行 GLM family specification は単一 object constituent のため対象となる。

### A.25 複数 object union の result shape を保守的に扱う

result checker も nested option checker と同様、戻り値が複数の object constituent を持つ union の場合は field 照合をスキップする。複数 variant のフィールド集合を合成してしまうと、各 variant で常に存在するかのような誤った判定をするためである。現行 GLM は overload ごとに別の戻り値型を宣言しているため、各 overload の単一 result type を個別に照合できる。

### A.26 string/object union の受理値照合

有限文字列 union と object variant の union（GLM の family 名または family specification、link 名または power-link object）について、object constituent を除外して文字列値集合を抽出するようにした。文字列側の集合が有限リテラルである場合に限り、仕様書の `acceptedValues` と照合する。広い `string` を含む型など、有限集合を保証できない型は従来どおりスキップする。

### A.27 TypeScript implementation metadata の実在確認

bootstrap validator は `implementations.typescript.status` が `implemented` の関数について、実装 symbol がカタログ関数名と一致すること、source path が repository root の内側にあること、指定ファイルが実在することを検査する。仕様書に記載された実装対応表が、実際の TypeScript ソースと乖離するのを防ぐ。

### A.28 実装ソースからの runtime export 照合

TypeScript API checker は `implementations.typescript.source` を TypeScript Program 内で解決し、そのモジュール自身が `implementations.typescript.symbol` を runtime value として export していることも確認する。bootstrap のファイル実在検査だけでなく、仕様書の symbol と実装モジュールの実際の export の対応を照合する。

### A.29 public entry point と実装 symbol の同一性

実装ソースが宣言 symbol を export するだけでなく、package entry point の public export が同じ TypeScript symbol に解決されることも確認する。名前が偶然一致する別関数や、誤った実装ファイルへの参照を検出する。

### A.30 result field の optionality と条件式の保守的処理

result field schema に任意の boolean `required` を追加し、TypeScript API checker が指定された場合に property の optionality と照合する。tTest の継承 result type で optional な `parameterName`、`estimateNames`、`nullValueName`、GLM の `naAction` と `formulaInfo` を明示した。

GLM result contract には TypeScript の公開 result interface に存在する `usedRows`、`inputRowCount`、`fitOptions` も追加し、`boolean-vector` を共通型として登録した。これらは計算を追加するものではなく、返却フィールドの記述を型定義に合わせる変更である。

また、checker は `overload == name` 以外の `conditional` を無条件として誤処理しない。未対応条件は評価せず、その field の自動照合をスキップする。条件式の意味を推測して誤検出するよりも、未対応範囲を明示する方針とした。Ajv 回帰プローブには result field の `required` が boolean 以外なら拒否するケースを追加した。

未実行検証のまま。最終一括検証まで Actions は起動しない。

### A.31 実装内に直接記述された option default の照合

TypeScript Compiler API checker に、実装関数本体から直接読み取れる literal default の抽出を追加した。現段階で対象とするのは、`options` の object destructuring default と、`options.name ?? literal` の形である。文字列・数値・真偽値・null、および符号付き数値 literal を扱い、仕様書の `default` と値を比較する。実装側に直接 default があるのに仕様書が省略している場合も不一致とする。

helper function 内で与えられる default、関数呼び出しの戻り値、条件式や計算式による default は推測しない。複数の異なる literal default が同じ option に現れる場合も曖昧として照合対象から外す。これは意図的な保守性であり、未解析の helper semantics を統計計算や独自ロジックで再現しない。既存の dnorm の destructuring default と tTest の直接指定 default のうち抽出可能な項目が対象となる。

この checker はソースを静的に読むだけで、実行も統計計算も行わない。未実行検証のまま、最終一括検証まで Actions は起動しない。

### A.32 UI 条件式の DSL 検証

制約式 parser を拡張し、interface control の `visibleWhen` と `enabledWhen` も構文検査する。現行の条件は `overload == formula` / `overload == matrix` なので、識別子を `overload` と当該仕様書に定義された overload ID、および boolean/null literal に限定した。構文解析のみで、条件式の評価や GUI の動作実行はしない。回帰プローブには既知 overload 条件の受理と、未知 overload ID・property access の拒否を追加した。

さらに UI control の option 参照は `options.foo` / `options.foo.bar` の完全修飾形式のみを有効とし、誤った裸の option ID を受理しないようにした。

### A.33 constraint expression の識別子 allowlist

構文だけでなく識別子も検証するようにした。制約式で利用できる変数は現行 DSL の `value` に加え、関数間・option 間条件を記述するための `family` と `link` に限定し、固定 predicate 名以外の関数呼び出しは引き続き拒否する。未知の識別子を比較式や predicate 引数に使った場合も失敗する。回帰プローブに `unknown > 0` と `allFinite(unknown)` を追加した。

この段階でも式は解析するだけであり、変数の値を取得したり条件を評価したりしない。

### A.34 UI 選択肢と acceptedValues の同期

bootstrap validator は interface control の `options` 配列と、対応する全 overload の `options.foo` contract descriptor の `acceptedValues` を順序も含めて照合する。UI だけに存在する選択肢や、契約に存在するのに UI から選べない値を検出する。acceptedValues が定義されない自由入力・オブジェクト型 control は対象外とする。

### A.35 option prerequisite の参照整合性

option descriptor の `requires` が参照する引数 ID を、同じ overload の全引数集合と照合する。引数の宣言順に依存せず、nested option に prerequisite が追加された場合も再帰的に検査する。未知の引数を prerequisite として記述した契約は bootstrap 段階で失敗する。

### A.36 accepted value / UI choice の重複拒否

function schema の `acceptedValues`、`acceptedTypes`、interface control の `options` に `uniqueItems` を設定した。意味上集合として扱う値に重複があると UI 表示や適合判定が曖昧になるためである。Ajv 回帰プローブでは tTest の acceptedValues に重複値を追加した文書が拒否されることを確認対象に加えた。

### A.37 vector / matrix の要素形状照合

TypeScript checker に、共通型 ID が明確な vector / matrix の構造照合を追加した。数値・整数・文字列・boolean vector は配列/tuple の要素型を確認し、数値 vector では JavaScript numeric typed arrays も許容する。matrix と integer-matrix は二次元配列の行要素型を確認する。これにより GLM の係数・予測値・警告・formula metadata、tTest の信頼区間、GLM の `usedRows` などの形状を静的に照合する。

整数 vector/matrix は TypeScript 上では number 配列として表現されるため、整数値であること自体は保証しない。意味的な型や特殊な container、scalar/vector union は引き続き自動推測しない。計算や値の検査は行わない。

### A.38 public entry point mapping の fail-closed 化

package.json の各 public export（`./package.json` を除く）について、型宣言 target から `src` の entry point を導出できない場合や、TypeScript Program に source file / module symbol が存在しない場合は checker を即時失敗させる。従来のように該当 entry point を黙って skip し、別の export から関数が見つかったことで検査を通過することを防ぐ。

### A.39 default metadata の基本整合性

bootstrap validator は argument / option descriptor の default について、型が明確な `number`・`integer`・`boolean`・`string` をそれぞれ有限数値・整数・真偽値・文字列として検査する。また `acceptedValues` がある場合、default がその集合に含まれることを確認する。semantic type の default は、acceptedValues が定義されている場合の集合照合にとどめ、型を推測しない。nested option も再帰的に検査する。

### A.40 error condition kind の列挙制約

function schema の error condition `kind` を `Error`、`TypeError`、`RangeError`、`SyntaxError` に限定した。現行3仕様の宣言値を確認したうえで、未知の例外クラス名が typo や架空の runtime error として紛れ込まないようにする。Ajv 回帰プローブに未対応の kind を拒否するケースを追加した。


### A.41 既存テスト・fixture・R oracle への追跡可能性

各関数仕様に任意の `verification` セクションを設け、既存のテスト、fixture、R oracle
スクリプトへの repository-relative path を記録した。初期3仕様について、tTest は
`test/ttest.test.ts`・`test/fixtures/tTest.json`・`oracle/ttest.R`、dnorm は
`test/fuzz1351-distributions-dpq.test.ts` と退化境界テスト・`test/fixtures/dnorm.json`・既存 DPQ oracle、
GLM は `test/glm.test.ts`・`test/fixtures/glm.json`・通常および退化ケースの oracle
を関連付けた。

bootstrap validator は参照先の実在、repository root containment、カテゴリ内重複を検査する。
これらは既存資産への索引であり、未確認のテストカバレッジや数値期待値を新設・推測しない。
統計計算の実行やテスト実行は行っていない。


### A.42 verification metadata の schema 回帰と参照カテゴリ

verification metadata の schema 回帰プローブを追加し、カテゴリ値が配列でないケース、同一カテゴリ内の重複 path、未知のカテゴリを拒否対象とした。また tTest / GLM の oracle script が source する共有 helper も参照一覧に含め、fixture 生成経路の依存関係をたどれるようにした。

bootstrap 側では tests は `test/`、fixtures は `test/fixtures/`、oracle は `oracle/` 配下に限定する。さらに symlink 解決後の実パスが repository root と宣言カテゴリのディレクトリ内にあり、通常ファイルであることを確認する。検証コマンド自体は未実行。


### A.43 pAdjust の第4仕様追加

既存の TypeScript API、TSDoc、fixture、Vitest suite、R oracle を参照し、4つ目の draft contract として
`pAdjust` を追加した。method の8種類、`fdr` alias、unambiguous abbreviation、NaN の位置保持、
`n` の既定値と境界、Hommel 固有の整数・上限条件、R との既知差を契約に記録した。

既存の `test/padjust.test.ts`、`test/fixtures/pAdjust.json`、`oracle/padjust.R` および共有 oracle helper
を verification metadata に登録した。共通型 registry と catalog も更新した。数値期待値の新規作成や
統計計算コードの変更は行っていない。検証コマンドは未実行。


### A.44 primitive overload と options record の union 照合

`pAdjust` の options 引数は options record と method string の union である。既存の option-property checker は union 全体の共通プロパティだけを見ていたため、object と primitive の union で record の項目を見失う。checker を修正し、union に object constituent がちょうど1つある場合、その object constituent だけを照合するようにした。複数の object variant は引き続き誤って合成せず skip する。これは静的な型照合のみであり、実行時動作や統計計算には触れない。


### A.45 shapiroTest の第5仕様追加

Shapiro-Wilk 正規性検定 `shapiroTest` を第5の draft contract として追加した。公開 API と実装から、
NaN 除外後の標本数 3〜5000、有限値要件、全値同一の拒否、W 統計量と p 値、返却されない htest
共通フィールドの optionality を記述した。既存の Vitest suite、R fixture、SciPy core fixture、および
退化データ用 R oracle を参照先として登録した。

この追加は仕様・カタログ・既存検証資産への索引のみであり、統計計算コードや fixture の数値を変更していない。


### A.46 5仕様の静的参照整合性レビュー

catalog に登録された5仕様を Git tree と照合した。各 specification file と TypeScript implementation source が存在し、
参照している common type ID はすべて registry に定義され、verification の test / fixture / oracle path もすべて
repository 内に存在することを静的に確認した。これは JSON Schema・TypeScript checker・Vitest・R oracle の実行結果ではない。
GitHub Actions とローカルのテスト実行は引き続き保留し、統計計算コードには変更を加えていない。


### A.47 binomTest の第6仕様追加

exact binomial test の `binomTest` を第6 draft contract として追加した。scalar success count + trial count と
`[successes, failures]` pair の2形式、第二引数への options 配置、count の整数・範囲条件、帰無確率と
alternative / confidence level、probability-ordering による両側 p 値、Clopper-Pearson 区間を記録した。

既存の `test/htest-basic.test.ts`、`test/fixtures/binomTest.json`、fuzz および退化ケースの R oracle を
verification metadata に登録し、共通型 registry と catalog を更新した。新しい数値期待値や計算コードは作成していない。


### A.48 6仕様の静的整合性確認

catalog の6仕様について、JSON document の読み取り、各 spec / implementation source の Git tree 上の存在、
参照 common type ID の解決、verification path のカテゴリ prefix と実在を静的に再確認した。6件すべてで
未解決 type と参照先欠落は見つからなかった。これは実行時の schema / TypeScript / Vitest 検証の代替ではない。
ローカルテストと Actions は実行していない。


### A.49 共通型 registry の vector / matrix 要素型の明示

共通型 registry の vector / matrix 定義に scalar type ID の `elementType` を追加した。numeric / integer / string / boolean の各 vector、numeric / integer matrix、および count pair を明示的に分類する。scalar・record・semantic union にはこの属性を付けず、複合的な受理形状を単純な配列型へ誤って縮約しない。

JSON Schema は vector / matrix に `elementType` を必須とし、それ以外の kind では禁止する。bootstrap validator は参照先が registry に存在し、かつ scalar kind であることを確認する。Ajv regression probes に欠落・誤配置ケースを追加した。これは言語非依存の型メタデータ整備であり、runtime API・統計計算・数値 fixture は変更しない。


### A.50 TypeScript shape checker の registry 駆動化

TypeScript API checker の vector / matrix 要素型対応表をコード内の重複定義から共通型 registry 由来へ変更した。各 vector / matrix type ID の期待要素カテゴリは `elementType` を参照し、integer は TypeScript の number 表現へ対応付ける。今後、新しい共通 vector / matrix 型を追加した際に checker 側の別表を更新し忘れる不整合を減らす。

これは既存の静的型形状チェックの情報源を統一する変更であり、型の意味を TypeScript から推測したり、runtime・統計計算を変更したりしない。検証実行は最終一括検証に留保する。


### A.51 semantic union の参照可能な variant の明示

共通型 registry の semantic 型のうち、既存の説明から構成要素が明確な10型に `variants` を追加した。numeric vector と options record の union、scalar と vector の union、matrix と vector の union、GLM family name と family specification、integer count と count pair などを共通型 ID の参照として表現する。

JSON Schema は `variants` を semantic kind に限定し、2件以上の一意な文字列 ID を要求する。bootstrap validator は各参照先の registry 登録を確認する。Ajv regression probe は schema 単体で検査できる variant 数の下限を対象とし、他ファイル参照の解決は bootstrap 側の責務として分離する。variant に列挙値・undefined・null・関数固有の条件を含む semantic type は無理に分解せず、既存の自然言語 description を維持する。variant の記述は意味の完全な機械化ではなく、共通型同士で構成される部分の参照可能化である。


### A.52 semantic variant graph の循環検出

semantic type の `variants` 参照を有向グラフとして扱い、semantic type 間の循環参照を bootstrap validator で拒否するようにした。参照先の存在確認だけでは、自己参照や複数型を経由した再帰 union が通過し、後続の仕様解釈や型展開を停止できなくなる可能性があるためである。

DFS の visiting / visited 状態で循環を検出し、検出時は参照経路をエラーに含める。現在の registry に循環は存在しない。これは仕様メタデータの健全性検査であり、型展開や統計計算は行わない。


### A.53 semantic variant registry の追加整備

残る semantic 型を監査し、構成要素を既存型または明確な record として表現できる3型を追加した。

- `numeric-vector-or-column-name`: numeric vector / string column name
- `p-adjust-options-or-method`: 新設した `p-adjust-options` record / p-adjust-method
- `glm-link`: string link name / 新設した `glm-power-link` record

これにより pAdjust の options record と GLM power-link object が registry 上で独立した共通型 ID を持つ。record の内部フィールドや列挙値は関数固有契約の記述を正とし、ここでは variant の大枠のみを登録した。


### A.54 semantic type の有限文字列 domain を明示

有限の文字列値集合を持つ semantic type について、`acceptedValues` を追加した。

- alternative-hypothesis: `two.sided` / `less` / `greater`
- na-action: `omit` / `exclude` / `fail`
- p-adjust-method: 8つの正式 method 名

JSON Schema は空でない一意な文字列配列を要求し、Ajv regression probe で空配列と scalar への誤配置を拒否する。bootstrap validator も semantic kind 以外での指定を拒否する。p-adjust-method の unambiguous abbreviation は正式値集合とは別の受理規則であり、各関数契約に記述された abbreviation の規則を維持する。ここでの acceptedValues は canonical domain の列挙であり、すべての入力表記を列挙したものではない。


### A.55 共通 numeric vector から関数固有の NaN 意味を分離

`numeric-vector` と `sample-vector` の共通型 description から、NaN を missing とする関数固有の説明を取り除き、欠損・非有限値の扱いは consuming function が定義すると明確化した。従来の共通説明は tTest の挙動を型全体へ一般化しており、Shapiro-Wilk の NaN 除外、GLM の行単位 naAction、dnorm の NaN 伝播などと混同する余地があった。

該当する関数契約では、tTest の sample x/y、shapiroTest の x、GLM matrix form の x/y に `allowNaN: true` を明示し、説明文に各関数の欠損処理を記載した。dnorm の NaN 伝播は既存の契約記述を維持する。これは入力契約の局所化であり、runtime behavior の変更ではない。


### A.56 固定長 vector と semantic variant の TypeScript 照合

`count-pair` に固定長 `length: 2` を追加し、vector の固定長を共通型 registry で表現できるようにした。JSON Schema と bootstrap validator は、正の整数であること、および vector 以外に指定されないことを検査する。Ajv regression probe にゼロ長と scalar への誤配置を拒否するケースを追加した。

TypeScript API checker は、引数・option・結果フィールドの共通型 ID を参照し、registry に記載された scalar / vector / matrix と semantic variant のうち、静的に表現可能な形状を照合する。`number-or-count-pair` では scalar number または要素数2の tuple を要求し、一般配列を固定長 pair と誤認しない。record の構造、関数固有の数値条件、variant に含まれない意味は推測せず、照合対象外として明示的に残す。

これは共通仕様と静的 checker の強化であり、公開 runtime API・統計計算・fixture は変更しない。実行テストはこの作業段階では未実施。


### A.57 共通 record のフィールド構造を明示

`p-adjust-options` と `glm-power-link` について、共通型 registry に record field metadata を追加した。前者は optional な `method` / `n`、後者は required な `power` を持つ。各 field は共通型 ID と requiredness を参照し、JSON Schema と bootstrap validator が field descriptor、重複 ID、型参照を検査する。

TypeScript checker は record variant の field 名・requiredness・宣言された field type を照合し、余分な field も検出する。これにより `p-adjust-options-or-method` と `glm-link` の object variant の一部を、単なる説明文でなく機械検査可能な構造として表せる。record metadata を持たない既存 record は推測で補完せず、従来どおり未検査とする。


### A.58 shared type reference graph の全体循環検出

従来の semantic variant 間だけの循環検出を、semantic `variants` と record `fields` の両方を辺として扱う shared type reference graph 全体へ拡張した。record field が semantic type を参照し、その variant が元の record に戻るような複合循環も拒否する。

これは型の再帰展開を安全にするための metadata validation であり、現在の registry に循環はない。実行テストは未実施。


### A.59 semantic acceptedValues の TypeScript literal union 照合

共通型 registry の有限文字列 domain を TypeScript の literal union と照合するようにした。実際の TypeScript 型が literal union として表現されている場合、registry の canonical acceptedValues がすべて含まれることを検査する。string intersection などで広い string 型に拡張された場合は、静的に証明できないため skip する。略記を許す関数固有の入力規則を、canonical domain だけで誤って狭めない。

これにより `glm-family-name`、`quasi-variance`、`na-action` などの列挙型を静的に照合できる。


### A.60 binomial options と GLM family record の構造化

`binomial-test-options` に p / alternative / confLevel、`glm-family-spec` に family / link / variance / theta / thetaEstimated の field metadata を追加した。さらに `glm-family-name` と新設 `quasi-variance` の canonical acceptedValues を登録した。

これにより binomTest の options object と GLM の family object について、record field の存在・必須性・型参照が共通型 registry から追跡できる。TypeScript checker は既存の record-field 検査を通じて object structure を確認し、有限 literal union は canonical acceptedValues の包含を確認する。runtime の入力許容範囲や統計計算には変更を加えない。

### A.61 残る公開 option record の構造化

t-test-options と distribution-density-options に全 option field を追加し、glm-options と glm-formula-options にもそれぞれの公開 TypeScript interface に対応する field metadata を追加した。t-test の formula form に固有の欠損処理は、新設 t-test-na-action の omit / fail として分離した。

これにより6つの draft function contract で参照する主要な option record のうち、共通型 registry が定義する field 構造をより広く機械照合できる。formula / matrix GLM の weights・offset の型の違いも別 record に保持し、両者を一つの曖昧な options 型へ統合しない。runtime API と統計計算には変更を加えていない。

### A.62 matrix/vector union と readonly input の静的照合

TypeScript checker の vector shape 判定を union constituent ごとに行うようにし、MatrixInput の各 row が readonly number[] または Float64Array の union である公開型を正しく扱えるようにした。GLM matrix overload の predictor / response は matrix と vector の union であり、matrix row 自体にも複数の許容表現があるため、単一の array element type として判定すると誤検出する。

現在の6仕様について common type ID の参照解決、vector/matrix elementType、fixed length、record field type、semantic variant、reference graph の循環を再点検した。静的 registry checks では unresolved reference と cycle は見つからなかった。これは GitHub 上の内容を使った静的確認であり、Ajv / TypeScript checker / Vitest を実行した結果ではない。
### A.63 generic parameter の constraint に基づく shape 照合

dnorm の入力は Vectorizable constraint を持つ generic parameter で宣言されている。checker が generic parameter 自体を array / scalar として判定すると、実際の許容形状を認識できないため、TypeScript Compiler API から base constraint を取得して共通型照合へ渡すようにした。これにより generic API の型変数名や型パラメータの存在を理由に、vectorized input の静的照合が誤って失敗しない。

constraint が取得できない場合は従来どおり未判定として扱い、実装から型を推測しない。
### A.64 optional union を含む record / matrix shape の照合

optional parameter や optional record field は TypeScript 上で undefined を含む union として現れる。record checker と matrix checker が union 全体を単一 object / array として扱わないよう、nullish constituent を除いた各実体型を個別に検査するようにした。semantic union の acceptedValues 判定は literal union 全体を必要とするため、そちらの既存経路は維持し、record / matrix の形状判定に限定して union を展開する。

これにより tTest / pAdjust / binomTest / glm / dnorm の optional options を含む宣言を、undefined の存在だけで誤って拒否しない。
### A.65 option metadata の optional default と overload 共通 interface の整合

function contract の option descriptor で required が省略された場合は optional と解釈するよう、TypeScript checker の requiredness 比較を修正した。また、複数 overload が同じ options interface を共有しながら overload ごとに有効な option subset を記述する場合、別 overload で宣言済みの property を未文書化 property と誤判定しないようにした。tTest の formula form における paired 指定は、既存の error condition により拒否される挙動を維持する。

tTest の naAction を string から専用 semantic type t-test-na-action に変更し、omit / fail の有限 domain を共通型 registry と揃えた。
### A.66 binomTest options descriptor の明示

binomTest の p / alternative / confLevel を options descriptor として追加し、型・optional 性・default・alternative の canonical acceptedValues と abbreviation 規則を機械可読化した。既存の binomial-test-options record fields と対応させ、option object の公開 interface と関数契約を同じ registry 参照で照合できるようにした。

second argument n に options object を渡す overload 位置の受理は引き続き argument type と semantic variant で表現し、同じ option fields を重複記述しない。
### A.67 result container type の静的照合

function contract の result.type も TypeScript return type と照合するようにした。現在の対象では pAdjust の numeric-vector result が具体的な配列形状として検査対象になる。generic conditional return type の dnorm は TypeScript が型変数に依存した条件型として保持するため、checker は条件型を無理に展開せず未判定とする。test-result / glm-result のように共通 record fields が未定義の result record も推測しない。

result field ごとの既存チェックは維持し、container type と field metadata を別々に検査する。
### A.68 record schema regression の境界ケース追加

common-types schema の regression probes に、空の record fields 配列と type 参照を欠く field descriptor を拒否するケースを追加した。既存の probe と合わせ、record kind の限定、field requiredness の boolean 制約、field type の必須性、空配列の禁止を個別に検査できる。

これらは schema mutation に対するテストケース追加であり、Ajv CLI 自体の実行は未実施。
### A.69 function option descriptor と shared record の cross-file 整合検査

bootstrap validator に、function contract の option descriptor と common-types registry の record fields を照合する検査を追加した。semantic union の variants をたどり、対応する record field の ID・type ID・requiredness を比較する。nested options も field type から再帰的に照合する。overload ごとの option subset は許容し、共通 interface に存在する未使用 field を各 overload で重複宣言させない。

これにより仕様ファイルと共通型 registry の二重記述が drift した場合、schema 検証後の bootstrap 段階で検出できる。現在の6仕様で確認した38 option field descriptor は共通 record metadata と一致している。
### A.70 bootstrap validator の mutation test suite

shared type registry の cross-file invariant を回帰テストできるよう、bootstrap validator を一時的な最小 repository copy 上で実行する mutation test suite を追加した。canonical registry の受理に加え、未知の record field type、record と semantic variant をまたぐ循環、重複 field ID、不正な固定長、未知の elementType、未知の semantic variant を拒否することを確認する構成である。

テストは実 repository のファイルを変更せず、一時ディレクトリを finally で削除する。npm run spec:validate に組み込んだが、現時点では CI / Node 実行は未実施。
### A.71 option acceptedValues と semantic domain の照合

option descriptor の acceptedValues も、参照する共通 semantic type の acceptedValues と照合するようにした。semantic union の場合は variants をたどり、有限 domain を持つ variant が一つあれば、その canonical value list と option descriptor が一致することを確認する。glm family name のように string と record の両方を持つ union も扱う。string 型全体など registry に有限 domain がない場合は推測しない。

bootstrap mutation suite に domain の一部を欠落させる mutation を追加し、function contract と shared semantic type の不一致を検出する構成にした。
### A.72 shared type / function contract の最終静的照合

現行 registry と6つの function spec を横断し、共通 type ID の解決、vector/matrix elementType、固定長 vector、record field 参照、semantic variant、循環の有無を再確認した。さらに option descriptor と record fields の type / requiredness を48項目、finite semantic domain と option acceptedValues の一致を12項目照合し、不一致は見つからなかった。

この照合は取得した GitHub 文書を対象にした静的チェックである。bootstrap mutation suite、Ajv、TypeScript Compiler API checker、Vitest、CI はまだ実行していない。
### A.73 malformed record metadata の fail-closed 化

bootstrap validator の record field descriptor 検査を厳格化し、null / 配列 / 不正な id・type・required を安全に拒否するようにした。reference graph traversal と option cross-check も malformed field entry に遭遇して例外終了せず、検査エラーとして扱う。mutation suite に null field descriptor の拒否ケースを追加した。

正常な registry の意味や runtime API は変更していない。
### A.74 acceptedValues variant の個別 literal 判定

semantic type の variants を照合する際、有限 acceptedValues を持つ variant に対して TypeScript union の各 constituent が個別に渡されるケースを扱うようにした。単一 string literal は canonical domain への所属を判定し、union 全体として渡された場合は canonical domain が union に含まれることを確認する。これにより GlmFamilyName の literal union が glm-family-name-or-spec の record alternative と共存しても、各 family literal を誤って拒否しない。

string 全体や略記を含む広い型については、静的に証明できない部分を従来どおり未判定とする。
### A.75 TypeScript shape checker の unknown propagation

semantic union の shape 照合で、ある variant が静的に判定不能であることを「一致」と同一視しないようにした。各 union constituent について、確実に一致する variant があれば一致、すべての variant が不一致なら不一致、どれも確定できず一つ以上が未判定なら未判定を返す。record field の型照合も同様に未判定状態を保持する。

これにより broad string や未記述の record alternative を誤って「検証済み」と扱わない。checker の集計には静的に表現できなかった shape check 数を明示し、README にも判定不能の扱いを記載した。
### A.76 function contract metadata drift の mutation coverage

bootstrap mutation suite に function spec 側の mutation を追加した。pAdjust の method option について、shared record field と異なる type、requiredness、acceptedValues を与えた場合に validator が拒否することを検査する。テストごとに元の spec JSON を保存し、成功・失敗にかかわらず finally で復元するため、一時 repository 内の canonical spec は汚染されない。

これにより common-types 側の不正値だけでなく、function contract 側の二重記述が drift した場合も回帰テストできる。
### A.77 mutation test 間の fixture isolation 修正

shared registry の mutation tests が最後の mutation 状態を残したまま function spec の mutation tests に進まないよう、spec 側のテスト群の直前に canonical registry を復元するようにした。これにより acceptedValues mismatch の検査が registry mutation の残骸によって偶然通過する false positive を防ぐ。

各 spec mutation 自体も元ファイルを finally で復元する。
### A.78 bootstrap mutation suite の JSON fixture newline 修正

function contract mutation 用の一時 JSON を書き出す際、改行エスケープが二重になって JSON の末尾に文字列 `\\n` が残る問題を修正した。JSON.stringify の出力に通常の改行を一つ付ける形に統一し、診断メッセージの改行も修正した。

これにより option type / requiredness / acceptedValues の drift tests が、JSON parse error ではなく意図した validator invariant を検査する。
### A.79 shared record に存在しない option ID の mutation coverage

function contract が shared record に存在しない option ID を追加した場合の拒否テストを追加した。これにより type / requiredness / acceptedValues の不一致だけでなく、共通 record のフィールド名と function contract の option ID の不一致も検出対象になった。

option descriptor の部分集合は引き続き許容し、宣言された option が shared record の field と一致することを検査する。
### A.80 overload ごとの resultType と GLM 戻り値 record

function contract の overload に optional `resultType` を追加した。未指定なら従来どおり function-level `result.type` を使い、指定時は common-types registry の型 ID を参照する。schema / bootstrap validator / TypeScript checker を連動させ、未知の result type ID は拒否する。

GLM formula overload は `glm-formula-result`、matrix overload は `glm-result` を宣言した。両 record に TypeScript の戻り値 interface の field metadata を定義し、`glm-model-state` と `na-action-info` も構造化した。これにより coefficients・fit diagnostics・stored model・missing-row metadata・formula-only fields の型、optional/required、nested record shape を静的照合できる。QR object と FormulaModelInfo の内部構造はまだ共通型で十分に表現していないため、その部分は unverified のまま残す。

mutation suite に未知の overload resultType ID を拒否するケースを追加した。
### A.81 resultType schema probe と Ajv fixture newline の修正

function schema regression suite に overload `resultType` が文字列以外の場合の拒否テストを追加した。同時に既存の common-types mutation fixtures 4箇所で JSON 末尾に literal `\\n` を付加していた二重 escape を修正し、正常な JSON 文書を Ajv に渡すようにした。これにより schema probe が JSON parse failure ではなく対象 schema の invariant を検査する。

test-bootstrap suite の function-spec mutation fixtures と同じく、JSON.stringify の末尾には通常の改行を付ける。
### A.82 formula / data-frame の TypeScript shape 検査

common type kind `formula` は TypeScript string と照合し、`table` は string index signature の値が許容列型（number / string / boolean / null の配列、または Float64Array）であることを確認する checker を追加した。これにより GLM formula overload の formula 引数と data-frame 引数も静的 shape 検査対象になった。

data-frame の行数一致や列間の意味的制約までは TypeScript 型だけでは証明できないため、検査対象は列コンテナの静的型に限定する。
### A.83 GLM result record と TypeScript interface の field inventory 照合

GLM の戻り値・formula 追加情報・内部 model state・missing-row metadata の4 record について、TypeScript interface の property 名と optionality を静的に棚卸しし、registry の field descriptor と比較した。照合結果は 24 / 24、34 / 34、13 / 13、3 / 3 fields で、欠落・余分・requiredness 不一致はなかった。

この比較は property 名と optionality の inventory 照合であり、型の実際の適合判定は TypeScript Compiler API checker の CI 実行で確認する必要がある。
### A.84 formula type matcher の未判定伝播

formula-kind の型照合でも、TypeScript の型分類が未確定の場合を不一致と誤判定しないようにした。string と確定できる場合だけ一致、別の primitive category と確定できる場合は不一致、union / generic 等で分類不能の場合は未判定とする。
### A.85 recursive record / typed map の共通型表現

QR decomposition と formula prediction metadata を機械照合するため、common type に `map` kind と map value type、vector の record/semantic `itemType` を追加した。vector は従来の scalar `elementType` か非 scalar `itemType` のどちらか一方を宣言する。map は string-keyed index signature の value type を宣言する。

formula AST / expression AST / stored call state / FormulaModelInfo / QR decomposition を record と semantic union で構造化した。FormulaNode と Expr は再帰的な AST であるため、record field を経由する再帰参照は許容し、semantic variants 自体の循環だけを禁止する。これにより再帰データ構造を表現しつつ、union 定義の直接循環は検出できる。

bootstrap mutation suite に semantic variant cycle、未知の vector itemType、未知の map valueType の拒否ケースを追加した。
### A.86 QR / FormulaModelInfo / AST record inventory

TypeScript source の property inventory と common-types record を照合した。QR decomposition は6 fields、FormulaModelInfo は9 fields、PolyCoefs は4 fields で、各フィールド名と optionality に不一致はなかった。FormulaNode の各 discriminated variant と CallState の各 variant も、対応する record field inventory を確認した。

checker は QR の undefined union、FormulaModelInfo 内の string-keyed maps、DataFrame table、再帰 AST、record item arrays をそれぞれの共通型定義に基づいて検査する。再帰の深さ自体を静的に証明するものではないため、再帰辺に到達した部分は未判定として集計する。
### A.87 hypothesis-test result records と有限 domain の精緻化

共通 `test-result` を HTest interface と一致させ、t-test / binomial / Shapiro-Wilk の戻り値を個別 record に分けた。t-test と binomial は HTest を拡張する一方、Shapiro-Wilk は alternative を持たないため、共通 record の optionality を緩めずにそれぞれの実際の戻り値 shape を表現できる。confidence interval は固定長2要素 tuple として `number-pair` に統一した。

GLM の factor contrast / factor level options は TypeScript の `Record<string, ...>` に合わせて map kind に変更した。さらに `glm-link` を自由な string ではなく、実装が受け付ける named link domain と power-link record の union に分けた。`optional-string` も string / undefined の明示的な variant とした。

t-test・binomial・Shapiro-Wilk の result fields と shared record fields を照合した。HTest は14 fields、t-test result は16 fields、binomial result は14 fields、Shapiro-Wilk result は13 fieldsで、各関数仕様と optionality の不一致は解消した。
### A.88 result overload / inherited option record の横断照合

6つの function spec の result type / result field と common registry の参照整合を再確認した。t-test・binomial・Shapiro-Wilk の各 result record は TypeScript の継承を含む実際の戻り値 shape と一致した。binomial の `parameterName` は HTest 由来の optional property であるため、function spec 側も `required: false` に修正した。

GLM の formula / matrix overload について、overload-specific resultType ごとに conditional result fields を振り分け、34 / 34 と 24 / 24 fields が type / requiredness とも一致することを確認した。GLM formula options も NaActionOptions / GlmOptions からの継承と Omit を反映した10 fieldsが registry と一致した。
### A.89 実装範囲の最終静的検証と実行検証の境界

common-types registry 120件を横断し、ID重複、未解決の elementType / itemType / valueType / field type / variant、vector shape metadata の不整合、semantic variant cycle、空の record を検査した。不整合は0件。全6 function spec の argument / option / result / overload resultType 参照も解決した。

t-test / binomial / Shapiro-Wilk の result records と GLM formula / matrix overload の result records は、function spec field の型と requiredness を common record metadata と照合し、不一致は0件。GLM formula result は34 fields、matrix result は24 fieldsで一致した。

ここまでの作業で、予定していた common type 表現の拡張、QR / FormulaModelInfo / FormulaNode / Expr / CallState の構造化、仮説検定 result の overload 別構造化、map / record-vector shape checker、schema / bootstrap / Ajv regression probes、README / 設計記録を完了した。

ただし、この実行環境には対象ブランチの checkout がなく、GitHub Actions の workflow_dispatch 実行機能も利用できない。npm run spec:validate、TypeScript Compiler API checker、Vitest、CI は実行していない。上記は GitHub 上の現行ファイルに対する静的内容検証であり、実行成功を意味しない。main への統合や PR 作成は行わない。

### A.90 記述統計の仕様カバレッジ拡張

実行検証を保留したまま、Phase 3 の関数仕様カバレッジ拡大に着手した。既存の公開 entry point と実装を確認し、記述統計から `sum`、`mean`、`variance`、`sd`、`median`、`range` の6関数を追加した。共通オプション型 `na-rm-options` と `mean-options` を registry に追加し、NaN の欠損値としての扱い、`naRm`、標本分散・標本標準偏差の分母、trimmed mean の境界、空入力時の結果を関数契約に記録した。

6関数を catalog に登録し、README の対象範囲とカバレッジ一覧を更新した。各仕様は draft のまま維持する。ここでは実行検証を行っていないため、schema / TypeScript checker / test の実行成功を意味しない。また、NaN/Infinity の挙動などは現行実装の公開契約として記録したもので、R と完全同一であるとの主張ではない。


### A.91 記述統計の基本演算を追加

記述統計の仕様範囲をさらに拡張し、`prod`、`cumsum`、`diff` を追加した。`prod` は空積・NaN除去・ゼロと無限大の組合せ、`cumsum` は累積出力とNaN以降の伝播、`diff` はlag / differences の既定値・正整数制約・出力長を記述した。

`diff-options` を共通型 registry に追加し、3関数を catalog に登録した。記述統計の仕様は合計9関数、全カタログは15関数となった。すべて draft のままであり、実行検証は依然として保留している。


### A.92 標本分位点の仕様追加

記述統計の中でも統計的な定義の選択が結果に影響する `quantile` を追加した。Hyndman–Fan の9種類の定義、type 7 の既定値、scalar probability と probability vector の2 overload、既定確率ベクトル、確率の端点許容誤差、NaN 除去と空標本の挙動を仕様化した。

共通型 `quantile-options` を追加し、overload 別 resultType を使って scalar / vector の戻り値差を表現した。catalog と README を更新し、draft は合計16関数となった。実行検証は行っていない。


### A.93 四分位範囲とTukey五数要約

`IQR` と `fivenum` を追加した。`IQR` は選択された Hyndman–Fan 定義に基づく第3四分位点と第1四分位点の差として記述し、`quantile-options` を共有する。`fivenum` は NaN を常に除外し、Tukey の hinge depth に基づく最小値・下側ヒンジ・中央値・上側ヒンジ・最大値を返す仕様とした。5要素 tuple を表す固定長共通型 `five-number-summary` を追加した。

全18関数を catalog に登録し、README の coverage を更新した。実行検証は未実施。


### A.94 順位付けと同順位処理の仕様

`rank` を追加し、6種類の ties method（average / first / last / random / max / min）、NaN の配置（last / first / keep）、一意な略記の受理、random tie-breaking と乱数状態への依存を仕様化した。

`rank-ties-method`、`rank-na-last` の有限 domain と `rank-options` record を共通型 registry に追加し、`test/rank.test.ts` を追跡先として登録した。catalog は19関数となった。実行検証は未実施。


### A.95 追加の記述統計と結果 record

`geometricMean`、`modes`、`meanAD` を追加した。`geometricMean` は負値・ゼロ・正の無限大の組合せと NaN 除去を明示した。`modes` は最頻値が複数ある場合の全列挙、全値が一度しか現れない場合の sentinel 結果を `modes-result` record で表現した。`meanAD` は平均・中央値・数値指定の center union を `mean-ad-center` として定義した。

これにより catalog は22関数、記述統計は16関数となった。共通型 registry は `mean-ad-center-name`、`mean-ad-center`、`mean-ad-options`、`modes-result` を追加した。実行検証は未実施。


### A.96 共分散・相関の行列契約

`cov` と `cor` を追加した。ベクトル2本からの scalar result と、matrix-like input からの matrix result を overload で区別し、関数全体の戻り値は `number-or-matrix` union で表現した。共通型 `cor-method` / `cor-use` の有限 domain と `cor-options` record を追加した。

Pearson / Spearman / Kendall の定義、5種類の missing-value policy、pairwise-complete covariance の method 制限、行列入力の列対応、寸法不一致・欠損値エラーを記述した。catalog は24関数、記述統計は18関数となった。実行検証は未実施。


### A.97 追加した記述統計仕様の参照整合確認

新たに追加した `geometricMean`、`modes`、`meanAD`、`cov`、`cor` の5仕様について、common-types registry に対する引数型・結果型の参照解決と、options record のフィールド ID / 型 / requiredness の一致を静的に確認した。不一致は0件。catalog は24件（うち descriptive 18件）であることも確認した。

これはファイル内容の静的照合であり、JSON Schema / Ajv、TypeScript Compiler API、Vitest、npm scripts、CI の実行結果ではない。ユーザーの指示に従い実行検証は保留し、仕様拡張を続ける。


### A.98 正規分布の累積分布関数・分位点

分布関数領域を拡張し、`pnorm` と `qnorm` を追加した。`NormalOptions` に対応する `normal-options` 共通 record を定義し、mean / sd / lowerTail / logP の既定値、下側・上側確率、対数確率、端点、NaN、負の標準偏差、sd = 0 の境界挙動を記述した。既存の `dnorm` と合わせ、正規分布の density / CDF / quantile の3関数が catalog に揃った。

catalog は26関数となった。すべて draft を維持し、実行検証は未実施。


### A.99 Student t 分布の累積分布関数・分位点

分布関数領域に `pt` と `qt` を追加した。`t-tail-options` 共通 record を定義し、degrees of freedom、lowerTail、logP、noncentrality parameter（ncp）を仕様化した。ncp が未指定または0なら central t、非ゼロなら noncentral t を使うこと、df が非正または入力に NaN がある場合の結果、df が無限大のときの正規分布極限、確率端点を記録した。

catalog は28関数となった。実行検証は未実施。


### A.100 Student t 密度関数

`dt` を追加し、`t-density-options` に log 出力と ncp を定義した。central / noncentral の切替、df の境界、無限大の評価点、df が無限大のときの正規密度極限、vectorized output shape を記録した。これにより Student t 分布の density / CDF / quantile の3関数が揃った。

catalog は29関数となった。実行検証は未実施。


### A.101 分布関数追加分の型参照照合

`pnorm`、`qnorm`、`dt`、`pt`、`qt` の5仕様について、common-types registry に対する引数型・結果型の参照解決と options record の option ID / type / requiredness の一致を静的に確認した。不一致は0件。これらの関数は vectorized numeric input と numeric result の共通型を参照し、正規分布と Student t 分布のオプションを共有 record として記述している。

この照合は静的なファイル確認であり、JSON Schema / TypeScript checker / Vitest / CI の実行ではない。


### A.102 Gamma 分布の density / CDF / quantile

`dgamma`、`pgamma`、`qgamma` を追加した。`gamma-density-options` と `gamma-tail-options` を共通型 registry に定義し、shape、rate / scale の相互制約、log density、lowerTail、logP を仕様化した。support 外の評価点、shape = 0 の境界、無効な shape / scale、rate と scale の同時指定エラー、確率端点を記録した。

catalog は32関数となった。実行検証は未実施。


### A.103 Exponential 分布の density / CDF / quantile

`dexp`、`pexp`、`qexp` を追加した。`exponential-density-options` と `exponential-tail-options` を定義し、rate、log density、lowerTail、logP を仕様化した。support の境界、rate が負・ゼロ・無限大の場合の戻り値、確率端点を記録した。

catalog は35関数となった。実行検証は未実施。


### A.104 Uniform 分布の density / CDF / quantile

`dunif`、`punif`、`qunif` を追加した。`uniform-density-options` と `uniform-tail-options` を定義し、min / max、log density、lowerTail、logP を仕様化した。reversed interval、非有限端点、min = max の退化境界、区間端点と確率端点を関数ごとに記録した。

catalog は38関数となった。実行検証は未実施。


### A.105 Binomial 分布の mass / CDF / quantile

`dbinom`、`pbinom`、`qbinom` を追加した。`binomial-density-options` と `binomial-tail-options` を定義し、試行回数・成功確率の条件、mass / cumulative probability / discrete quantile の違い、size の関数別扱い（density/CDF は整数要件、quantile は ties-to-even rounding）、probability endpoints、degenerate probability cases を記録した。

catalog は41関数となった。実行検証は未実施。


### A.106 Poisson 分布の mass / CDF / quantile

`dpois`、`ppois`、`qpois` を追加した。`poisson-density-options` と `poisson-tail-options` を定義し、lambda、整数カウントの扱い、lowerTail / logP、負の lambda、確率端点、lambda = 0 の量子化挙動を記録した。

catalog は44関数となった。実行検証は未実施。


### A.107 分布関数の追加仕様を静的照合

今回追加した gamma / exponential / uniform / binomial / Poisson の15関数仕様について、引数型・結果型の common-types 参照解決と、options record のフィールド ID / type / requiredness を3バッチに分けて静的照合した。いずれのバッチも不一致は0件。catalog は44関数（distributions 21、descriptive 18）となった。

この照合はJSONファイル間の参照・option metadataの確認に限る。Ajv、TypeScript Compiler API、Vitest、npm scripts、CIは実行していない。


### A.108 Beta 分布の density / CDF / quantile

`dbeta`、`pbeta`、`qbeta` を追加した。`beta-density-options` と `beta-tail-options` に log、lowerTail、logP、ncp を定義し、central / noncentral beta の切替、support [0, 1]、shape parameter の境界、point-mass convention、確率端点を記録した。

catalog は47関数となった。実行検証は未実施。


### A.109 Beta 分布仕様の型参照照合

`dbeta`、`pbeta`、`qbeta` の3仕様について、common-types registry の引数型・結果型参照と options record の field ID / type / requiredness を静的に照合した。不一致は0件。これはファイル間の静的照合であり、schema validator や TypeScript checker の実行を意味しない。


### A.110 実装整備計画の保存と README の整合

2026-12-14 の実装整備計画を `docs/design/rstats-common-spec-execution-plan.ja.md` に保存した。README の scope / Current coverage を 50 draft（仮説検定4、分布27、記述統計18、GLM 1）に統一し、分布関数の説明を全収録分布族に合わせた。全仕様は draft のまま維持する。

### A.111 共通型 registry の監査補助

common-types registry は153型（scalar 7、vector 10、table 1、formula 1、record 65、semantic 62、matrix 2、map 5）。既存 bootstrap validator と JSON Schema の責務を確認し、package の公開 runtime function と catalog の対応、および contract / registry から直接・間接に参照されない型を報告する静的 inventory script `scripts/rstats-cs/report-coverage.mjs` を追加した。実行検証・スクリプト実行は保留。

### A.112 Chi-squared distribution の仕様追加

`dchisq`、`pchisq`、`qchisq` を追加し、catalog を50関数、distributions を27関数とした。central / noncentral chi-squared、density / CDF / quantile、tail / logP、df / ncp の境界を記述した。共通型 `chisq-density-options` と `chisq-tail-options` を追加した。

### A.113 Chi-squared 境界の統計的意味を補足

非心 chi-squared の df = 0 では原点に exp(−ncp/2) の点質量がある。これは density の値とは別であるため dchisq と pchisq に明記した。qchisq ではこの点質量に対応する確率域の quantile が0になることを追記した。また qnchisq の endpoint 処理が ncp の有限値検査に先行するため、ncp = +Infinity の例外的な endpoint 挙動を記録した。

数値計算の実行確認は行っていない。


### A.114 — 公開 API 全体の仕様カバレッジ完全化計画
- `docs/design/rstats-cs-public-api-coverage-plan.ja.md` を追加。
- package export map を起点に、entry point・条件付き export・value/type export・alias・overload を分けた公開 API inventory を作る方針を定義。
- 既存 coverage script の名前集合ベース照合では、同名 export の経路差や関数以外の API、overload 単位の欠落を検出できない点を明記。
- 全 API の分母確定、複合 coverage key、ギャップ分析、仕様追加、条項と証拠の対応、CI 回帰検出の7段階を計画。
- このコミットでは計画文書のみを追加。inventory 抽出・仕様追加・検証は未実施。


### A.115 — 公開 API inventory の基準点固定
- package version 1.44.3 の `package.json` export map と18 entry points（root + 17 subpaths）を静的に確認した。
- root entry は special / distributions / tests / linalg / descriptive / numerics の6領域を再 export する一方、mixed / regression / multivariate / timeseries / smoothing / causal / plot / emmeans / io / format / locales は専用 subpath で公開される。root の export だけでは package API 全体を代表しない。
- `docs/design/rstats-cs-public-api-inventory.ja.md` に公開経路一覧と inventory の制約を記録した。

### A.116 — Compiler API による公開 API inventory 実装
- `scripts/rstats-cs/build-api-inventory.mjs` を追加し、package export map の全条件と各型宣言 entry point を起点に公開 export を抽出するようにした。
- export path、公開名、alias 解決、宣言位置・種別、value/type export、関数 overload、引数情報、戻り値型、class constructor と直接宣言された public members を inventory 化する。
- `npm run spec:inventory` を追加。生成先は `spec/rstats-cs/generated/public-api-inventory.json`。

### A.117 — 仕様カバレッジ照合と実行 workflow
- `scripts/rstats-cs/report-public-api-coverage.mjs` を追加。function contract は表示名ではなく implementation source + symbol で照合し、overload 数の差、orphan contract、non-function export を別々に報告する。
- `npm run spec:coverage` を inventory 作成と coverage report の連続実行に変更。README に出力・判定の意味と限界を記載した。
- `.github/workflows/public-api-inventory.yml` を追加し、branch push / workflow_dispatch で生成結果を artifact 化する。coverage gap は report を保存したうえで workflow を失敗させる。
- 実行 run 49205038830 は in_progress として確認。artifact と実行結果は未確認。API の実数と gap 数を推測で記載しない。


### A.118 — TypeScript 7 の CompilerHost 互換性修正
- 初回 GitHub Actions 実行で TypeScript 7.0.2 の `ts.sys` が undefined となり、inventory 生成が停止することを実ログで確認した。
- `build-api-inventory.mjs` と既存 `check-exports.mjs` を Node `createRequire` で Compiler API を読み込み、`ts.sys` / `findConfigFile` に依存しない明示的 CompilerHost と source file walk に変更した。
- export coverage の照合は implementation source + symbol に加え公開 export 名も一致させ、同一実装を指す別名 export を暗黙に covered としないよう修正した。
- non-function export も未契約 gap として coverage command の失敗条件に含めた。
- 修正後の workflow run 49205552772 は queued。実行結果は未確認。


### A.119 — TypeScript 7 / Compiler API の正式な互換構成
- CI ログで TypeScript 7.0.2 の package が `version` と `versionMajorMinor` だけを公開し、従来の `ScriptTarget` / `createProgram` 等を提供しないことを確認した。これは偶発的な import 形式の問題ではなく、TypeScript 7.0 が安定 Compiler API を同梱しない仕様による。
- Microsoft の公式移行案内に従い、開発依存に `@typescript/typescript6@^6.0.2` を追加。package-lock に互換パッケージと TypeScript 6.0.3 alias dependency を固定した。
- `build-api-inventory.mjs`、`check-exports.mjs`、旧 `report-coverage.mjs` は TypeScript 6 compatibility API を参照するよう変更した。TypeScript 7 CLI は既存 build/typecheck 用に維持する。
- 変更後の workflow run 49205723619 は進行中。npm ci と inventory 実行結果はまだ確認していない。


### A.120 — 公開型の構造・参照依存グラフと初回ギャップ分析
- `build-api-inventory.mjs` に exported type/interface の構造抽出を追加: union / intersection、array / tuple、properties、optional / readonly、index signatures、call / construct signatures。
- function overload の引数・戻り値と public type の property / signature から、他の exported type symbol への参照依存を抽出した。
- `report-public-api-coverage.mjs` に distinct symbol 集計、entry point 別 path 集計、type export の利用分類を追加。
- GitHub Actions run 49206193033 で `npm ci`、inventory / coverage 生成、artifact upload が成功。coverage gate は gap が残るため失敗した（意図した fail-closed）。
- 初回実測: 18 entry points、3,265 export paths、2,026 distinct symbols。function export 1,500 paths / 923 distinct functions。既存50 contracts は全て公開関数に一致し、未収録873 distinct functions（1,400 paths）、partial 0、orphan 0。
- non-function type exports は1,765 paths / 1,103 distinct types（interface 930、type alias 173）。そのうち1,002型は function signatures から参照、2型は他の public type からのみ参照、99型は standalone。
- 詳細と領域別 backlog は `docs/design/rstats-cs-public-api-gap-analysis.ja.md` に記録。
- これは宣言 inventory / shape mapping の初回結果であり、統計的意味・runtime export parity・全 type contract 対応が完了したわけではない。


### A.121 — 既存仕様の CI 検証を inventory workflow に追加
- `.github/workflows/public-api-inventory.yml` に `npm run spec:validate` を追加し、inventory と独立して既存 rStats-CS の bootstrap / JSON Schema / Compiler API / expression validation を実行するようにした。
- GitHub Actions run 49206417226 で `npm ci`、inventory / coverage report 生成、`npm run spec:validate`、artifact upload が成功した。
- Workflow 全体は coverage gate で失敗。未収録873関数と未契約type exportsが残るための意図した fail-closed であり、既存50 contractsの validation が失敗したわけではない。


### A.122 — 分布関数の仕様カバレッジ第1拡張
- Cauchy / log-normal / Weibull / Pareto / triangular / Laplace の6分布について density / CDF / quantile の18関数仕様を追加。
- 各関数の公開シグネチャ、options の既定値、支持域、基本式、tail / logP、ベクトル化、主要境界条件を TypeScript 実装・TSDoc から記述した。
- 12個の common option record（各分布の density / tail options）を追加。common-types registry は153から165型になった。
- Catalog は50から68 draft、distribution contracts は27から45になった。README の件数・対象分布も更新。
- GitHub Actions run 49206793893 で `npm run spec:coverage` と `npm run spec:validate` の確認待ち。検証完了前の仕様として扱う。


### A.123 — 既存仕様の bootstrap validation 不整合修正
- `npm run spec:validate` の実行で、新規分布仕様以外に既存の tTest interface control 5項目が options path を欠いていたこと、および geometricMean / meanAD の catalog ID と spec ID が不一致だったことを検出。
- tTest controls を `options.*` に修正し、catalog ID を対応する contract の kebab-case ID に統一した。
- 修正後 workflow run 49206933378 で再検証中。


### A.124 — 分布関数の仕様カバレッジ第2拡張
- F / logistic / arcsine / inverse-gamma / Kumaraswamy の5分布について density / CDF / quantile の15関数仕様を追加。
- F は central / noncentral の切替を ncp の省略有無として記録。arcsine は base R / extraDistr の標準関数ではない project-provided API と明記した。
- 10個の common option record を追加し、common-types registry は165から175型になった。
- Catalog は68から83 draft、distribution contracts は45から60になった。README も更新。
- validation workflow run 49207214307 で検証待ち。完了前の仕様として扱う。


### A.125 — tTest option metadata の JSON Schema 不整合修正
- run 49207240664 の `spec:validate` で、tTest の6つの option descriptor に schema 必須の `required` が欠けていることを Ajv が検出した。
- 全 option に `required: false` を明示した。修正後 workflow で再検証する。


### A.126 — Compiler API export checker の構文エラー修正
- run 49207418159 で bootstrap validation、Ajv の全 function schema、Ajv regression probes まで成功したが、`check-exports.mjs` に同一関数スコープ内の `expectedNames` 二重宣言があり、ESM parse error で停止した。
- 既存の最初の Set を再利用するよう重複宣言を除去した。修正後 workflow で Compiler API の全署名照合と expression validation を再実行する。


### A.127 — TypeScript readonly array shape matching
- run 49207565974 では bootstrap / Ajv checks が全て通過したが、Compiler API export check が163 shape mismatchesで失敗。
- 失敗の大半は公開入力型 `readonly number[]` 等を checker が通常の mutable array と同じ vector として認識していないことが原因と判断し、`ReadonlyArray<T>` を vector / matrix / table element checks に含めた。
- 残る record / overload / options mismatches もログから分類し、次の実行結果で追加修正する。


### A.128 — TypeScript 6 標準 CompilerHost への切替
- readonly array を認識する変更後も、check-exports が163件の既存・新規 shape mismatches を報告。inventory の型表示でも配列要素が `{}` と表現され、標準 lib 型が正しく解決されていないことを確認した。
- 原因は手書き CompilerHost が標準 lib / module resolution を完全に再現できていないこと。TypeScript 6 compatibility API が利用可能になったため、両スクリプトを `ts.sys` + `parseJsonConfigFileContent` + `ts.createProgram` の標準構成に戻した。
- 次回 workflow で型解決・shape checks を再確認する。


### A.129 — tTest result record requiredness の整合
- `src/htest/types.ts` の `TTestResult` / `HTest` 宣言を照合し、parameter / confInt / confLevel / estimate / nullValue は optional であることを確認。
- common type `t-test-result` の該当5 field を `required: false` に修正。実行結果に存在しないフィールドを必須と誤記しないようにした。


### A.130 — GLM / tTest common-type の宣言整合
- 標準 TypeScript CompilerHost で解決した実際の型 shape を確認。TTestResult は HTest の optional fields を parameter / confInt / confLevel / estimate / nullValue について required に上書きしているため、common type の requiredness を元に戻した。
- GlmFormulaOptions の weights / offset は `readonly (number | null)[] | Float64Array | string`。従来の numeric-vector は null 要素を表現できなかったため、`number-or-null`、`nullable-numeric-vector`、`numeric-vector-with-missing-or-column-name` を追加。
- Formula options の contrasts は `ContrastName`（3種類）であり、内部 `DesignContrast`（contr.poly を含む4種類）とは異なるため、`contrast-name` と `factor-contrast-name-map` を追加し、GLM options の型参照を修正。
- common-types registry は175から179型になった。残る型不一致は次回 check-exports の結果で再確認する。


### A.131 — GLM formula option descriptor の共有型同期
- run 49208314823 で bootstrap validator が GLM formula overload の `weights` / `offset` / `contrasts` option descriptor と shared record metadata の型不一致を検出。
- common-types を正しい TypeScript 宣言に合わせたため、`glm.json` の formula options descriptor も同じ型 ID に更新した。


### A.133 — CorOptions / CovOptions の open-string 型整合
- check-exports の残る mismatch は `cor-options`。実装の `CovOptions` は `method?: CorMethod | (string & {})`、`use?: CorUse | (string & {})` で、型宣言上は任意の string を許す open-string union。
- runtime では既知 method / missing policy を検証するが、TS declaration の形は string なので、common record / option descriptor の型を `string` とし、許容値は各 option descriptor の `acceptedValues` で表す形に変更した。
- 次の Compiler API check で確認する。


### A.134 — 分布仕様の署名照合と残存型不一致の整理
- run 49208746877 の Compiler API output で、追加33分布関数は全て引数 / options / result shape check を通過した。
- 残る9件は既存 GLM formula options / weights / offset / result / fitOptions と correlation options の型照合だった。GLM の nullable vector と contrast-name map を整合し、correlation の open-string options を string として表現するよう修正。
- correlation debug logging は診断後に削除。最新 run 49209125964 は queued で、最終照合結果待ち。


### A.135 — corTest 仮説検定仕様の追加
- `corTest` の2標本 overload と formula/data-frame overload を別契約として記述。
- Pearson / Kendall / Spearman、alternative、exact / asymptotic fallback、continuity、Pearson confidence interval、pairwise missing handling、formula naAction を記録。
- `cor-test-options` / `cor-test-result` の2 common types と `corTest` catalog entry を追加。
- Catalog は84 draft（hypothesis 5 / distributions 60 / descriptive 18 / GLM 1）。未収録関数は推定839件。次の workflow で schema / overload / result shape を確認する。


### A.136 — corTest contract bootstrap metadata 修正
- run 49209756251 で corTest の formula overload が未登録の `table` type ID を参照していること、および alternative UI choices が acceptedValues（full values + abbreviations）と一致しないことを検出。
- 引数型を既存の `data-frame` common type に修正し、interface choices に `two` / `l` / `g` を追加。


### A.137 — corTest schema の option bound metadata 修正
- run 49210101543 で bootstrap validation は84仕様すべて成功したが、Ajv が `confLevel` option の `min` / `max` を未対応 property として拒否。
- bounds は option description に記述し、schema にない `min` / `max` metadata を削除した。


### A.138 — number-or-null semantic type correction
- run 49210243328 の Compiler API check では残る不一致は GLM formula options / result / fitOptions の5箇所のみ。
- 原因は既存 common type `number-or-null` が型 union であるべきところ、文字列 domain の `acceptedValues: ["number","null"]` と誤定義されていたこと。
- `variants: ["number","null"]` に修正。これにより GLM weights / offset の nullable numeric vector、ならびに scale() call-state の center / scale 型が正しく表現される。


### A.139 — expression validator の template literal 構文修正
- run 49210505894 で、bootstrap / Ajv / mutation probes / TypeScript Compiler API check がすべて成功。84 contracts の引数・options・result shape check は通過した（64 shape checks は静的に表現できず未確認）。
- 最終の expression validator は、template literal の backtick と `${...}` が source 上で不正に escape されており Node 24 が parse error を返した。
- `validate-expressions.mjs` の template literal delimiters を復元。修正後 workflow で expression validation を再実行する。


### A.140 — 84関数の仕様検証パイプライン通過
- run 49210694490 で `npm ci`、bootstrap validation、Ajv catalog / common-types / 全function schemas、Ajv mutation probes、TypeScript Compiler API checks、expression parser checks がすべて成功。
- TypeScript API check: 84関数、18 public entry points。引数・options・object-result fields を照合し、64 shape checks は静的に表現できず未確認として報告。
- Expression validator: 21式を parse-only で検証。評価は行っていない。
- Workflow 全体は coverage gate で失敗。未収録839 distinct functions と未契約 public types が残るための意図した fail-closed。artifact: `16716656329`。


### A.141 — Fisher exact / chi-square test 仕様の追加
- `fisherTest` と `chisqTest` の仕様を追加。Fisher は 2×2 / r×c、conditional MLE、confidence interval、mid-p、Monte Carlo、整数丸めと warning を記録。
- Chi-square は goodness-of-fit / contingency table / factor-vector overload、Yates correction、Monte Carlo、N−1 statistic、Freeman-Tukey residuals、expected-count warnings を記録。
- 7 common types を追加し、registry は181から188型。Catalog は84から86 draft（hypothesis 7 / distributions 60 / descriptive 18 / GLM 1）。
- 仕様は追加済みだが、bootstrap / Ajv / Compiler API の再検証は次の workflow で行う。


### A.142 — Fisher alternative UI domain の同期
- Fisher option descriptor は alternative の unambiguous abbreviations（two / l / g）も受け付けるため、interface choice domain にも同じ6値を列挙。
- Bootstrap の acceptedValues / UI choices equality invariant に合わせた。


### A.143 — 公開 record field の大文字識別子対応
- run 49211230815 で bootstrap validation は86仕様を通過したが、Ajv common-types schema が record field ID の先頭を小文字に限定し、公開 option 名 `B` を拒否した。
- 公開 API の property casing を保持する必要があるため、record field ID の pattern を先頭英字（大文字・小文字）に拡張し、README に規則を明記。
- Function option descriptor は既に大文字IDを許容。修正後 workflow で Fisher / chi-square のschemaと Compiler API を再検証する。


### A.144 — Chi-square result optional field alignment
- run 49211435807 で bootstrap / Ajv validation は通過し、Fisher contract も Compiler API shape check を通過。
- Chi-square result の `parameterName` は `HTest` 由来の optional property だが、spec/common record で required と誤記していた。両方の result common types と function result field を `required: false` に修正。


### A.145 — ChisqTestResult の継承 field を完全記述
- Compiler API の ChisqTestResult / ChisqTestFactorsResult は `HTest` から alternative を除いた構造を継承するため、confInt / confLevel / estimate / estimateNames / nullValue / nullValueName も optional property として存在する。
- これら6項目は実際の chisqTest 結果では設定されないが、公開 TypeScript return shape の一部であるため common result records と function result fields に optional として追加した。


### A.146 — FisherTestResult の継承 field を完全記述
- run 49211686047 で Chi-square の2 overload は Compiler API shape check を通過。残る唯一の mismatch は FisherTestResult。
- `FisherTestResult` は `HTest` から statistic / statisticName を除くため、parameter / parameterName も optional property として継承する。両方の common result type と function result fields に optional として追加。


### A.147 — Fisher / Chi-square 仕様検証完了
- run 49211851694 で bootstrap validation（86 specs）、Ajv catalog / common-types / all function schemas、Ajv mutation probes、TypeScript Compiler API checks、expression syntax checks が成功。
- Compiler API: 86関数 / 18 public entry points、引数・options・object result fields 照合成功。64 shape checks は statically unexpressible として未確認。
- Fisher / Chi-square の両契約は overload・option・result shape の照合を通過。Workflow 全体の失敗は coverage gap gate のみ（837 distinct functions が未収録）。


### A.148 — KS / Wilcoxon test 仕様の追加
- `ksTest`: one-sample CDF / two-sample / formula overload、exact p-value thresholds、ties warnings、result exact flag を記述。
- `wilcoxTest`: one-sample / paired signed-rank / two-sample rank-sum / formula overload、exact conditional procedures、Pratt handling、continuity / Edgeworth correction、Hodges-Lehmann estimate / CI を記述。
- 9 common types を追加し、registry は188から197型。Catalog は86から88 draft（hypothesis 9 / distributions 60 / descriptive 18 / GLM 1）。
- 次の workflow で schema / overload / result shape を検証する。
