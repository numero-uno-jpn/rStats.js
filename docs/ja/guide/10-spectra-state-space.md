# 分析の手引き 10: スペクトルと状態空間モデル

[English](../../guide/10-spectra-state-space.md) | 日本語

> この文書は [英語版](../../guide/10-spectra-state-space.md) の訳です。内容が食い違うときは英語版が正です。

時系列は、含まれる周期 (スペクトル) で記述することも、時間とともにどう変わるかのモデル (ARMA 過程、状態空間モデル) で
記述することもできます。R の stats にはその両方があります。スペクトルには `spec.pgram`・`spectrum`・`cpgram`・`fft`、ARMA
過程には `ARMAacf`・`ARMAtoMA`・`acf2AR`・`arima.sim`、状態空間モデルには `StructTS`・`tsSmooth` と Kalman の関数です。
rStats.js では `@numero-uno-jpn/rstats/timeseries` にあります。データは R の `ldeaths` (英国の肺疾患による月ごとの死亡数、
1974〜1979 年)、`lh` (10 分ごとに測ったホルモン)、`Nile` (ナイル川の年間流量、1871〜1970 年) です。

(以下の数値はすべて R 4.6.2 の値で、rStats.js が同じ値を返すことを `test/guide10.test.ts` が確かめています。データは
`test/fixtures/guide10.json` にあります。)

```js
import {
  specPgram, spectrum, cpgram, fft, armaAcf, armaToMa, acf2Ar, arimaSim, structTS, tsSmooth, kalmanForecast, boxTest,
} from "@numero-uno-jpn/rstats/timeseries";
import { setSeed } from "@numero-uno-jpn/rstats/distributions";
```

## 1. どの周期か: ピリオドグラムと平滑化したスペクトル

| R | rStats.js |
| --- | --- |
| `spec.pgram(ldeaths, spans = c(3, 3))` | `specPgram(ld, { spans: [3, 3], frequency: 12 })` |
| `spectrum(ldeaths, method = "ar")` | `spectrum(ld, { method: "ar", frequency: 12 })` |
| `spec.pgram(ldeaths, taper = 0, detrend = FALSE)` | `specPgram(ld, { taper: 0, detrend: false, frequency: 12 })` |

```js
const s = specPgram(ld, { spans: [3, 3], frequency: 12 });
s.freq;                // 1/6、1/3、1/2、…、6 (年あたりの周期、36 個の周波数)
s.spec[0];             // (1 本目の) 系列の平滑化したスペクトル: 年 1 周期で最大
s.df; s.bandwidth;     // 自由度 6.55、帯域幅 0.173
const a = spectrum(ld, { method: "ar", frequency: 12 });
a.order;               // 10 (AIC で選ぶ): AR のスペクトルは年 1.01 周期で最大
```

死亡数は季節に従います。スペクトルには年 1 周期の 1 つの大きな山があります。`specPgram` は生のピリオドグラムを修正
Daniell 核 (`spans`) で平滑化し、両端の 10 % にテーパーをかけ、直線のトレンドを除きます。複数の系列 (列の配列) では、
2 乗コヒーレンスと位相も返します。生のピリオドグラムは |fft|² / (n f) で、年 1 周期では
`specPgram(ld, { taper: 0, detrend: false, frequency: 12 })` からも、中心化した系列の `fft` からも 885 383 です。
`spectrum(..., { method: "ar" })` は自己回帰を当てはめ (次数は AIC)、そのスペクトルを返します。ピリオドグラムより滑らかです。

## 2. 白色雑音か: 累積ピリオドグラム

| R | rStats.js |
| --- | --- |
| `cpgram(lh)` (図) | `cpgram(lh)` (図の数値) |

```js
const c = cpgram(lh);
c.crit;   // 0.275: 白色雑音は対角線の ±0.275 の範囲にとどまる (95 %)
// c.cum の対角線 j / m からの最大の距離は 0.436 なので、lh は白色雑音ではない
```

白色雑音の累積ピリオドグラムは対角線に沿って上がります。低い周波数の成分が多い系列 (自己相関のあるホルモンの値など) は
速く上がり、帯の外に出ます。(rStats.js は偶数の長さでは Nyquist 周波数を除き、奇数の長さではすべての Fourier 周波数を残します。
R の図は長さの半分で点が 1 つ多いか少なく、lh では Nyquist を含めて m = 24、帯は ±0.269 です。docs/ja/differences-from-r.md を
参照。)

