# ChatGPT への指示書: 1.47.0 の実装 (2 つの会話で並べて進める)

設計書 `briefs/w147/design-a-warnings.ja.md`・`design-b-report.ja.md`・`design-c-studio.ja.md` の実装です。**Choices (WA1〜WA7・WB1〜WB10・WC1〜WC7) は、ユーザーがすべて推奨どおりに決めました。** 設計書と違う判断が要るときは、推奨を選んで進め、報告に Choice (A 側は XA1…、B 側は XB1…) として書いてください。

2 つの会話が、別々のブランチで同時に作業します。あなたの担当は、依頼文に書いてある方です。

| 担当 | ブランチ | 中身 | 報告 |
|---|---|---|---|
| ① | `chatgpt/w147-a` | **C4 を最初に** (stats の arima の当てはめからの予測、黙って NaN の誤り)、続けて A (警告の多言語化) | `experiments/w147/a/chatgpt-report.md` |
| ② | `chatgpt/w147-b` | C1・C2・C3・C5 (format の表示)、続けて B (report) | `experiments/w147/b/chatgpt-report.md` |

## 0. 書き込んでよい場所

- **リポジトリ:** `numero-uno-jpn/rStats.js`。自分の担当のブランチだけに、コミットを足してください。
- **書き込んでよいもの:**
  - `src/` の下 (設計書が示す所)
  - `test/` の下の新しいファイル。既存の試験は、Claude の check で頼まれたときか、自分の変更で期待が変わるとき (理由を報告に書く) だけ直す
  - `docs/ja/api/*.json` (新しい TSDoc の日本語訳。規則は `docs/ja/api/TRANSLATING.md`)
  - `CHANGELOG.md` の 1.47.0 (Unreleased) の項
  - 自分の報告のファイルと、同じフォルダ (`experiments/w147/a/` か `b/`)
- **書き込まないもの:** `spec/` (仕様は Claude が scaffold で追随させます)、`package.json`、`scripts/`、ほかのブランチ。PR・タグ・Issue・Release も作りません。
- **2 つの会話の衝突を避ける:** 共有のファイル (`src/format/index.ts`・`families.ts`・8 言語の辞書・`src/index.ts`) の変更は、最小にしてください。A の訳は新しいファイル (設計書のカタログ) に置きます。衝突したら、取り込むときに Claude が解きます。
- **push の後:** チャットには、push した HEAD の SHA だけを書いてください。報告はファイルに書きます。

## 1. クリーンルームの規則 (必ず守る)

- R・R のパッケージ・GPL のソースは、読まない・思い出して書かない・写さないでください。関数の本体の表示、ミラー、引用も同じです。
- 使ってよいのは、公開のヘルプ・論文・書式の手引き・この repo の中身 (Claude が R で流した print の出力を含む) だけです。
- ウェブ検索を関数名だけで行わないでください。ソースの抜粋が目に入ったら使わず、報告に書いてください。
- 報告の各節の最後に、クリーンルームを守ったことの確認を書いてください。

## 2. 往復のしかた (あなたは試験を実行できない)

- 区切りごとに push してください。Claude が検査の道具 (`experiments/w147/tools/check-branch.sh`) を流し、結果を同じブランチに push します。
  - 流す検査: 型の検査、関係する試験、日本語の API の検査、仕様の検査
  - 結果のファイル: `experiments/w147/<a か b>/check-<番号>.md`、落ちた試験の一覧 `check-<番号>-failures.json`、型のエラー `check-<番号>-tsc.txt`
- **check のコミットには、Claude の道具が作り直した生成物も入ります。** 選択肢の鍵の検査 (`scripts/option-keys.mjs` が書く src の生成ブロック) と、新しい TSDoc の項目 (`docs/ja/api/*.json`、ja が空のもの) です。次の作業は、必ずその check のコミットの上から始めてください (pull してから)。新しい TSDoc の項目は、あなたが訳してください。
- 試験は、設計書 6 節のとおりに書いてください。
  - C4: R の 17 桁の値 (`experiments/w147/c-studio/print-reference.txt`) と照合
  - C1〜C3: R の print の手本と同じ情報が出る
  - A: 警告のカタログの網羅 (設計書の静的な一覧と、試験の実行時に集めた警告)
  - B: 代表の結果の英日の期待の文
- R と照合する網羅の配列 (fuzz1351) に、新しい選択肢が「照合されていない」と出ても、あなたは直さなくて構いません。Claude が取り込むときに扱います。
- 公開済みの版にあった誤り (C4) は、誤りの台帳 `reliability/bugs.json` に、既存の項 (DU1 など) と同じ形で足してください。

## 3. 報告 (区切りごとに節を足す、1 節 30 行ほどまで)

- 区切りの名前と、答えた check の番号
- 変えたファイルと、公開の API の追加
- 表示の例 (英日を 1 つずつ、短く)
- Choice (XA1… / XB1…。推奨・他の案・理由)
- クリーンルームの確認
