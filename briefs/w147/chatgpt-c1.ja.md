# ChatGPT への指示書 c1: 説明のない引数・選択肢の TSDoc と、日本語の API の訳 (1.47.0 の完成の W5 の一部)

rStats.js (R の統計の TypeScript への移植) の 1.47.0 を「当面の完成版」にする作業の一部です。全体の計画は
`briefs/w147/completion-plan.ja.md` ですが、あなたが読む必要があるのはこの指示書だけです。

## 0. 書き込んでよい場所

- ブランチ `chatgpt/w147-c1` だけ。PR・タグ・Issue・Release は作らない。ほかのブランチには push しない。
- 書き込んでよいもの:
  - `src/**/*.ts` の **TSDoc のコメントだけ** (コードは変えない)
  - `docs/ja/api/*.json` の `ja` の値 (訳)。`en`・`hash`・キー・順序は変えない。訳し直した項目の `stale` は消す
  - 報告 `experiments/w147/c1/chatgpt-report.md`
- push の後、チャットには **`chatgpt/w147-c1` の HEAD の SHA だけ**を書く。

## 1. クリーンルームの規則 (必ず守る)

- R・R のパッケージ・GPL のソースは、読まない・思い出して書かない・写さない (関数の本体の表示・ミラー・引用も)。
- 使ってよいのは、公開のヘルプ・論文・この repo の中身だけ。R の関数の説明の文を写さない。
- ウェブ検索を関数名だけで行わない。ソースの抜粋が目に入ったら使わず、報告に書く。報告の各節の最後にクリーンルームの確認を書く。

## 2. 仕事

1. **TSDoc の説明 (350 か所):** 一覧 `experiments/w147/spec/missing-descriptions.json` (分野ごとの数は `byArea`)。
   - 引数は関数の TSDoc の `@param <名前> <説明>`、選択肢は options の interface の該当プロパティの `/** … */`。
   - 説明は、同じファイルのほかの引数と同じ文体の英語の 1 文 (何の値か。単位や既定値があればそれも)。既定値はコードと食い違わないこと。
   - 分野ごとに区切って push する。数の多い順 (numerics → distributions → plot → timeseries → hypothesis-tests → smoothing →
     descriptive → linalg → causal → io → format → multivariate → regression)。
2. **日本語の API の訳:** Claude の検査 (下) が、新しい TSDoc の項目を `docs/ja/api/*.json` に `ja` が空の形で入れ、古くなった訳に
   `stale` を付けます。それを、`docs/ja/api/TRANSLATING.md` と `docs/ja/api-glossary.md` (用語と表記の規則) に従って訳す。
   いま、前の作業の分が未訳 58 件・stale 29 件あります。最初の区切りはこの訳から始めてください。

## 3. 往復のしかた (あなたは試験を実行できない)

- 区切りごとに push する。Claude が型・関係する試験・日本語の API・仕様を検査し、結果 `experiments/w147/c1/check-<番号>.md`
  (と `-failures.json`・`-tsc.txt`) を同じブランチに push する。次の作業は、その check のコミットの上から (pull してから) 始める。
- check のコミットには、Claude の道具が作り直した生成物 (新しい日本語の API の項目など) が入る。それを訳すのはあなたの仕事。

## 4. 報告 (区切りごとに節を足す、1 節 20 行ほどまで)

区切りの名前と答えた check の番号、書いた数、判断に迷ったもの、クリーンルームの確認。
