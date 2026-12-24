# 分析の手引き 12: 結果の表示

[English](../../guide/12-printing-results.md) | 日本語

> この文書は [英語版](../../guide/12-printing-results.md) の訳です。内容が食い違うときは英語版が正です。

R はどの結果も読みやすい形で表示します。`t.test(x, y)` と打てば、検定が数行の文字で出ます。rStats.js の結果は
ただのオブジェクトで、`console.log` は持っている形のまま出します。`@numero-uno-jpn/rstats/format` の `format`・`print`・
`toBlocks` は、結果を読みやすい形にします。言語は英語、日本語、ほかの 6 言語、または独自の言語です。この章では使い方と、
何より **R と違う点** を示します。表示の文字は、意図して R と同じにしていません。データは R の `sleep` (`extra1` と
`extra2`、2 つの薬の睡眠の増加)・`women` (`height` と `weight`)・`PlantGrowth` (`weight` と `group`) です。

(下の出力がどれも rStats.js の出力と同じであることを `test/guide12.test.ts` が確かめています。)

```js
import { tTest, lm, TukeyHSD } from "@numero-uno-jpn/rstats";
import { format, print, localeJa, toBlocks, resolveText } from "@numero-uno-jpn/rstats/format";
```

> **R から来た方は、先にここを読んでください。** rStats.js は R と同じものを計算しますが、R と同じようには表示しません。
>
> - **何もしなければ表示されません。** 結果はただのオブジェクトで、`console.log(t)` はプロパティを持っている形のまま
>   出します。`print(t)` (文字が欲しいときは `format(t)`) を呼んでください。
> - **表示の文字は R の文字ではありません。** 並べ方・言葉・丸め方が R と違います。文字を解析したり、R の出力と比べたり
>   しないでください。数は結果のプロパティ (`t.pValue`・`fit.coefTable`) から読みます。そこには丸めない値が入っています。
> - **既定は有効数字 4 桁です** (R は 7 桁)。もっと見たいときは `{ digits: 7 }` を渡します。
> - **0.0001 未満の p 値は「< 0.0001」と表示します** (R は「< 2.2e-16」)。正確な値はプロパティにあります。
> - **有意性の星はありません** (R の `***` と「Signif. codes」)。
> - **`format` は何も計算しません。** R の `summary()` は計算 (標準誤差・検定・R²) と表示の両方をします。rStats.js では、
>   数は当てはめの結果にもう入っているか (`lm`)、モデルの要約の関数 (`glmSummary`・`lmerSummary` など) が返します。
>   `format` は渡されたものを並べるだけです。

## 1. どの関数を使うか: format・print・toBlocks

3 つとも結果と同じ選択肢を受け取ります。違うのは返すものです。

| | `format(x, options)` | `print(x, options)` | `toBlocks(x, options)` |
|---|---|---|---|
| 返すもの | 文字 (文字列) | なし (コンソールに書く) | ブロック (見出し・行・項目・表。言葉はまだ辞書の鍵) |
| 言語 | locale の言語 | locale の言語 | まだ決まっていない (描画するときに選ぶ) |
| プログラムを書く人への案内 (出さなかったもの、出し方) | 文字に含めない | 文字の後に英語で書く | `developer` の印の付いた `note` のブロック |
| 使う場面 | ページ (`<pre>`)・ファイル・Markdown の報告書・自分の試験 | 作業中に結果を眺める | 独自の描画 (HTML・表計算・GUI) |

## 2. R から rStats.js へ

| R では | rStats.js では |
|---|---|
| コンソールで `t.test(x, y)` (自動で表示) | `print(tTest(x, y))` |
| `print(x)` | `print(x)` |
| `s <- capture.output(print(x))` | `const s = format(x)` |
| `print(x, digits = 3)` | `format(x, { digits: 3 })` または `print(x, { digits: 3 })` |
| `options(digits = 7)` (セッション全体) | 全体の設定はない。呼ぶたびに `{ digits: 7 }` を渡す |
| `summary(fit)` の数 | 当てはめの結果のプロパティ (`fit.coefTable`・`fit.rSquared`・`fit.fStatistic`) か、モデルの要約の関数 (`glmSummary(fit)`・`lmerSummary(fit)`・`polrSummary(fit)` など) |
| `print(summary(fit))` | `lm` は `print(fit)`、`glm` は `print(glmSummary(fit))`、ほかも同様 |
| `coef(summary(fit))[, "Pr(>|t|)"]` | `fit.coefTable.pValue` |
| `knitr::kable()`・R Markdown | `format(x, { as: "markdown" })` |
| `str(x)` | `console.log(x)` または `JSON.stringify(x)` |
| R のメッセージを日本語で (`LANGUAGE=ja`) | `format(x, { locale: localeJa() })` |

