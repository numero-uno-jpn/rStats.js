# 1.34.0 組 B の不具合の修正 (5 件) の報告

担当: briefs/check-2026-12.ja.md 末尾「追加: 組 B・meta・C2 で見つかったもの」の「直す」のうち、`qmvnorm`・`qmvt` の `sigma`、
k = 2 の H・I² の区間、`shewhartRules` の並び、`ocsbCritical`、`minRootModulus`。R はすべて Docker で 1 つずつ、台本は
`node scripts/r-experiment-check.mjs` を通してから流した。記録: `experiments/check134-fix-log.md` (時系列、失敗を含む)。
実験: `experiments/check134-fix-1.R` → `.json` (amd64、exit 0。stderr は `.err`)。oracle: `npm run oracle -- mvt`・
`npm run oracle -- helpers134` (arm64、どちらも exit 0、既存のケースは `generated` 以外 JSON として不変を確認)。

注意: 最初の実験 (15:14) は他のエージェントの R コンテナが動いている間に流してしまった (53 秒、正常終了)。以後は
`docker ps` で他の R コンテナがないのを待ってから流した。

## 変えたファイル

| ファイル | 内容 |
|---|---|
| `src/distributions/mvt.ts` | `mvtQuantile` に省略可能な引数 `sd` (末尾) を追加。`qmvt`・`qmvnorm` は `sigma` の標準偏差を渡し、座標 i の限界を ±c / sd_i にする。`corr` のときは `sd` なしで従来と同じビット (emmeans の呼び出しも不変)。TSDoc (qmvt) を更新 |
| `src/meta/metagen.ts` | **最小の変更 (3 行とコメント)**: `heterogeneityIntervals` の `if (k > 2)` を `if (k > 2 \|\| (k === 2 && Q > k))` に。戻り値の `lH`・`uH` の TSDoc を「1 研究、および 2 研究で Q ≤ 2 のとき NaN」に。他の行には触れていない |
| `src/descriptive/qcc.ts` | `shewhartRules` の violatingRuns を中心より上の連・下の連に分けて連結 (上が先、それぞれ時間順)。TSDoc (shewhartRules と `QccViolations.violatingRuns`) を更新 |
| `src/timeseries/stl.ts` | `ocsbCritical`: m を偶数丸めしてから、R の表にある m は表の値、それ以外は d − exp(a + b log m + c log² m)。TSDoc を更新 (要約の 1 文は不変なので r-functions の索引は変わらない) |
| `src/timeseries/ocsbCritical.ts` | 先頭のコメントだけ (表の外は stl.ts の関数) |
| `src/timeseries/arima.ts` | `minRootModulus`: 固有値の最小の根から 1e-3 以内に別の根があるときだけ、重根の判定 (下) と磨き。それ以外は従来と同じビット。TSDoc を更新 (要約の 1 文は不変) |
| `oracle/mvt.R` → `test/fixtures/mvt.json` | sigma の分位点を 6 件追加 (qmvnorm: upper・負の共分散で p = 0.2 の lower・3 次元 lower、qmvt: df 8 both・df 5 upper・3 次元 df 5 lower)。これで 3 つの tail すべてと正規・t |
| `oracle/helpers134.R` → `test/fixtures/helpers134.json` | 2 研究の異質性 7 件、shewhart 2 件 (両側に連)、多重根・近い根の polyroot 15 件 (`multiple` = 作りの元の重根の絶対値、2 次式は Rmpfr 256 ビットの厳密値 `exact`)、ocsb の m 17 個 (402〜50000 と非整数 2.5・7.5・52.18・365.25) |
| `test/mvt.test.ts` | 「まだ相関の c を返す」の確認をやめ、sigma のケースも参照値 (1e-4) と R に比べる。sigma のケースが 3 つの tail にあることを確認。R との許容を 3e-3 × max(1, \|c\|) に (下) |
| `test/helpers134.test.ts` | 異質性・shewhart・ocsb を R と完全な比較に (ocsb は 1e-15)。minRootModulus は R と 1e-12、合わないときだけ knownDifference (下) |
| `test/qccbt118Edge.test.ts` | run length 1 の violatingRuns の期待値を時間順 [1..6] から qcc の順 [4, 5, 1, 2, 3, 6] に (R から取った値ではなく手で書いた期待値だった) |

## 1. qmvnorm・qmvt と `sigma`

- `qmvnorm(0.95, { sigma: [[4,0],[0,1]], tail: "lower.tail" })` = 3.298692144 (R 3.29870、参照 3.298692144)。
- 9 件の sigma のケースはすべて参照値と相対 9.8e-5 以内 (c = −0.039 のケース。他は 1.2e-5 以内)。
- R との比較: 新しい 3 次元の qmvt (df 5) で R の c が参照から 4.7e-3 (相対 9.5e-4) ずれ、従来の絶対 3e-3 を超えた。R の誤差は
  確率の誤差 / 傾きなので尺度が大きいほど大きい。許容を 3e-3 × max(1, |c|) にした (rStats.js は参照と 5e-6)。
