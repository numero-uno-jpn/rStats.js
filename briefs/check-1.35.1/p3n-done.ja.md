# 1.35.1 P3n の報告: 管理図の修正 2 件と tests 分野の群 A (2026-12-05)

土台 8ce2deba (確認済み)。コミットしていない。docker は `p3n-*` だけ。R はすべて標準入力。記録は `experiments/check1351-p3n-log.md`。
p3m の変更 (回帰、src/models/ の polr・glmnet・survreg・BTm など) には触れていない。照合はすべて `FUZZ_FROM_EXPERIMENTS=1`。

## 1. 管理図 (NEW-qcc-3・NEW-qcc-27、ユーザーの決定 2026-12-05)

- **NEW-qcc-3 行列データの sizes** (`check1351-p3n-qcc-sizes1.{R,txt}`): qcc は与えた sizes を行の値の数の代わりに統計量以外のすべて
  (中心の重み、d2・d3・c4・RMSDF の自由度、限界) に使う。newdata は newsizes を与えればそれ、なければ newdata の行の値の数 (sizes が
  1 つの数でも sizes ではない)。cusum・ewma も同じ。→ src/descriptive/qcc.ts を合わせた。行列に与えた sizes・newsizes は正の整数で
  なければ RangeError "sizes must be positive integers" (qcc は 3.2 を 3 の表の値で、0.5 を NA で読む。D0401 の考え方)。
  **深刻度: 普通の使い方で値が違った** (行列に sizes を与えたとき、σ・中心・限界が qcc と違った。ただし qcc のヘルプどおりの読み方だった)。
- **NEW-qcc-27 np 図の大きさ違いと center** (`check1351-p3n-qcc-np1.{R,txt}`): 中心線は与えた値のまま、pbar = mean(center / n_i)
  (data と newdata の全部の大きさで) として、σ の限界は center ± k sqrt(n_i pbar (1 − pbar)) ([0, n_i] に切る)、確率の限界は
  qbinom(・, n_i, pbar)。P3e の「確率の限界は p = center / n_i」は例 (center 0.96) の偶然の一致で、center 8・conf 0.9 で区別した。
  data の大きさが等しく newsizes だけ違うときも同じ規則。→ 直した。**深刻度: 特定の条件だけ** (np 図・大きさ違い・center を与えたとき)。
- NEW-qcc-6 (k) はそのまま。
- `test/fuzz1351-descriptive-qcc.test.ts`: NEW-qcc-3 (qcc・cusum・ewma) と NEW-qcc-27 の KNOWN を外した。広い NEW-qcc-3 の条件が隠していた
  145 件を仕分けて KNOWN を足した: 行列の sizes が 2 未満・非整数 127 件 (NEW-qcc-5 の種類、`badMatrixSizes`)、R 図の確率の限界で R の
  qtukey が収束しない 4 件 (D0211・D0779、R の警告 "convergence failed in 'qtukey'" で当てる)、1e294 以上のデータで qcc の標準偏差が
  あふれる 7 件 (D0305 の種類)、xbar 図の空の行 2 件 (NEW-qcc-9 の条件を R 図から xbar 図にも)、1 群の cusum で qcc の pos・neg が 2 つ
  5 件 (NEW-qcc-11 の条件を std.dev 0 を与えたときから広げた)。後: KNOWN 外 0 (8 種)。新たに一致を確かめたもの: 行列で正しい sizes の
  153 件 (qcc 122・cusum 12・ewma 19)、np の center と大きさ違い 21 件。