数はいつも結果の中にあります。次は線形モデルの p 値と R² で、丸めない値です (`format` は 4 桁で表示します。6 節)。

```js
const fit = lm("weight ~ height", women);
({ pValue: fit.coefTable.pValue, rSquared: fit.rSquared });
```

```text
{"pValue":[1.711081933373259e-9,1.090972958599727e-14],"rSquared":0.9910098326857506}
```

## 3. なぜ R と全く同じにしなかったか

rStats.js は、どの結果も R と一字一句同じに表示することを目指すこともできました。そうしなかった理由は 4 つです。

1. **どの結果も同じ見た目に。** rStats.js の関数は、R 本体と多くのパッケージ (survival・lme4・metafor・emmeans など) に
   対応します。それぞれの print メソッドは、別々の作者が別々の流儀で書いたものです。rStats.js は少しの規則ですべてを並べる
   ので、初めて見る結果も同じように読めます。
2. **いくつもの言語で。** R の表示の言葉は、各 print メソッドの中に英語で書き込まれています。rStats.js は言葉を並べ方から
   切り離している (`toBlocks`) ので、同じ結果を英語・日本語・ほかの 6 言語・独自の言語で読めます。
3. **クリーンルーム。** rStats.js は、R や GPL のパッケージのソースを読まずに書いています。R が何をするかは、R の出力と
   論文から知ります。R の print メソッドもそうしたソースで、その並べ方に合わせるには、800 を超える関数とその場合ごとに
   R の出力を記録して照合する必要がありました。R の並べ方をまるごと写すことはできず、出力から 1 つずつ合わせるのは、
   かかる手間に見合いませんでした。
4. **大事なのは R と同じ手軽さ。** 1 回呼べばどの結果も読みやすく出ます。数そのものは丸めずに結果に残るので、並べ方が
   違っても失うものはありません。

役に立つところでは、R に近い並べ方にしています。検定は R の `htest` のように出ます。検出力の計算、線形・一般化線形・
混合モデル、Cox モデル、生存曲線とログランク検定、metafor のモデル、推定周辺平均、ARIMA、主成分にも、R に近い専用の
並べ方があります。違う点は 13 節にまとめました。

## 4. 検定

`sleep` の 2 つの薬の睡眠の増加。`print(t)` は同じ文字をコンソールに書きます。

```js
const t = tTest(extra1, extra2);
format(t);
```

```text
	Welch Two Sample t-test

t = -1.861, df = 17.78, p-value = 0.07939
alternative hypothesis: true difference in means is not equal to 0
95 percent confidence interval:
 -3.365  0.2055
sample estimates:
mean of x  0.75
mean of y  2.33

standard error  0.8491
n = 20 (none left out)
```

## 5. ほかの言語で

言語の辞書は `locale` で渡します。`localeJa()` は日本語の語 (ラベル・文・検定の手法名) を返します。数の書き方はどの言語
でも同じです。

```js
format(t, { locale: localeJa() });
```

```text
	Welch の 2 標本 t 検定

t = -1.861, df = 17.78, p 値 = 0.07939
対立仮説: 真の平均の差は 0 と等しくない
95 パーセント信頼区間:
 -3.365  0.2055
推定値:
x の平均  0.75
y の平均  2.33

標準誤差  0.8491
n = 20 (除外なし)
```

