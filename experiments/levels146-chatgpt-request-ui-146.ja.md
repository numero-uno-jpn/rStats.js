GitHub のリポジトリ numero-uno-jpn/rstats-ui で、0.2.0 の実装をお願いします (rStats.js 1.46.0 の「入力の役割と尺度」「levels の部品」「preflight」の UI の側)。

- ブランチ: chatgpt/ui-146 (土台のコミット 21786e9d1ea5a7e07e57aaee9c4ba5ced6647c34)
- 入口の指示書: experiments/ui-146/chatgpt-brief.ja.md (まず全文を読んでください)。設計書は rStats.js の repo のブランチ chatgpt/levels-146-spec の briefs/levels/ にあります (読むだけ)。
- 4 つの区切りに分けて、区切りごとに push してください。区切り 4 (判定式の移植) は、私が check に「評価器が確定した」と書いてから始めてください。あなたは試験を実行できないので、私が試験を流して、結果を同じブランチの experiments/ui-146/check-<番号>.md に書きます。
- 書き込んでよい場所は、指示書の 0 節にある所だけです (metadata/・locales/・package.json は書かない、rStats.js には書かない)。報告はチャットではなく experiments/ui-146/chatgpt-report.md に書き、チャットには push した HEAD の SHA だけを書いてください。PR は作らず、main やほかのブランチには push しないでください。
- クリーンルーム開発が必須です。R・R のパッケージ・GPL のソースを読まない・思い出して書かない・写さないでください (関数の本体の表示・ミラー・引用も)。使ってよいのは、公開のヘルプ・論文・rstats-ui と rStats.js の repo の中身だけです。ウェブ検索を関数名だけで行わず、ソースの抜粋が見えたら使わずに報告してください。報告の各節の最後にクリーンルームの確認を書いてください。
