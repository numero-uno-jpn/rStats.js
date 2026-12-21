# 分析の手引き 4: 生存時間解析

[English](../../guide/04-survival.md) | 日本語

> この文書は [英語版](../../guide/04-survival.md) の訳です。内容が食い違うときは英語版が正です。

事象までの時間のデータには独特の問いがあります。各時点でまだリスクのある患者はどれだけか、共変量の効果は時間とともに
弱まるか、患者が群 (同腹の個体、施設、家族) をなすときはどうするか。R では survival (`survfit`、`coxph`、`cox.zph`、
`survSplit`、`tmerge`、frailty 項)、coxme (変量効果つきの Cox モデル)、survminer の表と emmeans で答えます。rStats.js は
同じものを `@numero-uno-jpn/rstats/tests`、`/mixed`、`/plot`、`/emmeans` に持っています。データは survival の `lung`
(進行肺がん、228 人)、`veteran` (退役軍人局の肺がんの試験、137 人)、`rats` (100 腹 3 匹ずつ、300 匹のラット) です。

(以下の数値はすべて R 4.6.2 と survival・coxme 2.2.22・emmeans 2.0.4 のもので、rStats.js が同じ値を返すことを
`test/guide04.test.ts` が確かめます。データは `test/fixtures/survival126.json` にあります。)

```js
import { survfit, survdiff, coxph, coxZph, survSplit, tmerge } from "@numero-uno-jpn/rstats/tests";
import { coxme, coxmeAnova } from "@numero-uno-jpn/rstats/mixed";
import { emmeans, pairs, emmSummary } from "@numero-uno-jpn/rstats/emmeans";
import { survPlotData, survTableData, coxphForestData } from "@numero-uno-jpn/rstats/plot";
```

## 1. Kaplan-Meier 曲線とリスク表

| R | rStats.js |
| --- | --- |
| `km <- survfit(Surv(time, status) ~ sex, data = lung)` | `const km = survfit("Surv(time, status) ~ sex", lung)` |
| `summary(km, times = c(0, 180, 365, 730), extend = TRUE)` | `survTableData(km, { times: [0, 180, 365, 730] })` |
| `survdiff(Surv(time, status) ~ sex, data = lung)` | `survdiff(lung.time, lung.status, lung.sex)` |

配列の形 (`survdiff`・`survfit`・`coxph`・`survreg`・`clogit`・`survivalROC`・`rmst2`) は、status を `Surv()` と同じく
読みます: 0/1 (1 が事象)、1/2 (2 が事象。最大の値が 2 のときの符号化で、lung はこれ)、true/false (true が事象)。
ほかの値は、見つかった値を示すエラーです (R の `Surv()` は警告とともに NA にし、ここでの式も同じです)。

```js
const rows = survTableData(km, { times: [0, 180, 365, 730] }).layers.rows;
rows.map((r) => r.nRisk);   // [138, 89, 35, 7, 90, 71, 30, 6]   (男性、次に女性)
rows.map((r) => r.nEvent);  // [0, 49, 36, 24, 0, 14, 22, 14]    (前の時点からの死亡)
rows.map((r) => r.surv);    // [1, 0.64447, 0.33609, 0.078124, 1, 0.84240, 0.52646, 0.18723]
km.median;                  // 男性 270 日、女性 426 日
survdiff(...).chisq;        // 10.327 (自由度 1)、p = 0.0013112 (log-rank 検定)
```

survminer が生存曲線の下に表示する数です: 各時点でリスクのある患者、各区間の死亡と打ち切り (`nEvent`、`nCensor`) と
その累計 (`cumEvent`、`cumCensor`、survminer の「累積イベント」の表)。曲線の段差そのものは `survPlotData(km)` で
得られます。診断から 1 年で男性の 34 %、女性の 53 % が生存していました。

## 2. ハザード比

| R | rStats.js |
| --- | --- |
| `fit <- coxph(Surv(time, status) ~ age + sexf + ecog, data = l)` | `const fit = coxph("Surv(time, status) ~ age + sexf + ecog", l)` |
| `summary(fit)$conf.int` | `fit.lower`、`fit.upper` (と `Math.exp(fit.coefficients)`) |
| `ggforest(fit)` (survminer) | `coxphForestData(fit)` |
| `emmeans(fit, ~ ecog, type = "response")` | `emmSummary(emmeans(fit, "~ ecog"), { type: "response" })` |