- **qcc の群と配列の作り直し (統合者の依頼、HEAD d896583c の後)**: qcc の src を変えたので機械の群が
  [["sizes","type"],["newsizes","type"],["limits","nsigmas"],["center","type"]] になった。`factors/descriptive.json` の qcc をこの 4 つにし、
  仮の `groupsEdited` の行を消した。`node scripts/fuzz-array.mjs fuzz1351-descriptive-qcc` で配列を作り直し (各種 729〜735 行)、R を
  流し直した (8 種 8429 件、約 25 分)。新しい配列で出た種類: np 図で欠測と大きさ違い (qcc の併合した割合が NA、NEW-qcc-28)、1e-300 で
  S 図の標準偏差が 0 (D0305 の種類)、1 件 (665) で R が既定の run length 7 の runs を記録 (同じ呼び出しを単独で流すと run.length 16 で
  runs なし、`check1351-p3n-qcc-runs{1,2}.{R,txt}`。実験の長い実行の状態によるもので qcc ではない、NEW-qcc-29 として未解明)。NEW-qcc-9 の
  R 図・xbar 図の空の群は新しい配列に出なくなったので、その 2 行の KNOWN を外した (oc.curves の行は残す)。最後の種 1351018 に新しい種類が
  出たので 9 つ目の種 1351019 を足した: KNOWN 外の新しい種類 0 (9 種 9477 件、試験 4 秒)。網羅の problems から qcc の groups が消えた。
  qcc の組の未照合 (2 個 177、3 個 370) と cusum・ewma の組は作業前から todo にあるもの (descriptive の 2 個の組 1386 は前と同じ、3 個の組 417 → 415)。
- 回帰の試験 `test/check1351Fixes-p3n.test.ts` (2 つの実験の値)。
- TSDoc: `QccOptions.sizes`・`QccOptions.newsizes`・`QccResult.center`・`CusumOptions.sizes`・`EwmaOptions.sizes` (英文が変わったので
  日本語 API の訳が古くなる)。
- 差異 DB の案: NEW-qcc-3 と -27 は直したので項目は不要。NEW-qcc-5 の本文に追記 (英) "Sizes given with a matrix (xbar, R, S, cusum,
  ewma) must be positive integers in rStats.js; qcc reads d2, d3 and c4 at other sizes as NA or at their integer part." / (日)
  「行列に与える sizes (xbar・R・S・cusum・ewma) は rStats.js では正の整数でなければならない。qcc はそれ以外の大きさで d2・d3・c4 を NA か
  整数部の値で読む。」 NEW-qcc-11 の本文の「std.dev 0」を「1 群の cusum (std.dev 0 のとき、sizes を与えたときに見た)」に。
- CHANGELOG の案 (1.35.1 Fixed、結果が変わる修正): "qcc, cusum and ewma use the sizes given with a matrix (data one row per group) in
  the center, the standard deviation and the limits, as qcc does; 1.35.0 used the rows' numbers of values (qcc's help) and ignored them."
  / "qcc's np chart with unequal sizes and a center given: the center line stays at the value and the limits are those of the mean
  proportion mean(center / n_i), as qcc; 1.35.0 took the center as that of the first group."

## 2. 群 A-1 正規性と Grubbs (`fuzz1351-tests-htestAnorm`)

- 関数とケース数 (種 4 つ 1351031〜34 と largeN 各 1): adTest 42、cvmTest 41、lillieTest 41、sfTest 40、pearsonTest 89、grubbsTest 56、
  pgrubbs 224、qgrubbs 196 (計 729)。R 10 秒。試験 1 秒。
- 種ごとの新しい種類 (KNOWN なしの初回): 1351031: 27、32: 4、33: 4 → 片づけの後 0/0/0、4 つ目の種 1351034: 0 (新しい種類なし)。
- **直したもの** (回帰の試験 `test/check1351Fixes-p3n.test.ts`、`check1351-p3n-grubbs1.{R,txt}`):
  1. **grubbsTest が常に最大値を検定していた** (opposite で最小値)。outliers は平均からいちばん遠い値 (同点なら最大値) を検定し、opposite は
     その反対の端。[−10, 1, 2, 3] で R の G 1.486 (最小値) に対し rStats.js は 0.661 (最大値) だった。**深刻度: 普通の使い方で値が違った**
     (外れ値が下側にあるとき G・U・p・alternative のすべて)。
  2. alternative の値の書き方を R の as.character (有効数字 15 桁) に (95.3674310903549、"4.0821532e-298")。**深刻度: 文言**。
  TSDoc: `grubbsTest` の本文と `GrubbsTestOptions.opposite`。
- **R の誤り・不正確 (KNOWN)**: D0275 (1e±300 で R の平方和があふれる・消える。rStats.js の値は同じデータを 2 の冪で 1 付近に
  戻した R の値と 38 件中 38 件一致、`check1351-p3n-scale1.{R,txt}`)、NEW-htestA-2 (G が最大値 (n−1)/√n のとき R の p の計算が丸めの
  負の数の平方根で "NaNs produced"、値は一致)、NEW-htestA-3 (pgrubbs の q NaN で R 1、q < 0 で R 0.5 など、qgrubbs の p 0・1 で R NaN)。
  既存: D0401 (値が 2 種類未満、pgrubbs・qgrubbs の n < 3・非整数)、D0966 (pearsonTest の自由度なし)。
