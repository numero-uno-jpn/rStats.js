# デモの文言の見直し: 案 (1.35 の点検)

これは案だけで、`demo/` はまだ変更していない。調べた範囲は `demo/i18n.js` の英日すべてのキー、`demo/*.js` に直接書かれた
文言、`demo/examples.json` の題 (459 件) と `tolNote` (59 件)。画面は `?src=local` 相当 (dist を差し替え) で日本語の
「描画用のデータ」と「R との比較」を開き、画面写真で確かめた。

きっかけは、「描画用のデータ」のタブにある「例題 (24): 各例題をここで計算し、R が出力した値と比べています。」の意味が
伝わらなかったこと。実際には「各例題の JavaScript を rStats.js でこのブラウザの中で実行し、同じ計算を R で**あらかじめ**
実行して保存しておいた値 (`demo/r-results.json`) と比べ、数値ごとの相対誤差の最大が許容誤差以下なら「一致」と表示する」。
この「誰が・どこで・いつ計算した値か」と「一致の基準」が、画面のどこにも書かれていない。直すべき点の中心はここにある。

## 1. 全体の方針

- **主語と場所を書く。** 「rStats.js が、このブラウザで計算した値」と「R で、あらかじめ計算して保存した値」を書き分ける。
  「ここ」「値」「ライブラリ」(rStats.js のことか、描画ライブラリのことか) だけで済ませない。
- **用語を 1 組に固定する。** 例題 / R との比較 (動詞は「比べる」) / 一致・不一致 / 相対誤差 / 許容誤差。今は「照合」
  「照らし合わせ」「例のカード」「件の値」が混ざっている。タブの名前が「R との比較」なので、画面の文言は「比べる」に
  そろえる。
- **詳しい説明は 1 か所にまとめる。** 一致の基準 (相対誤差・許容誤差・NaN の扱い) は「R との比較」タブの説明に置く。
  各タブの例題の欄には 2 文の要約を置き、細部は「見方」(3 節の S1) で補う。
- **長さの目安。** 説明は 2〜3 文まで。カードの中の見出し (dt) は、狭い画面で値の幅を削らないよう短くする。
- **日本語の表記。** です・ます調。括弧とコロンは半角で、スペースは括弧の外側だけ。読点は「、」。人名に由来する名前は
  英字 (`docs/ja/api-glossary.md` の規則 11: Wilcoxon、Fisher、Pearson など)。用語は用語集と `docs/ja/` に合わせる
  (例: random effects は「変量効果」。`docs/ja/api/meta-analysis.json` で 41 回、「ランダム効果」は 1 回)。

## 2. 直すべき文言

### 2.1 優先度: 高

#### H1. 例題の欄の説明 (`examples.hint`、各タブの下の「例題 (n)」の直下)

- 今 (en): Each example is evaluated here and compared with the value R printed.
- 今 (ja): 各例題をここで計算し、R が出力した値と比べています。
- 案 (en): Each example's JavaScript is run with rStats.js in this browser and compared with the values that R
  computed beforehand for the same calculation (demo/r-results.json). An example matches when its largest relative
  error is within the tolerance.
- 案 (ja): 各例題の JavaScript をこのブラウザの中で rStats.js により実行し、同じ計算をあらかじめ R で実行して保存した値
  (demo/r-results.json) と比べています。数値ごとの相対誤差の最大が許容誤差以下なら「一致」です。
- 理由: 「ここ」が何を指すか分からない (ページか、タブか、サーバーか)。「計算」の主語 (rStats.js) がない。R の値が
  事前に保存したものだと書かれていないので、R がブラウザで動いているように読める。「比べています」の結果 (一致・不一致)
  の基準がない。

#### H2. examples.R へのリンク (`examples.rLink`、H1 の右と「R との比較」の説明の右)

