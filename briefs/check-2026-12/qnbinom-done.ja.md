# qnbinom: 最大の double の近くの誤り (完了報告)

組 D が見つけた誤り (`D-done.ja.md` の「見つけた問題」) の修正。試行の記録は `experiments/check134-qnbinom-log.md`、R の
出力は `experiments/check134-qnbinom.R` / `.txt`。

## 原因 (調べて分かったこと)

誤りは 2 つあった。依頼文にある開始値の溢れは、そのうち 1 つだけ。

1. **Infinity** (prob < 0.05 で size 7.34e306〜7.49e306): ガンマ近似の開始値 g / −log(1 − prob) は答えより約 prob / 2 (prob 0.04 で 2 %)
   大きいので、先に double を超える。`quantileRaw` は、それを答えの溢れとみなして Infinity を返していた (negbinomial.ts:218)。
2. **NaN** (size 7.2e306〜7.33e306。prob に関係なく、size + 答え が最大の double を超えるところすべて): `pnbinom` は size + x が溢れると
   NaN を返す。これは意図した仕様で (review 55 DIST-008、review55.test.ts で試験している)、整数の探索は答えのところで分布関数を
   評価できない。prob 0.5・0.2・0.01、mu で指定した場合も同じで、prob 0.04 だけの問題ではなかった。

## 直し方 (CONTRIBUTING の設計規則 3)

`src/distributions/negbinomial.ts`
- 今までの探索 `quantileRaw` を `quantileSearch` に改名した (中身は変えていない)。新しい `quantileRaw` (258 行) は、まずそれを呼ぶ。
  **結果が有限ならそのまま返す**ので、今まで有限だった値はビットまで変わらない。
- 結果が有限でなく、かつ size ≥ 2^960 のときだけ、Y ~ NB(size / 4, prob) の分位点の 4 倍を返す。size / 4 + y / 4 は答えの
  2 倍まで溢れない。4 で割るのも掛けるのも 2 の冪なので正確。
- 正しい理由: 探索が失敗するのは答えが最大の double の近くか、それより上のときだけ。そこでは size (1 − prob) = 平均 × prob ≥ 2^959
  なので、標準偏差は平均の 2^-479 未満になる。X と 4Y の分位点は、どちらも「平均以上で最小の double」になる。平均がちょうど
  double のときは、そこでの分布関数がどちらも 2^-470 以内で 1/2 なので、判定は同じになる。例外は、平均から 1e50 標準偏差以内に
  平均以外の double があるときだけで、その確率は 1 回の呼び出しあたり 1e-78 未満。
- |log p| > 1e100 の深い裾では、窓が広くなるので同じ log p では合わない。そこでは Chernoff の評価 (キュムラント母関数が size に
  線形) から log P[X ≤ y] = 4 log P[Y ≤ y/4] + O(log size) が成り立つので、Y には log p / 4 を渡す。O(log size) は、そこでの
  log p の丸めより十分小さい。直接の探索が動く範囲 (size 4e306・3e306、1e300) で、log p = −0.7 から −1e305 まで直接の結果と
  一致することを確かめた (log p をそのまま渡すと |log p| > 1e270 で、/2 で渡すと log p = −0.7 で外れる。境の 1e100 は、
  両方が正しい広い範囲の中ほどに置いた)。
- 218 行の `y0 === Infinity` の早期の return は残した (size < 2^960 では丸めを除いて正しく、それより上は新しい `quantileRaw` が
  やり直す)。その上の 2 行のコメントだけ直した。

## 他の離散分布の分位点 (同じ形があるか)

- **qnbinom の mu 指定**: 同じ `quantileRaw` を通るので、同時に直った (size 7.3e306, mu 24 size や size = mu = 1e308 は NaN だった)。
- **qpois**: Cornish-Fisher の開始値は溢れない。有限でなければ lambda から始める。ppois には size + x の項がない。最大の double の
  近くを走査して、Infinity は答えが double を超える場合だけだった。変更なし。
- **qgeom**: 閉じた式。比 r が有限でないのは、答えが double を超える場合だけ。変更なし。
- **qbinom**: 台が n ≤ MAX で閉じていて、開始値は溢れない。ただし `qbinom(0.5, 1e17, 0.3)` から `qbinom(0.5, 9e307, 0.3)` まで NaN になる
  (prob 0.5 では起きない)。原因は pbinom が 2^53 を超えたところで n − x が正確でないと NaN を返すことで、設計規則 7 による意図した
  NaN。開始値の誤りとは別物なので、変えていない (直すかどうかは別の判断になる)。
- **qhyper、qsignrank、qwilcox**: 台が 2^53 未満で閉じている (超えると規則 7 で NaN になるか、メモリの上限にかかる)。変更なし。

## 試験

- `test/nbinom.test.ts` の末尾に `qnbinom near the largest double` (4 件) を足した。
  - pnbinom を評価できる範囲 (size + 答え < MAX。5e306・7e306・7.1e306 で prob 0.04、6e307 で 0.4、1.75e306 で 0.01): 定義どおり
    「P[X ≤ q] ≥ p > P[X ≤ q の 1 つ下の double]」が成り立つこと (上側の裾は逆向き)。さらに、その答えが「正確な平均
    size(1 − prob)/prob (BigInt の有理数で計算) 以上で最小の double」と一致することも確かめた。p は 1e-300・1e-10・0.3・0.5・0.7・
    1 − 1e-10 で、両側の裾を試す。
  - size + 答え が溢れる範囲 (size 7.2e306〜7.49e306 で prob 0.04。1.2e308 で prob 0.55、1.4e308 で 0.45、4.4e307 で 0.2、1.797e303 で 1e-5):
    pnbinom は NaN になる (仕様)。上の範囲で確かめた平均の規則で、正確な答えと有限であることを試す。mu 指定の場合は「mu かその
    次の double」(size/(size+mu) の double-double の丸めが 1e-32 程度あり、これは標準偏差よりずっと大きい)。
  - Infinity の境: 正確な平均が MAX を超える size を double の上で二分探索して求め、その直前の 2 つの size で有限 (平均の規則どおり)、
    直後の size で Infinity になること。`qnbinom(0.5, MAX, { prob: 0.5 })` = MAX、p 0.7 では Infinity になること。
  - 深い裾: 直接の探索が動く範囲で、「4Y と log p/4」が直接の探索とビットまで一致すること。溢れる範囲では、log p の順に単調で
    有限であること。
