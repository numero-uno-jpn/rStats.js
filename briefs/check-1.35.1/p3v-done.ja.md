# 1.35.1 P3v の報告: tests 分野の群 B の残り (効果量・TOST・TOSTER の t 検定・標本の大きさ・影響診断) (2026-12-05)

土台 e392d661 (確認済み)、途中で HEAD は dd78b2a8 (設計書だけ) に進んだ。コミットしていない。docker は `p3v-*` だけ。R はすべて
標準入力 (x86_64 の R)。照合はすべて `FUZZ_FROM_EXPERIMENTS=1`。記録は `experiments/check1351-p3v-log.md` (英語)。p3u の
変更 (src/survival・src/meta・Croc/Csurv など) には触れていない。

## 0. 許可するパッケージ (`scripts/r-experiment-check.mjs`)

- effectsize と equivalence (指示どおり) と survRM2 (後からの依頼、rmst2 用) を既存の追加と同じ形で足した: ALLOWED_PACKAGES に理由と
  日付のコメントつき、REFERENCE_FUNCTIONS に getNamespaceExports の関数 (effectsize 1.0.3 の 180 個、equivalence 0.8.2 の 9 個、
  survRM2 1.0.4 の rmst2・rmst2.sample.data)。名前のぶつかり: 既存の実験の `phi` (check1351-p2i-expsmooth-probe1.R の文字列) だけ
  がぶつかったので phi は外した (コメントに理由)。effectsize の内部 `.es_aov_*` も外した。全 `experiments/*.R` が検査を通り、
  `test/rExperimentCheck.test.ts` も通る。**群 C の担当へ: survRM2 は足してある。**

## 1. effectsize と equivalence (`fuzz1351-tests-Bes`、新)

- ケース数 (5 種 1352101〜05 + 1 要因ずつ + largeN 各 1): cohens_d 161、hedges_g 166、tost 142、eta_squared 183、omega_squared 170、
  epsilon_squared 175。R は 3 種で約 2 分だったが、5 種では 7747 秒 (種 04・05 の eta/epsilon_squared のどれかのケースで effectsize が
  エミュレーションの下で非常に遅い。oracle に載せるときはケースごとの時間の上限が要る)。試験 1.6 秒。
- モデルは 6 通り (anova(lm) の 2 要因、1 要因、lm の当てはめそのもの、car の Anova 2・3 (sum 対比)、aov の Error(id/W))。
- 種ごとの新しい種類 (newBySetAll): 1352101: 26、02: 4、03: 8、04: 6、05: 7。KNOWN 外 (newBySet) は 04・05 で既知の原因の一般化だけ
  (D0126 の巨大な t、NEW-Bes-1 の hedges_g、NEW-Bes-2 の cohens_d の adjust、D0126 の ANOVA の端)。**種 06 は R が 36 分で終わらず
  止めた** (配列は 5 種に戻した)。設計書の「最後の種で新しい種類 0」は Bes では未達 (05 の新しい種類はどれも既知の原因)。
- **直したもの** (回帰の試験 `test/check1351Fixes-p3v.test.ts`、R の値 `experiments/check1351-p3v-fixes1.{R,json}`):
  1. **cohensD・hedgesG の定数の標本で区間つき**: uniroot の内部の誤り "lower < upper is not fulfilled" を投げていた → effectsize と同じ
     く d は ±Inf (mu と等しければ NaN)、区間の端は NaN、片側区間の開いた側は ±Inf。**深刻度: 極端な入力 (内部の文言が漏れていた)**。
  2. **etaSquared の 1 項の表で generalized**: 列名が "Eta2" → effectsize と同じ "Eta2_generalized" (値は eta squared)。
     **深刻度: 特定の条件だけ (列名)**。
  3. **etaSquared・omegaSquared・epsilonSquared に lm の当てはめを渡したときの警告**: summary.lm と anova の警告 ("essentially perfect
     fit: summary may be unreliable"、"ANOVA F-tests on ...") を返していた → effectsize と同じく summary.aov の警告 ("essentially
     perfect fit for ‘1’ ...") だけ (平均 1e8 のデータで anova は警告し effectsize は警告しない: fixes1 の omega_fit_offset・
     anova_offset、閾値の探査 `experiments/check1351-p3v-anovaperfect1.{R,json}`)。**深刻度: 警告・文言**。
