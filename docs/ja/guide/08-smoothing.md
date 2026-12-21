# 分析の手引き 8: 平滑化

[English](../../guide/08-smoothing.md) | 日本語

> この文書は [英語版](../../guide/08-smoothing.md) の訳です。内容が食い違うときは英語版が正です。

散布図には、形のモデルを仮定せずにデータに沿う曲線が欲しいことがよくあります。停止距離が速度とともにどう伸びるか、
系列の水準がどこで変わるか、といった場合です。R の stats にはいくつもの平滑化 (`loess`・`smooth.spline`・`supsmu`・
`ksmooth`・`runmed`・`smooth`・`isoreg`) があり、rStats.js では `@numero-uno-jpn/rstats/smoothing` にあります。データは R の
`cars` (50 台の車の速度と停止までの距離、同じ速度が多い) と `Nile` (アスワンでのナイル川の年間流量、1871〜1970 年) です。

(以下の数値はすべて R 4.6.2 の値で、rStats.js が同じ値を返すことを `test/guide08.test.ts` が確かめています。データは
`test/fixtures/guide08.json` にあります。)

```js
import {
  loess, predictLoess, anovaLoess, loessSmooth, smoothSpline, predictSmoothSpline, runmed, tukeySmooth, ksmooth, supsmu,
  isoreg,
} from "@numero-uno-jpn/rstats/smoothing";
```

## 1. 局所回帰 (loess)

曲線の各点は、近い方から 75 % のデータへの重み付き最小二乗の当てはめ (既定は 2 次式) です。

| R | rStats.js |
| --- | --- |
| `lo <- loess(dist ~ speed, cars)` | `const lo = loess("dist ~ speed", cars)` |
| `predict(lo, data.frame(speed = c(5, 10, 15, 20, 25, 30)), se = TRUE)` | `predictLoess(lo, [5, 10, 15, 20, 25, 30], { se: true })` |
| `anova(loess(dist ~ speed, cars, degree = 1), lo)` | `anovaLoess(loess("dist ~ speed", cars, { degree: 1 }), lo)` |
| `loess.smooth(speed, dist, evaluation = 5)` | `loessSmooth(speed, dist, { evaluation: 5 })` |

```js
const lo = loess("dist ~ speed", cars);
lo.traceHat; lo.enp; lo.s;   // 5.24、等価なパラメータ数 4.83、残差標準誤差 15.3
const p = predictLoess(lo, [5, 10, 15, 20, 25, 30], { se: true });
p.fit;  // 7.80、21.9、41.2、56.5、95.3、NaN: データの外には値がない (最も速い車は 25 mph)
p.se;   // 7.56、4.11、4.71、4.04、8.30、NaN
anovaLoess(loess("dist ~ speed", cars, { degree: 1 }), lo);  // F = 0.832、p = 0.41: 局所的な直線で足りる
loessSmooth(speed, dist, { evaluation: 5 }).y;  // 4.96、19.2、34.8、54.3、84.4 (scatter.smooth の曲線)
```

R の既定の当てはめは、k-d 木の上で曲線を計算し、その頂点の間を補間します。rStats.js も同じことをするので、当てはめ値は
R と同じです。統計量はわずかに違います。R は残差の自由度を近似で求めます (Cleveland と Grosse の式。ここでは enp 4.78、
s 15.29)。rStats.js は厳密に計算し、R で `control = loess.control(statistics = "exact")` とした値 (上の数値) と同じです。
`surface: "direct"` では各点で曲線を当てはめ、データの外へも延ばします (30 mph と 35 mph で 168 と 277 フィート)。補間する
面がデータの範囲で止まる理由がこれで分かります。

## 2. 平滑化スプライン

粗さに罰則を付けた 3 次スプラインです。罰則は一般化クロスバリデーションで選ぶか、等価自由度で指定します。

| R | rStats.js |
| --- | --- |
| `ss <- smooth.spline(speed, dist)` | `const ss = smoothSpline(speed, dist)` |
| `smooth.spline(speed, dist, df = 10)` | `smoothSpline(speed, dist, { df: 10 })` |
| `predict(ss, c(5, 15, 25, 30))$y` | `predictSmoothSpline(ss, [5, 15, 25, 30])` |
| `predict(ss, c(5, 15, 25), deriv = 1)$y` | `predictSmoothSpline(ss, [5, 15, 25], { deriv: 1 })` |

