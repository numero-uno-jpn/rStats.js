# 1.35.1 の和訳の依頼 (ChatGPT へ)

## 書き込んでよい場所 (これ以外は変えない)

- ブランチ: **`dev/check-1.35.1-ja`** だけ。依頼文に書いた土台のコミット (`dev/check-1.35.1` の SHA) から作ります。
  `main`、`dev/check-1.35.1` そのもの、ほかのブランチには push しません。PR も作りません。
- ファイル:
  1. `differences/entries/*.json` の、`text.ja` が `- (未訳) ` で始まる項目 (283 件、番号 D1088〜D1370) の **`text.ja` の値だけ**。
  2. `docs/ja/api/*.json` の、`"stale": true` か `ja` が空の項目 (263 件) の **`ja` の値**と、訳し直した項目の `stale` のキーの削除。
- それ以外のファイル (src/、test/、scripts/、docs/ のほかのファイル、生成物の `docs/differences-from-r.md`・
  `docs/ja/differences-from-r.md`・`differences/STATUS*.md`・`docs/differences/index.html`、`differences/document.json`) は
  変えません。生成物は私 (Claude) が手元で作り直します。
- push の後、ブランチの HEAD のコミットが自分の書いたものか確かめ、その SHA を報告に書きます。

## クリーンルーム (毎回の決まり)

- R とパッケージ (metafor、lme4、forecast など) のソースは読まない・思い出して書かない・写さない (関数の本体の表示、ミラー、
  引用も)。この作業は和訳だけなので、ソースを見る必要はありません。
- ウェブ検索は要りません。もし検索の結果にソースの抜粋が見えたら、使わずに報告します。
- 報告の最後に「ソースを読んでいない」ことの確認を 1 行書きます。

## 1. 差異 DB の項目 (`differences/entries/*.json`)

- 対象: `text.ja` が `- (未訳) ` で始まる項目。今の `text.ja` は英文の写しに印を付けただけです。`text.en` を和訳し、
  `text.ja` を **`- ` で始まる箇条書き 1 項目**の訳文で置き換えます (`(未訳)` の印は消す)。
- 手本: 同じファイルの既存の項目の `text.ja` (例: D1054、D0864)。文体は です・ます体、句点「。」、読点「、」、括弧は半角
  `( )`、コロンは半角 `:`、和文と英数字・インラインコードの間に半角スペース。太字 (`**...**`) の見出しは名詞句に訳し、
  末尾の句点は付けない (既存の項目と同じ)。
- 次のものは一字も変えずに残します: インラインコード (`` `...` ``) の中身 (rStats.js の関数名・オプション名、R の式)、
  引用符の中の R のエラーや警告の文言 (英語のまま、例: "Loglik converged before variable j ; coefficient may be
  infinite.")、数値、版 (1.35.1)、D 番号 (D0401 など)。
- 用語は `docs/ja/api-glossary.md` と既存の項目に合わせます (例: covariate 共変量、standard error 標準誤差、
  log-likelihood 対数尤度、random effect 変量効果、fixed effect 固定効果、variance component 分散成分、
  aliased 別名 (の列)、separation 分離、rounding 丸め、degrees of freedom 自由度)。
- 数値・条件・向き (大きい/小さい、上/下) を変えたり、原文にない説明を足したりしません。
- JSON として正しい形のまま書き戻します (インデント 2、UTF-8、キーと項目の順は変えない)。

## 2. API リファレンス (`docs/ja/api/*.json`)

- `docs/ja/api/TRANSLATING.md` の規則に従います (変えてよいのは `ja` だけ、`⟦codeN⟧`・`{@link ...}`・インラインコード・
  改行の位置を残す、訳し直したら `stale` のキーを削除)。
- 対象のファイルと件数 (訳し直し・未訳): time-series 76、regression 47、meta-analysis 21、numerical-methods 18、
  hypothesis-tests 17、descriptive-statistics 15、multivariate-analysis 13、smoothing 9、survival-analysis 9、
  distributions 7、linear-algebra 7、mixed-models 7、causal-inference 4、model-selection 4、effect-sizes-and-power 3、
  linear-models-and-anova 2、plot-data 2、special-functions 1、generalized-linear-models 1 (svyglm)。
- `node scripts/api-ja-extract.mjs` は実行できなくてかまいません (私が実行します)。

## 3. 報告

- push したブランチと HEAD の SHA、訳した件数 (差異 DB、API のファイルごと)、「(要確認)」を付けた語の一覧、
  クリーンルームの確認。
- 1 回の返答に収まらないときは、差異 DB → API の順に、途中まででも push して報告し、残りの範囲を書きます。