- R の誤り・不正確と差異 DB の案 (KNOWN の述語は試験の中で原因を確かめる):
  - D0275 (cohens_d・hedges_g、平方の桁あふれ・下位あふれ)、D0343・D0275 (ANOVA)、D0266 (tost、"data are essentially constant")、
    D0126 (optim の区間: pt/pf を端で評価して rStats.js の方が根に近いか、|t| > 37.62)、D0119 (応答の変動が大きさの 1e-12 未満)、
    D0975 (完全な当てはめ)、D0458 (car の sqrt(eps))、D0496 (tost の水準と幅)。
  - D0403 に追記 (英) "cohensD and hedgesG with fewer than 2 observations in a group (or complete pairs) are errors (effectsize:
    NA)." / (日) 「群 (または完全な対) の観測が 2 未満の cohensD・hedgesG は誤り (effectsize は NA)。」
  - D0465 に追記 (英) "effectsize lets ci = 0 through, although its own message says (0, 1): a zero-width interval for cohens_d,
    optim's error for the ANOVA effect sizes; rStats.js refuses it." / (日) 「effectsize は自分の文言に反して ci = 0 を通す (cohens_d は
    幅 0 の区間、ANOVA は optim の誤り)。rStats.js は誤り。」
  - D0496 に追記 (英) "an alpha of 0 is an error too" / (日) 「alpha 0 も誤り」。
  - D0266 に tost を追加する案 (equivalence の tost は t.test を通るので同じ)。
  - NEW-Bes-1 (r-inaccurate) (英) "Cohen's d and Hedges' g of data with a large common offset (1e8 plus values of 1e-5): effectsize's
    is up to 1.5e-5 relative off; rStats.js's is the exact value (checked against BigInt sums)." / (日) 「大きな共通の位置 (1e8 に 1e-5
    程度の値) のデータの d と g: effectsize は相対 1.5e-5 まで違う。rStats.js は厳密値 (BigInt の和で確認)。」
  - NEW-Bes-2 (r-inaccurate) (英) "Hedges' g with 1 degree of freedom (J = 0) or undefined df: the open side of effectsize's one-sided
    interval is J times an infinity, NaN; rStats.js keeps it ±Inf." / (日) 「自由度 1 (J = 0) か自由度が定まらない g: effectsize の
    片側区間の開いた側は NaN。rStats.js は ±Inf。」
  - NEW-Bes-3 (deliberate) (英) "A term whose stratum has a residual sum of squares of 0 (F infinite): the ANOVA effect sizes' limits
    are those as F grows (1); effectsize gives NA with \"Some CIs could not be estimated due to non-finite F, df, or df_error
    values.\"" / (日) 「層の残差平方和が 0 の項 (F が無限大): 区間の端は F → ∞ の極限 (1)。effectsize は NA と警告。」
- effectsize の message() (「For one-way between subjects designs, partial eta squared is equivalent ...」、「For paired samples,
  'repeated_measures_d()' ...」) は記録するが照合しない (rStats.js は warnings だけを返す。試験のコメントに理由)。
- 要因の表: ci の <0・0・>=1、alternative の文字列を error。tost の epsilon・confLevel・alpha の水準を作り直し (<=0.5 の confLevel、
  alpha の 0・負・>=0.5 を error)。軸から largeN を外し (別に 1 件)、ANOVA は single も外した。exempt なし。
- 網羅: 6 関数の組の残り 0 (始め: 全部未照合)。

## 2. TOSTER の t_TOST と tsum_TOST (`fuzz1351-tests-Btt`、新)

- ケース数 (5 種 1352201〜05 + largeN 1): t_TOST 775、tsum_TOST 850。R 約 3.5 分。試験 4.3 秒。
- 種ごとの新しい種類 (newBySetAll): 01: 11、02: 6、03: 3、04: 2、05: 3。KNOWN 外 (newBySet) は 04 で 1 (goulet と mu の既知の原因を
  t_TOST の対にも一般化)、**05 で 0**。
