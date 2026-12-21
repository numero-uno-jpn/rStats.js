GitHub のリポジトリ numero-uno-jpn/rStats.js と numero-uno-jpn/rstats-ui で、1.47.0 を完成版にする作業をお願いします。あなたの担当は ③ です: 文書と訳 (計画の W2) と、rstats-ui の小さな直し (W6) です。

- ブランチ: rStats.js は chatgpt/w147-docs (土台のコミット d75a6d01b401f2124857836072ae3519083bb39c)、rstats-ui は chatgpt/ui-147 (土台のコミット 63e613fedf1b77782dc1e239b019e36989a28c55)
- 入口の指示書: rStats.js の briefs/w147/chatgpt-completion.ja.md (まず全文を読んでください。あなたの作業は 5 節の 1〜10)。
- 区切りごとに push してください。あなたは試験を実行できないので、私が検査を流して rStats.js は experiments/w147/docs/check-<番号>.md、rstats-ui は experiments/ui-147/check-<番号>.md に push します。次の作業は、その check のコミットの上から始めてください。
- 書き込んでよい場所は指示書の 0 節と 5 節にある所だけです。報告は rStats.js の experiments/w147/docs/chatgpt-report.md (rstats-ui の分もここに) に書き、チャットには push した HEAD の SHA (どちらの repo かも) だけを書いてください。PR は作らず、ほかのブランチには push しないでください。
- クリーンルーム開発が必須です。R・R のパッケージ・GPL のソースを読まない・思い出して書かない・写さないでください (関数の本体の表示・ミラー・引用も)。使ってよいのは、公開のヘルプ・論文・この repo の中身 (R の print の出力を含む) だけです。ウェブ検索を関数名だけで行わず、ソースの抜粋が見えたら使わずに報告してください。報告の各節の最後にクリーンルームの確認を書いてください。
