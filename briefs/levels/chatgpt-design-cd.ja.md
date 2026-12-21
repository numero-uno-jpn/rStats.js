# ChatGPT への指示書: 1.46.0 の段階 (c) 役割と尺度・(d) preflight の設計書の下書き

この文書は、ChatGPT に設計書の下書きを頼むための入口です。土台のコミットの SHA は、依頼文の側に書いてあります。

## 0. 書き込んでよい場所 (これ以外には書かない)

- **リポジトリ:** `numero-uno-jpn/rStats.js`
- **ブランチ:** `chatgpt/levels-146-design` だけです。この文書があるブランチに、コミットを足してください。
- **書き込んでよいファイル:** 次の 3 つの新しいファイルだけです。
  - `briefs/levels/design-c-roles.ja.md`
  - `briefs/levels/design-d-preflight.ja.md`
  - `briefs/levels/chatgpt-design-cd-report.ja.md` (報告。6 節)
- **してはいけないこと:**
  - main・dev/** など、ほかのブランチへの push
  - PR の作成 (PR を作ると CI が動きます)
  - タグ・Issue・Release の操作
  - 上の 3 つ以外のファイルの変更
  - `numero-uno-jpn/rstats-ui` への書き込み (読むだけです)
- **push の後:** ブランチの HEAD の SHA を確かめ、チャットに書いてください (報告のファイルには、自分自身のコミットの SHA は書けないため)。

## 1. クリーンルームの規則 (必ず守る)

- R・R のパッケージ・GPL のソースは、読まない・思い出して書かない・写さないでください。関数の本体の表示、ミラー、引用も同じです。
- 使ってよいのは、公開の関数のヘルプ・論文・この repo と rstats-ui の repo の中身だけです。
- ウェブ検索を関数名だけで行わないでください。ソースの抜粋が目に入ったら使わず、報告に書いてください。
- 報告の最後に、クリーンルームを守ったことの確認を書いてください。
- 今回は設計書だけなので、R のソースが要る場面はないはずです。

## 2. 背景

- **rStats.js** は、R 互換の TypeScript の統計ライブラリです (npm `@numero-uno-jpn/rstats`)。今の公開版は 1.45.1 です。
- **rStats-CS** は、rStats.js の全 923 関数の機械が読める仕様です (`spec/rstats-cs/`)。関数ごとの契約は `spec/rstats-cs/functions/<分野>/<関数>.json`、共通の型は `common-types.json`、形の定義は `schema/` にあります。
- **rstats-ui** (`numero-uno-jpn/rstats-ui`、main) は、その仕様から関数の入力フォームを作るパッケージです (0.1.1)。
  - メタデータは `metadata/<分野>.json`、訳は `locales/` にあります。
  - 部品は `src/` にあります (resolve.ts・arguments.ts・errors.ts の `formatUiInputError` など)。
  - 案内は `docs/guide.ja.md` です。
- **1.46.0** はアプリ (rStats Studio など) 向けの拡張で、次の段階に分けて進めています。
  - (a) `levels`: 2 値・多値の水準の指定。済み。設計書は `briefs/levels/design-a-levels.ja.md`。
  - (b) `dataUsage`: 使った行・除いた行の報告。済み。設計書は `briefs/levels/design-b-datausage.ja.md`。
  - (b2) format の改善: これから。
  - **(c) 入力の役割と尺度:** 今回の設計の対象です。
  - ③ rstats-ui の部品 (level-pair-picker・level-order-picker・入力エラー): (c) の後に作ります。
  - **(d) preflight:** 今回の設計の対象です。
- 作業の記録は `experiments/levels146-log.md` にあります。長いので、必要な所だけ検索して読んでください。

## 3. ユーザーがすでに決めたこと (設計書はこれに沿う)

### (c) 入力の役割と尺度
- rStats-CS の各データ入力に、次の 2 つを記述します。
  - **役割:** 応答・群・共変量・時間・イベント・層など
  - **受けられる尺度:** 連続・順序・2 値・カウント・名義・生存時間
- ui-metadata と rstats-ui の「列を選ぶ欄」で、使える列を絞り込めるようにします。
- (a) の `levels` (2 値・多値) と組み合わせます。
- (a) で残した宿題が 2 つあります。
  - **L4:** 式の列の levels の鍵は、今は `keysFrom: "data"` と役割の文 (`appliesTo`) だけで、`valuesFrom` がありません。役割の語彙と `valuesFrom` は、段階 (c) で決めることになっています。共通の型 `level-list`・`level-list-map` を見てください。
  - **L3:** roc・rocTest の `levels` の型 (鍵なしの [control, case]) は、③ の部品と一緒に決めます。(c) の設計では、③ の部品 (level-pair-picker・level-order-picker) が列や値の候補をどこから取るかを書いてください。
- 部品 ③ は、(c) で式の列の候補の取り方が決まってから、1 回で作る予定です。

### (d) preflight
- **置き場所は rstats-ui です** (rStats.js ではない)。
- 計算の前に、メタデータ (必須・型・確かめ済みの値の範囲・levels・役割と尺度) とデータから問題を調べ、一覧を返します。一覧の項目は、コード・欄・見つかった値・直し方です。
- 土台は、仕様のエラーの条件 (`errors.conditions`) です。1.45.0 で、そのうち 2092 件を機械で確かめ済みです (要約は `experiments/cs145-verify-summary.md`)。
- すべてのエラーは拾えないことを、文書に書きます。
- `dataUsage` の設計書 5 節にあるとおり、計算の前に「何行が除かれるか」を、dataUsage と同じ理由の種類で見積もれるようにします。
- 文言は 8 言語 (en・ja・zh-Hans・ko・es・de・fr・pt-BR) にします。rstats-ui の入力エラー (`formatUiInputError`、0.1.1 で 9 種類) と同じ仕組みを使います。

## 4. 読むもの

- **書き方の手本:** `briefs/levels/design-a-levels.ja.md` と `briefs/levels/design-b-datausage.ja.md`。節の立て方・長さ・Choices の書き方をそろえてください。
- **仕様:**
  - `spec/rstats-cs/README.md`
  - `common-types.json` (`level-list`・`level-list-map`・`data-usage` など)
  - `schema/function.schema.json`
  - 例の契約: `functions/hypothesis-tests/t-test.json`・`wilcox-test.json`・`chisq-test.json`・`survfit.json`・`coxph.json`・`lm.json`、`functions/models/glm.json`
- **仕様の作り方:** `scripts/rstats-cs/scaffold.mjs` (TypeScript から契約を作る)、`build-ui-metadata.mjs` (ui-metadata)、`llm-fill.mjs` (LLM で説明などを埋める)。
- **rstats-ui:** `README.ja.md`、`docs/guide.ja.md`、`src/types.ts`・`resolve.ts`・`errors.ts`・`conditions.ts`、`metadata/` の 1 分野。

## 5. 書いてほしいもの

2 つの設計書を、日本語で書いてください。どちらも 100〜200 行ほどにします。

**どちらにも入れる節**
1. **目的と、ユーザーの決定の要約**
2. **今の状態:** 読んで分かった事実を書きます。数は概数で構いませんが、どう数えたかを添えてください。
3. **欄・API の形:** JSON や TypeScript の型の例で示します。既存の共通の型と schema への足し方も書きます。
4. **どの関数・どの入力に付けるか**
5. **埋め方:** 機械 (TypeScript の型・TSDoc・既存の契約)、LLM、手書きの分担と、それぞれの確かめ方を書きます。923 関数・約 5700 欄が対象なので、手書きを最小にする方法を考えてください。
6. **rstats-ui での使い方:** (c) は列の絞り込みと ③ の部品の候補、(d) は API と表示です。
7. **試験:** R なしで確かめる方法を書きます。重い項目には、なぜ要るかと、軽い代わりの方法を添えてください。
8. **影響と大きさ:** 変わるファイルの種類、既存の試験、仕様の検査 (spec:validate・scaffold --check)。
9. **段階の分け方:** 実装を区切りに分けた案です。
10. **Choices:** 決める必要がある点です。番号は (c) が R1, R2…、(d) が P1, P2… です。それぞれに、推奨・他の案・理由を書きます。

**大事な点**
- 推測で事実を書かないでください。確かめられなかったことは「未確認」と書いてください。
- 新しい語彙 (役割・尺度の名前) は、英語の ID と日本語の説明を表にしてください。
- (d) では、preflight が rStats.js の関数を実行せずに判定できることと、できないことの境を、はっきり書いてください。

## 6. 報告

報告は、チャットではなく `briefs/levels/chatgpt-design-cd-report.ja.md` に書いて、設計書と一緒に push してください (30 行ほどまで)。チャットには、push した HEAD の SHA と「報告はファイルに書いた」の 1〜2 行だけを書きます。

- 2 つの設計書の要点 (それぞれ 5 行ほど)
- Choices の一覧 (推奨つき)
- 確かめられなかったこと
- クリーンルームの確認
