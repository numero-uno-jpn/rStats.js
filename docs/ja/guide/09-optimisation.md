# 分析の手引き 9: 最適化と尤度

[English](../../guide/09-optimisation.md) | 日本語

> この文書は [英語版](../../guide/09-optimisation.md) の訳です。内容が食い違うときは英語版が正です。

既成の関数に合うモデルがないときは、分析を「最小化する関数」として書きます。負の対数尤度、二乗和、制約つきの基準
などです。R の stats には汎用の最小化 (`optim` のほかに `nlm`・`nlminb`・`constrOptim`)、尤度とそのプロファイルのための
`stats4::mle`、`nls` の初期値を自分で見つける自己開始モデルがあります。rStats.js では `@numero-uno-jpn/rstats/numerics` と
`/regression` にあります。データは R の `precip` (米国 70 都市の年間降水量) と `Puromycin`、`constrOptim` と `mle` の
ヘルプの例です。

(以下の数値はすべて R 4.6.2 の値で、rStats.js が同じ値を返すことを `test/guide09.test.ts` が確かめています。データは
`test/fixtures/guide09.json` にあります。)

```js
import { nlm, nlminb, constrOptim, polyroot } from "@numero-uno-jpn/rstats/numerics";
import { mle, mleSummary, mleConfint, getInitial, nls, SSmicmen } from "@numero-uno-jpn/rstats/regression";
import { dgamma, dpois } from "@numero-uno-jpn/rstats/distributions";
import { solve } from "@numero-uno-jpn/rstats/linalg";
```

## 1. 1 つの尤度を 2 通りに最小化する

降水量にガンマ分布を最尤法で当てはめます。形状と率は正でなければなりません。`nlm` は制約なしで動くので、母数の対数を
渡します。`nlminb` は範囲の制約を自分で扱います。

| R | rStats.js |
| --- | --- |
| `nll <- function(p) -sum(dgamma(precip, p[1], p[2], log = TRUE))` | `const nll = (p) => -sum(precip.map((v) => dgamma(v, p[0], { rate: p[1], log: true })))` |
| `nlm(function(q) nll(exp(q)), c(0, 0), hessian = TRUE)` | `nlm((q) => nll(q.map(Math.exp)), [0, 0], { hessian: true })` |
| `nlminb(c(1, 1), nll, lower = c(1e-8, 1e-8))` | `nlminb([1, 1], nll, { lower: [1e-8, 1e-8] })` |

```js
const a = nlm((q) => nll(q.map(Math.exp)), [0, 0], { hessian: true });
a.estimate.map(Math.exp);  // 形状 4.717、率 0.1352 (code 1: 勾配がほぼ 0)
a.minimum;                 // 288.46
solve(a.hessian).map((row, i) => Math.sqrt(row[i]));  // 0.163、0.172: log(形状) と log(率) の標準誤差
const b = nlminb([1, 1], nll, { lower: [1e-8, 1e-8] });
b.par; b.objective;        // 4.7171、0.13522、288.46
```

2 つは一致します。形状 4.72、率 0.135 (平均 34.9 インチ) です。対数の尺度では、曲率 (ヘッセ行列) からそのまま標準誤差が
得られ、母数の 16 % と 17 % です。どちらの最小化も許容誤差で止まります。`nlm` は厳密な最適点から勾配の許容誤差の範囲内
(ここでは R の推定値が 1.6e-5、rStats.js が 1.4e-7 離れている)、`nlminb` はおよそ 1e-7 以内です。尺度の悪い母数には、R と
同じく手助けが要ります。`nlm` には `typsize`、`nlminb` には `scale` (およそ母数の大きさの逆数) を与えます。

## 2. 線形の不等式制約

`constrOptim` は、`ui %*% theta >= ci` の下で、`optim` の周りに対数の障壁を置いて最小化します。始点は領域の真に内側に
なければなりません。ヘルプの 2 次計画の例です。

| R | rStats.js |
| --- | --- |
| `constrOptim(c(2, -1, -1), fQP, gQP, ui = t(Amat), ci = bvec)` | `constrOptim([2, -1, -1], fQP, ui, [-8, 2, 0], { grad: gQP })` |

```js
const fQP = (b) => -5 * b[1] + 0.5 * (b[0] ** 2 + b[1] ** 2 + b[2] ** 2);
const gQP = (b) => [b[0], b[1] - 5, b[2]];
const ui = [[-4, -3, 0], [2, 1, 0], [0, -2, 1]];  // R の t(Amat): 制約ごとに 1 行
const c = constrOptim([2, -1, -1], fQP, ui, [-8, 2, 0], { grad: gQP });
c.par;              // 0.4762、1.0476、2.0952 (厳密な解は 10/21、22/21、44/21)
c.value;            // -2.381
c.outerIterations;  // 3
```