- 今 (en): Run all examples in R with source("examples.R")
- 今 (ja): すべての例題を R で実行する: source("examples.R")
- 案 (en): Download examples.R (in R, source("examples.R") prints every example's values)
- 案 (ja): examples.R をダウンロード (R で source("examples.R") とすると、すべての例題の値を表示します)
- 理由: 実際は `download` 属性つきのリンクで、押すとファイルが保存されるだけ。今の文言はボタンのように読め、押すと
  R が動くと誤解される。

#### H3. 「R との比較」タブの説明 (`cmp.intro`)

- 今 (en): Every curated example is evaluated with rStats.js in this browser and compared with the output of R. The
  relative error is |JS − R| / |R| (absolute where R gives 0); NaN and infinities must match exactly.
- 今 (ja): すべての例題をこのブラウザの rStats.js で計算し、R の出力と比べます。相対誤差は |JS − R| / |R| です
  (R の値が 0 のときは絶対誤差)。NaN と無限大は完全に一致する必要があります。
- 案 (en): Each curated example's JavaScript is run with rStats.js in this browser and compared with the values that R
  computed beforehand for the same calculation (demo/r-results.json). For every number the relative error
  |rStats.js − R| / |R| is taken (the absolute error where R gives 0); the example matches when the largest is within
  its tolerance (1e-12 for most examples). NaN and infinities match only when they are the same. Examples with a
  looser tolerance say why on their card.
- 案 (ja): 各例題の JavaScript をこのブラウザの中で rStats.js により実行し、同じ計算をあらかじめ R で実行して保存した値
  (demo/r-results.json) と比べます。数値ごとに相対誤差 |rStats.js − R| / |R| を求め (R の値が 0 のときは絶対誤差)、
  その最大が例題ごとの許容誤差 (多くは 1e-12) 以下なら「一致」です。NaN と無限大は、同じ値のときだけ一致とします。
  許容誤差を広げた例題には、カードにその理由を書いています。
- 理由: 「JS」が初出で説明なし (表の列名は「rStats.js」)。R の値が事前計算であることが書かれていない。一致の判定が
  「最大」で「許容誤差以下」であることがない (許容誤差は表に出ていない。3 節の S6)。許容誤差 1e-12 の例題は 459 件の
  うち 363 件。

#### H4. 例題のカードの「相対誤差」の行 (`cmp.relErr` と `demo/examples.js` の `errShown`)

- 今 (en): Relative error　2.1e-16  (tolerance 1e-12)
- 今 (ja): 相対誤差　2.1e-16  (許容誤差 1e-12)
- 案 (en): Largest relative error　2.1e-16 (a match if at most 1e-12)
- 案 (ja): 相対誤差 (最大)　2.1e-16 (許容誤差 1e-12 以下なら一致)
- 変更の仕方: `cmp.relErr` の文言を変え、`errShown` の `(${t("cmp.tol")} ${fmt(e.tol)})` を新しいキー
  (例: `cmp.tolShown`、en "(a match if at most {0})"、ja "(許容誤差 {0} 以下なら一致)") に置き換える。「R との比較」の表の
  列名も同じキーなので一緒に変わる。
- 理由: 複数の数値の**最大**の相対誤差なのに、その旨がない。許容誤差の数値が何の基準かカードだけでは分からない。
  不一致のときも条件文なので矛盾しない。

#### H5. 許容誤差の理由 (`examples.json` の `tolNote`、カードの末尾の小さい文字)

- 今: 前置きなしで「lme4 は最適点の近くで最適化を止め、…一致は約 5 桁」のような文だけが出る。
- 案: 前置きを付ける。新しいキー `cmp.tolNoteLead`、en "Why the tolerance is looser: "、ja "許容誤差を広げている理由: "。
  `demo/examples.js` の `tolNote` の表示でその後に本文を続ける。
- さらに、日本語の `tolNote` のうち 17 件に英語が訳されずに残っている。次のように直す (どれも括弧の中だけの問題)。

  | 対象の id | 今の ja (括弧の中) | 案 (ja の文全体) |
  |---|---|---|
  | ts-arima-airline、ts-arima0、ts-forecast-arima、ts-auto-arima、ts-checkresiduals、ts-accuracy-cv、ts-dm-test | (optim's BFGS at its default relative tolerance 1e-8 of the likelihood) | R の最適化 (optim の BFGS) は、尤度の相対許容誤差の既定値 1e-8 で、最適点の手前で止まります。rStats.js は最適点まで進むので、一致は約 n 桁です。 |
  | ts-ets、ts-stlm-forecast、ts-stlf、ts-forecast-generic、ts-smoothing-methods、ts-hw、ts-thetaf | (forecast's ets: Nelder-Mead at its default tolerance) | R の最適化 (forecast の ets が使う Nelder-Mead) は、既定の許容誤差で、最適点の手前で止まります。rStats.js は最適点まで進むので、一致は約 n 桁です。 |
  | mle-selfstart-131 | (stats4's mle: optim's BFGS at its default tolerance) | R の最適化 (stats4 の mle が使う optim の BFGS) は、既定の許容誤差で、最適点の手前で止まります。rStats.js は … |
  | ts-structts | (StructTS: optim's L-BFGS-B at its default tolerance) | R の最適化 (StructTS が使う optim の L-BFGS-B) は、既定の許容誤差で、最適点の手前で止まります。rStats.js は … |
  | ts-tsdiag | (StructTS: optim's L-BFGS-B at its default tolerance, which moves the residuals) | R の最適化 (StructTS が使う optim の L-BFGS-B) は、既定の許容誤差で最適点の手前で止まり、残差もその分ずれます。rStats.js は … |

  (n は今の各文の桁数のまま。)
- 理由: 前置きがないと、なぜこの文がカードにあるのか分からない。英語の残りは日本語の画面で読めない。

#### H6. 「描画用のデータ」の自己照合の見出しと説明 (`plots.checksSelf`、`plots.selfHint`、`plots.selfOk`)

- 今 (en): Checked against the library's own results / The plot data of this figure is checked against what rStats.js's
  other functions give for the same data. R's values for these functions are compared in the example cards below and
  in Compare with R. / All {1} values agree ({0} of {1}).
- 今 (ja): ライブラリ自身の結果との照合 / この図の描画用のデータを、rStats.js のほかの関数が同じデータで返す値と照合します。
  これらの関数の R との照合は、下の例のカードと「R との比較」にあります。 / {1} 件の値がすべて一致しました ({0} / {1})。
- 案 (en): Compared with rStats.js's other functions / This figure has no stored R values, so its plot data is compared
  with what rStats.js's other functions give for the same data. Those functions are compared with R in the examples
  below and in the Compare with R tab. / All {1} quantities agree ({0} of {1}).
- 案 (ja): rStats.js のほかの関数の結果との比較 / この図には保存した R の値がないため、描画用のデータを、rStats.js の
  ほかの関数が同じデータで返す値と比べます。それらの関数と R との比較は、下の「例題」と「R との比較」のタブにあります。
  / {1} 項目すべてが一致しました ({0} / {1})。
- 理由: このタブには「描画ライブラリ」(Observable Plot・Plotly.js) の選択があるので、「ライブラリ自身」は描画ライブラリの
  ことに読める。「例のカード」は欄の見出し「例題」と合わない。「件の値」の 1 件は 1 つの数値ではなく、数値の並び
  (例: 「リスク表の時刻の S(t)」) なので「項目」にする。

#### H7. 「描画用のデータ」の R との比較の表 (`plots.checks`、`plots.checksOk`、`plots.checksNg`、`plots.value`、`plots.relDiff`、`demo/plots.js` の 5 列目)

| キー | 今 (en / ja) | 案 (en / ja) |
|---|---|---|
| `plots.checks` | Compared with R / R との照合 | Compared with R / R との比較 |
| `plots.checksOk` | All {1} values match R ({0} of {1}). / {1} 件の値がすべて R と一致しました ({0} / {1})。 | All {1} quantities match R ({0} of {1}). / {1} 項目すべてが R と一致しました ({0} / {1})。 |
| `plots.checksNg` | {0} of {1} values match R. / {1} 件のうち {0} 件が R と一致しました。 | {0} of {1} quantities match R. / {1} 項目のうち {0} 項目が R と一致しました。 |
| `plots.value` (表の 1 列目) | Value / 値 | Quantity / 比べた量 |
| `plots.relDiff` (表の 4 列目) | Largest relative difference / 最大の相対差 | Largest relative error / 相対誤差 (最大) |
| 5 列目の見出し (今は空、中身は ✓/✗) | (なし) | Match / 判定 |

- 理由: 「値」の列に入るのは数値ではなく項目の名前。「相対差」と「相対誤差」が同じものなのに別の語。✓/✗ の列に
  見出しがない。R の値の出どころは 3 節の S5 で 1 行足す。

#### H8. 行列・表の入力欄の「1 行に 1 行ずつ」(`label.matrix`、`label.matrixA`、`tests.matrix`、`err.emptyMatrix`)

| キー | 今 (ja) | 案 (ja) |
|---|---|---|
| `label.matrix` | 表 (1 行に 1 行ずつ) | 表 (表の 1 行ごとに改行) |
| `label.matrixA` | 行列 A (1 行に 1 行ずつ) | 行列 A (行列の 1 行ごとに改行) |
| `tests.matrix` | 分割表 (1 行に 1 行) | 分割表 (表の 1 行ごとに改行) |
| `err.emptyMatrix` | 行列を入力してください (1 行に 1 行ずつ) | 行列を入力してください (行列の 1 行ごとに改行します) |

- 英語 (one row per line) はそのままでよい。
- 理由: 日本語では「行」が入力欄の行と表の行の両方を指すので、「1 行に 1 行」が同語反復に見えて意味が取れない。

### 2.2 優先度: 中

| # | キー・位置 | 今 (en / ja) | 案 (en / ja) | 理由 |
|---|---|---|---|---|
| M1 | `app.tagline` (見出しの下) | R-compatible statistical functions for JavaScript, computed in your browser and checked against R. / R と同じ結果を返す JavaScript の統計関数です。計算はこのブラウザの中で行い、R の出力と照らし合わせています。 | R-compatible statistical functions for JavaScript. Everything on this page is computed in your browser and compared with values computed beforehand in R. / R と同じ結果を返す JavaScript の統計関数です。このページの計算はすべてこのブラウザの中で行い、あらかじめ R で計算しておいた値と比べています。 | 最初に読まれる文。R がブラウザで動いていないことをここで伝える。「照らし合わせ」を「比べる」にそろえる |
| M2 | `footer.text` | … R values come from demo/r-results.json. / … R の値は demo/r-results.json から読み込んでいます。 | … the R values were computed beforehand in R and are stored in demo/r-results.json. / … R の値は、あらかじめ R で計算して demo/r-results.json に保存したものです。 | ファイル名だけでは何のファイルか分からない |
| M3 | `cmp.rInfo` (「R との比較」の集計の下) | R values: {0} on {1}, generated {2}. / R の値: {0} ({1})、{2} に生成。 | R's values were computed with {0} on {1} at {2}. / R の値は、{1} の {0} で {2} に計算したものです。 | 「生成」が何の生成か分からない。日時は ISO の生の文字列 (3 節の S7) |
| M4 | `plots.intro` | rStats.js/plot returns what R's plots draw as rows for any plotting library. Pick a figure: … / rStats.js/plot は、R の図が描く値を、どの描画ライブラリにも渡せる行の配列で返します。図を選ぶと、… | rStats.js/plot returns the numbers that R's plots draw (curve points, intervals, tables) as arrays of plain objects, one per row, ready for any plotting library. Pick a figure on the left: the rows rStats.js computes in your browser are drawn with Observable Plot or Plotly.js, on example data shipped with R or your own CSV, with the key numbers compared with R, the rows to download and the code to copy. / rStats.js/plot の関数は、R の図に描かれる数値 (曲線の点・区間・表など) を、1 行を 1 つのオブジェクトとした配列で返します。どの描画ライブラリにもそのまま渡せます。左で図を選ぶと、このブラウザで計算した行を Observable Plot か Plotly.js で描きます。データは R に付属する例のデータか自分の CSV で、主な数値を R と比べた結果、行のダウンロード、同じ図を描くコードも示します。 | 「R の図が描く値」「行」が JavaScript の開発者に通じにくい。「左で」と位置を示す |
| M5 | `plots.noChecks` / `plots.noSelfChecks` | Values are compared with R for the example data only. / R との照合は例のデータのときだけです。 | Your own data has no R values to compare with; choose an example data set to see the comparison. / 自分のデータには比べる R の値がありません。比較は例のデータを選んだときに表示します。 | なぜ比べないのかを書く。「照合」をそろえる |
| M6 | `plots.layer` / `plots.rows` | Layer / 層、The rows (plot data) / 行 (描画用のデータ) | Layer (layers) / 層 (layers)、Rows of the plot data / 描画用のデータの行 | 「層」は検定の「層 (strata)」と同じ画面群にあり紛れる。返り値のキー名 `layers` を添える (`docs/ja/plotting.md` は「層」) |
| M7 | `run.hint` / `run.stopped` / `run.noLib` (コードの実行の窓) | Runs in a worker with the library's functions in scope. … / ライブラリの関数が使える状態で Worker の中で実行します。…、中止しました。新しい Worker を用意しました。、ライブラリを読み込めませんでした: {0} | Runs in this browser, in a separate thread (a Web Worker) with every rStats.js function in scope, so the page stays responsive. The value of the last expression is the result. Ctrl+Enter runs again; Esc closes. / Stopped. Press Run again to start over. / Could not load rStats.js: {0}。ja: rStats.js の関数をすべて使える状態で、このブラウザの別のスレッド (Web Worker) で実行するので、ページは固まりません。最後の式の値が結果です。Ctrl+Enter でもう一度実行、Esc で閉じます。 / 中止しました。[もう一度実行] で最初から実行できます。 / rStats.js を読み込めませんでした: {0} | 「Worker」「ライブラリ」の説明がない。中止の後に利用者がすることを書く |
| M8 | `area.importFrom` (分野のタブの説明) | Import from / 読み込む入口 | (en はそのまま) / import 元 | 「入口」は repo の内部の言い方で、初見では通じない |
| M9 | `area.smoothing.intro` の最後の文 | The examples below are those that call these functions. / 下の例は、これらの関数を呼ぶものです。 | The examples below include those of other tabs that call these functions. / 下の例題には、ほかのタブの例題のうち、これらの関数を使うものも含めています。 | 実際はほかのタブの例題も出している (`inTab`)。件数が他のタブと重なる理由が分かる |
| M10 | `tolNote` 全 59 件の ja | である調 (「求める」「解く」「止まる」) | です・ます調 (「求めます」「解きます」「止まります」) | 画面のほかの文と調子をそろえる |
| M11 | 例題の題の ja、人名のカタカナ 28 件 | 例: ウィルコクソン符号付き順位統計量、フィッシャーの正確検定、ピアソンの相関検定、ホルムとボンフェローニの補正 p 値、コレスキー分解、カルマン | Wilcoxon の符号付き順位統計量、Fisher の正確検定、Pearson の相関検定、Holm と Bonferroni の補正 p 値、Cholesky 分解、Kalman | 用語集の規則 11 と `dist.*`・`tests.*` の文言 (Wilcoxon、Fisher) に合わせる。対象の id: signrank-dist、wilcox-dist、ttest-welch、chisq-2x2-yates、fisher-tea、fisher-greater、fisher-rxc、fisher-sim、fisher-midp、wilcox-signed、wilcox-ranksum、cor-methods、cortest-pearson、cortest-kendall、cortest-spearman、padjust-holm-bonferroni、padjust-hochberg-hommel、padjust-bh-by、norm-types、kappa-hilbert、chol、chol-pivot、ginv、bessel、glm-poisson-diagnostics、smirnov-birthday-129、rwishart-seed-129、ts-statespace-132 (分布名のカタカナ、例: ポアソン、は規則どおりなので残す) |
| M12 | 例題の題に残る版の番号 3 件 | williams-scheffe-kendall (en・ja): 「… Kendall's W (1.28.0; PMCMRplus, DescTools, irr)」、meta-glmm-emmprep (ja): 「GLMM によるメタ分析 (等効果、1.27.0): …」 | 「(PMCMRplus, DescTools, irr)」、「GLMM によるメタ分析 (等効果): …」 | 題の表示は `(1.x.y)` だけを消す正規表現なので、括弧の中にほかの語があると版が残る。版は利用者に意味がない (3 節の S3 も) |
| M13 | `cmp.status` (表の最後の列) | Status / 結果 | Result / 判定 | 「結果」は計算結果 (値) にも読める |
| M14 | `forms.survival.intro` | … times and event indicators you type in. / 入力した時間と事象の指示から、… | (en はそのまま) / 入力した時間と事象の有無 (1 = 事象、0 = 打ち切り) から、… | 「事象の指示」は event indicator の直訳で通じない |
| M15 | `forms.metagen.desc` | … the common-effect and random-effects pooled estimates … / … 共通効果とランダム効果の統合推定値 … | (en はそのまま) / … 共通効果と変量効果の統合推定値 … | 同じ画面の結果の表 (`forms.w.random`) と「描画用のデータ」は「変量効果」。`docs/ja` も「変量効果」が大半 |
| M16 | `plots.reference` (自己照合の表の 3 列目) | Reference / 照合先 | Reference (rStats.js) / 基準 (rStats.js) | 「照合」をそろえ、相手が R ではなく rStats.js だと列名で分かるように |

### 2.3 優先度: 低

| # | キー・位置 | 今 (en / ja) | 案 (en / ja) | 理由 |
|---|---|---|---|---|
| L1 | `cmp.notNumeric` (例題が数値を返さないとき) | the expression did not return numbers / 式が数値を返しませんでした | the example's code did not return numbers / 例題のコードが数値を返しませんでした | 「式」が何か分からない (画面には「TypeError: 」に続けて出る) |
| L2 | `plots.noFallback` | No simple fallback drawing for this figure. / この図には簡易の代わりの描画がありません。 | This figure cannot be drawn without the plotting library. / この図は、描画ライブラリなしでは描けません。 | 「簡易の代わりの描画」がこなれない |
| L3 | `area.timeseries.intro` | …, and from 1.32: the FFT, … / …、そして 1.32 からの FFT・… | 「from 1.32:」「1.32 からの」を削る | 版の番号は利用者に意味がない |
| L4 | `area.functions` | R functions and their rStats.js names / R の関数と rStats.js の名前 | (en はそのまま) / R の関数と rStats.js の関数の対応表 | リンク先が対応表であることが分かるように |
| L5 | `code.heading` (フォームの下のコード) | Code for these inputs / この入力のコード | Code that computes the same with these inputs / この入力で同じ計算をするコード | 何のコードかを書く |
| L6 | `forms.w.group` | group / グループ | group / 群 | 同じ画面のラベル (`forms.lbl.group`) は「群」 |
| L7 | 例題の題の ja に半角の「, 」13 件 | 例: 1 標本 t 検定 (t, 自由度, p 値, 信頼区間, 平均) | 1 標本 t 検定 (t・自由度・p 値・信頼区間・平均) | 和文の区切りは「、」か「・」。対象: ttest-one、fisher-tea、cor-methods、cortest-pearson、det、norm-types、chol、chol-pivot、backsolve、qr-regression、eigen-complex、binom-test、brunner-munzel |
| L8 | `tests.more-*.intro` の後半 | 群: 1 行に 1 群、ブロック: 1 行に 1 ブロック、層: 空行で区切った分割表。(4 つの節すべて) | 節で使う形だけを書く (例: 多群の節は「群: 1 行に 1 群」だけ) | 使わない入力の形の説明が混じり、読む量が増える |
| L9 | `status.useLocal` (読み込みの状態の行) | use the local build (?src=local) / ローカルのビルドを使う (?src=local) | use your local build (for developers) / 手元のビルドを使う (開発者向け) | 公開ページの利用者には押す理由がない (3 節の S8) |
| L10 | `forms.lbl.vi (sampling variances)`、`forms.meta.intro` | vi (標本分散)、… (または標本分散) | 用語集 (sampling variance = 標本分散) のままでよいが、統計の利用者には sample variance と紛れる。用語集を変えるなら「vi (各研究の分散)」 | 用語集の決定なので、変えるかはユーザーの判断 |

## 3. 文言だけでは足りない点 (画面の作りの変更の提案)

- **S1. 例題の欄に「見方」を 1 つ置く。** H1 の 2 文の後に、閉じた `details` (「カードの見方」) を置き、次を短く書く。
  JavaScript のコード (このブラウザで rStats.js が実行する)、R のコード (同じ計算。あらかじめ実行して値を保存した)、
  比べやすいようにどちらも数値を 1 列に並べて返すこと、rStats.js の値、R の値、相対誤差 (最大) と許容誤差、札の意味
  (一致・不一致・R の値なし・計算中)。詳しくは「R との比較」タブへのリンク。例題を 1 列に並べて返す理由は今どこにも
  書かれておらず、カードの値が長い数値の列になっている理由が分からない。
- **S2. 札 (一致・不一致など) に説明の `title` を付ける。** 例: 一致 = 「相対誤差の最大が許容誤差以下」、不一致 =
  「許容誤差を超えた、または一方だけがエラー」、R の値なし = 「保存した R の値がない (比べていない)」。札はカードと
  「R との比較」の表で同じ `badge()` を使っているので、1 か所の変更で済む。R と rStats.js の両方がエラーのときも
  「一致」になる (`settle`) が、これも札の説明で分かる。
- **S3. 長い題を題と補足に分ける。** 英語の題 459 件のうち 32 件が 150 字を超え、最長は 314 字 (glmer-summary)。カードの
  見出しが段落になって、何の例題か一目で分からない。`title` を「題: 補足」の形でコロンの前後に分けて表示する (コロンの
  後を小さい文字で) か、`examples.json` に `detail` を足す。あわせて、版の番号を消す正規表現を、括弧の中のほかの語と
  並ぶ場合 (M12) にも効くようにするか、題から版を取り除く。
- **S4. `tolNote` の前置き (H5) をコードで付ける。** 59 件の本文を書き換えずに済む。
- **S5. 「描画用のデータ」の比較の表の上に R の値の出どころを 1 行足す。** 新しいキー `plots.checksHint`、en "R's values
  were computed beforehand in R for the same data and stored in demo/plot-data.json."、ja「R の値は、同じデータで
  あらかじめ R で計算して demo/plot-data.json に保存したものです。」あわせて表の 5 列目に見出しを付ける (H7)。
- **S6. 「R との比較」の表に許容誤差の列を足す。** 今の表は相対誤差と判定だけで、判定の基準 (例題ごとに 1e-12〜1e-2) が
  見えない。H4 の形 (「2.1e-16 (許容誤差 1e-12 以下なら一致)」) を表のセルにも使うか、列を 1 つ足す。
- **S7. `cmp.rInfo` の日時を読みやすく出す。** 今は「2026-12-02T06:39:59+0000」の生の文字列。`toLocaleString` で
  言語に合わせた形にする。
- **S8. 開発者向けのリンクを目立たなくする。** 読み込みの状態の行にある「ローカルのビルドを使う (?src=local)」は、
  手元でビルドして配信している開発者のためのもので、公開ページの利用者には用がない (押す理由が分からない)。
  `localhost` などで開いたときだけ出すか、フッターに移す。
- **S9. 「描画用のデータ」のデータの選択肢を英日にする。** `demo/plotFigures.js` の `datasets` は英語だけで、日本語の画面に
  「a seeded sample (two causes, two groups)」「three groups」などがそのまま出る。`{ en, ja }` の形にする (R のデータ名
  `survival::lung` などはそのまま)。
