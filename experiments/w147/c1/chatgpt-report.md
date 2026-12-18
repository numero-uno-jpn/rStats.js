# 作業報告

## 初回区切り: 日本語 API の未訳・stale の解消

- 対象: `generalized-linear-models.json`、`linear-models-and-anova.json`、`mixed-models.json`、`regression.json`
- 未訳 58 件を翻訳し、stale 29 件を訳し直して `stale` を削除しました (計 87 件)。
- 自己チェック: 対象 4 ファイルの 2,628 エントリを再読込。空の `ja` 0 件、`stale` 0 件、プレースホルダー・`{@link ...}`・インラインコードの不一致 0 件。
- 試験は実行していません。指定どおり翻訳 JSON のみを変更しました。
- 新しく決めた用語:
  - player columns → プレイヤー列 → BTM のモデルでプレイヤーを表す列の意味を明示。
  - categorical response → カテゴリ応答 → 応答がカテゴリ値であることを簡潔に表現。
  - predictor matrix → 説明変数行列 → 行が観測値、列が説明変数である行列を表現。
  - penalty value → ペナルティ値 → 正則化に用いる値を表現。
  - lambda sequence → lambda の系列 → 当てはめで用いる lambda の並びを表現。
  - class labels → クラスラベル → 多項応答のクラスを表すラベル。
  - reduced model → 縮小モデル → ネストしたモデル比較における小さい側のモデル。
- (要確認) として残した語: ありません。
- モデル ID: GPT-6。
- クリーンルーム確認: R、R パッケージ、GPL ソースにはアクセスせず、内容を参照・再現していません。ウェブ検索も行わず、リポジトリ内の英語 API 説明と翻訳規則・用語集だけを使用しました。
