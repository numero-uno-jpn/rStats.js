# ChatGPT 作業報告: 1.46.0 段階 (c) / (d) 設計書

- 対象: `numero-uno-jpn/rStats.js` / `chatgpt/levels-146-design`
- 土台: `13588c9a574355fbb3080828db1d4b7dcf40292a`
- 作成・更新: `design-c-roles.ja.md`、`design-d-preflight.ja.md`、本報告の 3 ファイルのみ。
- main / 他ブランチ / rstats-ui への書き込み、PR、Issue、Release、tag 操作は行っていない。

## (c) 役割と尺度

- role / scale の語彙を英語 ID と日本語説明で定義し、`dataRole` / `acceptedScales` として契約に追加する案を整理した。
- formula の列役割は有限な selector union で宣言し、解釈不能な式項は未判定にする。formula の levels map は `keysFrom: "data"` + `role` を使い、data-frame column の `valuesFrom` は省略する (共通型の現行定義に準拠)。
- rstats-ui では既存 `semanticType` と尺度・役割を分離し、列候補と level-pair / level-order picker に伝える。
- semantic role / scale の意味判断は human / llm を出所とし、`verified` は rStats.js API の実行確認がある場合だけに限定した。
- Choices R1–R8 はすべて推奨案を記載した。

## (d) preflight

- 実装場所は rstats-ui。pure API とし、統計関数や既存 `trigger` は実行しない。必須・型・choice・verified range は `buildFunctionArguments` の検査を再利用する。
- findings / limitations は安定した code・path・message ID・params・provenance を持ち、8 言語で表示する。判定不能は unknown とし、問題なしに読み替えない。
- 自然言語 `errors.conditions.when` は評価せず、overload を指定した構造化 expression だけを許可リスト DSL で評価する。
- dataUsage 見積もりは共通の unit / reason ID を使い、exact / estimated / unknown を分ける。件数や行番号が分からないときは作らない。
- Choices P1–P9 はすべて推奨案を記載した。

## 未確認・注意事項

- 約 5,700 欄の実測数、関数別 role / scale coverage、全 formula grammar の列対応、preflight 化できる error condition 数、dataUsage 見積もりの関数別範囲・性能は未確認。
- rstats-ui 0.1.1 の metadata は 923 関数・1036 overload だが、生成元は rStats.js 1.45.0 (commit `100fc15e351f935fae96d81ffdeb3596dab9da3d`)。入口指示書にある 1.45.1 と版が異なるため、実装時に対象版から再生成が必要。
- 指示書記載の `functions/models/lm.json` は存在せず、catalog は `functions/hypothesis-tests/lm.json` を参照していた。
- 今回は設計書作成のみ。コード・schema の変更やテスト実行は行っていない。

## クリーンルームの確認

R、R パッケージ、GPL ソース、関数本体、ミラー、引用は参照・利用していない。許可された rStats.js / rstats-ui のリポジトリ内文書・仕様・TypeScript 部品と公開の一般仕様資料だけを参照した。ウェブ検索は関数名だけでは行わず、R ソースの抜粋も閲覧・利用していない。