- 試験は D0498 の決まりどおり rStats.js の結果を TOSTER の流儀に直して比べる (mu や alpha を変えた呼び出しで: 境界の検定と生の区間は
  差そのもの、2 標本の SMD は差 + mu、対の SMD は差、1 標本の t/z の区間は 1 - alpha)。tsum_TOST は t_TOST と違い、SMD はどの
  設計でも差そのもの、nct と goulet の端は差 − mu の t から。MET の注記は TOSTER 自身の境界の検定から作り直す (wilcoxTOST と同じ)。
- **直したもの**: **tsumTOST の method** が t.test の名前 ("One Sample t-test"、先頭に空白の " Two Sample t-test") → TOSTER の
  tsum_TOST の名前 ("One-sample t-test"、"Two Sample t-test")。**深刻度: 文言**。回帰の試験あり。
- 差異 DB の案:
  - D0498 に追記 (英) "t_TOST's paired standardised difference is that of the difference itself, but its goulet standard error and
    limits come from the t of the difference minus mu." / (日) 「t_TOST の対の SMD は差そのものだが goulet の標準誤差と端は差 − mu の t
    から。」
  - D0499 に追記 (英) "tsum_TOST's standardised difference is that of the difference itself in every design (mu not subtracted), its
    nct and goulet limits from the t of the difference minus mu; its method names are \"One-sample t-test\" and \"Two Sample
    t-test\", as rStats.js's from 1.35.1." / (日) 「tsum_TOST の SMD はどの設計でも差そのもの、nct・goulet の端は差 − mu の t から。
    method は "One-sample t-test" と "Two Sample t-test" (1.35.1 から rStats.js も同じ)。」
  - D0132 (TOSTER の非心 t の端、非心度 37.62 超で R の pt が近似) に goulet (qt) も含める。
  - NEW-Btt-1 (both inexact) (英) "t_TOST on values of 1e8 with spreads of 1e-6: the rounding of the means moves t in its sixth digit,
    R's and rStats.js's differently (exact -0.48245, both -0.49908)." / (日) 「1e8 に 1e-6 の広がりの値: 平均の丸めで t の 6 桁目が
    動き、R と rStats.js は別々に外れる。」(未解明ではないが、どちらも厳密でない。rStats.js の平均を補償和にすれば直せる候補)
  - NEW-Btt-2 (deliberate) (英) "Constant data (or constant differences of pairs) are an error in tTOST (as tTest); TOSTER gives
    infinite or NaN statistics." / (日) 「定数のデータは tTOST で誤り (tTest と同じ)。TOSTER は無限大か NaN。」
  - NEW-Btt-6 (deliberate) (英) "tsumTOST: n2 or sd2 without m2, or paired without m2, is an error; TOSTER ignores them and tests one
    sample." / (日) 「m2 なしの n2・sd2・paired は誤り。TOSTER は無視して 1 標本。」
  - NEW-Btt-7 (r-inaccurate) (英) "tsum_TOST with paired statistics and n1 != n2: its t test uses the smaller n (with its message) but
    its standardised difference n1; rStats.js uses the smaller n throughout." / (日) 「対で n1 ≠ n2: TOSTER の t 検定は小さい方の n、
    SMD は n1。rStats.js はどちらも小さい方。」
- 要因の表: alpha の水準を作り直し (0・負・>=0.5 を error)、文字列の水準を error、tsum の m1・sd1・n1 の default を error (必須)、
  sd・n の不正な値を error。tTOST と tsumTOST の軸から optionsCombined を外した (境界が必須なのでどのケースも 2 つ以上のオプション)。
  tsumTOST の軸は空 (データがない)。exempt なし。網羅: 組の残り 0、3 個の組の残り 0。

## 3. epiR の 6 関数と clinfun の ph2simon (`fuzz1351-tests-Bss`、新)

- ケース数 (5 種 1352301〜05 + 1 要因ずつ): epi.ssequb 150、ssequc 155、ssninfb 144、ssninfc 143、sssupb 150、sssupc 153、
  ph2simon 62。R 約 45 秒。試験 1.2 秒。
- 種ごとの新しい種類 (newBySetAll): 01: 26、02: 2、03: 2、04: 2、**05: 0**。
- epiR の引数は既定値がない (default の水準では rStats.js の既定値を渡し、オプションには記録しない)。n と power はちょうど一方が NA で
  なければ R の誤り ("object 'n.total' not found" など) なので要因の表の forbidden に (理由つき)。