- 差異 DB の案:
  - D0275 の一覧に outliers の `grubbs.test` (grubbsTest) を足す (nortest の 5 関数は既に載っている)。
  - NEW-htestA-3 (r-fails、新) (英) "`pgrubbs` at q = NaN is 1 in R and below 0 is positive (0.5 for n = 3), from its formula outside
    the support; `qgrubbs` at p = 0 and 1 is NaN in R. rStats.js: NaN, 0 (G is not negative), and the ends of G's support." / (日)
    「`pgrubbs` は R では q = NaN で 1、q < 0 で正の値 (n = 3 で 0.5、台の外での式の値)。`qgrubbs` は p = 0・1 で R NaN。rStats.js は NaN、
    0 (G は負にならない)、G の台の両端。」
  - NEW-htestA-2 は警告だけなので項目にしない案 (KNOWN の理由に残す)。
- exempt に入れたもの: values grubbsTest type 11・20 (rStats.js は型 10 だけ、文書済み)。要因の表: tests.json の 8 関数 (標本の軸から
  largeN を外した (配列の外で 1 件、logTOST と同じ)、grubbsTest の type の区分を default と 10 に、pearsonTest の nClasses に [1,3) と
  ≥3、optionsCombined と default の組を forbidden に、pgrubbs・qgrubbs の軸を [])。
- 網羅 (この 8 関数): 未照合の関数 8 → 0。組は全部 0 (pairs 0/173〜0/427)。
- CHANGELOG の案 (Fixed、結果が変わる修正): "grubbsTest tests the value farthest from the mean (the highest on a tie) and, with
  opposite, the value at the other end, as outliers' grubbs.test; 1.35.0 tested the highest value (the lowest with opposite) always."

## 3. 群 A-2 一致度 (`fuzz1351-tests-htestAagree`)

- 関数とケース数 (種 6 つ 1351051〜56、largeN 各 1、1 要因ずつ): kappa2 67、kappamFleiss 51、kendallW 73、icc 311 (ICC の実験の分を含む)、
  cronbachAlpha 59、partialR 60、goodmanKruskalGamma 62。試験 1.4 秒。
- 種ごとの新しい種類: 1351051: 13、52: 0、53: 1 → 4 つ目 54: 1 (partial.r の定数) → 5 つ目 55: 2 (kappa2 の完全な行 1 つ、alpha の定数)
  → 退化の KNOWN を一般化して 6 つ目 56: 0。
- **直したもの: なし**。
- KNOWN: D0275 (1e±300、icc・alpha・partial.r)、NEW-htestA-5 (icc・kappamFleiss・partialR の欠測は文書どおりエラー。irr は NA か
  "subscript out of bounds"、psych の partial.r は対ごとの完全な相関)、D0401 (完全な被験者 2 未満、icc の r0 が [−1, 1) の外)、
  D0979 の種類 (定数で psych が止まる: alpha "'x' is empty"、partial.r "infinite or missing values")、NEW-htestA-6 (psych の alpha が
  10000 行で "Number of categories should be increased ..." と警告、値は一致)。
- 実験の直し: irr の kendall は自由度を stat.name ("Chisq(3)")、同順位の注意を要素 error に入れる (`check1351-p3n-kendall1.{R,txt}`)。
  df をそこから取り、注意を notes として rStats.js の warnings と照合。psych の alpha の印字 (欠測の注意) は capture.output で捨てた。
- 差異 DB の案: NEW-htestA-5 → D0483 に追記 (英) "They also take no missing values (an error), except `kappa2`, which drops
  incomplete pairs; irr's `kappam.fleiss` and `icc` give NA or stop, psych's `partial.r` uses pairwise complete correlations." / (日)
  「欠測もエラー (`kappa2` は不完全な対を除く)。irr の `kappam.fleiss`・`icc` は NA か停止、psych の `partial.r` は対ごとの完全な相関を使う。」
  D0275 の一覧に `partialR` (psych の `partial.r`) を足す。NEW-htestA-6 は警告だけなので項目にしない案。
