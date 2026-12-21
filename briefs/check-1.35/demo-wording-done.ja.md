# デモの文言の見直し: 反映の報告 (1.34.1 に含める)

案 `briefs/check-1.35/demo-wording-proposal.ja.md` の 2 節 (高・中・低) と 3 節 (S1〜S9) を反映し、あわせて
sampling variance の訳を「推定値の分散」に変えた (2026-12-03 のユーザーの決定)。作業の前に `git log --oneline -3` に
`8038340c` があることを確かめた。git は読み取りだけ、src/・差異 DB・oracle・fuzz135/fix135 の試験・CHANGELOG は
変えていない。

## 1. 変えたファイル

- `demo/i18n.js` (英日の文言。新しいキー 17 個: `cmp.tolShown`、`cmp.tolNoteLead`、`cmp.passTitle`・`failTitle`・
  `noRTitle`・`pendingTitle`、`examples.guide` と `examples.guide.*` (8 個)、`plots.match`、`plots.checksHint`。
  `cmp.tol` は「R との比較」の表の列名 (Tolerance / 許容誤差) に転用。英日のキーの数は 484 で一致)
- `demo/examples.js` (カードと「R との比較」の表の作り)、`demo/plots.js`、`demo/plotFigures.js`、`demo/app.js`、
  `demo/style.css`、`demo/index.html` (英語の既定の文言)
- `demo/examples.json` (題の ja 37 件・en 1 件、`tolNote` の ja 59 件。js・r・tol は 1 件も変えていないことを HEAD と
  比べて確認)、`demo/examples.R` (生成し直し。題の en の
  1 件だけが変わる。R の値 `demo/r-results.json` は題に依らないので作り直していない)
- 推定値の分散: `docs/ja/api-glossary.md`、`docs/ja/api/meta-analysis.json`、`docs/ja/r-functions.json`、
  `docs/ja/r-functions.md`、`README.ja.md` (5 節)

## 2. 反映した項目 (案の番号ごと)

### 優先度: 高

- **H1** `examples.hint`: 案のとおり (英日)。
- **H2** `examples.rLink`: 案のとおり (英日)。
- **H3** `cmp.intro`: 案のとおり (英日)。
- **H4** `cmp.relErr` を「Largest relative error / 相対誤差 (最大)」に。`errShown` は新しいキー `cmp.tolShown`
  (「(a match if at most {0})」/「(許容誤差 {0} 以下なら一致)」) を使う。表の列名も同じキーで変わる。
- **H5** `cmp.tolNoteLead` (「Why the tolerance is looser: 」/「許容誤差を広げている理由: 」) をコードで前に付ける
  (S4)。英語が残っていた ja の 17 件は案の文に直した (n はそれぞれの桁数のまま。スクリプトで元の「約 n 桁」と
  一致することを確かめた)。
- **H6** `plots.checksSelf`・`plots.selfHint`・`plots.selfOk`: 案のとおり (英日)。
- **H7** `plots.checks` (ja)・`plots.checksOk`・`plots.checksNg`・`plots.value`・`plots.relDiff`: 案のとおり。5 列目の
  見出しは新しいキー `plots.match` (Match / 判定)。
- **H8** `label.matrix`・`label.matrixA`・`tests.matrix`・`err.emptyMatrix` の ja: 案のとおり。英語はそのまま。

### 優先度: 中

- **M1** `app.tagline` (英日。`index.html` の英語の既定の文も)、**M2** `footer.text` (同じ)、**M4** `plots.intro`、
  **M6** `plots.layer`・`plots.rows`、**M7** `run.hint`・`run.stopped`・`run.noLib`、**M8** `area.importFrom` (ja)、
  **M9** `area.smoothing.intro` の最後の文 (英日)、**M13** `cmp.status`、**M14** `forms.survival.intro` (ja)、
  **M15** `forms.metagen.desc` (ja)、**M16** `plots.reference`: 案のとおり。
- **M3** `cmp.rInfo`: ja は案のとおり。en は日時の書式 (「2 December 2026 at 15:39 GMT+9」) に「at」が入るので、
  案の「… on {1} at {2}.」を「R's values were computed with {0} on {1} ({2}).」にした。
- **M5** `plots.noChecks` は案のとおり。`plots.noSelfChecks` (R の値のない図) は比べる相手が R ではないので、
  「The comparison with rStats.js's other functions is shown for the example data only; choose an example data set
  to see it.」/「rStats.js のほかの関数の結果との比較は、例のデータを選んだときに表示します。」にした。