ほかの 6 言語は `@numero-uno-jpn/rstats/locales` にあります (1.40.0): `localeZh` (中国語、簡体字)、`localeKo` (韓国語)、
`localeEs` (スペイン語)、`localeDe` (ドイツ語)、`localeFr` (フランス語)、`localePt` (ポルトガル語、ブラジル)。機械翻訳し、
jamovi の訳の語と照合しました。辞書にない語は英語で出ます。

```js
import { localeDe } from "@numero-uno-jpn/rstats/locales";
format(t, { locale: localeDe() });
```

```text
	Welch-t-Test für zwei Stichproben

t = -1.861, df = 17.78, p-Wert = 0.07939
Alternativhypothese: der wahre Wert von Mittelwertdifferenz ist ungleich 0
95 Prozent-Konfidenzintervall:
 -3.365  0.2055
Stichprobenschätzungen:
Mittelwert von x  0.75
Mittelwert von y  2.33

Standardfehler  0.8491
n = 20 (keine Ausschlüsse)
```

## 6. 当てはめたモデル

当てはめたモデルは、係数の表と主な統計量で出ます。長いベクトル (残差・当てはめ値) と内部の部分は、出しません。
`{ full: true }` でそれらも出ます。何を省いたかはプログラムを書く人への案内で、文字には含めません。`print` が文字の後に英語で
書き ("Not shown: residuals, fittedValues, ...")、`toBlocks` には `developer` の印の付いた note として入っています (1.40.1 から)。

```js
format(lm("weight ~ height", women));
```

```text
Formula: weight ~ height
Coefficients:
             estimate  standard error  t value   p-value
(Intercept)    -87.52           5.937   -14.74  < 0.0001
height           3.45         0.09114    37.86  < 0.0001
F statistic: 1433 on 1 and 13 df, p-value: < 0.0001
residual df              13
residual standard error  1.525
R-squared                0.991
adjusted R-squared       0.9903
residual sum of squares  30.23
observations             15
n = 15 (none left out)
```

R の `summary(lm(weight ~ height, women))` と比べると、数は同じです (R は桁が多く、p 値は「1.71e-09」「1.09e-14」に星が
付く)。並び順と言葉は違い、R は残差の四分位も出します (rStats.js では `{ full: true }` で残差そのものが出ます)。

## 7. ほかの結果

900 の関数ごとに並べ方を作ってはいません。専用の並べ方のない結果は、いくつかの規則に沿ってプロパティごとに出ます。
名前の配列 (`names`・`coefNames`・`levels` など) は同じ長さのベクトルの行に名前を付け、同じ長さのベクトルは 1 つの表に
まとまります。次は `PlantGrowth` の 3 群の Tukey の比較です。

```js
format(TukeyHSD(weight, group));
```

```text
           i  j  difference    lower   upper  adjusted p-value
trt1-ctrl  2  1      -0.371   -1.062  0.3202            0.3909
trt2-ctrl  3  1       0.494  -0.1972   1.185             0.198
trt2-trt1  3  2       0.865   0.1738   1.556           0.01201
n = 30 (none left out)
```

見出しはプロパティの名前を言葉にしたものです (`pAdj` は「adjusted p-value」)。50 行を超える表は最初の 50 行と
「… ほか n 行」を出します。`{ full: true }` ですべての行が出ます。

## 8. Markdown

`{ as: "markdown" }` で Markdown になります。報告書やページに使えます。

```js
format(t, { locale: localeJa(), as: "markdown" });
```

```text
### Welch の 2 標本 t 検定

t = -1.861, df = 17.78, p 値 = 0.07939

対立仮説: 真の平均の差は 0 と等しくない

**95 パーセント信頼区間:**

- -3.365  0.2055

**推定値:**

- x の平均: 0.75
- y の平均: 2.33

- 標準誤差: 0.8491

n = 20 (除外なし)
```

## 9. 独自の言語

言語は 4 つの辞書のオブジェクトです。`labels` (プロパティの名前)、`messages` (`{差し込み}` のある文)、`terms` (検定の
手法名など、結果が持つ英語の文字列)、それに任意の `explain` です。辞書にない語は英語から取るので、小さく始められます。

```js
const de = {
  tag: "de",
  labels: { pValue: "p-Wert" },
  messages: { estimates: "Schätzwerte:" },
  terms: { "Welch Two Sample t-test": "Welch-t-Test" },
};
format(t, { locale: de });
```

