# format (1.44.2): review of the display

Branch dev/format-1.44.2, built with `npm run build` (Node v24.19.0), scripts in
`~/.claude/jobs/e76da9c2/tmp/review/` (t1–t29). No R used. `D` = `dist/`, `ja` = `{ locale: localeJa() }`.

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| F01 | src/format/generic.ts:265, shape.ts:57 | A data column named `names`, `labels`, `levels`, `groups`, `values`, `strata`, `rowNames`, ... (NAME_ARRAYS) is used as the row names, even in a marked data frame: its header is gone and the real row numbers are lost | confirmed | high |
| F02 | src/format/walk.ts:29, generic.ts:69 (fitState.ts STATE_FIELDS) | A data column named like a state field (`standardErrors`, `usedRows`, `fitOptions`, ...) is silently dropped; the copy made without it loses the data mark, so the other columns are then translated (`df` -> 自由度) | confirmed | high |
| F03 | src/format/walk.ts:69, generic.ts:223 | split() (a Map keyed by the data's levels) shows the levels as labels: a level `df`, `estimate`, `total` becomes 自由度, 推定値, 合計 in ja; in English `aic` -> "AIC", `se` -> "standard error" | confirmed | high |
| F04 | src/models/emmeans.ts:1279-1289 (not in format) | emmSummary: a grid variable named `df` (or `SE`, `p.value`, `lower.CL`, ...) is overwritten in `data` by the summary's own column; `columns` lists `df` twice and format shows the degrees of freedom (25) in place of the variable's levels | confirmed | high |
| F05 | src/format/families.ts:417-420 (no layout) | Contingency tables `{ counts, dim, names, levels }` (xtabs, propTable, addmargins, marginTable) print as a flat list of counts without any level names; addmargins (12 cells) prints only the dimensions, no counts at all | confirmed | medium |
| F06 | src/format/families.ts:62 | An `alternative` other than two.sided/less/greater prints the raw message key: jonckheereTest(..., { alternative: "increasing" }) -> `alternative.increasing.plain` | confirmed | medium |
| F07 | src/format/render.ts:35, 51, 60; index.ts:47-52 | A user's locale without one of `labels`/`messages`/`terms` throws an obscure TypeError (guide §9: "a locale can start small"); checkValues does not catch it | confirmed | medium |
| F08 | src/format/locale.ts:790, ja.ts:1008 (and the 6 locales) | localeEn()/localeJa() return the library's shared dictionaries: editing the result ("the start of a locale of one's own") silently changes every later default output and the English fallback of all locales | confirmed | medium |
| F09 | src/format/generic.ts:72-105 (line 94) | The "three or more vectors of one length" rule joins unrelated vectors: medpolish of a 3x3 matrix shows row effects, column effects and the iteration trace as rows 1-3 of one table | confirmed | medium |
| F10 | src/format/number.ts:12 | A value that rounds up to 10^digits keeps toPrecision's exponent form: 9999.7 -> "1.000e+4" (default digits), 99.7 -> "1.0e+2" (digits 2), 9.6 -> "1e+1" (digits 1) | confirmed | low |
| F11 | src/format/render.ts:65 | displayWidth counts CJK Extension B (𠮷 U+20BB7) and emoji as 1 column and combining marks (e + U+0301) as 1: misaligned tables | confirmed | low |
| F12 | src/format/render.ts:134 | Markdown escapes only "\|": a newline in a cell or a name (a string column of the data) breaks the table; the text table breaks too | confirmed | low |
| F13 | src/format/ja.ts:926 (and the other 6) | propTest with 3+ groups: only "prop 1"/"prop 2" have terms, so "比率 1, 比率 2, prop 3" (no "prop {n}" pattern) | confirmed | low |
| F14 | src/format/families.ts:49 | The fallback name `{ term: "parameter" }` has no term in any locale (only "statistic" has): adfTest in ja prints "統計量 = -3.622, parameter = 3" although labels.parameter exists | confirmed | low |
| F15 | src/format/walk.ts:41 | A one-column data frame whose column is `notes`/`warnings`/`messages` is shown twice, as the table and again as a list (isTableColumn needs a second column) | confirmed | low |
| F16 | src/format/render.ts:59-60 | resolveText looks messages and explanations up through the prototype: `{ msg: "toString" }` throws, `{ explain: "constructor", family: "htest" }` returns a function | confirmed | low |
| F17 | src/format/families.ts:112-127 | Aliased coefficients (lm with x2 = 2x) show a row of "NaN NaN NaN NaN"; the comment says the rows are put back "empty, as R prints them" (R: NA) | confirmed | low |
| F18 | src/models/metaAnalysis.ts (not in format) | rma(yi, vi, { mods: vector }) names the moderator row "" (beta.rowNames `["intrcpt", ""]`), so the model-results row has no name | confirmed | low |

Not found: inputs changed in place (6 results deep-frozen and compared before/after with full/explain/markdown), cycles
(self, parent and array cycles give `<circular>` / `{…}`), slowness (10^5 rows: vector 51 ms, data frame 96 ms, with
full 241 ms, 10^5 row objects 62 ms; lm with full 4 s, but that is 61 MB of text), crashes on null/undefined/{}/[]/Map/Date,
"[object Object]" or "undefined" in any output tried, layouts in 8 locales with explain and markdown (no missing message keys
or placeholder mismatches in the 7 dictionaries).

## Confirmed findings: scripts and output

F01 (t1.mjs)
```js
const r = io.readCsv(new TextEncoder().encode("id,names,score,df,p\n1,Ann,3.5,2,0.00001\n2,Bob,4.5,3,0.5\n"));
console.log(format(r.data));
```
```
     id  score  df      p
Ann   1    3.5   2  1e-05
Bob   2    4.5   3    0.5
```

F02 (t25.mjs)
```js
const r = io.readCsv(new TextEncoder().encode("site,df,standardErrors\nA,2,0.1\nB,3,0.2\n"));
console.log(format(r.data, ja));
```
```
   site  自由度
1     A       2
2     B       3
```

F03 (t21.mjs, t22.mjs)
```js
const df = { v: [1, 2, 3, 4, 5, 6], arm: ["total", "estimate", "total", "estimate", "df", "df"] };
console.log(format(split(df.v, df.arm), ja));
console.log(format(split([1,2,3,4,5,6], ["n","se","n","se","aic","aic"])));
```
```
   自由度  推定値  合計
1       5       2     1
2       6       4     3
   AIC  n  standard error
1    5  1               2
2    6  3               4
```
(split of the data frame: the group titles are 自由度, 推定値, 合計 too.)

F04 (t10.mjs)
```js
const fit = lm("y ~ x + df + n", { y, x, df: g, n: g.map((s, i) => (i % 2 ? "u" : "v")) });
const s = emmSummary(emmeans(fit, "~ df + n"), { infer: [false, true] });
console.log(s.columns); console.log(format(s, ja));
```
```
[ 'df', 'n', 'emmean', 'SE', 'df', 't.ratio', 'p.value' ]
df  n  emmean  標準誤差  自由度   t 比      p 値
25  u   4.765     0.132      25  36.09  < 0.0001
25  u   5.718    0.1249      25  45.79  < 0.0001
```

F05 (t4.mjs, t19.mjs)
```js
const xt = xtabs("~ g + status", d);           // { counts, dim: [3, 2], names, levels }
console.log(format(xt)); console.log(format(addmargins(xtabs("~ group + sex", df)), ja));
```
```
counts  3, 3, 2, 7, 7, 8

        dimensions
g                3
status           2
       次元
group     4
sex       3
```

F06 (t8.mjs)
```js
console.log(format(jonckheereTest(y, g.map((s) => s.charCodeAt(0)), { alternative: "increasing" })));
```
```
	Jonckheere-Terpstra test

JT = 172, p-value = 0.2089
alternative.increasing.plain
```

F07 (t27.mjs)
```js
format(tTest(x, y), { locale: { tag: "de", labels: { pValue: "p-Wert" } } });
format(tTest(x, y), { locale: { tag: "de", terms: {}, labels: {} } });
```
```
THREW TypeError Cannot convert undefined or null to object
THREW TypeError Cannot read properties of undefined (reading 'alternative.two.sided')
```

F08 (t15.mjs, t15b.mjs)
```js
const mine = localeEn(); mine.labels.pValue = "P(mine)";
console.log(format(tTest(x, y)).split("\n")[2]);                 // default locale
const j = localeJa(); j.terms["Welch Two Sample t-test"] = "changed";
console.log(format(tTest(x, y), { locale: localeJa() }).split("\n")[0]);
```
```
t = -0.8028, df = 45.17, P(mine) = 0.4263
	changed
```

F09 (t19.mjs)
```js
console.log(format(medpolish([[1,2,3],[4,5,7],[2,2,9]]), ja));
```
```
全体の効果  3
収束        はい

   行の効果  列の効果  トレース
1        -1        -1         7
2         2         0         6
3         0         2         6
```

F10 (t6.mjs)
```js
for (const dg of [1, 2, 4]) console.log(dg, [9.6, 99.7, 9999.7].map((v) => format(v, { digits: dg })).join(" | "));
```
```
1 1e+1 | 100 | 10000
2 9.6 | 1.0e+2 | 10000
4 9.6 | 99.7 | 1.000e+4
```

F11 (t9.mjs)
```js
console.log(format(lm("y ~ g", { y: [1,2,3,4,5,6], g: ["𠮷田","𠮷田","高橋","高橋","佐藤","佐藤"] })));
```
```
             estimate  standard error  t value   p-value
(Intercept)       5.5             0.5       11  0.001609
g高橋              -2          0.7071   -2.828   0.06628
g𠮷田               -4          0.7071   -5.657   0.01094
```

F12 (t9.mjs)
```js
console.log(format({ "a|b": [1, 2], name: ["x|y", "line1\nline2"] }, { as: "markdown" }));
```
```
|  | a\|b | name |
|---|---:|---:|
| 1 | 1 | x\|y |
| 2 | 2 | line1
line2 |
```
(the same call with 4 columns; shown here cut to the 2 columns concerned)

F13 (t11.mjs)
```js
console.log(format(propTest([15, 25, 30], [50, 50, 50]), ja));
```
```
推定値:
比率 1  0.3
比率 2  0.5
prop 3  0.6
```

F14 (t7.mjs)
```js
console.log(format(adfTest(y, { alternative: "explosive" }), ja));
```
```
	拡張 Dickey-Fuller 検定

統計量 = -3.622, parameter = 3, p 値 = 0.9528
```

F15 (t25.mjs)
```js
console.log(format(io.readCsv(new TextEncoder().encode("notes\nok\nbad\n")).data));
```
```
   notes
1     ok
2    bad
notes
  - ok
  - bad
```

F16 (t26.mjs)
```js
resolveText({ msg: "toString" }); typeof resolveText({ explain: "constructor", family: "htest" });
```
```
THREW (s.messages[e.msg] ?? I.messages[e.msg] ?? e.msg).replace is not a function
function   (JSON.stringify gave undefined)
```

F17 (t10.mjs)
```js
console.log(format(lm("y ~ x + x2 + g", { ...d, x2: x.map((v) => 2 * v) })));
```
```
             estimate  standard error  t value   p-value
(Intercept)     2.525          0.1257    20.09  < 0.0001
x               0.497         0.02051    24.23  < 0.0001
x2                NaN             NaN      NaN       NaN
```

F18 (t12.mjs)
```js
const r = rma([0.1,0.3,0.5,0.2,0.4,0.05], [0.01,0.04,0.02,0.09,0.03,0.05], { mods: [1,2,3,4,5,6] });
console.log(format(r).split("\n").slice(-3).join("\n")); console.log(r.beta.rowNames);
```
```
         estimate  standard error  z value  p-value  CI lower  CI upper
intrcpt    0.2154          0.1861    1.157   0.2471   -0.1494    0.5803
          0.01612          0.0525   0.3071   0.7588  -0.08677     0.119
[ 'intrcpt', '' ]
```

Confirmed findings: 18 (2 of them, F04 and F18, caused outside src/format).
