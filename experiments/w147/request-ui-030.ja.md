前の会話の記憶は使わないでください。この会話だけで完結する新しい依頼です。

宛先: GitHub のリポジトリ `numero-uno-jpn/rstats-ui`、ブランチ `chatgpt/ui-030` (先端 9bdaa8c)。
このブランチの `experiments/ui-147/chatgpt-brief-030.ja.md` が指示書です。最初にそれを読み、T1 から順に進めてください。

守ること (指示書の 0・1 節の要点):
- 書き込むのはブランチ `chatgpt/ui-030` だけ。PR・タグ・Issue・Release は作らない。ほかのブランチに push しない。`metadata/`・`locales/`・`package.json`・`scripts/`・`dist/` は変えない。
- クリーンルーム: R・R のパッケージ・GPL のソースは読まない・思い出して書かない・写さない。使ってよいのは公開のヘルプ・論文・rstats-ui と rStats.js (MIT) のリポジトリの中身だけ。ソースの抜粋が目に入ったら使わず報告に書く。
- あなたは試験を実行できません。区切りごとに push し、Claude の検査の結果 `experiments/ui-147/check-<番号>.md` が同じブランチに来たら、pull してから続けてください。
- 報告はチャットではなく `experiments/ui-147/chatgpt-report-030.md` に書いて push する。チャットには push した HEAD の SHA だけを書く。