(`l` は ECOG の値が欠測の 1 人を除いた lung で、`ecog` と `sexf` は因子です: 227 人、死亡 164。)

```js
fit.coefficients.map(Math.exp);  // age 1.0109、sexf2 0.57936、ecog1 1.5069、ecog2 2.4677、ecog3 7.0607
fit.lower; fit.upper;            // sexf2: 0.41663〜0.80565、ecog2: 1.5782〜3.8587
fit.p;                           // age 0.24637、sexf2 0.0011762、ecog2 7.4795e-5
const e = emmeans(fit, "~ ecog");
emmSummary(pairs(e), { type: "response" }); // ecog0 / ecog2: 比 0.40523、p = 0.00043456 (Tukey)
```

同じ年齢と ECOG の値なら、女性の死亡率は男性の 58 % で、ECOG が 1 段上がるごとにハザードは上がります。emmeans は対数
ハザード比の尺度 (切片のない線形予測子を、平均の年齢で性について平均したもの) で計算し、`type: "response"` では pairs が
ハザード比になります。`coxphForestData(fit)` は係数ごとにハザード比・限界・p 値の行、各因子の最初の水準に基準の行、
水準ごとの患者数を持ちます。ggforest が描くものです。

## 3. 時間で変わる効果

比例ハザードモデルは、共変量がどの時点でもハザードを同じ倍率で変えると仮定します。`coxZph` (R の `cox.zph`) で
veteran の試験について確かめます:

```js
const fv = coxph("Surv(time, status) ~ karno + age + trt", veteran);
coxZph(fv);   // karno: χ² 12.003、p = 0.00053116。age 2.0995、p = 0.14735。trt 0.28355。GLOBAL 19.102 (自由度 3)
```

Karnofsky の値の効果は一定ではありません。対処は 2 つ: 効果が時間とともに滑らかに変わる **時間で変換した共変量**、
または期間ごとに効果を持たせる **追跡期間の分割** です。

| R | rStats.js |
| --- | --- |
| `coxph(Surv(time, status) ~ karno + tt(karno) + age + trt, data = veteran, tt = function(x, t, ...) x * log(t + 20))` | `coxph("Surv(time, status) ~ karno + tt(karno) + age + trt", veteran, { tt: (x, t) => x.map((v, i) => v * Math.log(t[i] + 20)) })` |
| `v2 <- survSplit(Surv(time, status) ~ ., data = veteran, cut = c(60, 120), episode = "timegroup")` | `const v2 = survSplit("Surv(time, status) ~ .", veteran, { cut: [60, 120], episode: "timegroup" })` |
| `coxph(Surv(tstart, time, status) ~ karno * strata(timegroup) + age + trt, data = v2)` | `coxph("Surv(tstart, time, status) ~ karno * strata(timegroup) + age + trt", v2)` |

```js
tt.coefficients;   // karno −0.12578、tt(karno) 0.021380 (SE 0.0066725)、age −0.0043079、trt 0.029251
v2.time.length;    // 253 行: 各患者の追跡を 60 日と 120 日で区切ったもの
split.coefficients; // karno −0.049176。karno:strata(timegroup)timegroup=2 0.038145、=3 0.041546
```

tt では Karnofsky 1 点の対数ハザード比は −0.12578 + 0.02138 log(t + 20) で、1 か月で −0.042、1 年で +0.0015 です。
分割したモデルも期間ごとに同じ姿を示します: 最初の 60 日で −0.049、60〜120 日で −0.011、その後 −0.0076。tt の関数は、
共変量と、患者がリスクのある事象時点とを渡して 1 回呼ばれます (R と同じ)。当てはめは R と同じく、全事象時点で分割した
データのものです。

## 4. クラスタのあるデータ: frailty 項と coxme

ラットは 100 の腹から来ています。同腹のラットは遺伝子と母を共有するので、時間は独立ではありません。腹ごとの対数ハザード
の変量効果 **frailty** で扱います:

| R | rStats.js |
| --- | --- |
| `coxph(Surv(time, status) ~ rx + frailty(litter), data = rats)` | `coxph("Surv(time, status) ~ rx + frailty(litter)", rats)` |
| `coxph(Surv(time, status) ~ rx + frailty(litter, distribution = "gaussian"), data = rats)` | 同じ式。`fit.frailty` に θ・df・項の検定 |
| `coxme(Surv(time, status) ~ rx + (1 \| litter), data = rats)` | `coxme("Surv(time, status) ~ rx + (1 \| litter)", rats)` |
| `anova(coxph(Surv(time, status) ~ rx, rats), fit)` | `coxmeAnova(coxph("Surv(time, status) ~ rx", rats), fit)` |

