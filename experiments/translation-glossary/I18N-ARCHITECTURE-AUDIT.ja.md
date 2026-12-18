# 多言語実装の現状監査（読み取り専用）

## 監査の目的と範囲

設計方針 `I18N-FOUNDATION-DESIGN.ja.md` に従い、辞書の統合を提案する前に、実際の翻訳経路と機能境界をソースから確認した。これは現時点で確認できた構造の記録であり、全ての翻訳文字列・呼び出し元を網羅した監査ではない。

監査対象のブランチ先端は、設計文書追加後の `2be2a6adb2fe5afcaf235da48302eb7f269fc943`。参照したソースは当該ブランチのファイルである。runtime ファイルは読み取りのみで、変更していない。

## 1. format()/print() の locale

### 構造

- 型と英語の基準辞書: `src/format/locale.ts`
- 日本語: `src/format/ja.ts`
- フランス語・ドイツ語・スペイン語・簡体字中国語・韓国語・ブラジルポルトガル語: `src/format/{fr,de,es,zh,ko,pt}.ts`
- 追加 locale の export: `src/entries/locales.ts`
- format API の export: `src/entries/format.ts` および `src/format/index.ts`
- 表示文字列の解決: `src/format/render.ts`

`FormatLocale` は `tag`、`labels`、`messages`、`terms`、任意の `explain` を持つ。`labels` は結果オブジェクトの property 名、`messages` は placeholder を含む文章、`terms` は結果に格納された英語の method 名・推定量名・帰無値名などを翻訳する。これらは用途が異なり、同じ辞書カテゴリに統合する合理性は確認できない。

### 解決・フォールバック

`render.ts` で確認した挙動:

- label: 選択 locale の完全一致キー → 英語の完全一致キー → 選択 locale の trim 済みキー → 英語の trim 済みキー → 元の property 名。
- term: 選択 locale の完全一致キーまたは trim 済みキー → placeholder を含む pattern key → 元の英語文字列。
- message: 選択 locale の message → 英語の message → 元の message key。placeholder の値は `resolve` で解決する。
- dictionary は own key のみを対象とし、prototype property を翻訳として誤認しない。

このフォールバックは単純な「全辞書に同じキーが必要」という設計ではない。特に property 名は意図的にそのまま表示される場合があり、辞書キーの集合を機械的に同一化すると、現在の動作を誤って変える可能性がある。

### テストの確認

`test/formatLocales.test.ts` は、6つの追加 locale について tag、labels/messages/terms の日本語辞書とのキー集合一致、空値、英語 message との placeholder 一致、代表的な検定・モデルの表示、pattern term を検査する。日本語は基準 locale として使われているが、これはテスト上のキー集合比較であり、翻訳の意味や他言語の翻訳元を日本語にする根拠ではない。

## 2. 警告翻訳

### 構造

- 警告の安定 ID と英語原文テンプレート: `src/format/warningCatalog.ts`
- locale 別の翻訳: `src/format/warnings/{en,ja,fr,de,es,zh,ko,pt}.ts`
- 公開関数: `translateWarning`（`src/format/index.ts`、`src/entries/format.ts` 経由）

警告辞書は `FormatLocale.labels/messages/terms` とは別のデータ構造である。警告は完全な英文メッセージをカタログに照合し、未知の警告文は変更せず返す。警告は統計用語の短いラベルではなく、条件・値・動作を伝える文章であり、文単位の翻訳と未知文の安全な fallback が重要である。

したがって、警告辞書を FormatLocale の `messages` に機械的に移すことは推奨しない。共通化を検討できるのは、言語メタデータや検査ルールなど、実データ構造を変えずに共有できる範囲である。

## 3. レポート文章

`src/format/report/{en,ja,fr,de,es,zh,ko,pt}.ts` に report() 専用の `messages` がある。確認した英語・日本語ファイルには、句読点、p 値表記、信頼区間、検定名の組み立て、回帰・メタ解析の文章など、短い定型部品が含まれる。placeholder の構成も report() の文章組み立てに依存する。

これは format() の一般的な結果描画辞書とは別の文体・用途を持つ。共通辞書に移すより、report() 専用の管理を維持し、report 専用の placeholder 検査を行う方が自然である。なお、今回確認したのは代表的な en/ja ファイルであり、8言語全てのキー・placeholder 一致は未監査である。

## 4. 日本語 API ドキュメント

`docs/ja/api/*.json` は API symbol / member ごとのレコードを持ち、確認した例では `hash`、`en`、`ja` が含まれる。これは API ドキュメント生成用の対訳データであり、実行時の format locale とは利用者・更新契機・構造が異なる。

`docs/ja/api-glossary.md` は日本語 API 文書の用語・表記を支える。多言語の `docs/translation-glossary.json` は概念の定義と既存 locale 値を横断的に比較する監査用参照である。両者は参照関係を持てるが、API JSON や runtime 辞書を置き換えるマスター辞書にしない。

## 5. 暫定アーキテクチャ判断

| 領域 | 現状の役割 | 当面の扱い |
|---|---|---|
| FormatLocale | 結果の labels / messages / terms / explain | 現行の型と辞書配置を維持 |
| Warning catalog | 安定 ID と完全一致警告文の locale 翻訳 | 独立維持。ID・原文・翻訳の対応を検査 |
| Report messages | report() 専用の文章部品 | 独立維持。専用 placeholder 検査を検討 |
| API docs JSON | 英語・日本語の API 説明対訳 | ドキュメント生成用データとして維持 |
| Japanese API glossary | 日本語 API 用語・表記基準 | 日本語文書の範囲で維持 |
| Multilingual glossary | 統計概念・文脈・既存訳の監査参照 | 実行時辞書と分離して維持 |

## 6. 次に確認すべき点

1. `warningCatalog.ts` の全 ID と各 locale 辞書のキー集合、原文との完全一致、未使用 ID、未知警告 fallback、改行・placeholder の扱いを検査する。
2. report() の全8言語のキー集合と placeholder を比較し、欠落時の実際の fallback を追跡する。
3. `completeLocale` の補完内容・カスタム locale への適用・localeJa/localeEn の構築経路を確認する。
4. `explain` の family/property 単位の fallback とキー集合検査を確認する。
5. API ドキュメント JSON の全スキーマと生成経路を確認し、`hash` の意味・stale 判定を含む既存ワークフローを調べる。
6. 以上を確認してから、辞書形式を変えない横断 validator の再利用余地を評価する。

## 結論

現状は単一の i18n 辞書ではなく、用途の異なる複数の翻訳面が存在する。これは直ちに設計上の欠陥とはいえない。特に format()、警告、report()、API ドキュメントでは、文字列の単位・文脈・fallback が異なる。現段階での妥当な改善は、各面の境界を維持したまま検査・用語参照・言語追加手順を整えることであり、実行時辞書の全面統合ではない。
