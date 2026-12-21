# ChatGPT への指示書: 1.47.0 を完成版にする作業 (段階 1)

ユーザーは 1.47.0 を「当面の完成版」にすると決めました。計画は `briefs/w147/completion-plan.ja.md` (W0〜W10)。この指示書は、
ChatGPT の会話に頼む段階 1 の作業です。担当は依頼文に書きます。

| 担当 | ブランチ | 中身 | 報告 |
|---|---|---|---|
| ① | `chatgpt/w147-a2` | W0: 訳されない警告の登録 (依頼文 `experiments/w147/request-audit-a.ja.md`) | `experiments/w147/a/chatgpt-report.md` |
| ② | `chatgpt/w147-spec` | W5 の一部: 説明のない引数・選択肢・overload の TSDoc (下の 4 節) | `experiments/w147/spec/chatgpt-report.md` |
| ③ | `chatgpt/w147-docs` (rStats.js) と `chatgpt/ui-147` (rstats-ui) | W2 の文書と訳、W6 の小さなもの (下の 5 節) | `experiments/w147/docs/chatgpt-report.md` |

## 0. 書き込んでよい場所 (共通)

- 自分の担当のブランチだけに、コミットを足す。PR・タグ・Issue・Release は作らない。push の後、チャットには HEAD の SHA だけを書く。
- **書き込まないもの:** `spec/` (Claude が scaffold で作り直す)、`package.json`、`scripts/`、`differences/`、`CHANGELOG.md` (Claude がまとめて書く)。
- 4 節・5 節の各担当の「書き込んでよいもの」だけを変える。

## 1. クリーンルームの規則 (必ず守る)

- R・R のパッケージ・GPL のソースは、読まない・思い出して書かない・写さない (関数の本体の表示・ミラー・引用も)。
- 使ってよいのは、公開のヘルプ・論文・この repo の中身 (Claude が R で流した print の出力を含む) だけ。
- ウェブ検索を関数名だけで行わない。ソースの抜粋が目に入ったら使わず、報告に書く。報告の各節の最後にクリーンルームの確認を書く。

## 2. 往復のしかた (あなたは試験を実行できない)

- 区切りごとに push する。Claude が `experiments/w147/tools/check-branch.sh` で型・関係する試験・日本語の API・仕様を検査し、
  結果 `check-<番号>.md` (と `-failures.json`・`-tsc.txt`) を同じブランチに push する。次の作業は、その check のコミットの上から (pull してから)。
- check のコミットには、Claude の道具が作り直した生成物 (`docs/ja/api/*.json` の新しい項目、src の生成ブロック) も入る。
  **新しい TSDoc の項目 (ja が空のもの) は、あなたが訳す** (規則は `docs/ja/api/TRANSLATING.md` と `docs/ja/api-glossary.md`)。

## 3. 報告 (区切りごとに節を足す、1 節 30 行ほどまで)

区切りの名前と答えた check の番号、変えたファイル、判断したこと (推奨・他の案・理由)、クリーンルームの確認。

## 4. ② の作業: 説明のない引数・選択肢・overload の TSDoc (W5 の一部)

- 一覧: `experiments/w147/spec/missing-descriptions.json` (250 関数・632 か所)。rStats-CS の契約で説明が空なのは、TSDoc に説明がないため。
- 書き方: 引数は関数の TSDoc の `@param <名前> <説明>`、選択肢は options の interface の該当プロパティの `/** … */`、overload の要約は
  その overload の宣言の TSDoc。**コードは変えない (コメントだけ)。** 説明は、同じファイルのほかの引数と同じ文体の英語の 1 文
  (何の値か、単位や既定値があればそれも)。既定値はコードと食い違わないこと。R の関数の説明を写さない。