## 3. ARMA 過程

| R | rStats.js |
| --- | --- |
| `ARMAacf(ar = c(1.5, -0.75), lag.max = 8)` | `armaAcf([1.5, -0.75], [], { lagMax: 8 })` |
| `ARMAacf(..., pacf = TRUE)` | `armaAcf(..., { pacf: true })` |
| `ARMAtoMA(ar = c(1.5, -0.75), ma = 0.4, lag.max = 6)` | `armaToMa([1.5, -0.75], [0.4], 6)` |
| `acf2AR(acf)` | `acf2Ar(acf)` |
| `set.seed(123); arima.sim(list(ar = c(1.5, -0.75)), n = 6)` | `setSeed(123); arimaSim({ ar: [1.5, -0.75] }, 6)` |

```js
armaAcf([1.5, -0.75], [], { lagMax: 8 });  // 1、0.857、0.536、0.161、-0.161、-0.362、-0.422、-0.362、-0.226
armaAcf([1.5, -0.75], [], { lagMax: 4, pacf: true });  // 0.857、-0.75、その後 0: AR(2)
armaToMa([1.5, -0.75], [0.4], 6);          // ψ 重み 1.9、2.1、1.725、1.0125、0.225、-0.422
acf2Ar(armaAcf([1.5, -0.75], [], { lagMax: 3 }))[1];  // [1.5, -0.75, 0]: Durbin-Levinson で AR(2) に戻る
setSeed(123);
arimaSim({ ar: [1.5, -0.75] }, 6);         // 1.767、2.936、2.676、1.346、0.791、0.094 (R と同じ値)
```

この AR(2) の理論的な自己相関は、減衰する周期として小さくなります (特性根が複素数のため。手引き 9 の `polyroot` を参照)。
偏自己相関はラグ 2 の後で 0 になります。`armaToMa` は 1 回のショックへの反応の移動平均 (ψ) の重みを返し、`arimaSim` は
`setSeed` の後に R と同じ乱数の流れで過程を模擬します。

## 4. ローカルレベルモデル: StructTS と Kalman フィルタ

ナイル川の流量を、さまよう水準 (その歩みの分散) と雑音 (観測の分散) で表します。

| R | rStats.js |
| --- | --- |
| `fit <- StructTS(Nile, type = "level")` | `const fit = structTS(nile, { type: "level" })` |
| `fitted(fit)`、`tsSmooth(fit)` | `fit.fitted.level`、`tsSmooth(fit).level` |
| `KalmanForecast(3, fit$model)` | `kalmanForecast(3, fit.model)` |
| `Box.test(residuals(fit), lag = 10, type = "Ljung-Box")` | `boxTest(fit.residuals, { lag: 10, type: "Ljung-Box" })` |

```js
const fit = structTS(nile, { type: "level" });
fit.coef;      // level 1469、epsilon 15099: 観測は水準の歩みよりずっと雑音が大きい
fit.loglik;    // -643.2
fit.fitted.level;       // フィルタした水準: 1120 (1871 年)、1133 (1898 年)、1037 (1899 年)、…、798 (1970 年)
tsSmooth(fit).level;    // 平滑化した水準: 1112、1000 (1898 年)、951 (1899 年)、…、798
kalmanForecast(3, fit.model);  // 各年 798.4、分散 20 600、22 069、23 538
boxTest(fit.residuals, { lag: 10, type: "Ljung-Box" });  // 13.38、p = 0.20: 自己相関は残っていない
```

フィルタした水準は各年までのデータを使い、1898 年の低下に 1 年遅れて反応します。平滑化した水準はすべてのデータを使い、
低下を起きた所に置きます。ローカルレベルの予測は平らで、分散は毎年水準の分散だけ増えます。`structTS` は系列をその単位の
まま当てはめるので、単位の違う系列 (1e−100 倍や 1e8 のずらし) でも、(尺度を合わせて) 同じ分散になります。`makeArima`・
`kalmanLike`・`kalmanRun`・`kalmanSmooth`・`kalmanForecast` は、任意の状態空間モデルに使えます。

---

前: [9. 最適化と尤度](09-optimisation.md) · [目次](README.md) · 次: [11. スプライン、分散分析の表、free1way、抵抗性のある方法](11-splines-anova-free1way.md)
