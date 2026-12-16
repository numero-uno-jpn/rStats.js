GitHub のリポジトリ numero-uno-jpn/rstats-ui で、0.2.0 の独立したコードレビューをお願いします。実装は別の会話の ChatGPT が書いたもので、書いた本人の思い込みを別の目で見つけるのが目的です。

- ブランチ: chatgpt/ui-146-review (土台のコミット c414c2839377484c4cde97f989dfa290b4a319e3)
- 入口の指示書: experiments/ui-146/review-brief.ja.md (まず全文を読んでください)。src の差分は experiments/ui-146/review.diff にあります。評価器の移植元は、rStats.js の repo のブランチ chatgpt/levels-146-spec の scripts/rstats-cs/lib/preflight-expr.mjs です (読むだけ)。
- 書き込んでよいのは、このブランチの報告 experiments/ui-146/review-chatgpt.md だけです。コードは直さず、見つけるだけにしてください。報告はチャットではなくこのファイルに書いて push し、チャットには push した HEAD の SHA だけを書いてください。PR は作らず、main やほかのブランチには push しないでください。
- クリーンルーム開発が必須です。R・R のパッケージ・GPL のソースを読まない・思い出して書かない・写さないでください (関数の本体の表示・ミラー・引用も)。使ってよいのは、公開のヘルプ・論文・rstats-ui と rStats.js の repo の中身だけです。ウェブ検索を関数名だけで行わず、ソースの抜粋が見えたら使わずに報告してください。報告の最後にクリーンルームの確認を書いてください。