- **直したもの** (回帰の試験あり、R の値は `experiments/fuzz1351-tests-Bss.json`):
  1. **n を与えたときの群の大きさ**: 両群を切り上げて合計が n + 1 になっていた (n = 500、r = 2 で 334 と 167) → epiR と同じく対照群を
     切り上げ、処置群は残り (333 と 167)。**深刻度: 普通の使い方で値が違った** (r ≠ 1 で n を与えたとき。合計が 1 違い、検出力も)。
  2. **n を与えたときの検出力**: epiR は処置群を r × (切り上げた対照群) として計算する (epi.sssupc(20, 21, 10, 5, n = 20, r = 2) の
     0.365291 は処置群 14 のときだけ。報告する大きさは 13。分数の大きさ 0.3538 と報告の 13 の 0.3593 は外れ) → 同じに。連続の非劣性と
     優越性はこれで一致。**深刻度: 普通の使い方で値が違った** (r ≠ 1)。
  3. 合計が小さすぎて処置群が 0 以下になる n は誤り ("'n' is too small for the allocation ratio 'r'"、epiR は負の大きさ)。
- KNOWN: D0658 (同等性の検出力)、D0659 (割合の同等性で r ≠ 1)、D0660 (平均の同等性の検出力で epiR が止まる)、D0661 (割合の検出力で
  r ≠ 1、**epi.ssninfb にも拡げる案**)、新:
  - NEW-Bss-1 (deliberate) (英) "A power outside (0, 1), an r of 0 or less and an alpha outside (0, 1) are errors in the epiSs*
    functions; epiR computes with them (sizes for power 0, negative sizes, NaN)." / (日) 「(0, 1) 外の power・0 以下の r・(0, 1) 外の
    alpha は誤り。epiR はそのまま計算する。」
  - NEW-Bss-2 (deliberate) (英) "A total n too small for a treatment group of at least one is an error; epiR returns negative group
    sizes and NaN or negative powers." / (日) 「処置群が 1 未満になる n は誤り。epiR は負の大きさ。」
  - NEW-Bss-3 (deliberate、sampleSize.ts のコメントどおり) (英) "Solving for n without nfractional, rStats.js rounds each group up to an
    integer; epiR's sizes are inconsistent (halves such as 454.5, or the control group rounded after r) (epi.ssequc, epi.ssninfb)."
    / (日) 「n を解くとき rStats.js は各群を整数に切り上げる。epiR は 454.5 のような半端や r の後で丸めた対照群。」
- **未解明** (実験 1 回、`experiments/check1351-p3v-epiequc1.{R,json}`): epi.ssequc の同等性 (equality) の大きさの丸め。分数の大きさは
  正規の式どおり (rStats.js と同じ) だが、丸めは 768.29 → 770、他は切り上げ、r = 0.5 では処置群が r × 切り上げた対照群 (1177.5)。
  KNOWN は「equality・n を解く・大きさだけが違う」で当てている。ChatGPT に聞くならこの 1 件。
- exempt (理由つき): epi.ssequb・ssequc・ssninfb・ssninfc の sidedTest と epi.ssninfb・ssninfc・sssupb・sssupc の type (R に引数が
  ない: "unused argument") を options 10・values 20、それらと他の要因の組を combos 46 (各 1 件ずつ理由つき)。
- ph2simon: 違いなし (nmax が小さすぎる・1 未満は R の誤りと一致)。
- 要因の表: n・power・r・alpha の不正な水準を error、epi の軸は空 (n か power が必須で optionsCombined no はありえない)、ph2simon の
  軸は空。網羅: 7 関数の組の残り 0。

## 4. power.free1way.test (`fuzz1351-tests-Bpf`、新)

- R の検出力は nsim 個の模擬データから。その乱数の流れはセッション 52 で見つからなかった (D0947) ので、**R の誤りと模擬によらない欄
  (sig.level、与えた shift、n) だけを照合し、power と解いた shift は照合しない** (試験の options.skip に理由)。nsim は 10、n は 20 に
  固定 (n を解く行を入れた最初の版は R が 19 分で 1.2 GB を超えて落ちた: 小さな shift で n を探し続ける)。