- polychor・polyserial は **polycor が scripts/r-experiment-check.mjs の許可にない**ので未照合 (私は書けない)。

## 4. 群 A-3 比率と分割表・順序の検定 (`fuzz1351-tests-htestAprop`)

- 関数とケース数 (種 4 つ 1351061〜64、largeN、1 要因ずつ): binomCI 193、binomDiffCI 176、binomRatioCI 136、cochranQTest 23、
  stuartMaxwellTest 31、gTest 62、jonckheereTest 130 (DescTools と clinfun)、boschlooTest 54、propTrendTest 16。試験 1.5 秒。
- 種ごとの新しい種類: 24 / 5 / 2 → 片づけの後 0、4 つ目 1351064: 0。
- **直したもの: なし**。
- KNOWN (すべて既存の項目): D0062 (midp)、D0487 (wilsoncc の警告、片側の水準 0.5、binomRatioCI の sides)、D0064 (mee・mn)、D0065
  (koopman。#323 で rStats.js の下限での Koopman の統計量が分位点に一致、DescTools の値ではずれる)、D0263 の種類 (DescTools の正確な
  経路が R 4.6 で "Incorrect number of arguments (6), expecting 5 for 'jtpdf'")、D0075 (JT の同順位の分散。全部同じ値なら rStats.js
  の p NaN、パッケージは 1)、D0489 (Exact の nuisance が複数)、D0401 (CochranQ の完全な行 2 未満、sides の不正な値)、D0491
  (Stuart-Maxwell の自由度)、D0490 (G 検定の Williams の補正と空の行・列)。新: NEW-htestA-4 (prop.trend.test の内部の lm が完全な
  当てはまりで "ANOVA F-tests on an essentially perfect fit are unreliable" と警告、値は一致)。
- **未解明**: binomRatioCI koopman の x1 = n1 = 1e7 (n2 1e5、x2 9222、水準 0.5) で下限が 9% 違う (rStats.js 10.771、DescTools 9.858)。
  倍精度では統計量が 0/0 になり、mpmath でも式の形のままでは割り算が 0 で決まらなかった (実験 2 回)。D0065 の KNOWN に入れたまま。
- 差異 DB の案: D0065 に "at x1 = n1 with large n (1e7), the limits differ by up to 9% (not resolved)" / 「x1 = n1 で n が大きい (1e7)
  と下限が最大 9% 違う (未解明)」。NEW-htestA-4 は警告だけなので項目にしない案。

## 5. 群 A-4 Mauchly (`fuzz1351-tests-htestAmisc`)

- mauchlyTest 37 件 (種 3 つ 1351071〜73、largeN、1 要因ずつ)。試験 1 秒。新しい種類 2 / 1 / 0 → 0。直したもの: なし。
- KNOWN: D0482 (残差の自由度が測定の数より少ない: rStats.js はエラー、R は NaN か丸めの W 6.9e−65・p 1)、D0979 (定数)、D0275 の種類
  (1e±300)。差異 DB の案: D0275 の一覧に `mauchlyTest` を足す。

## 6. 群 A-5 Friedman 型の多重比較と Page (`fuzz1351-tests-htestAfrd`)

- 関数とケース数 (種 3 つ 1351041〜43、largeN 各 1): frdAllPairsConoverTest 102、frdAllPairsNemenyiTest 31、frdManyOneNemenyiTest 44、
  pageTest 43。試験 1.2 秒。多重比較の実験から分けた (同じ種なので配列は同じ)。
- 実験の直し: PMCMRplus は列名のない行列を "number of levels differs" で拒む (oracle/_degenerate134c-htest2.R に既出) ので、3 関数は
  値・群・ブロックの形で呼ぶ。pageTest は行列のまま。