解は 2 つ目と 3 つ目の制約の上にあります。障壁が解を領域のわずかに内側 (およそ `mu` = 1e-4) に保つので、最後の桁は
境界上の厳密な解と違います。

## 3. プロファイルつきの尤度: stats4::mle

`mle` は、名前つきの母数で書いた負の対数尤度を最小化し、標準誤差、尤度のプロファイル、それに基づく区間を返します。R の
ヘルプの例は、x とともに ymax / (1 + x / xhalf) の形で減る度数です。

| R | rStats.js |
| --- | --- |
| `fit <- mle(LL)` (始点は LL の既定値) | `const fit = mle(LL, { start: { ymax: 15, xhalf: 6 } })` |
| `summary(fit)` | `mleSummary(fit)` |
| `confint(fit)` | `mleConfint(fit, { method: "spline" })` (R の方法)、`mleConfint(fit)` (厳密) |

```js
const LL = (p) => -sum(y.map((v, i) => dpois(v, p.ymax / (1 + x[i] / p.xhalf), { log: true })));
const fit = mle(LL, { start: { ymax: 15, xhalf: 6 } });
fit.coef;                 // ymax 24.99、xhalf 3.057
mleSummary(fit).stdError; // 4.22、1.03。-2 log L = 57.21、AIC 61.21
mleConfint(fit, { method: "spline" });  // ymax 17.88〜34.62、xhalf 1.662〜6.479 (R の補間)
mleConfint(fit);          // ymax 17.882〜34.619、xhalf 1.6614〜6.4784 (厳密な根)
```

プロファイルによる区間は非対称で (ymax 24.99 から −7.1、+9.6)、標準誤差だけでは分かりません。R はプロファイルを格子点の
間で補間します。rStats.js の既定は、尤度比統計量が χ² の分位点に達する点を厳密に解き、`method: "spline"` で R の補間に
なります。

## 4. 自己開始モデル

非線形モデルには初期値が要ります。R の自己開始モデル (`SSlogis`・`SSmicmen`・`SSasymp` など全部で 10 個) は、それを自分で
見つけます。`Puromycin` は、処理した細胞での酵素反応の速度を基質の濃度に対して測ったもので、Michaelis-Menten のモデル
Vm conc / (K + conc) を当てはめます。

| R | rStats.js |
| --- | --- |
| `getInitial(rate ~ SSmicmen(conc, Vm, K), data = treated)` | `getInitial("rate ~ SSmicmen(conc, Vm, K)", treated)` |
| `nls(rate ~ SSmicmen(conc, Vm, K), data = treated)` | `nls("rate ~ SSmicmen(conc, Vm, K)", treated)` |
| `SSmicmen(c(0.02, 0.1, 1), 212.7, 0.0641)` | `SSmicmen([0.02, 0.1, 1], 212.7, 0.0641).value` |

```js
getInitial("rate ~ SSmicmen(conc, Vm, K)", treated);  // Vm 212.68、K 0.06412
const fm = nls("rate ~ SSmicmen(conc, Vm, K)", treated);  // 同じ値。標準誤差 6.95 と 0.00828、sigma 10.93
SSmicmen([0.02, 0.1, 1], 212.7, 0.0641).value;  // 50.58、129.6、199.9 (.gradient で導関数)
```

最大の速度は 213 counts/min² で、その半分に 0.064 ppm で達します。rStats.js の初期値は最小二乗の当てはめそのもので
(R のルーチンはそれに約 1e-7 まで近づく)、x と y の単位によりません。濃度が ppm でも 1e-100 ppm でも同じ当てはめです。

## 5. 多項式の根

`polyroot` は z[0] + z[1] x + … + z[n] x^n の複素数の根を返します。AR(2) の過程 x_t = 1.5 x_(t−1) − 0.75 x_(t−2) + e_t は、
1 − 1.5 z + 0.75 z² の根が単位円の外にあれば定常です。

| R | rStats.js |
| --- | --- |
| `polyroot(c(1, -1.5, 0.75))`、`Mod(...)` | `polyroot([1, -1.5, 0.75])` (`re`、`im`) |

```js
const r = polyroot([1, -1.5, 0.75]);  // 1 ± 0.5774i
r.re.map((v, i) => Math.hypot(v, r.im[i]));  // 1.1547、1.1547: 単位円の外なので定常
```

複素数の組の根は、自己相関が減衰しながら振動することを意味します。rStats.js は根を絶対値、次に偏角の順に並べて返します
(R の順はそのアルゴリズムのもので、おおよそ絶対値の順)。

---

前: [8. 平滑化](08-smoothing.md) · [目次](README.md) · 次: [10. スペクトルと状態空間モデル](10-spectra-state-space.md)