- 既定の `tail` は変えていない ("both.tails" のまま)。

## 2. k = 2 の H・I² の区間

- Higgins & Thompson (2002) の log H の標準誤差は Q > k なら (ln Q − ln(k−1)) / (2(√(2Q) − √(2k−3))) で、k = 2 でも定義される。
  R の出力 (実験 1b): k = 2 で Q = 2.0000001・2.0002・2.205・4.5・12.8・50 は区間あり (下限は 1 で切る)、Q = 0.5・1.445・1.8・2 は NA。
  meta はこの通り。修正後は 10 件すべて R と 6.6e-16 以内。
- 同じ関数を使う `metabin` など (metaother.ts) の 2 研究と、`netmeta` の自由度 1 (Q の df = 1) も区間が出るようになり、R と一致
  (実験 1b: metabin 2 研究、netmeta の三角形。netmeta は H を返さず I² と区間だけ)。
- meta の試験 (meta・metaLevel121・metaEdge120・netmeta・meta127) は通る。meta134 の 2 件の失敗は別のエージェントの作業中の fixture
  (この修正とは無関係)。

## 3. shewhartRules の並び

- qcc は中心より上の連の点を先に、下を後に (それぞれ時間順)。実験 1d の qcc() (run length 7) と shewhart.rules(run.length = 4)
  に完全一致。qcc() の violations も同じ関数を通るので同じ順になる。

## 4. ocsbCritical

- R の help は「シミュレーションの結果を平滑化して全ての周期の臨界値にした」とだけ書く。R の値 (表の 403 個) から設計した探り
  で形を決めた: m = 2, 4, …, 256 (log m で等間隔) で log|crit − d| の 3 階差分が 0 になる d を二分法で求めると d = −1.6522019999999977
  (5 つの 3 階差分がすべて 1.5e-14 未満)。よって crit = d − exp(a + b L + c L²) (L = log m)。全体の最小二乗で c = −0.05983644、
  d = −1.652202 (どちらも 7 桁の小数として厳密とした)、a・b はそれらを固定した最小二乗 (a = −1.0418592130740323、
  b = −0.19345834582511165)。表の全 403 値を 2.2e-16 以内で再現。
- 非整数の周期: R は 7.5 → 8、2.5 → 2、52.18 → 52、365.25 → 365 の値を返す (偶数丸め)。同じにした。
- 実験と fixture の 44 個の m (2〜50000、非整数を含む) で R と 1e-15 以内 (表の外は 731 で 1 ulp、他は同じビット)。
- 表にある m は R のビットのため表をそのまま残した。

## 5. minRootModulus

- 実験 1c で R の polyroot の振る舞いを確かめた: 二重根・三重根は中心を返す ((1 − 0.9z)² で 1/0.9 に 2e-16、(1 − 0.9z)³ でも
  1.8e-15)。1e-7 離れた 2 実根は 1 つの二重根として中点を返す。1e-6 離れると 2 つに分ける (2.5e-9 の誤差)。二重根の隣に他の根が
  あると R は共役でない根を返し 3〜4e-8 ずれる。
- 実装: 最小の固有値から 1e-3 以内に他の根があるときだけ、近い m 個 (多い方から 2 まで) の重心から (m−1) 階導関数の根 c を Newton
  で求め、c での Taylor 係数 0..m−2 が丸め誤差 (4(n+1)eps × 係数と |c| の絶対値で作った同じ量) 以下なら m 重根とみなして |c| を
  使う (後退誤差の見方: 係数を丸め程度動かせば c に m 重根がある)。複素の重根では共役の側も同じ根として扱う。重根でなければ
  候補の根を多項式上の Newton で磨く (|P| が減る間だけ)。近い根がなければ何もしない。
- 結果 (helpers134 の 34 件): 以前の 19 件は以前と同じビット。(1 − 0.9z)² は R と一致 (以前は 1.3e-8)。三重根・四重根・複素の二重根・
  次数 5 の二重根も重根の値に 2e-16 以内 (以前は三重根 9.5e-6、四重根 1.4e-4)。1e-4・1e-6 離れた 2 根は厳密値に 4.4e-13・6.7e-11
  (以前 1.6e-12・2.7e-10、R 9.8e-14・2.5e-9)。
- **代償**: 1e-7 離れた 2 実根 (0.9 と 0.9000001) は R と同じく中点を返し、小さい方の厳密な根から 5.7e-8 (以前は 1.8e-9)。この
  2 根の多項式は係数の丸めの範囲で二重根の多項式と区別できない (判定の定義どおり)。R と同じ値なので差異ではない。