- 種ごとの新しい種類: 6 / 0 / 0 (最後の種 0)。**直したもの: なし** (試験の写し方の誤り: pageTest の estimate を取っていなかった)。
- KNOWN: D0885 (frdManyOneNemenyiTest の single-step p は R が乱数の積分。**統計量が 1e-6 で一致し p が 1e-3 (pmvnorm の abseps)
  以内のときだけ**既知とする条件にした。2500 ブロックではなく 8 ブロックで 2.9e-4 の差を見た)、NEW-htestA-7 (pageTest の欠測: PMCMRplus
  は NA をそのブロックの最大値として順位を付ける (1 ブロック 1.6, 2.1, NA, 3.1, 3.6 で L = 52 = 順位 1, 2, 5, 3, 4)。rStats.js はエラー)、
  NEW-htestA-8 (1 ブロック: PMCMRplus が "dim(X) must have a positive length" で止まる。rStats.js は NaN)。
- 差異 DB の案: NEW-htestA-7 (R's value has no meaning、新) (英) "`pageTest` with a missing value is an error; PMCMRplus ranks NA as
  the largest value of its block." / (日) 「`pageTest` は欠測があるとエラー。PMCMRplus は NA をそのブロックの最大の値として順位を付ける。」
  NEW-htestA-8 (r-fails、新) (英) "The Friedman-type comparisons (`frdAllPairsConoverTest`, `frdAllPairsNemenyiTest`,
  `frdManyOneNemenyiTest`) of one block: PMCMRplus stops ("dim(X) must have a positive length"); rStats.js returns NaN." / (日)
  「1 ブロックの Friedman 型の多重比較: PMCMRplus は止まる。rStats.js は NaN。」

## 7. 群 A-6 netmeta の pairwise (`fuzz1351-tests-htestApw`)

- pairwise 70 件 (種 3 つ 1351091〜93。要因 sm・incr、データの形 (2 値・連続)、端の数 (事象 0・全部・両群 0)、軸 one study・2〜5 研究・
  等しい群)。試験 1 秒。新しい種類 6 / 2 / 0 (最後の種 0)。
- **直したもの** (src/meta/netmeta.ts、回帰の試験 `test/check1351Fixes-p3n.test.ts`):
  1. **2 値データの sm の既定が odds ratio だった**。netmeta の既定は risk ratio (ケース 47: R の TE 1.881 は log RR、rStats.js は
     log OR 2.762)。**深刻度: 普通の使い方で値が違った** (sm を省いたとき)。
  2. 研究の並びを netmeta どおりラベルの並べ替え順に ("s1", "s10", "s2")。rStats.js は出てきた順だった。**深刻度: 特定の条件だけ**
     (研究が 10 以上、またはラベルが並べ替え順でないとき、行の並びが違う)。
  3. 有限でない推定値と 0・無限の標準誤差を NaN に (netmeta の NA。incr 0 で事象 0 の群の OR: rStats.js は −Inf と Inf、RD で両群とも
     事象 0: 標準誤差 0)。**深刻度: 極端な入力**。
  4. incr < 0 をエラーに (netmeta の "Argument 'incr' must be larger equal 0.")。**深刻度: 極端な入力**。
  TSDoc: `pairwise` の本文 (既定の sm、並び、NaN、incr ≥ 0)。
- 要因の表: treat・studlab・n の区分を given だけに (必須のデータ)、event・mean・sd と sm・incr のありえない組を forbidden に。
- CHANGELOG の案 (Fixed、結果が変わる修正): "pairwise (netmeta) takes the risk ratio by default for binary data, as netmeta; 1.35.0
  took the odds ratio. Its contrasts are in the order of the sorted study labels, an infinite estimate or a standard error of 0 is NaN, and
  a negative incr is an error, as netmeta."
- 差異 DB: 案なし (R に合わせた)。

## 8. 群 A-7 多重比較 (`fuzz1351-tests-htestAmc`、試験は 4 本: 本体・-exact・-glht・-swt)

- 関数とケース数 (種 4 つ 1351041〜44、largeN 各 1): dscfAllPairsTest 38、dunnettTest 60、gamesHowellTest 42、kwAllPairsConoverTest 135、
  kwAllPairsDunnTest 120、kwAllPairsNemenyiTest 53、kwManyOneConoverTest 167、kwManyOneDunnTest 165、manyOneUTest 165、scheffeTest 41、
  shirleyWilliamsTest 162、tamhaneT2Test 48、tukeyTest 41、williamsTest 48、dunnTest 120、glhtDunnett 60、scheffePostHoc 58、pAdjust 130。
  R は 4 種で約 50 分 (Shirley-Williams の既定の 10000 回の並べ替えがほぼ全部)。