```text
	Welch-t-Test

t = -1.861, df = 17.78, p-Wert = 0.07939
alternative hypothesis: true difference in means is not equal to 0
95 percent confidence interval:
 -3.365  0.2055
Schätzwerte:
mean of x  0.75
mean of y  2.33

standard error  0.8491
n = 20 (none left out)
```

## 10. 独自の描画のためのブロック

`toBlocks` は `format` が描画する形を返します。見出し・行・項目・表で、文字はまだ辞書の鍵のままです。言語に依らないので、
アプリケーションは HTML などで自由に描画できます。

```js
toBlocks(t).slice(0, 2);
```

```text
[{"type":"title","text":{"term":"Welch Two Sample t-test"}},{"type":"line","text":{"join":[{"join":[{"term":"t"}," = -1.861"],"sep":""},{"join":[{"term":"df"}," = 17.78"],"sep":""},{"join":[{"label":"pValue"}," = ","0.07939"],"sep":""}],"sep":", "}}]
```

ブロック (型 `Block`) の種類:

| `type` | 何か | 中身 |
|---|---|---|
| `title` | 見出し (検定の手法名、モデルの種類) | `text` |
| `line` | 1 行の文 | `text` |
| `fields` | そろえた「ラベル 値」の行 | `title` (任意)、`{ label, value }` の `rows` |
| `table` | 表 | `title` (任意)、`columns`、`rowNames` (任意)、`cells` (行ごと) |
| `list` | 見出しの下の箇条 (警告) | `title`、`items` (文字列) |
| `note` | 最後の注記 (「… ほか 10 行」) | `text`、`developer` (true ならプログラムを書く人への英語の案内で、`format` の文字には含めない) |

文字 (型 `Text`) は、そのままの文字列 (数、結果の中の名前) か、次のどれかです。

| 形 | 引く辞書 | 例 |
|---|---|---|
| `{ label }` | locale の `labels` (プロパティの名前) | `{ label: "pValue" }` → 「p 値」 |
| `{ term }` | locale の `terms` (結果が持つ英語の文字列)。ないときは文字列そのもの | `{ term: "Welch Two Sample t-test" }` |
| `{ msg, params }` | locale の `messages`。`{名前}` を文字 `params[名前]` で置き換える | `{ msg: "estimates" }` → 「推定値:」 |
| `{ join, sep }` | `join` の文字を `sep` でつなぐ | 検定の行 |
| `{ explain, family }` | locale の `explain[family][explain]` | `{ explain: true }` のとき |

`resolveText(text, locale)` は、文字を locale の言葉にして `format` と同じように書きます (locale にない語は英語から
取ります)。`localeEn()` は英語の言葉そのもの (`format` の既定) を返します。日本語の言葉で HTML にする小さな描画の例です
(見出し・行・項目。表も同じようにできます)。

```js
const ja = localeJa();
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const word = (text) => esc(resolveText(text, ja));
const html = toBlocks(t).flatMap((b) =>
  b.type === "title" ? [`<h3>${word(b.text)}</h3>`]
  : b.type === "line" ? [`<p>${word(b.text)}</p>`]
  : b.type === "fields" ? [`${b.title ? `<h4>${word(b.title)}</h4>` : ""}<dl>${b.rows.map((r) => `<dt>${word(r.label)}</dt><dd>${word(r.value)}</dd>`).join("")}</dl>`]
  : []);
html.join("\n");
```

```text
<h3>Welch の 2 標本 t 検定</h3>
<p>t = -1.861, df = 17.78, p 値 = 0.07939</p>
<p>対立仮説: 真の平均の差は 0 と等しくない</p>
<h4>95 パーセント信頼区間:</h4><dl><dt></dt><dd>-3.365  0.2055</dd></dl>
<h4>推定値:</h4><dl><dt>x の平均</dt><dd>0.75</dd><dt>y の平均</dt><dd>2.33</dd></dl>
<dl><dt>標準誤差</dt><dd>0.8491</dd></dl>
<p>n = 20 (除外なし)</p>
```

## 11. 説明

