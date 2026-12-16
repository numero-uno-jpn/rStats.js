# ChatGPT への指示書: 1.46.0 段階 (b2) format の改善 (rStats Studio の依頼)

この文書は、ChatGPT に `format()` の改善の実装を頼むための入口です。土台のコミットの SHA は、依頼文の側に書いてあります。区切りごとに push すれば、私が試験を流して結果をブランチに書き、それを読んで直す、という往復になります (あなたは試験を実行できないので、試験の実行は私がします)。

## 0. 書き込んでよい場所 (これ以外には書かない)

- **リポジトリ:** `numero-uno-jpn/rStats.js`
- **ブランチ:** `chatgpt/levels-146-b2` だけです。この文書があるブランチに、コミットを足してください。
- **書き込んでよいファイル**
  - `src/format/` の下 (表示と 8 言語の辞書)
  - `src/meta/` の下 (studlab の選択肢と、結果の欄)
  - `src/models/glm.ts` (glmSummary の結果に項の名前の欄を足す所だけ)
  - `test/` の下の新しいファイル `test/formatB2146*.test.ts`。既存の試験は、私の check で頼んだときだけ直します
  - `docs/ja/api/*.json` (変えた TSDoc の日本語訳。規則は `docs/ja/api/TRANSLATING.md`)
  - `CHANGELOG.md` の 1.46.0 (Unreleased) の項
  - `experiments/levels146/12-b2/chatgpt-report.md` (報告。区切りごとに節を足す)
- **書き込まないもの**
  - `spec/` (仕様の契約は、私が scaffold で追随させます)
  - `package.json`、ほかの `src/` と `test/`、ほかのブランチ
  - PR (作ると CI が動きます)、タグ・Issue・Release
- **push の後:** ブランチの HEAD の SHA を確かめ、チャットにはその SHA だけを書いてください。報告はファイルに書きます。

## 1. クリーンルームの規則 (必ず守る)

- R・R のパッケージ (stats・forecast・cmprsk・meta・MASS・ca など)・GPL のソースは、読まない・思い出して書かない・写さないでください。関数の本体の表示、ミラー、引用も同じです。
- 使ってよいのは、公開の関数のヘルプ・論文・この repo の中身・**私が R で流した print の出力** (`experiments/levels146/10-format-b2/print-reference.txt`) だけです。
- ウェブ検索を関数名だけで行わないでください。ソースの抜粋が目に入ったら使わず、報告に書いてください。
- 報告の各節の最後に、クリーンルームを守ったことの確認を書いてください。

## 2. 背景

- rStats.js は R 互換の TypeScript の統計ライブラリです。`format(result, { locale })` は、結果を R の print に近い読みやすい文字列にします (8 言語: en・ja・zh-Hans・ko・es・de・fr・pt-BR)。`toBlocks` は同じ中身を表やブロックの構造で返します。
- 仕組みは `src/format/` にあります。結果の形から表示の種類を決める所 (`families.ts`・`shape.ts`・`generic.ts`)、描画 (`render.ts`)、8 言語の辞書 (`locale.ts` が英語、`ja.ts` など) です。既存の結果の表示 (lm の summary・anova・htest など) を手本にしてください。
- 1.46.0 では、段階 (b) で結果の末尾に「使った行・除いた行」の 1 行 (`dataUsage`) を足しました。今回の変更でこの 1 行を壊さないでください。
- rStats Studio (このライブラリを使うアプリ) から、次の結果が読みにくいという依頼がありました。Studio は `format()` の出力をそのまま表示する方針です。

## 3. やること (ユーザーの決定済み)

手本は、私が R で流した `experiments/levels146/10-format-b2/print-reference.txt` です (スクリプトは同じ場所の `.R`)。節の番号は下の番号と同じです。R と同じ文字列である必要はありません (ユーザー了承済み)。R の print と同じ情報を、同じ並びで、読みやすく出すことが目標です。

1. **glmSummary**
   - 係数表の行名に、項の名前を出します。今の結果 (`GlmSummary`、`src/models/glm.ts`) には、値の配列 (`estimate` など) しかありません。当てはめの `coefNames` と同じ欄 `coefNames: string[]` を結果に足してください (lm の summary と同じ名前にそろえる)。
   - `covUnscaled`・`covScaled` は、R の print.summary.glm と同じく既定では表示しません。値は結果に残します。
2. **forecast (ARIMA・ETS の予測)**
   - `lower`・`upper` が [n,1] の行列のまま並んでいます。R の print.forecast と同じく、`Point Forecast`・`Lo 80`・`Hi 80`・`Lo 95`・`Hi 95` (信頼水準ごと) の表にしてください。水準が 1 つだけの場合も、手本の節 2 の末尾にあります。