- 試験の所要時間: 本体 3 秒、-exact (dunnettTest・kwManyOneConoverTest) 48 秒、-glht 53 秒、-swt 5 秒 (別の R を流しながらの値)。
  多変量 t・正規の正確な確率の計算が重い。呼び出し・既知の違いは `test/fuzz1351-tests-htestAmc.shared.ts` (checkFuzzPart・checkFuzzParts、
  onceEach で 1 ケース 1 回の計算)。
- 実験の直し: PMCMRplus は文字の群を "all group levels must be finite" で拒むので factor に。dunn.test は文字の群だと値を文字として
  順位付けする (D0453) ので factor に、欠測があると表を message() で書くので suppressMessages。
- 種ごとの新しい種類 (KNOWN なし): Shirley-Williams 以外 38 / 6 / 8、Shirley-Williams 3 / 1 / 1 → 片づけの後 0。3 つ目の種で出たので
  4 つ目 1351044 を足した: KNOWN 外の新しい種類 0 (KNOWN に当たる新しい鍵は 2)。
- **直したもの: なし**。
- KNOWN: D0266・D0275 (1e±300)、D0979 (群がすべて定数)、D0127・D0885 (Dunnett 型と single-step の p は R が乱数の積分。**統計量が 1e-6、
  p が 1e-3 以内のときだけ既知**)、NEW-htestA-11 (mvtnorm が NaN の限界で止まる "'upper' not specified or contains NA")、
  NEW-htestA-10 (williamsTest・tukeyTest は欠測を落とさず NA)、NEW-htestA-16 (tukeyTest の 1 値の群で R は全部 NA)、NEW-htestA-13
  (Welch の自由度 2 未満で R の ptukey が NaN)、NEW-htestA-14 (dunn.test の段階的な調整で等しい p の順位: rStats.js は同じ順位 (設計、
  コードのコメントに既出)、ulp 違いのほぼ同点はどちら向きにもなる)、NEW-htestA-15 (dunn.test が全部同じ値で止まる)、
  NEW-htestA-12・-9 (下)。
- **R の誤りの候補 (所有者の判断)**: NEW-htestA-12: shirleyWilliamsTest の並べ替え法で、R の最初の用量の p は min(1, 2 P(Z ≥ z)) で、
  統計量が負ならどの対立仮説でも 1 (78 件で確認、尺度によらない `check1351-p3n-swt1.{R,txt}`)。rStats.js は文書どおり両側 2Φ(−|z|)。
- **未解明**: NEW-htestA-9: tamhaneT2Test(welch = FALSE) の警告 "Sample sizes or standard errors are not balanced..." の条件
  (`check1351-p3n-t2warn1.{R,txt}`: 大きさが等しければ標準偏差が違っても出ない、6・6・m では m ≤ 4 か ≥ 9 で出る、標準誤差が等しいと出ない)。
  実験 1 回で一部だけ分かった。rStats.js にはこの警告がない。依頼文の項目 9。