```js
const g = coxph("Surv(time, status) ~ rx + frailty(litter)", rats);
g.coefficients;        // [0.72708] (薬の対数ハザード比、SE 0.31826)
g.frailty.theta;       // 2.0204 (gamma frailty の分散、周辺尤度による)
g.frailty.iLoglik;     // −217.55 (表示の I-likelihood)。項の df 47.666
const m = coxme("Surv(time, status) ~ rx + (1 | litter)", rats, { sparse: false });
m.coefficients;        // [0.73100] (SE 0.31796)
m.varCorr[0].variance; // [1.3530] (腹の対数ハザードの分散。標準偏差 1.1632)
m.loglik;              // [−225.2822, −218.4299, −197.5292] (null、積分、罰則付き)
coxmeAnova(coxph("Surv(time, status) ~ rx", rats), m).rows[1]; // χ² 8.4710 (自由度 1)、p = 0.0036085
```

腹を考えに入れると、薬は腫瘍のハザードを 2 倍にし (exp(0.731) = 2.08)、腹の違いも大きい: 平均より 1 標準偏差上の腹の
ハザードは平均の exp(1.163) = 3.2 倍です。腹のないモデルとの尤度比検定 (自由度 1 で 8.47) は coxme の積分尤度を使います。

coxme は積分部分尤度を最適解まで最大化します (R の探索は相対変化 1e−5 で止まる: 厳密な近似で 1.35299)。50 腹以上では
R は既定で情報行列の疎な近似を使い (そのとき分散は 1.3174)、rStats.js も同じです (`sparse: [50, 0.02]`)。ここでの
`sparse: false` は厳密なラプラス近似です (R では `sparse = c(1000, .02)`)。変量傾きは `(1 + x | g)`、入れ子の群は
`(1 | centre/trt)` です。

差が約 1.5e−8 (絶対値で、または時刻の平均の大きさに対して) より小さい時刻 (`0.1 + 0.2` と `0.3`。1e−8 と 2e−8 も)
は、`coxph` と `survfit` では R の survival と同じく 1 つの時刻にまとめられ (`timefix`)、`coxme` では R の coxme と同じく
完全一致で比べるので 2 つの時刻になります。同点のつもりの時刻は当てはめの前に丸め、そうでない時刻 (非常に小さな単位の
時刻) は単位を変えるか、`coxph` に `control: { timefix: false }` (R の `coxph.control(timefix = FALSE)`) を渡してください。

## 5. tmerge による時間依存の共変量

追跡中に変わる投与量や検査値は (start, stop] の区間で入れます。`tmerge` が基礎のデータと変化のデータから作ります:

```js
const base = { id: [1, 2, 3, 4], futime: [10, 20, 15, 8], status: [1, 0, 1, 0] };
const lab = { id: [1, 2, 2, 3], day: [4, 3, 12, 6], dose: [1, 2, 3, 1] };
const t1 = tmerge(base, base, { id: "id", ops: { death: { type: "event", time: "futime", value: "status" } } });
const t2 = tmerge(t1, lab, { id: "id", ops: { dose: { type: "tdc", time: "day", value: "dose", init: 0 } } });
t2.tstart; // [0, 4, 0, 3, 12, 0, 6, 0]
t2.tstop;  // [4, 10, 3, 12, 20, 6, 15, 8]
t2.dose;   // [0, 1, 0, 2, 3, 0, 1, 0]
t2.death;  // [0, 1, 0, 0, 0, 0, 1, 0]
```

R では `tmerge(base, base, id = id, death = event(futime, status))` と `tmerge(t1, lab, id = id, dose = tdc(day,
dose, 0))` です。結果は `coxph("Surv(tstart, tstop, death) ~ dose", t2)` で当てはめられます。`tmergeCounts(t2)` は新しい
時刻がどこに落ちたか (区間の中、終わり、追跡の前や後) の R の計数を返します。

参考: [R との違い](../differences-from-r.md#design-choice-survival-analysis) と
[oracle/survival126-behaviour.md](../../../oracle/survival126-behaviour.md)。

---

前: [3. 順序のある応答](03-ordinal-responses.md) · [目次](README.md) · 次: [5. メタ分析](05-meta-analysis.md)
