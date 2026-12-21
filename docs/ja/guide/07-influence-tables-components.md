# 分析の手引き 7: 影響の診断、分割表、主成分と 2 つの分布

[English](../../guide/07-influence-tables-components.md) | 日本語

> この文書は [英語版](../../guide/07-influence-tables-components.md) の訳です。内容が食い違うときは英語版が正です。

回帰を当てはめたら、次は少数の観測が結果を左右していないかを確かめます。度数は表にまとめて割合で比べ、相関のある
いくつもの変数は少数の成分に要約します。日々の作業では、2 標本の Kolmogorov-Smirnov 統計量の分布と誕生日問題の分布も
よく使います。どれも R 本体 (stats) の機能で、rStats.js では `@numero-uno-jpn/rstats/tests`、`/descriptive`、
`/multivariate`、`/distributions` にあります。データは R の `LifeCycleSavings`、`glm` のヘルプにある Dobson の度数、
`UCBAdmissions`、`warpbreaks`、`USArrests` です。

(以下の数値はすべて R 4.6.2 の値で、rStats.js が同じ値を返すことを `test/guide07.test.ts` が確かめています。データは
`test/fixtures/guide07.json` にあります。)

```js
import { lm, glm, lmInfluenceMeasures, lmInfluence, lmDfbeta, glmInfluenceMeasures, glmRstudent, ksTest } from "@numero-uno-jpn/rstats/tests";
import { xtabs, ftable, addmargins, propTable, marginTable, cov } from "@numero-uno-jpn/rstats/descriptive";
import { princomp, princompSummary, varimax, promax, mahalanobis, covWt, cov2cor } from "@numero-uno-jpn/rstats/multivariate";
import { psmirnov, qsmirnov, pbirthday, qbirthday, qchisq, rWishart, setSeed } from "@numero-uno-jpn/rstats/distributions";
```

## 1. 線形モデルを左右する観測

50 か国の貯蓄率 (`sr`) を、若年層と高齢層の割合 (`pop15`、`pop75`)、1 人あたりの所得 (`dpi`) とその伸び (`ddpi`) で
説明します。

| R | rStats.js |
| --- | --- |
| `fit <- lm(sr ~ pop15 + pop75 + dpi + ddpi, data = LifeCycleSavings)` | `const fit = lm("sr ~ pop15 + pop75 + dpi + ddpi", lcs)` |
| `influence.measures(fit)` | `lmInfluenceMeasures(fit)` |
| `lm.influence(fit)`、`dfbeta(fit)` | `lmInfluence(fit)`、`lmDfbeta(fit)` |
| `dfbetas`、`dffits`、`covratio` | `lmDfbetas`、`lmDffits`、`lmCovratio` |

```js
const im = lmInfluenceMeasures(fit);
im.names;  // ["(Intercept)", "pop15", "pop75", "dpi", "ddpi"]: im.dfbetas の列
// im.isInfluential に印のある行 (R の summary(influence.measures(fit))):
// Chile          cov.r 0.65
// United States  cov.r 1.66、hat 0.33
// Zambia         cov.r 0.51
// Libya          ddpi の dfbetas -1.02、dffit -1.16、cov.r 2.09、hat 0.53 (Cook の距離 0.27)
```

印の付け方は R の規則です: |dfbetas| > 1、|DFFITS| > 3 √(p / (n − p)) (ここでは 1)、|1 − COVRATIO| > 3p / (n − p)
(0.33)、てこ比が 3p / n (0.30) を超える、Cook の距離が F(p, n − p) の中央値を超える (ここでは該当なし)。Libya は所得の
伸びがほかより飛び抜けて大きく、1 か国だけで `ddpi` の係数をその標準誤差 1 つ分ほど動かします。United States はてこ比が
高いものの、当てはめた平面に沿っています。印が付いたから外すのではなく、その点を除いて当てはめ直して比べます。

## 2. 一般化線形モデルでも同じこと

R 4.6 は glm の診断量を作業残差と作業用の重みから定義します (二項とポアソンの当てはめでは分散 1)。rStats.js もこの定義に
従います。Dobson の例は、結果と処置の 3 × 3 の配置の度数です。

| R | rStats.js |
| --- | --- |
| `g <- glm(counts ~ outcome + treatment, family = poisson())` | `const g = glm("counts ~ outcome + treatment", dobson, { family: "poisson" })` |
| `influence.measures(g)` | `glmInfluenceMeasures(g)` |
| `rstudent(g)` | `glmRstudent(g)` |