- 差異 DB の案:
  - D0266 の一覧に dunnettTest・tamhaneT2Test・scheffeTest・williamsTest・DescTools の ScheffeTest・multcomp の glht を足す。
  - NEW-htestA-10 (r-fails、新) (英) "PMCMRplus' `williamsTest` and `tukeyTest` do not drop a missing value (NA statistics);
    rStats.js drops it, as the other tests." / (日) 「PMCMRplus の `williamsTest`・`tukeyTest` は欠測を落とさない (統計量が NA)。
    rStats.js はほかの検定と同じく落とす。」
  - NEW-htestA-16 (r-fails、新) (英) "`tukeyTest` with a group of one value: PMCMRplus gives NA everywhere; rStats.js pools the variance
    of the other groups." / (日) 「1 値の群のある `tukeyTest`: PMCMRplus は全部 NA。rStats.js はほかの群の分散を併合する。」
  - NEW-htestA-13 (r-fails、新) (英) "`gamesHowellTest` with Welch degrees of freedom below 2: PMCMRplus' p-values are NaN ("NaNs
    produced"); rStats.js computes them." / (日) 「Welch の自由度が 2 未満の `gamesHowellTest`: PMCMRplus の p は NaN。rStats.js は計算する。」
  - NEW-htestA-11 → D0127 に追記 (英) "Where a statistic is NaN (a group of one value, constant data), mvtnorm stops ("'upper' not
    specified or contains NA"); rStats.js returns NaN." / (日) 「統計量が NaN (1 値の群、定数) のとき mvtnorm は止まる。rStats.js は NaN。」
  - NEW-htestA-14 → D0453 に追記 (英) "Its step-down and step-up adjustments give equal p-values one rank (the first of their run);
    dunn.test ranks them in the order of the comparisons, so equal p-values get different adjusted values (0.7327 and 1 with hochberg)."
    / (日) 「段階的な調整では等しい p に同じ順位 (並びの最初) を与える。dunn.test は比較の順に順位を付けるので、等しい p の調整済みの値が違う。」
  - NEW-htestA-15 (r-fails、新) (英) "`dunnTest` of values all equal: dunn.test stops ("missing value where TRUE/FALSE needed")."
    / (日) 「全部同じ値の `dunnTest`: dunn.test は止まる。」
  - NEW-htestA-12 (r-bug の候補、新、所有者の判断) (英) "`shirleyWilliamsTest` with `method: "boot"`: PMCMRplus' p-value of the first dose is
    min(1, 2 P(Z ≥ z)), 1 for every negative statistic whatever the alternative; rStats.js gives the two-sided 2Φ(−|z|)." / (日) 「並べ替え法の
    `shirleyWilliamsTest`: PMCMRplus の最初の用量の p は min(1, 2 P(Z ≥ z)) で、統計量が負なら対立仮説によらず 1。rStats.js は両側の 2Φ(−|z|)。」
  - NEW-htestA-9 は警告だけ (未解明)。

## 網羅の数 (tests 分野、`node scripts/fuzz-coverage.mjs --no-write --from-experiments`)
- 未照合の関数 150 → 102 (群 A の 61 関数のうち 48 が照合済みに)、キー 640 → 570、値 523 → 372、2 個の組 165269 → 145080、
  3 個の組 50188 → 48853 (分母も要因の表の直しで変わる)。群 A の 48 関数は 2 個・3 個の組とも 0 (除外は理由つき)。
- problems: なし (qcc の groups は直した。途中では regression の glmnet・cvGlmnet の groups が出ていた: p3m の作業)。

## 照合できなかったもの (パッケージが scripts/r-experiment-check.mjs の許可にない)
- polychor・polyserial (polycor)、brunnerMunzelTest (lawstat)、lblTest (coin)、leveneTest (car)、zTest (BSDA)、oddsRatio (epitools)、
  free1way・free1wayConfint・free1waySummary・rfree1way (free1way)。許可に足せば同じ形で実験を書ける (私は書けない)。
- omega (psych、内部で GPArotation) は未着手 (最適化の経路に強く依存し、乱数の入力では仕分けに時間がかかる見込み)。

## TSDoc を変えた所 (日本語 API の訳が古くなる)
- `qcc` の `QccOptions.sizes`・`QccOptions.newsizes`・`QccResult.center`、`CusumOptions.sizes`・`EwmaOptions.sizes`
- `grubbsTest` の本文、`GrubbsTestOptions.opposite`
- `pairwise` (netmeta) の本文

## 既存の試験の期待値を変えた所
- なし。既存の試験の変更は `test/fuzz1351-descriptive-qcc.test.ts` の KNOWN だけ (NEW-qcc-3・-27 を外し、1 節の 5 種類を足した。
  NEW-qcc-9・-11 の条件を広げた)。根拠は `experiments/check1351-p3n-qcc-sizes1.txt`・`check1351-p3n-qcc-np1.txt` と 1 節。
- 直した関数を使う既存の試験を流した: qcc.test・qccbt118Edge・check1351Fixes-p3a・degenerate134-descriptive・compare134・
  edge116117Third・helpers134・guide06・resultWarnings134b・quality128・mcreg (qcc)、grubbsTest・resultWarnings134b (grubbs)、
  netmeta・degenerate134b-netmeta・pairwiseRr134 (pairwise)、fuzz135-htest: すべて通る。fuzzCoverage は todo.json が古いので落ちる
  (`--write-todo` は私は流していない)。fixture で流す fuzz1351-descriptive-qcc は 1 節の注意のとおり (fixture の作り直し待ち)。