- `test/thresholds.test.ts`: `KNOWN` の項目を消した (`KNOWN` は空)。項目 `distributions/negbinomial.ts:218` を
  `:218, :260, :261` にし、anchors (`QUARTER_MIN_SIZE`, `QUARTER_DEEP_LOG`)、condition と methods を足した。検査を 1 つ追加した
  (log p = −1e100 の両側で同じ答え)。組 D の検査「Infinity exactly where the median passes the largest double」は、そのまま通る。
- `test/issue236.test.ts`: distSummary("nbinom", size = mu = 1e308) の中央値は、今まで「qnbinom と同じく NaN」と期待していた。
  これを 1e308 に直した (平均が double で、P[X ≤ 1e308] は 1e-150 以内で 1/2)。
- 実行: `npx tsc --noEmit` で誤りなし。`npx vitest run test/nbinom.test.ts test/thresholds.test.ts test/distributionProperties.test.ts`
  (336 件通過、35 件 skip)、qnbinom を使う他の試験 (extremeAccuracy、issue103、issue145、extremeParameters、issue236、issue379、
  review17、review25、review55、review56)、nbinom の distSummary を使う試験 (review45、review46、issue378、unknownOptions) は、すべて
  通った。fixture との照合 (nbinom.test.ts の R 照合) も通っている。
- 手元の走査 (試験には入れていない): 平均が MAX の 0.9〜1.01 倍になる 516 組 × 6 つの p × 両側の裾、計 3096 回の呼び出しが
  すべて平均の規則と一致した (うち 228 回は Infinity)。答えが Infinity のときに新しい経路が足す時間は、1 回あたり約 2.8 ms。

## R との違い (differences の案)

R 4.6.2 は `qnbinom(0.5, size, prob = 0.04)` を size 5e306〜7.5e306 のすべてで NaN にする ("NaNs produced")。
rStats.js は 5e306〜7.1e306 では以前から有限で、この違いはまだ記録されていない。`qnbinom(0.5, 1.4e308, prob = 0.45)`、
`qnbinom(0.5, 7.3e306, mu = 24 * 7.3e306)`、`qnbinom(0.5, 1e308, mu = 1e308)` も R では NaN になる。
`qnbinom(0.5, 1.2e308, prob = 0.55)` は R でも 9.8181818181818176e307 で、rStats.js と同じ。

- 節: 02 Where R fails and rStats.js returns a value (行の形式 `| 呼び出し | R | rStats.js |`)、class `r-fails`、functions `qnbinom`、rFunctions `qnbinom`
- en: "| `qnbinom(0.5, 7.3e306, prob = 0.04)`, `qnbinom(0.5, 5e306, prob = 0.04)`, `qnbinom(0.5, 1e308, mu = 1e308)` (a quantile near the largest double; in R also where size + quantile is below it) | NaN | 1.7520000000000002e308, 1.2000000000000001e308 and 1e308: the double at or above the mean (the standard deviation is below 2^-479 of it); where size + quantile overflows, pnbinom is NaN, and the quantile is 4 times that for size / 4 (log p / 4 beyond 1e100 in |log p|). Infinity only where the mean is beyond the doubles |"
- ja: "| `qnbinom(0.5, 7.3e306, prob = 0.04)`、`qnbinom(0.5, 5e306, prob = 0.04)`、`qnbinom(0.5, 1e308, mu = 1e308)` (分位点が最大の double の近く。R では size + 分位点 がそれより小さい場合も) | NaN | 1.7520000000000002e308、1.2000000000000001e308、1e308。平均以上で最小の double (標準偏差は平均の 2^-479 未満)。size + 分位点 が溢れるところでは pnbinom が NaN なので、size / 4 の分位点の 4 倍を使う (|log p| が 1e100 を超えるところでは log p / 4)。Infinity になるのは、平均が double を超える場合だけ |"

## CHANGELOG の案 (Fixed)

- qnbinom near the largest double: NaN where size + quantile passes it (size 7.2e306 to 7.33e306 at prob = 0.04, and for every prob and with mu, e.g. `qnbinom(0.5, 1e308, { mu: 1e308 })`), and Infinity where the gamma starting value overflowed first although the quantile is below it (size 7.34e306 to 7.49e306 at prob = 0.04); now the double at or above the mean, from the distribution with a quarter of the size where the search has no finite answer (finite results unchanged). The median of `distSummary("nbinom", ...)` follows.

(組 D の CHANGELOG の案にある「(src の誤り) qnbinom near the largest double ... — 直したときに。」は、この項で置き換える。)

## TSDoc・文書

TSDoc は変えていない。src のコメントは、negbinomial.ts の 216〜217 行 (早期の return の理由) を直し、232〜262 行 (新しい
`quantileRaw` と定数 2 つ) を足した。`docs/`・`differences/`・`CHANGELOG.md` には触れていない。