`{ explain: true }` は検定の各部分の意味を足します (API リファレンスの説明から。英語と日本語)。

```js
format(t, { locale: localeJa(), explain: true });
```

```text
	Welch の 2 標本 t 検定

t = -1.861, df = 17.78, p 値 = 0.07939
対立仮説: 真の平均の差は 0 と等しくない
95 パーセント信頼区間:
 -3.365  0.2055
推定値:
x の平均  0.75
y の平均  2.33

標準誤差  0.8491
n = 20 (除外なし)
説明:
統計量      検定統計量の値です。
パラメータ  統計量の帰無分布のパラメータです。自由度など。
p 値        検定の p 値です。
対立仮説    対立仮説です。
信頼区間    信頼区間 [下限, 上限] です。
推定値      検定の対象となる母数の推定値です。
```

## 12. 警告をほかの言語で

結果は警告を `warnings` に、英語のまま、プログラムが書いたとおりに持ちます (そのまま比べたり探したりできるように)。
`locale` を渡すと、`format`・`print`・`toBlocks` は警告をその言語で出し (1.47.0)、`translateWarning` は 1 つの文を訳します。
カタログにない警告は、英語のままで出ます。警告の中の値 (数や名前) は、そのまま残ります。

```js
import { corTest } from "@numero-uno-jpn/rstats";
import { translateWarning } from "@numero-uno-jpn/rstats/format";
const r = corTest([1, 2, 2, 3, 4, 5], [2, 1, 3, 3, 5, 4], { method: "spearman" });
JSON.stringify(r.warnings);
translateWarning(r.warnings[0], localeJa());
format(r, { locale: localeJa() });
```

```text
["cannot compute exact p-value with ties"]
```

```text
同順位があるため、正確な p 値を計算できません
```

```text
	Spearman の順位相関 rho

S = 6.691, p 値 = 0.05133
対立仮説: 真の rho は 0 と等しくない
推定値:
rho  0.8088
n = 6 (除外なし)
警告
  - 同順位があるため、正確な p 値を計算できません
```

## 13. 論文の書式の 1 文: report

`report` は結果を APA (第 7 版) の書式の 1 文にします: 統計量とその自由度、先頭の 0 を省いた p 値 (".079"、"< .001")、
信頼区間です。書くのは結果が持つ数だけで、何も計算しません。とくに、検定から効果量を推し量ることはしません。効果量は
`effectSize` に渡してください (`cohensD`)。受けるのは検定、ANOVA の表、`lm` と `glmSummary` の係数、メタ分析、ログランク検定、
Cox モデルで、ほかの結果は TypeError です。

```js
import { cohensD } from "@numero-uno-jpn/rstats";
import { report } from "@numero-uno-jpn/rstats/format";
report(t);
report(t, { locale: localeJa() });
const p = tTest(extra1, extra2, { paired: true });
report(p, { effectSize: cohensD(extra1, extra2, { paired: true }) });
```

```text
Welch's t(17.78) = -1.86, p = .079, 95% CI [-3.37, 0.21].
```

```text
Welch の t(17.78) = -1.86、p = .079、95% 信頼区間 [-3.37, 0.21]。
```

```text
t(9) = -4.06, p = .003, 95% CI for mean difference [-2.46, -0.70], d = -1.28, 95% CI for d [-2.12, -0.41].
```

選択肢は `locale` (`format` と同じ 8 言語)、`as` (`"text"`、または記号を斜体にする `"markdown"`)、`digits` (小数の桁数、
既定 2)、`pDigits` (2 か 3、既定 3。丸めると .00 になる p 値は 3 桁で書く)、`effectSize`、`pooled` (`"common"` か
`"random"`。メタ分析では必須)、`exponentiate` (下の `format` のものと同じ) です。信頼水準は結果のものを使います
(90% の区間は "90% CI")。

## 14. 選択肢

3 つの関数で同じです。