- `npx tsc --noEmit` は p3m の分野以外でエラーなし。

## exempt.json に足したもの
- values: grubbsTest type 11・20 (rStats.js は型 10 だけ)。
- combos: ありえない組 (2 つの選択肢を与えると optionsCombined): icc 4、jonckheereTest 2、kwManyOneConoverTest・kwManyOneDunnTest・
  manyOneUTest・dunnTest・scheffePostHoc・pAdjust 各 2、shirleyWilliamsTest 7。
- fn-map.json: `glht.Dunnett` → glhtDunnett。

## 変更したファイル
- src: `src/descriptive/qcc.ts`、`src/htest/grubbs.ts`、`src/meta/netmeta.ts`
- 試験 (新): `test/check1351Fixes-p3n.test.ts`、`test/fuzz1351-tests-htestA{norm,agree,prop,misc,frd,pw,mc}.test.ts`、
  `test/fuzz1351-tests-htestAmc-{exact,glht,swt}.test.ts`、`test/fuzz1351-tests-htestAmc.shared.ts`
- 試験 (変更): `test/fuzz1351-descriptive-qcc.test.ts` (KNOWN)
- 実験: `experiments/fuzz1351-tests-htestA{norm,agree,prop,misc,frd,pw,mc}.{R,json}`、`oracle/_fuzz1351-tests-htestA{norm,agree,prop,misc,frd,pw,mc}.R`、
  `experiments/check1351-p3n-{qcc-sizes1,qcc-np1,grubbs1,scale1,kendall1,t2warn1,swt1}.{R,txt}`、`experiments/check1351-p3n-log.md`、
  `experiments/check1351-p3-chatgpt-request.md` (項目 9・10 を追記)
- qcc (統合者の依頼): `briefs/check-1.35.1/factors/descriptive.json` (qcc の群)、`briefs/check-1.35.1/arrays/fuzz1351-descriptive-qcc.json`
  (種 1351019 を追加)、`experiments/fuzz1351-descriptive-qcc.{R,json}`、`oracle/_fuzz1351-descriptive-qcc.R`、
  `experiments/check1351-p3n-qcc-runs{1,2}.{R,txt}`
- 表: `briefs/check-1.35.1/arrays/fuzz1351-tests-htestA{norm,agree,prop,misc,frd,pw,mc}.json` (新)、`briefs/check-1.35.1/factors/tests.json`
  (群 A の行)、`briefs/check-1.35.1/exempt.json` (values 2、combos 25)、`briefs/check-1.35.1/fn-map.json` (1 行)
- 報告: この `briefs/check-1.35.1/p3n-done.ja.md`
- 触っていない: test/helpers/fuzz.ts・scripts/・experiments/fuzz1351-lib.R (追加なし。1 要因ずつの掃引 fz_single は各実験のファイルの中)。

## oracle/fuzz1351.R に足すべき実験とパッケージ
- `fuzz1351-tests-htestAnorm` (nortest、outliers)、`-htestAagree` (irr、psych、DescTools)、`-htestAprop` (DescTools、Exact、clinfun)、
  `-htestAmisc` (stats だけ)、`-htestAfrd` (PMCMRplus)、`-htestApw` (netmeta)、`-htestAmc` (PMCMRplus、dunn.test、multcomp、DescTools)。
  htestAmc は R で約 30 分 (Shirley-Williams の並べ替え)。largeN は各実験の末尾 (tests-large.json.gz へ)。

## 残り
- 照合できなかった 12 関数 (上)。
- 差異 DB・CHANGELOG・日本語 API の訳は書いていない (案は各節)。
- fixture の作り直し (統合で): qcc の配列が変わり、tests の新しい 7 実験も fixture にないので、fixture で流す試験 (FUZZ_FROM_EXPERIMENTS なし)
  は作り直しまで落ちる。`fuzz-coverage.mjs --write-todo` も未実行 (fuzzCoverage の試験は todo.json が古くて落ちる)。
- 未解明 (依頼文の項目 9・10): T2' の警告の条件、koopman の x1 = n1。NEW-qcc-29 (実験の状態) は依頼文には入れていない。
- 所有者の判断: NEW-htestA-12 (Shirley-Williams の最初の用量の p: R の誤りとして差異 DB にするか)。