- 書き込んでよいもの: `src/**/*.ts` の TSDoc のコメント、`docs/ja/api/*.json` (新しい項目の ja の訳)、`experiments/w147/spec/` の報告。
- 区切り: 分野 (area) ごと。多い順に hypothesis-tests → models → numerics → distributions → linalg → plot → timeseries → descriptive →
  smoothing → multivariate → causal → io → format → mixed → emmeans。1 区切りで 1 分野、大きい分野は半分ずつでよい。

## 5. ③ の作業: 文書と訳 (W2) と rstats-ui の小さなもの (W6)

**rStats.js (ブランチ `chatgpt/w147-docs`)。書き込んでよいもの: 下に挙げるファイルと、試験の新しいファイル。**
1. format の日本語の対立仮説 (`src/format/ja.ts` 725〜727 行 `真の{name}は …`): `{name}` が半角の英数字で始まるか終わるとき、
   その側に空白を入れる (「真の rho は」)。日本語の名前 (「平均の差」) は今のまま。置き換えを行う所 (src/format の中) で、言語に依らない
   小さな関数にして、日本語だけに効かせる。試験を足す。
2. 手引き 12 章の「R の print と違う点」の表 (`docs/guide/12-printing-results.md` と `docs/ja/guide/12-printing-results.md`):
   推定されない係数の行は 1.44.2 から `NA` (今は `NaN` と書いてある)。
3. 日本語の API のインラインコードの数が英語と合わない 4 項目 (`docs/ja/api/*.json` の ewma・qcc・ScheffePostHocResult.names・mleConfint):
   英語と同じインラインコードを、同じ数だけ残すように訳を直す。
4. 用語集の候補 94 語 (`experiments/cs145-translate-ja-report.json`): `docs/ja/api-glossary.md` の規則で採るか決め、採るものを表に足す。
   既存の訳語と揺れるものは既存に合わせる。決めきれないものは「(要確認)」を付けて残し、報告に一覧を書く。
5. format の 6 言語の辞書 (`src/format/{zh,ko,es,de,fr,pt}.ts`) で英語のまま残っている語: `npar` (6 言語)、zh の `df`、es と pt の
   `taper`・`offset`・`singular`・`total`、es の `variables`・`control`。その言語の統計の用語で訳す (ドイツ語の df のように、その言語でも
   ふつうの略語なら今のまま、と報告に書く)。`test/fixtures/format-untranslated.json` の語らしい項目 (terms の anova・binary・classic・
   complete・default・euclidean・flexible・hessian・identity・interpolate・logistic・logit・package・right・treatment・variable・varying・
   weibull、labels の rating・treatment・kept・internal・pivot・spec) も見直し、訳すべきものは 8 言語の辞書に足して一覧から外す。
6. `docs/accuracy.md` の許容差の表: 後から足した分野が 1 行にまとまっている。試験の許容差 (test の tol) を見て、分野ごとの行にする。

**rstats-ui (repo `numero-uno-jpn/rstats-ui`、ブランチ `chatgpt/ui-147`)。書き込んでよいもの: src・test・examples の README・experiments の報告。**
7. 0 と 1 だけの数の列を、名義だけを受ける欄に「合わない」と強く判定しない (`src/columnScales.ts` 69〜71・116〜118 行。独立レビュー
   `experiments/ui-146/review-chatgpt.md` 97 行の指摘)。試験を足す。
8. prop.mjs の往復の 1 件 (cohenES sig-02 の `test` が undefined と "p"、`experiments/log.md` 247 行) を直す。
9. zh-Hans の訳の全角・半角の括弧とコロンの揺れをそろえる (`experiments/log.md` 217 行)。
10. `examples/ui-generated-app/README.md` 144 行の古い記述 (lmerAnova・glmerAnova の比較のフォームは今はデモにある)。

## 6. してはいけないこと

- 計算のコードを変えること (③ の 1・7・8 を除く)。R の関数の説明や本体を写すこと。
- 自分の担当の外のファイルを変えること。困ったら、報告に書いて止まる。