| 選択肢 | 値 | 既定 | 働き |
|---|---|---|---|
| `locale` | locale のオブジェクト: `localeJa()`、`localeEn()`、`/locales` のどれか、または独自のもの (9 節) | 英語 | 言葉 |
| `as` | `"text"` または `"markdown"` | `"text"` | コンソールや `<pre>` 向けの文字か、Markdown か |
| `digits` | 1 から 22 までの整数 | `4` | 数の有効桁数 |
| `full` | `true` または `false` | `false` | 長いベクトル、内部の部分、長い表のすべての行も出す |
| `explain` | `true` または `false` | `false` | 検定の各部分の意味を出す |
| `exponentiate` | `"auto"`・`"always"`・`"never"` | `"auto"` | メタ分析の推定値と区間を指数の尺度で出す: `"auto"` は比の指標 (OR・RR・HR・IRR・ROM) だけ (1.47.0)。効くのは meta の結果・`metacum`・`metainf`・サブグループ・`trimfill` と、`netmeta`・`netsplit` (1.48.0、その `sm`)。ほかの結果 (`metareg`・`metabias`・検定・モデル、独自の `exponentiate` を持つ `netleague` の表) に `"always"` か `"never"` を渡すと RangeError (1.48.0) |
| `backtransf` | `true` または `false` | | 以前の名前: `true` は `"auto"`、`false` は `"never"` (`"never"` がエラーになる所ではエラー)。`exponentiate` と一緒には使えない |

`digits` が 1〜22 の外か整数でなければ RangeError、`locale` を文字列 (`"ja"`) で渡すと TypeError になります。
`localeJa()` を渡してください。

## 15. R の print と違う点

| | R | rStats.js |
|---|---|---|
| 表示 | コンソールで自動 | `print(x)`。文字が欲しければ `format(x)` |
| 有効桁数 | 7 (`options(digits)`) | 4 (呼ぶたびに `{ digits }`) |
| とても小さな p 値 | 「< 2.2e-16」 | 「< 0.0001」 |
| 有意性の星 | `***`、「Signif. codes」 | なし |
| 並べ方 | print メソッドごと (パッケージの作者ごと) | 検定と主なモデルは R に近い。ほかはどの結果も同じ規則でプロパティごと |
| 言葉 | 英語 (一部のメッセージは訳あり) | 英語・日本語・ほかの 6 言語・独自の言語 |
| 長い部分 | メソッドによる (summary.lm は残差の四分位) | 長いベクトルと内部の部分は出さず、`print` が名前を挙げる (「Not shown: ...」)。`{ full: true }` で出る |
| 長い表 | すべての行 (`max.print` まで) | 最初の 50 行と「… ほか n 行」。`{ full: true }` ですべて |
| 推定できない (aliased な) 係数 | `NA` の行と「(1 not defined because of singularities)」 | `NA` の行。ほかの行はふつうに出る |
| 数 | R の書式 (`format`・`formatC`) | 表のどの数も同じ有効桁数で 1 つずつ。1e-4 未満と 1e6 以上は指数表記 |
| `print` が返すもの | オブジェクト (見えない形で) | なし (`format` は文字を返す) |

## 16. よくある質問

**正確な p 値はどこにありますか。** 結果の中です (`t.pValue`・`fit.coefTable.pValue`)。`format` は丸め、0.0001 未満を
「< 0.0001」と書きます。

**R と全く同じ文字が欲しい** (R の出力と比べる、R と同じ見た目の報告書が要る)。rStats.js はそれを出しません。結果の
プロパティから必要な文字を組み立てるか、`toBlocks` のブロックを自分の流儀で描画してください。

**`console.log(t)` が検定でなくオブジェクトを出します。** それがデータとしての結果です。読みやすく見るには `print(t)` です。

**ブラウザでは?** `format(t)` を `<pre>` に入れる (列は等幅のフォントでそろう)、`{ as: "markdown" }` を Markdown の描画に
渡す、または `toBlocks(t)` を HTML に描画します (10 節)。

**桁数を一度にまとめて決められますか。** 全体の設定 (R の `options(digits)`) はありません。毎回 `digits` を渡すか、
`const show = (x) => print(x, { digits: 6 })` のように包んでください。

**欲しいプロパティが出ません。** `print` は省いたものの名前を文字の後に挙げます。`{ full: true }` ですべて出ますし、
プロパティそのものはいつも結果の中にあります。