```js
glmRstudent(g);  // -1.05、1.44、-0.249、-0.351、-1.31、1.62、1.40、-0.131、-1.37
const im = glmInfluenceMeasures(g);
im.dfbetas[0];   // [-1.33, 0.609, 0.639, 0.776, 0.776]: 1 つ目の度数が切片を動かす
im.covRatio;     // 2.26、0.630、8.31、8.91、0.909、0.400、0.873、8.38、0.813
```

度数 9 個に係数 5 個なので、どの度数も当てはめの多くを担います。印 (1・6・7 行の dfbetas、3・4・8 行の COVRATIO) は、
データよりも配置について語っています。スチューデント化残差はどれも 2 を超えません。

## 3. 分割表

1973 年のカリフォルニア大学バークレー校の大学院で、出願の多い 6 つの学科への出願を性別ごとに数えたものです
(`UCBAdmissions` を列 `Freq` のあるデータフレームにしたもの)。

| R | rStats.js |
| --- | --- |
| `t3 <- xtabs(Freq ~ Admit + Gender + Dept, data = ucb)` | `const t3 = xtabs("Freq ~ Admit + Gender + Dept", ucb, { levels: { Gender: ["Male", "Female"] } })` |
| `ga <- margin.table(t3, c("Gender", "Admit"))` | `const ga = marginTable(t3, ["Gender", "Admit"])` |
| `addmargins(ga)` | `addmargins(ga)` |
| `prop.table(ga, 1)` | `propTable(ga, 1)` |
| `prop.table(t3, c(2, 3))` | `propTable(t3, ["Gender", "Dept"])` |
| `ftable(t3, row.vars = c("Dept", "Gender"))` | `ftable(t3, { rowVars: ["Dept", "Gender"] })` |

```js
addmargins(ga);         // Male 合格 1198、不合格 1493 (2691)、Female 557、1278 (1835)、全体 4526
propTable(ga, 1);       // 合格の割合: Male 0.445、Female 0.304
propTable(t3, ["Gender", "Dept"]);  // 学科 A〜F ごとの合格の割合:
                        // Male   0.621 0.630 0.369 0.331 0.277 0.0590
                        // Female 0.824 0.680 0.341 0.349 0.239 0.0704
ftable(t3, { rowVars: ["Dept", "Gender"] }).values;  // [[512, 313], [89, 19], [353, 207], …]: 行は A Male、A Female、B Male、…
```

全体では男性の方がよく合格しています (44.5 % 対 30.4 %)。ところが学科ごとに見ると、6 学科のうち 4 学科で女性の合格の
割合は男性と同じか高くなります。女性は合格の少ない学科に多く出願していたためです (Simpson のパラドックス)。表は
`{ counts, dim, names, levels }` の形で、R と同じく 1 つ目の次元が最も速く変わります。

データフレームの文字列は、並べ替えた順の水準になります (`"Female"` が `"Male"` より先、`"H"` が `"L"` より先)。R は
因子の水準の順を保ちます。R と同じ順にするには、上のように `levels` を渡します。左辺のない `xtabs` は行を数え、左辺が
あるとその値を合計します:

```js
const tension = { levels: { tension: ["L", "M", "H"] } };
xtabs("~ wool + tension", wb, tension);        // どのセルも 9 回の試行
xtabs("breaks ~ wool + tension", wb, tension);  // 糸切れの数: A 401、216、221、B 254、259、169
```

## 4. 主成分、回転、距離

米国 50 州の人口 10 万人あたりの殺人・暴行・強姦の逮捕数と、都市人口の割合です (`USArrests`)。

| R | rStats.js |
| --- | --- |
| `pc <- princomp(USArrests, cor = TRUE)` | `const pc = princomp(x, { cor: true })` |
| `summary(pc)` | `princompSummary(pc)` |
| `varimax(L)`、`promax(L)` | `varimax(L)`、`promax(L)` |
| `mahalanobis(x, colMeans(x), cov(x))` | `mahalanobis(x, center, cov(x))` |
| `cov.wt(x, wt = w, cor = TRUE)`、`cov2cor(V)` | `covWt(x, { wt: w, cor: true })`、`cov2cor(V)` |

```js
pc.sdev;                            // 1.57、0.995、0.597、0.416
princompSummary(pc).proportion;     // 0.620、0.247、0.0891、0.0434: 2 つの成分で 87 %
pc.loadings;                        // 第 1: 0.536、0.583、0.278、0.543、第 2: -0.418、-0.188、0.873、0.167
const L = pc.loadings.map((row) => [row[0] * pc.sdev[0], row[1] * pc.sdev[1]]);
varimax(L).loadings;                // Murder 0.939、-0.061、Assault 0.920、0.179、UrbanPop 0.072、0.970、Rape 0.727、0.481
```