- ケース数: 200 (3 種 1352601〜03 + 1 要因ずつ)。R 89 秒。試験 0.5 秒。種ごとの新しい種類: 01: 3、02: 0、03: 0。
- **直したもの** (回帰の試験あり):
  1. **mu の長さ**: shift の数と合わない長さを黙って使い回していた → R と同じく誤り。**深刻度: 特定の条件だけ**。
  2. **n・delta・power をすべて与えたとき**: 与えた power を無視して検出力を返していた → R と同じく誤り。**深刻度: 特定の条件だけ**。
- KNOWN: D0947 (R が shift の区間を広げられない)、新:
  - NEW-Bpf-1 (deliberate) (英) "A strata_ratio of 0 (an empty block) is an error in powerFree1wayTest; R computes the power without
    that block." / (日) 「strata_ratio 0 (空のブロック) は誤り。R はそのブロックなしで計算。」
  - NEW-Bpf-2 (deliberate) (英) "R's result often has no delta (always with more than two groups); powerFree1wayTest returns the shifts
    given." / (日) 「R の結果は delta を持たないことが多い (3 群以上は必ず)。rStats.js は与えた shift を返す。」
  - NEW-Bpf-3 (要検討) (英) "Solving for the shift where the power asked for is below the significance level (one-sided): only a
    negative shift reaches it; powerFree1wayTest fails with uniroot's \"f() values at end points not of opposite sign\", R returns a
    shift." / (日) 「片側で水準より小さい検出力の shift を解く: 負の shift だけが届く。rStats.js は uniroot の文言で止まる。R は値。」
    (文言を直すか負の側も探すかは未決)
- exempt: power・shift の照合を外したことは exempt.json ではなく試験の skip (欄の単位) で行った。網羅: 組の残り 0。

## 5. 影響診断 (`fuzz1351-tests-Binf`、新)

- lmInfluence・lmDfbeta・lmInfluenceMeasures・glmInfluence・glmDfbeta・glmDfbetas・glmInfluenceMeasures。オプションがないので入力の
  軸 (lm は応答、glm は共変量 x1) の組と、設計 (数値 2 つ / 3 水準の因子)・族 (binomial・poisson・gaussian・Gamma) の網羅。
- ケース数 (5 種 1352701〜05 + 1 要因ずつ + largeN): 54・53・55・73・74・74・74。R 16 秒。試験 0.9 秒。
- 種ごとの新しい種類 (newBySetAll): 01: 18、02: 11、03: 8、04: 10、05: 4。KNOWN 外 (newBySet) は 03 で 1 (D0104 の分離の警告)、
  **04・05 で 0**。
- **直したもの**: **glmInfluence の sigma と wtRes** が gaussian (恒等リンク) の当てはめで応答の縮尺 2^-k のままだった (応答が 10
  程度で R の 1/8: sigma 0.1702 と R の 1.3613) → 単位を戻した。**深刻度: 普通の使い方で値が違った** (gaussian の glm で応答の大きさが
  [1, 2) の外)。回帰の試験 (gaussian の glm は lm と同じ)。
- KNOWN: D0275 (平方の桁あふれ)、D0975・D0892 (完全な当てはめ・残差自由度 1)、D0893・D0892 (てこ比 1 の行の sigma(i))、D0517 (分離・
  非収束)、D0104 (rStats.js の分離の警告)、新:
  - NEW-Binf-1 (both inexact) (英) "glm on a covariate of 1e8 plus values of a few units (its spread below 1e-6 of its size): the
    design is at the limit of the doubles and R's QR and rStats.js's least squares round differently." / (日) 「1e8 に数単位の値の
    共変量: 設計が double の限界で、R と rStats.js の丸めが違う。」
  - NEW-Binf-2 (r-fails) (英) "glm with a constant covariate (aliased with the intercept): R's lm.influence and dfbeta fail (\"NA/NaN/Inf
    in foreign function call\"); rStats.js leaves the aliased column out." / (日) 「定数の共変量の glm: R の lm.influence・dfbeta は
    止まる。rStats.js は別名の列を除く。」
- 要因の表: 7 関数の軸から largeN (別に 1 件) と single を外した。exempt なし。網羅: 7 関数の組の残り 0。

## 6. モデル選択 (`fuzz1351-tests-Bsel`、新) — 記録しただけ、試験は it.skip

