続きをお願いします。A の実行の監査 (設計書の WA6: 全試験と TSDoc の例を collector つきで流す) を私が流したところ、捕まえた警告 2921 種類のうち 227 種類 (型にまとめて 115) が、カタログになく訳されませんでした。これを登録してください。

- ブランチ: chatgpt/w147-a2 (土台のコミット cc84f39f8688b5a3076f0aec434ac75620903c23。dev/w-1.47 そのもので、B と A を取り込み、私の直しも入っています。chatgpt/w147-a ではなく、こちらで作業してください)
- 一覧: experiments/w147/a/audit-untranslated.json。groups の 1 つが 1 つの型の候補です (shape は引用の中身を …、数を # にしただけの目安なので、src の発生箇所を見て、固定文か型付きのテンプレートかを決めてください)。messages は実際に捕まえた原文、sources は警告を出した関数です。
- 例: chisqTest などの "Chi-squared approximation may be incorrect"、1.46.0 の levels の "levels has the key '…', which is not a column of the data …"、lmer 系の "Model failed to converge with max|grad| = …"、入れ子の "1 warning(s): …"、"x1: …" のように変数名が前につく文。fisherTest の "'x' has been rounded to integer: Mean relative difference: …" は、後ろの "Mean relative difference" の部分が英語のまま残っているので、それも直してください。
- 決まりは今までと同じです: 照合は全体一致、値 (数・名前・式) は原文のまま戻す、2 つ以上に当たれば原文、8 言語、日本語は docs/ja/api-glossary.md の表記。登録したものごとに試験を足してください。
- 書き込んでよい場所: src/format/warningCatalog.ts、src/format/warnings/*.ts、test/ の警告の試験、experiments/w147/a/ の報告だけです (scripts/・package.json・spec/ は書かない)。区切りごとに push してください。私が検査と、最後に監査をもう一度流します。報告は experiments/w147/a/chatgpt-report.md に節を足し、チャットには push した HEAD の SHA だけを書いてください。PR は作らず、ほかのブランチには push しないでください。
- クリーンルーム開発が必須です。R・R のパッケージ・GPL のソースを読まない・思い出して書かない・写さないでください (関数の本体の表示・ミラー・引用も)。使ってよいのは、公開のヘルプ・論文・この repo の中身 (R の print の出力を含む) だけです。ウェブ検索を関数名だけで行わず、ソースの抜粋が見えたら使わずに報告してください。報告の節の最後にクリーンルームの確認を書いてください。