- **M10** `tolNote` の ja 59 件をすべて です・ます調に (句点も付けた)。あわせて「許容」は「許容誤差」に、「(約 n 桁)」は
  「(一致は約 n 桁)」にそろえた。
- **M11** 人名のカタカナ: 対象の 28 件のうち 22 件を英字に (Wilcoxon、Welch、Yates、Fisher、Mann-Whitney、
  Pearson、Kendall、Spearman、Holm、Bonferroni、Hochberg、Hommel、Benjamini-Hochberg、Benjamini-Yekutieli、
  Frobenius、Hilbert、Moore-Penrose (用語集どおり「Moore-Penrose の一般化逆行列」)、Pearson 残差、Cook の距離)。
  **用語集がカタカナに決めている 6 件は変えなかった** (5 節の 1)。
- **M12** 題の版の番号: williams-scheffe-kendall (en・ja)、meta-glmm-emmprep (ja) の題から版を除いた。あわせて
  表示の正規表現も、括弧の中のほかの語と並ぶ版 (「(1.28.0; …)」「(…、1.27.0)」) を除くようにした (S3)。
- 方針 (案の 1 節「用語を 1 組に固定」) に合わせて、案に挙がっていない次の 3 か所も直した: `area.models.intro` の ja
  「入口は /emmeans」→「import 元は /emmeans」と「どれも R と照合しています」→「どれも R と比べています」、題
  meta-analysis-effects-model-and-inference の ja「ランダム効果メタアナリシス」→「変量効果のメタアナリシス」。

### 優先度: 低

- **L1** `cmp.notNumeric`、**L2** `plots.noFallback`、**L3** `area.timeseries.intro` (英日から「from 1.32:」「1.32 からの」
  を削除)、**L4** `area.functions` (ja)、**L5** `code.heading`、**L6** `forms.w.group` (ja)、**L9** `status.useLocal`:
  案のとおり。
- **L7** 題の ja の「, 」: 対象の 13 件を「・」か「、」に。案の一覧にない 2 件 (chisq-rxc「(3 × 3、期待度数つき)」、
  drop1-add1-extractaic「(drop1・add1・extractAIC)」) も直した。残る「, 」は式やコードの中 (`poly(x, 2)`、
  `(0, 2)` など) だけ。
- **L8** `tests.more-*.intro`: 節で使う入力の形だけに (ksample・pairwise・models は群、blocks はブロックと層)。英日とも。
  pairwise の pairwise.prop.test (x と n) と models の lm (x と y) は入力欄のラベルで分かるので書いていない。
- **L10** vi の訳: ユーザーの決定で「推定値の分散」に (5 節)。`forms.lbl.vi` は「vi (推定値の分散)」、`forms.meta.intro`
  は「効果量と、その標準誤差または推定値の分散 (sampling variance) を統合します。」、`forms.rma.desc` も同じ語に。

### 文言だけでは足りない点

- **S1** 例題の欄の説明の下に閉じた `details` (「How to read a card / カードの見方」、`data-testid="example-guide"`)
  を置いた。中身は JavaScript のコード、R のコード (あらかじめ実行して値を保存)、両方が数値を 1 列に並べて返す理由、
  rStats.js・R の値、相対誤差 (最大) と許容誤差、札の意味、「R との比較」タブへのリンク (`#compare`)。
- **S2** 札 (`badge()`) に `title` を付けた (`cmp.<状態>Title`、言語の切り替えで更新される)。両方がエラーのときの
  一致も pass の説明に書いた。
- **S3** 題を、括弧の外の最初の「: 」でコロンの前 (名前) と後 (補足、小さく薄い文字) に分けて表示する
  (`titleParts`、カードの見出しと「R との比較」の表の行見出しの両方)。`examples.json` に `detail` は足していない。
- **S4** `tolNote` の前置きをコードで付けた (H5)。
- **S5** 「描画用のデータ」の R との比較の表の上に `plots.checksHint` を 1 行足した (R の値がない図では従来どおり
  `plots.selfHint`)。5 列目の見出しは H7。
  R の値のない図の見出し「rStats.js のほかの関数の結果との比較」は大文字にしない (4 節)。
- **S6** 「R との比較」の表に許容誤差の列 (`cmp.tol`) を足した (相対誤差 (最大) と判定の間)。
- **S7** `cmp.rInfo` の日時を `toLocaleString` で言語に合わせて出す (ja「2026年12月2日 15:39 JST」、
  en「2 December 2026 at 15:39 GMT+9」。見る人の時間帯)。読めない文字列のときはそのまま出す。