- extractAIC・drop1・add1・step・stepAIC (MASS) の lm と glm (binomial・poisson)。ケース数 (3 種 1352801〜03 + 1 要因ずつ): 109・
  124・125・129・133。R 41 秒。試験は it.skip (仕分けが終わっていない、試験のコメントに理由)。
- 仕分け前の種類は 89。分かっている手がかり (どれも未修正):
  1. **glm で scale > 0**: R の add1・drop1・step は scale を glm の分散として使う (統計量は Δdeviance / scale、AIC の変化も
     Δdeviance / scale: binomial で scale 2 のとき R の LRT 0.4393 は rStats.js の 0.8787 の半分、AIC も同じだけ違う)。rStats.js は
     TSDoc どおり glm では scale を無視する。**R に合わせるなら普通の使い方で値が違う修正**。
  2. scale < 0: rStats.js は誤り、R は値 (Cp の負の分散)。
  3. steps が (0, 1): R は 1 歩も動かない、rStats.js は 1 歩動く。
  4. lm で test = "LRT": R の drop1.lm・add1.lm は誤り ("'arg' should be one of “none”, “Chisq”, “F”")、rStats.js は値。
  5. 開始の glm の当てはめの警告 (glm.fit の分離の警告) が R の表にはあり rStats.js の表にない、またはその逆。
  6. 完全な当てはめの lm の extractAIC (R の残差のかけら、rStats.js は -Inf: D0975)、平方の桁あふれ (D0275)、分離 (D0517)。

## 網羅の数 (`node scripts/fuzz-coverage.mjs --no-write --from-experiments`、tests 分野)

- 開始時 → 今: 未照合の関数 66 → 23、キー 401 → 216、値 241 → 146、2 個の組 102658 → 64746、3 個の組 31945 → 23814、軸の抜け
  1915 → 1554 (p3u の分の変化を含む)。私の分は関数 41 (effectsize 5・tost・tTOST・tsumTOST・epiSs* 6・ph2simon・
  powerFree1wayTest・影響診断 7・選択 5 (Bsel は試験が skip でも実験は数えられる点に注意)・(元から照合済みの 4 を除く))。
- 残る組: add1 の 12 (scope が必須なので optionsCombined no はありえない: 次の担当が exempt か要因の表で)、step・stepAIC の
  scope (文字列 1 つの形) は未照合。fuzzCoverage.test と rIndexDoc.test は todo.json と docs/r-functions.md の作り直し待ちで赤
  (統合の作業。私は書かない)。

## TSDoc を変えた所 (日本語 API の訳が古くなる)

- `TTOSTResult.method` (tsumTOST の名前を追記)、`EpiResult.nTreat` (n を与えたときは n − 対照群)、`powerFree1wayTest` の @throws
  (mu の長さ、n・delta・power のすべて)。docs/r-functions.md の作り直しが要る (rIndexDoc.test が赤)。

## 既存の試験の期待値を変えた所

- `test/warningHandler.test.ts` の "a function that calls another passes the warnings once, under its own name": etaSquared(lm) の警告
  [summary.lm の perfect fit、anova の perfect fit] → [summary.aov の "essentially perfect fit for ‘1’ ..."] (根拠
  `experiments/check1351-p3v-fixes1.json` の eta_fit_perfect。試験のコメントに書いた)。
- 直した関数を使う既存の試験はすべて通る: effectSize (cohensD・htestWarnings・issue143・issue74_rev・reviewModels14・review33・
  scaleInvarianceAll・rev2・argumentErrorTypes・etaSquaredRm・etaSquared・review34・review39・review35・warningHandler)、tTOST
  (tTOSTScale・tTOST・tosterExtra)、sampleSize (sampleSize・degenerate134c-htest2・numerics15・epiSimpleest・fuzz1351-tests-power・
  power135Edge)、影響診断 (core129influence・guide07)、powerFree1wayTest (rest133powerfree1way・guide11・resultWarnings134b・
  options134)、fuzz135-models・fuzz135-htest、rExperimentCheck、toster・boottost・htestA2fw の照合、docExamples。

## 変更したファイル

- src: `src/htest/effectSize.ts`、`src/htest/tTOST.ts`、`src/htest/sampleSize.ts`、`src/models/influenceMeasures.ts`、
  `src/htest/free1way.ts` (powerFree1wayTest だけ)。
