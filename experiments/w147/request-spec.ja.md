GitHub のリポジトリ numero-uno-jpn/rStats.js で、1.47.0 を完成版にする作業をお願いします。あなたの担当は ② です: 説明のない引数・選択肢・overload の TSDoc を書きます (計画の W5 の一部)。

- ブランチ: chatgpt/w147-spec (土台のコミット d75a6d01b401f2124857836072ae3519083bb39c)
- 入口の指示書: briefs/w147/chatgpt-completion.ja.md (まず全文を読んでください。あなたの作業は 4 節)。一覧は experiments/w147/spec/missing-descriptions.json (250 関数・632 か所) です。
- コードは変えず、TSDoc のコメントだけを書きます。分野ごとに区切って push してください。あなたは試験を実行できないので、私が検査を流して experiments/w147/spec/check-<番号>.md に push します。次の作業は、その check のコミットの上から始め、check のコミットに入る新しい日本語の API の項目 (docs/ja/api/*.json の ja が空のもの) を訳してください。
- 書き込んでよい場所は指示書の 0 節と 4 節にある所だけです。報告は experiments/w147/spec/chatgpt-report.md に書き、チャットには push した HEAD の SHA だけを書いてください。PR は作らず、ほかのブランチには push しないでください。
- クリーンルーム開発が必須です。R・R のパッケージ・GPL のソースを読まない・思い出して書かない・写さないでください (関数の本体の表示・ミラー・引用も)。使ってよいのは、公開のヘルプ・論文・この repo の中身 (R の print の出力を含む) だけです。ウェブ検索を関数名だけで行わず、ソースの抜粋が見えたら使わずに報告してください。報告の各節の最後にクリーンルームの確認を書いてください。