- **S8** 「use your local build (for developers) / 手元のビルドを使う (開発者向け)」のリンクは、localhost・127.x・
  ::1・*.local・私用アドレス (10/8、172.16/12、192.168/16)・Tailscale (100.64/10) で開いたときだけ出す。
  `?src=local` で開いたときの「use jsDelivr」は従来どおり出す。公開ページ (github.io) では出ない。
- **S9** `plotFigures.js` の `datasets` を `{ en, ja }` に (25 図、27 個の名前)。R のデータ名 (`survival::lung` など)
  はそのまま、括弧の中の説明だけ訳した。表示は `labelIn` が `{ en, ja }` も受け取るようにした。選択肢の `value`
  (キー) は変えていないので試験の選び方は同じ。

## 3. 反映しなかった・変えたもの

1. **M11 のうち用語集がカタカナに決めている 6 件は変えなかった。** chol と chol-pivot (用語集 252 行「Cholesky
   decomposition | コレスキー分解」)、bessel (746 行「ベッセル関数」、定着した訳語なのでカタカナと明記)、
   smirnov-birthday-129 (958 行「2 標本スミルノフ統計量」)、rwishart-seed-129 (960 行「ウィシャート分布」は分布名
   で規則 11 のカタカナ、スミルノフ統計量も上と同じ)、ts-statespace-132 (982 行「カルマン・フィルタ」。表記だけ
   用語集に合わせて「カルマンフィルタ」→「カルマン・フィルタ」にした)。案の 1 節の「用語は用語集と docs/ja/ に
   合わせる」を優先した。英字にするなら用語集の変更が要るので、ユーザーの判断を待つ。
2. M3 の en、M5 の `plots.noSelfChecks`、L8 の書き方 (上に理由)。
3. 札の英語 (pass / fail) は変えていない (案にない)。説明文の「matches」と札の「pass」が違う語なのは今のまま。
4. `docs/ja/api/TRANSLATING.md` には用語の表がなく、用語集は `docs/ja/api-glossary.md` (TRANSLATING.md が
   参照するもの) なので、そちらの行を更新した。TRANSLATING.md 自体は変えていない。

## 4. 試験の結果

- `npx vitest run test/demo.test.ts test/demoPlots.test.ts test/demoCodeFormat.test.ts test/demoRformat.test.ts
  test/rIndexDoc.test.ts test/areas.test.ts`: 6 ファイル 514 件すべて通過 (examples.R が最新であること、例題 459 件が
  R と一致すること、許容誤差の理由の有無、r-functions.md が生成と一致することを含む)。
- `node scripts/demo-examples.mjs`: examples.R を作り直し (459 件)。
- `node scripts/api-ja-extract.mjs` (TMPDIR は作業用の一時ディレクトリ): 私の変えた meta-analysis.json は変化なし・
  stale なし。プレースホルダー・`{@link}`・インラインコードの照合 (TRANSLATING.md 5 節の検査) も一致。
  ただし **generalized-linear-models.json の `GlmAnovaResult.rowNames#summary` が stale になった**。原因は作業ディレクトリ
  にあるユーザーの未コミットの src の変更 (glmAnova の行名の TSDoc) で、私の変更ではないので、そのファイルは実行前の
  状態に戻した。訳し直しの案: 「行名です。式からの 1 つの当てはめでは `\"NULL\"` と式の項のラベル (行列からの当てはめ
  では `\"x1\"`、`\"x2\"`、...: 列ごとに 1 行)、比較では `\"1\"`、`\"2\"`、... です。」
- `npm run build` の後で `node test/browser/run.mjs` (16 / 16 通過) と `DEMO_SCREENSHOTS=… node test/browser/demo.mjs`
  (1 回だけ): **1507 / 1507 通過**。「R との比較」は 459 / 459 が一致、ページのエラーなし、360 px で横スクロールなし。
- 画面の確認: 上の試験の画面写真 (en-light・ja-dark・mobile-390 の全タブ) と、同じ配信の仕方 (ポートを使わない
  page.route) の小さなスクリプトで要素の写真 (例題の欄の見出しと「カードの見方」を開いたもの、lmer のカード、
  「描画用のデータ」の比較の表と選択肢、英日と幅 390 px) を撮って見た。長い文言の折り返し・表の幅に崩れはない。
  札の `title` が英日で出ること、公開と同じ扱いのホスト (rstats.test) では手元のビルドへのリンクが出ないことも確かめた。
  一時ファイルは `$CLAUDE_JOB_DIR/tmp/demowording2/` の下だけ。