```js
const ss = smoothSpline(speed, dist);
ss.df; ss.spar; ss.lambda;   // 自由度 2.64 (spar 0.780、lambda 0.111): ほぼ直線
smoothSpline(speed, dist, { df: 10 }).spar;  // 0.354: 自由度 10 の波打つ曲線
predictSmoothSpline(ss, [5, 15, 25, 30]);    // 4.99、40.2、84.1、108: データの外では直線
predictSmoothSpline(ss, [5, 15, 25], { deriv: 1 });  // 3.33、3.81、4.79 フィート/mph: 速いほど距離が速く伸びる
```

ここでは GCV はほぼ直線を選びますが、傾きは範囲の中で 3.3 から 4.8 フィート/mph へ上がります。rStats.js は R の内部の
選び方 (`spar` の尺度、節点、探索) を再現しているので、`spar`・`lambda`・`df` は R と同じ意味です。同じ x がある場合
(ここもそう)、R は `cv: true` (1 つ抜きのクロスバリデーション) は疑わしいと警告します。直線に近い所ではその基準がとても
平らで、R と rStats.js は違う `spar` で止まります (自由度 2.0000096 と 2.0000152)。そのため例では GCV を使っています。

## 3. 系列の頑健な平滑化

ナイル川の流量は、最初のアスワン・ダムの建設が始まった 1898 年ごろに下がりました。平均は 1871〜1898 年が 1098、
1899 年以降が 850 です。移動中央値はこのような段差を丸めずに追い、ぽつんと外れた値は無視します。

| R | rStats.js |
| --- | --- |
| `runmed(Nile, 7)` | `runmed(nile, 7).y` |
| `smooth(Nile)` | `tukeySmooth(nile).y` |
| `smooth(Nile, twiceit = TRUE)` | `tukeySmooth(nile, { twiceit: true }).y` |

```js
// 1896〜1905 年: データ、幅 7 の移動中央値、Tukey の 3RS3R
nile.slice(25, 35);            // 1220、1030、1100、774、840、874、694、940、833、701
runmed(nile, 7).y.slice(25, 35);       // 1150、1100、1030、874、874、840、833、840、833、833
tukeySmooth(nile).y.slice(25, 35);     // 1220、1100、1030、840、840、840、840、833、833、833
```

`runmed` は幅 k (奇数) の各窓の中央値をとり、両端には Tukey の端の規則を使います。`tukeySmooth` (R の `smooth`) は、
変化がなくなるまで幅 3 の移動中央値を繰り返し、2 点の平らな所を分け、もう一度繰り返します (`kind: "3RS3R"`、既定)。
`twiceit` は残差の平滑化を足します (twicing)。

## 4. 核、スーパースムーザー、単調回帰

| R | rStats.js |
| --- | --- |
| `ksmooth(speed, dist, "normal", bandwidth = 5, x.points = c(5, 10, 15, 20, 25))` | `ksmooth(speed, dist, { kernel: "normal", bandwidth: 5, xPoints: [5, 10, 15, 20, 25] })` |
| `supsmu(speed, dist, span = 0.3)` | `supsmu(speed, dist, { span: 0.3 })` |
| `isoreg(speed, dist)` | `isoreg(speed, dist)` |

```js
ksmooth(speed, dist, { kernel: "normal", bandwidth: 5, xPoints: [5, 10, 15, 20, 25] }).y;  // 9.84、23.8、40.4、54.2、85.5
const su = supsmu(speed, dist, { span: 0.3 });  // 異なる速度ごとに 1 つの値 (19 個)
su.y.slice(0, 3);                                // 4、7、8 mph で 6.24、13.3、15.6
const ir = isoreg(speed, dist);
ir.yf;      // 6、6、13、13、13、13、23.2、…、60、60、92、92、92、92、92: 減ることのない階段関数
ir.iKnots;  // 2、4、6、15、19、31、43、45、50: 各段の終わり
```

`ksmooth` は Nadaraya-Watson のカーネル平均です (バンド幅は、核の四分位点を ±0.25 バンド幅に置きます)。`supsmu` は Friedman
の移動直線による平滑化です。既定の span `"cv"` では 3 つの span から点ごとに選びますが、同じ x があると R の選び方が
rStats.js と違います (規則が見つかっていない。上のように固定の span なら R と同じ)。x に同順位があるときは固定の span を
使ってください。`isoreg` は、減ることのない最小二乗の階段関数を、プール隣接違反者法で当てはめます。停止距離が速度とともに
増えることだけを仮定した場合の当てはめです。

---

前: [7. 影響の診断、分割表、主成分と 2 つの分布](07-influence-tables-components.md) · [目次](README.md) · 次: [9. 最適化と尤度](09-optimisation.md)