3. **cuminc**
   - curves の時点と推定値の配列が、そのまま並んでいます。手本の節 3 のように、Gray 検定の表 (群があるとき) と、時点ごとの推定値と分散の表にしてください。
4. **meta の研究名 (studlab)**
   - meta の関数 (`metagen`・`metabin`・`metacont`・`metaprop`・`metamean`・`metarate`・`metacor`・`metainc` など、`src/meta/`) に、選択肢 `studlab?: readonly string[]` (研究ごとの名前、研究の数と同じ長さ) を足します。
   - 結果に研究名を残し、`metainf`・`metacum`・`trimfill` まで引き継いで、表示の行名に使ってください。渡さないときは、今と同じく番号です。
   - 長さの違い・重複・欠測のエラーの扱いは、R の meta のヘルプと手本から決め、Choice として報告に書いてください。
5. **metaSubgroup**
   - `Q.w.common`・`TE.common.w` などの内部の名前がそのまま出て、8 言語でも訳されません。手本の節 5 (meta の print) のように、見出しとサブグループの表にしてください。語は 8 言語の辞書に足します。
6. **trimfill と指数変換**
   - 今は `k0` と `side` しか出ません。補完後のメタ分析 (結果の `meta` 欄) の推定値と信頼区間、補完した研究の数も表示してください (手本の節 6)。
   - **比の指標は、既定で指数変換して表示します** (ユーザーの決定。meta の既定 backtransf = TRUE と同じ)。対象は `sm` が対数の尺度の比の指標 (OR・RR・HR・IRR・ROM など、rStats.js が受ける名前を src で確かめる) です。割合の変換 (PLOGIT など) は今回は変えません。
   - `format` の選択肢で変換を止められるようにします。名前は `backtransf: false` を推奨します (meta と同じ)。trimfill だけでなく、meta の関数の結果すべての表示に効くようにしてください。
7. **{rows, cols, values} の表の 6 関数**
   - `manovaSummary`・`ca`・`kmeans`・`cmdscale`・`isoMDS`・`sammon` の結果の中の `{ rows, cols, values }` の形の表が、表として並びません。手本の節 7〜12 のように、行名と列名のある表として出してください。共通の形なので、`format` の汎用の部分で 1 回直せば 6 つとも直るはずです。

## 4. 区切り (区切りごとに push し、報告に節を足す)

- **区切り 1:** 7 (表の汎用の直し) と 1 (glmSummary) と 2 (forecast)
- **区切り 2:** 3 (cuminc) と 5 (metaSubgroup)
- **区切り 3:** 4 (studlab) と 6 (trimfill・指数変換)
- **区切り 4:** 試験・TSDoc・日本語の API・CHANGELOG の仕上げ

**区切りごとの中身**
- **試験:** 新しいファイル `test/formatB2146*.test.ts` に、手本と同じ入力で `format()` の英語と日本語の出力を確かめる試験を書きます (行名・列名・数の並び・既定で出さない欄)。数値の桁は、既存の format の試験の書き方 (`test/format.test.ts` など) に合わせてください。
- **TSDoc:** 足した選択肢と欄の TSDoc は、英語で書きます。日本語の API の訳は、`docs/ja/api/*.json` の該当するエントリーに足します (TRANSLATING.md の規則)。
- **辞書:** 新しい語は 8 言語すべての辞書に足します。8 言語で同じ鍵がそろっていることを、`test/formatDictionaries.test.ts` が確かめます。

## 5. 私の側の検査 (往復のしかた)

あなたが push したら、私が次を流します。

- typecheck (`tsc --noEmit`)
- 新しい試験と、format に関係する既存の試験 (`test/format*.test.ts`・`test/demoRformat.test.ts`・`test/formatDictionaries.test.ts`・meta の試験など)
- 区切り 4 の後は、全体の試験
- 仕様の追随 (scaffold) と日本語の API の検査 (`scripts/api-ja-extract.mjs`)

結果は、同じブランチの `experiments/levels146/12-b2/check-<番号>.md` に書いて push します (落ちた試験の名前・期待と実際の値・型のエラー)。あなたは最新の check を読んで直し、報告に「どの check に答えたか」を書いてください。

## 6. 報告 (`experiments/levels146/12-b2/chatgpt-report.md`)

区切りごとに、次の節を足してください (1 節 30 行ほどまで)。

- 区切りの名前と、答えた check の番号
- 変えたファイルと要点
- 表示の例 (英語と日本語を 1 つずつ、短く)
- 決めきれなかったこと (Choice。番号は V1, V2…。推奨・他の案・理由)
- クリーンルームの確認