- R と合わないケース (試験の knownDifference): 二重根の隣に他の根がある 3 件 ((1 − 0.5z)²(1 + 0.3z)、(1 − 0.9z)²(1 − 0.5z)、複素の
  二重根) で R が 1e-8〜4.4e-8 ずれ、rStats.js は重根の値。1e-6 離れた 2 根で R が厳密値から 2.5e-9、rStats.js は 6.7e-11。
- 定常性の判定 (arima など) への影響: 値が変わるのは最小の根に 1e-3 以内の別の根があるときだけ。関連の時系列の試験はすべて通る。
- ついでに見つけたこと (直していない、依頼の範囲外): `polyroot` 自体 (src/numerics/polyroot.ts、固有値 + Newton) も二重根を割る。
  `polyroot([1, -1.8, 0.81])` は実根 1.11111109621・1.11111112601、R は 1/0.9 の複素対 (虚部 2.8e-16)。同じ方法で直せる。

## 確認

- `npx tsc --noEmit`: 通る。
- `npx vitest run`: mvt (65)・helpers134 (151)・qccbt118Edge・qcc・quality128・guide06・edge116117Third・stl・tsEdge120・arima・
  autoArima・forecastSimple・forecastArima・issue21・statsTs・ts132arma・ts132edge・ts132kalman・ts132structts・guide07・guide10・
  core129multivariate・netmeta・meta・metaLevel121・metaEdge120・meta127・differences・rNames・docExamples・unknownOptions: すべて通る。
- `node scripts/r-index.mjs` (英・日): docs の索引と同じ (TSDoc の要約の 1 文は変えていない)。
- TSDoc を変えた関数: `qmvt` (sigma の説明)、`heterogeneityIntervals` の戻り値 `lH`・`uH`、`shewhartRules`、`QccViolations.violatingRuns`、
  `ocsbCritical`、`minRootModulus`。docs/ja/api の訳は直していない (要更新: `ocsbCritical`・`minRootModulus`・`shewhartRules`・
  `qmvt`・`QccViolations.violatingRuns`・`heterogeneityIntervals` の該当箇所)。

## CHANGELOG (Fixed) の案

- `qmvnorm` and `qmvt` with `sigma` return the common quantile on the coordinates' own scales, as mvtnorm (they
  returned the quantile of the correlation, ignoring the standard deviations: `qmvnorm(0.95, { sigma: [[4, 0], [0, 1]],
  tail: "lower.tail" })` gave 1.9545 for R's 3.2987).
- `heterogeneityIntervals`, and so `metagen`, `metabin` and the other meta functions and `netmeta`, give the
  intervals of H and I² for two studies (one degree of freedom) when Q > k, as meta (they were NaN; with Q ≤ k they
  stay NaN, as meta's NA).
- `shewhartRules` (and `qcc`'s `violations`) list the violating runs above the center before those below, as qcc
  (they were in time order).
- `ocsbCritical` (and `ocsbTest`, `nsdiffs(test = "ocsb")`) use forecast's smooth function of log m between and
  beyond R's tabulated periods, and round a non-integer period as R (it interpolated linearly in log m and kept the
  last value beyond 8766: up to 1.2e-3 off).
- `minRootModulus` counts a multiple root with the modulus of its centre and polishes close roots, as accurate as
  R's `polyroot` (a double root lost half the digits: 1.3e-8, a triple root 9.5e-6).

(Tests の節があれば) The quantile tests of the multivariate normal and t include `sigma` with every tail; the
helpers' comparisons with R include two-study heterogeneity, runs on both sides of the center, multiple and close
polynomial roots and OCSB periods up to 50000.

## 差異 DB の候補 (追加していない)

| 関数 | 分類 | en | ja |
|---|---|---|---|
| `minRootModulus` | r-inaccurate | Next to other roots, R's `polyroot` returns a double root as two roots that are not conjugate and 3e-8 to 4e-8 off (`min(Mod(polyroot(c(1, -0.7, -0.05, 0.075))))` = 1.99999991 for the double root 2); rStats.js gives the modulus of the multiple root's centre. For two real roots 1e-6 apart R is 2.5e-9 from the exact root, rStats.js 7e-11. | 他の根の隣の二重根を、R の `polyroot` は共役でない 2 根として 3e-8〜4e-8 ずらして返す (二重根 2 に対し `min(Mod(polyroot(c(1, -0.7, -0.05, 0.075))))` = 1.99999991)。rStats.js は重根の中心の絶対値を返す。1e-6 離れた 2 実根では R は厳密な根から 2.5e-9、rStats.js は 7e-11。 |
| `qmvnorm`, `qmvt` | design-choice | (組 B の案のとおり) The default `tail` is "both.tails"; mvtnorm's is "lower.tail". | 既定の `tail` は "both.tails"。mvtnorm は "lower.tail"。 |

組 B の案のうち `ocsbCritical` の差異 (補間) は不要になった (R と一致)。`pmvt`・`qmvt` の非整数 df、決定的な積分、SSweibull・SSlogis の
案は組 B の報告のまま。