- 写真で見つけて直したもの: 「描画用のデータ」の小見出しは CSS で大文字になるので、「rStats.js のほかの関数の結果との
  比較」が「RSTATS.JS …」と出た。その見出しだけ大文字にしない (`keep-case`、`demo/plots.js` と `demo/style.css`)。
  この修正はブラウザの試験の後なので、`npx vitest run test/demo.test.ts test/demoPlots.test.ts` (501 件通過) と要素の
  写真の撮り直しで確かめた (ブラウザの試験は流し直していない)。
- 気づいた点 (変えていない): 英語の「All {1} quantities agree」は 1 項目のとき「All 1 quantities agree (1 of 1).」に
  なる (前の「All 1 values agree」と同じ問題)。

## 5. 「標本分散」を「推定値の分散」に直したファイルと件数

| ファイル | 件数 | 内容 |
|---|---|---|
| `docs/ja/api-glossary.md` | 1 | 用語の行を「推定値の分散」に。変更日・理由 (sample variance の「標本分散」と区別) と、初出に英語を添える規則を備考に |
| `docs/ja/api/meta-analysis.json` | 8 | `EscalcResult.vi`、`RanktestOptions.vi`、`RmaResult.vi`、`escalc#@returns`、`escalc#summary`、`rma#@param viOrOptions`、`rmaMv#@param V`、`vcalc#@param vi`。英語を添えたのは `EscalcResult.vi` (ファイルの最初) と `escalc#summary` (escalc のページ) |
| `docs/ja/r-functions.json` | 1 | `escalc` (英語を添えた) |
| `docs/ja/r-functions.md` | 1 | 上の生成先 (同じ文。`test/rIndexDoc.test.ts` で生成と一致を確認) |
| `README.ja.md` | 1 | 機能の表の `escalc` (英語を添えた) |
| `demo/i18n.js` | 3 | `forms.lbl.vi`、`forms.meta.intro` (英語を添えた)、`forms.rma.desc` |
| 計 | 15 | |

直さなかったもの (標本の分散 = sample variance の意味): `docs/ja/migrating-from-jstat.md` 96 行、`docs/ja/r-functions.json`
と `.md` の `variance`、`docs/ja/api/descriptive-statistics.json` の `variance`、`docs/ja/api/hypothesis-tests.json` の
`VarTestResult.estimate` (標本分散の比)。日本語の手引き (`docs/ja/guide/`) と ROADMAP・CONTRIBUTING には vi の意味の
「標本分散」はなかった。

**直せなかったもの:** 差異 DB の D0979 (`differences/entries/03-deliberate-differences.json` の ja「変量効果の推定法で
標本分散 0 の研究がある `rma`」) と、その生成物 `docs/ja/differences-from-r.md` 1080 行・`docs/differences/index.html`。
差異 DB は書き込みの範囲外なので、「推定値の分散が 0 の研究がある」への変更をお願いしたい。

**気づいた点 (変えていない):** sampling error の訳「標本誤差」が `rmaMv#@param V`、`docs/ja/guide/05-meta-analysis.md`
116 行、`docs/ja/r-functions.md` の rma.mv・vcalc にある。「推定値の分散」とそろえるなら「推定値の誤差」などに変える
候補。また用語集 913 行の「random effects (model) | ランダム効果 (モデル)」は、docs/ja とデモの「変量効果」と違う。

## 6. CHANGELOG の英語の箇条書きの案

```markdown
### Documentation

- **Demo wording:** the example cards and the Compare with R tab say what is compared: each example's JavaScript run
  with rStats.js in the browser against the values R computed beforehand (demo/r-results.json), with the largest
  relative error and the tolerance it must be within; a card with a looser tolerance gives the reason after a lead,
  a closed "How to read a card" explains the parts and the labels, and the labels explain themselves on hover. The
  Compare with R table has a tolerance column and gives the date of R's values in the page's language.
- **Demo:** long example titles show their name and, after the colon, the detail in smaller text; version numbers are
  left out of titles. The Plot data tab says where R's values come from, names its table's columns, and gives the
  example data sets' names in Japanese. The link to a local build is offered only on a local host.
- **Japanese:** the demo's Japanese text is in the polite style throughout, with the names of people in Latin letters
  (Wilcoxon, Fisher, Pearson, ...) as in the glossary; "sampling variance" (metafor's `vi`) is now 推定値の分散 in
  the glossary, the API reference, the demo and README.ja.md, so that it is not confused with the sample variance
  (標本分散).
```