第 1 成分は犯罪全体の水準、第 2 成分は主に都市化です。2 つの成分 (負荷量を成分の標準偏差で尺度を合わせたもの) を
varimax で回転すると、暴力犯罪の因子と都市化の因子にはっきり分かれ、強姦は両方に負荷します。`promax` は 2 つの因子の
相関を許します。成分の符号は任意です。rStats.js は各列の絶対値が最大の要素を正にするので、第 2 成分は R と符号が
逆になります (得点も同じ)。

```js
const center = [0, 1, 2, 3].map((j) => x.reduce((a, row) => a + row[j], 0) / x.length);
const d2 = mahalanobis(x, center, cov(x));  // Alaska 15.2、North Carolina 12.6、Rhode Island 9.78、…
qchisq(0.975, 4);                           // 11.1: Alaska と North Carolina はこれを超える
const w = covWt(crimes, { wt: urbanPop, cor: true });  // Murder・Assault・Rape を UrbanPop で重み付け
w.center;                                   // 7.85、175、22.1
w.cor;                                      // Murder-Assault 0.785、Murder-Rape 0.571、Assault-Rape 0.665
```

多変量正規のデータなら、中心からの Mahalanobis の距離の 2 乗はおおよそ自由度 4 の χ² 分布に従います。そのため、値の
組み合わせが珍しい州を指し示します。`covWt` は重み付きの平均・共分散と (`cor` で) 相関を返します。`cov2cor` は任意の
共分散行列を相関行列に直します。

## 5. 2 つの分布

| R | rStats.js |
| --- | --- |
| `ks.test(x, y, exact = TRUE)` | `ksTest(x, y, { exact: true })` |
| `psmirnov(q, c(m, n), z = c(x, y), lower.tail = FALSE)` | `psmirnov(q, [m, n], { z: [...x, ...y], lowerTail: false })` |
| `qsmirnov(0.95, c(m, n))` | `qsmirnov(0.95, [m, n])` |
| `pbirthday(23)`、`qbirthday(0.5)` | `pbirthday(23)`、`qbirthday(0.5)` |
| `pbirthday(23, coincident = 3)` | `pbirthday(23, { coincident: 3 })` (厳密な値は `exact: true`) |
| `rWishart(2, 5, Sigma)` | `rWishart(2, 5, Sigma)` |

```js
// x = [1.2, 2.3, 2.3, 3.1, 4.8, 5.0]、y = [2.3, 3.9, 5.0, 5.6, 6.1, 6.1, 7.4, 8.0]
ksTest(x, y, { exact: true });                                    // D = 0.625、p = 0.0859
psmirnov(0.625, [6, 8], { z: [...x, ...y], lowerTail: false });  // 0.0859: 同順位を考えた同じ値
psmirnov(0.625, [6, 8], { lowerTail: false });                   // 同順位がなければ 0.0926
qsmirnov(0.95, [6, 8]);                                          // 0.708
pbirthday(23); qbirthday(0.5);                    // 0.507、23 人
pbirthday(23, { coincident: 3 }); qbirthday(0.5, { coincident: 3 });  // 0.0144、88 人
setSeed(1);
rWishart(2, 5, [[1, 0.5], [0.5, 2]]);             // [[[2.42, 3.83], [3.83, 18.6]], [[5.26, 4.87], [4.87, 18.1]]]
```

`psmirnov` は `ks.test` が使う 2 標本の統計量の厳密な分布です。合併したデータ (`z`) を渡すと同順位 (ここでは 2.3、5.0、
6.1) を考え、p 値は 0.093 から 0.086 に変わります。`qsmirnov` は分位点を返します (0.708 は同順位がないときの D の
95 % 点)。誕生日の関数は、任意の分類の数について「同じ分類に入る確率」と「ある確率になる人数」に答えます。3 人以上が
同じになる場合、R は近似を使い、rStats.js も既定でそれに従います。`rWishart` は行列を配列で返し (R は p × p × n の配列)、
`setSeed` の後は R と同じ値を引きます。

---

前: [6. 順位検定の後の事後検定、一致度と診断精度](06-posthoc-agreement-diagnosis.md) · [目次](README.md) · 次: [8. 平滑化](08-smoothing.md)