- 試験: 新 `test/fuzz1351-tests-{Bes,Btt,Bss,Bpf,Binf,Bsel}.test.ts` (Bsel は it.skip)、`test/check1351Fixes-p3v.test.ts`。変更 `test/warningHandler.test.ts`。
- 実験・写し・配列: 新 `experiments/fuzz1351-tests-{Bes,Btt,Bss,Bpf,Binf,Bsel}.{R,json}`、
  `oracle/_fuzz1351-tests-{Bes,Btt,Bss,Bpf,Binf,Bsel}.R`、`briefs/check-1.35.1/arrays/fuzz1351-tests-{Bes,Btt,Bss,Bpf,Binf,Bsel}.json`、`experiments/check1351-p3v-{aovsing1,anovaperfect1,fixes1,
  epiequc1}.{R,json}`。
- 共通の部品 (既存の振る舞いは変えない追加だけ): `experiments/fuzz1351-lib.R` と写し `oracle/_fuzz1351-lib.R` に `fz_alone`
  (1 要因ずつと軸ずつの行)。`scripts/r-experiment-check.mjs` (0 節)。
- 表: `briefs/check-1.35.1/factors/tests.json` (cohensD・hedgesG・etaSquared・omegaSquared・epsilonSquared・tost・tTOST・tsumTOST・
  epiSs* 6 (forbidden つき)・ph2simon・powerFree1wayTest・影響診断 7・add1・drop1・step・stepAIC・extractAIC の行)、`briefs/check-1.35.1/fn-map.json` (cohens_d・hedges_g・t_TOST・
  tsum_TOST・power.free1way.test・lm.influence・dfbeta・influence.measures・glm.* の 4 つ・step・stepAIC)、`briefs/check-1.35.1/exempt.json`
  (options 10・values 20・combos 46、すべて epiR に引数がないもの)。
- 記録・報告: `experiments/check1351-p3v-log.md`、この報告。
- 触っていない: oracle/fuzz1351.R・scripts/oracle.sh・test/fixtures/・todo.json・coverage.json・docs/・p3u の分野・
  `experiments/check1351-p3-chatgpt-request.md`。

## oracle/fuzz1351.R に足すべき実験とパッケージ

- `fuzz1351-tests-Bes` (effectsize・equivalence・car。約 2〜5 分、6 種)、`fuzz1351-tests-Btt` (TOSTER、約 3.5 分)、
  `fuzz1351-tests-Bss` (epiR・clinfun、約 45 秒)、`fuzz1351-tests-Bpf` (stats だけ。長い: 末尾)、`fuzz1351-tests-Binf` (stats
  だけ、16 秒)、`fuzz1351-tests-Bsel` (MASS、41 秒、試験は skip)。largeN は Bes・Btt・Binf の末尾。fixture がまだないので、統合で fixture を作るまで新しい試験は
  `FUZZ_FROM_EXPERIMENTS=1` でだけ意味がある。

## 残り

- モデル選択 (6 節) の仕分けと修正 (scale の扱い、steps の端数、lm の LRT) と残りの種。
- 未着手: Anova, aovEz (afex は許可リストにない: 許可の判断が要る),
  aovSummary, modelMatrix, decompDesign (src/meta/ は p3u の分野), coefci, coeftest, vcovCL, vcovHC, svyglm は未着手。
- cronbachAlpha・partialR・pearsonTest・mauchlyTest は照合済み (組の残り 0) なので飛ばした。
- 差異 DB・CHANGELOG・日本語 API の訳は書いていない (案は各節)。CHANGELOG の案 (Fixed): "cohensD and hedgesG of constant samples
  with an interval return effectsize's infinite d and NA limits (they threw a root-search error); etaSquared of one term with
  generalized is named Eta2_generalized; the ANOVA effect sizes of an lm fit carry summary.aov's warning, as effectsize's;
  tsumTOST's method names are TOSTER's; the epiSs* functions keep a given total n (the control group rounded up) and compute the
  power with r times the control group, as epiR; glmInfluence's sigma and weighted residuals of a gaussian fit are in the
  response's units (they were 2^-k times); powerFree1wayTest refuses a mu of another length and n, delta and power all
  given, as R."
