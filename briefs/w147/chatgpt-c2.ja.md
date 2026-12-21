# ChatGPT への指示書 c2: 結果の欄の TSDoc (39 欄) と日本語の API の訳 (1.47.0 の完成の W5 の残り)

rStats.js (R の統計の TypeScript への移植、MIT) の 1.47.0 を「当面の完成版」にする作業の一部です。あなたが読む必要があるのは、
この指示書と、このブランチの中のファイルだけです。

## 0. 書き込んでよい場所

- リポジトリ `numero-uno-jpn/rStats.js` のブランチ `chatgpt/w147-c2` だけ。PR・タグ・Issue・Release は作らない。ほかのブランチには push しない。
- 書き込んでよいもの:
  - `src/**/*.ts` の **TSDoc のコメントだけ** (コード・型・名前は変えない)
  - `docs/ja/api/*.json` の `ja` の値 (訳)。`en`・`hash`・キー・順序は変えない。訳し直した項目の `stale` は消す
  - 報告 `experiments/w147/c2/chatgpt-report.md`
- push の後、チャットには **`git rev-parse origin/chatgpt/w147-c2` で確かめた先端の SHA だけ**を書く。

## 1. クリーンルームの規則 (必ず守る)

- R・R のパッケージ・GPL のソースは、読まない・思い出して書かない・写さない (関数の本体の表示・ミラー・引用も)。
- 使ってよいのは、公開のヘルプ・論文・この repo の中身だけ。R の関数の説明の文を写さない。
- ソースの抜粋が目に入ったら使わず、報告に書く。報告の各節の最後にクリーンルームの確認を書く。

## 2. 仕事

### T1. 結果の欄の TSDoc (39 欄)

次の結果の型の欄に、TSDoc の説明 (`/** … */`、その欄が何を持つかを英語の 1〜2 文、同じファイルのほかの欄と同じ文体) がありません。
欄の意味は、その欄を作る・読むコードから読み取ってください (行列の向き・単位・どの尺度か・いつ undefined か など)。

| ファイル | 型 (結果) | 欄 |
|---|---|---|
| `src/models/emmGrid.ts` | `EmmGrid` (emmeans・refGrid・contrast・pairs・emtrends・regrid の結果) | model, bhat, cov, covExp, sd, rowDf, type, nullBasis, regridded, labelVars, stillOn, factorVars, rowFam, counterfactuals, multVars, valueBase, simpleParts |
| `src/multivariate/lda.ts` | lda の結果 | _means, _activeLev, _center, _scaling, _covInverse, _scale, _origin, _spread, _x, _xNames, _tol |
| `src/multivariate/manova.ts` | manova の結果 | _residualSSPScaled, _termSSPScaled |
| `src/multivariate/classIntervals.ts` | classIntervals の結果 | style, intervalClosure, dataPrecision, warnings |
| `src/multivariate/naiveBayes.ts` | naiveBayes の結果 | tables, warnings |
| `src/htest/free1way.ts` | free1way の結果 | raoScore, fitAt |
| `src/smoothing/ppr.ts` | ppr の結果 | ridge |

- `_` で始まる欄は、当てはめの状態を後の関数 (predict など) に渡すための欄です (1.41.0 で WeakMap から結果の欄へ移した、移植のため)。
  「どの関数が読む、何の値か」を書く。`@internal` が付いている欄は、そのまま `@internal` を残す。
- `EmmGrid` の欄は 6 関数の結果で共通なので、1 か所に書けば全部に効きます。
- 説明の中の既定値や条件は、コードと食い違わないこと。

### T2. 日本語の API の訳

Claude の検査 (下) が、新しい TSDoc の項目を `docs/ja/api/*.json` に `ja` が空の形で入れ、古くなった訳に `stale` を付けます。
それを `docs/ja/api/TRANSLATING.md` と `docs/ja/api-glossary.md` (用語と表記の規則) に従って訳す。いま、前の作業の分が
未訳 1 件・stale 5 件あります (contrast と emtrends の要約など)。**最初の区切りはこの訳から始めてください。**

## 3. 往復のしかた (あなたは試験を実行できない)

- 区切り (T2 の今の分 → T1 → T1 で増えた訳) ごとに push する。Claude が型・関係する試験・日本語の API・仕様を検査し、結果
  `experiments/w147/c2/check-<番号>.md` (と `-failures.json`・`-tsc.txt`) を同じブランチに push する。次の作業は、その check のコミットの上から
  (pull してから) 始める。
- check のコミットには、Claude の道具が作り直した生成物 (新しい日本語の API の項目など) が入る。それを訳すのはあなたの仕事。

## 4. 報告 `experiments/w147/c2/chatgpt-report.md` (区切りごとに節を足す、1 節 20 行ほどまで)

区切りの名前と答えた check の番号、書いた数、判断に迷ったもの、クリーンルームの確認。
