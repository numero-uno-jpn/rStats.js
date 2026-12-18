前の会話の記憶は使わないでください。この会話だけで完結する新しい依頼です。

宛先: GitHub のリポジトリ `numero-uno-jpn/rStats.js`、ブランチ `chatgpt/w147-c2`。
このブランチの `briefs/w147/chatgpt-c2.ja.md` が指示書です。最初にそれを読み、T2 の今の分の訳から始めてください。

守ること (指示書の 0・1 節の要点):
- 書き込むのはブランチ `chatgpt/w147-c2` だけ。PR・タグ・Issue・Release は作らない。ほかのブランチに push しない。変えてよいのは `src/**/*.ts` の TSDoc のコメント (コード・型・名前は不可)、`docs/ja/api/*.json` の `ja` の値と `stale`、報告 `experiments/w147/c2/chatgpt-report.md` だけ。
- クリーンルーム: R・R のパッケージ・GPL のソースは読まない・思い出して書かない・写さない。使ってよいのは公開のヘルプ・論文・この repo の中身だけ。ソースの抜粋が目に入ったら使わず報告に書く。
- あなたは試験を実行できません。区切りごとに push し、Claude の検査の結果 `experiments/w147/c2/check-<番号>.md` が同じブランチに来たら、pull してから続けてください。
- 報告はチャットではなく報告のファイルに書いて push する。チャットには `git rev-parse origin/chatgpt/w147-c2` で確かめた先端の SHA だけを書く。
