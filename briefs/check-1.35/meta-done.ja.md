# 1.35.0 meta (metafor と meta) の報告

土台: dev/check-1.35 の 8038340c (作業開始時に確認)。src・differences・test/helpers・oracle/fuzz135.R には触れていない。

## 作ったファイル

- `experiments/fuzz135-meta.R` (種 `set.seed(135004)`) と出力 `experiments/fuzz135-meta.json` (4.6 MB、3 回目の実行)
- 写し `oracle/_fuzz135-meta.R` (実験と同一)
- `test/fuzz135-meta.test.ts` (CALLS 22 個、KNOWN 63 個。`FUZZ_DUMP` のとき各 KNOWN に当たった件と、meta の tau2 区間の
  尺度でだけ一致した件を `<dir>/fuzz135-meta-known.json` に書く)
- 設計した入力の実験 3 本 (どれも件のデータと rStats.js の値をスクリプトに書き込んだもの。生成に使った tsx は一時ディレクトリで、
  repo には置いていない):
  - `experiments/check135-meta-probe1.R` / `.json`: 切片なしの QE、EE の R2、SJ と HSk の候補式、Thompson の推定量、他の推定量の
    PL 区間、Riley の自由度
  - `experiments/check135-meta-probe2.R` / `.json`: 切片なしの QE と EE の R2 の 2 回目、PL 区間 (ML 尤度・推定値基準を確認)
  - `experiments/check135-meta-probe3.R` / `.json`: regtest の尺度、RR の全事象の研究、trimfill の method.tau
- 記録 `experiments/check135-meta-log.md`

`FUZZ_FROM_EXPERIMENTS=1 npx vitest run test/fuzz135-meta.test.ts` は通る (**70 秒**、下の BUG-meta-25 のため。`it` に
timeout 400 s を付けた。`FUZZ_DUMP` 付きは 130 秒)。`npx tsc --noEmit -p tsconfig.json` で自分のファイルのエラーは 0。

## 件数と実行時間

R 4.6.2 (x86_64、`rstats-oracle-amd64:4.6.2`)、metafor 5.2.1、meta 8.5.0。本体は 1 回 21〜25 分 (エミュレーション下で
meta の呼び出しが重い)。3 回流した (2 回目は制御の閾値をデータの尺度に合わせ、3 回目は escalc に余分な引数が渡っていたのを
直した。どちらも乱数列と件の番号は変えていない)。probe は各 1 分程度。

| R の関数 (fn) | 件数 | R がエラー | 食い違い |
| --- | --- | --- | --- |
| escalc (RR OR RD PETO IRR IRD PLO IRLN MD SMD ZCOR、add・to・drop00) | 320 | 0 | 9 |
| rma (11 推定量、z/t/knha、mods なし・ベクトル・行列・因子つき式、intercept、level、control) | 420 | 33 | 184 |
| confint.rma (QP・PL、level) | 160 | 13 | 83 |
| predict.rma (newmods、level、predtype "Riley") | 160 | 6 | 39 |
| regtest (rma/lm、sei/vi/ninv、ベクトルと rma の当てはめ) | 120 | 8 | 16 |
| ranktest | 60 | 0 | 0 |
| rma.mh (OR RR RD IRR IRD、add・to・drop00 の 1 値と 2 値、correct、level) | 160 | 0 | 24 |
| rma.peto | 80 | 0 | 6 |
| metagen (method.tau 8 種、method.random.ci、method.tau.ci QP/J/BJ、level 4 種、prediction) | 220 | 1 | 33 |
| metabin (sm、method MH/Inverse/Peto、incr、method.incr、allstudies、MH.exact、Q.Cochrane) | 220 | 1 | 81 |
| metacont (MD SMD ROM) | 120 | 10 | 20 |
| metaprop (PLOGIT PFT PAS PRAW PLN、method "Inverse"、incr) | 90 | 0 | 90 |
| metamean (MRAW MLN) / metainc (IRR IRD、MH/Inverse、incr) / metacor (ZCOR COR) / metarate (IRLN IR IRS IRFT) | 60 / 90 / 60 / 60 | 0 / 0 / 1 / 0 | 60 / 1 / 6 / 60 |
| metagen の subgroup (tau.common) | 80 | 1 | 2 |
| metabias (Egger Begg Thompson / metabin で Harbord Peters も) | 90 / 60 | 2 / 0 | 10 / 20 |
| trimfill (left、method.tau) / metainf / metacum (pooled) | 70 / 60 / 60 | 0 | 11 / 0 / 0 |
| 計 | 2820 | 76 | 755 |

ほかに meta の tau2 区間だけが R の uniroot の許容で違う 325 件 (D0668) は、比べる尺度を変えて一致として扱った (下の 5)。

データ: 研究数 2〜40。推定値と分散 (分散がそろう・100 倍・1e5 倍に散る、異質性なし・小・中・大、過小分散で tau2 が 0 に張り付く、
尺度 1・1e-3・1e3)、2×2 表 (普通・稀な事象で 0 の度数と二重の 0・ほぼ全事象・3〜12 人・500〜5000 人)、事象と人時、
平均と標準偏差 (ときどき sd 0、尺度 1・1e-3・1e3)、相関 ±0.999 まで、単群の割合と率。

反復の扱い (差異 DB に合わせた): rma の EB・PM は D0666 のとおり R に締めた制御 (threshold・tol を 1e-12 × 尺度²、maxiter 1000)
を常に、他の推定量は 30% で与えた。confint は D0668 のとおり control tol 1e-12。meta の関数は D0829 のとおり R に締めた閾値を
与えた (D0829 の 1e-14 は尺度 1e3 で R の Fisher scoring が収束しないので 1e-12 × 尺度²)。R の trimfill は control なしで
再当てはめする (D0829)。

## 食い違いの仕分け (755 件)

### 1. 差異 DB に既にある (61 件 + 許容扱いの 325 件)

| 差異 | 件数 | 代表例 |
| --- | --- | --- |
| D0668 meta の tau2 区間 (Q-profile・Jackson・BJ) の端が uniroot の eps^0.25 で止まる | 325 (一致として扱った) | 最大の差 1.211e-4 |
| D0667 EB・PM の se.tau2 | 23 (+ D0666 と組で 3) | rma#376 PM: 0.555 対 R 0.0153 |
| D0806 R の REML/ML が絶対 1e-5 で止まる (尺度 1e-3 で 1 歩目に止まる) | rma 4、confint 3 (+ 2)、regtest 1、metabias 1 (BUG-meta-9 と未分離) | rma#593: tau2 0 対 R 3.4e-6 |
| D0829 meta の REML の止まり方 (trimfill の再当てはめ、尺度で効く閾値) | trimfill 11、metacont 1、metagen 1 | trimfill#2645: tau2 0.3172198 対 R 0.3172222 |
| D0666 PM を根まで解く (regtest の PM 当てはめ) | regtest 6 | regtest#1067: z 0.6908960 対 R 0.6908991 |
| (実験の制御) R の Fisher scoring が締めた閾値に届かない (振動) | metacont 10、metabin 1、metacor 1、subgroup 1 | metacont#1921 |

既存項目への補足 (DB の本文を直す材料):

- **D0667**: 本文の例は「約 1.9% 小さい」だが、乱数の入力では最大 36 倍違う (rma#376 PM: rStats.js 0.555、R 0.0153;
  rma#380 0.160 対 0.00056)。R の式が分からないことに変わりはない。
- **D0806 と D0829**: D0806 は「rma は REML を最大まで反復」、D0829 は「rma は metafor の既定を保つ」と食い違っている。実装は
  後者 (閾値 1e-5 の Fisher scoring)。尺度 1e-3 (tau2 ≈ 1e-8) ではどちらも 1 歩目で止まり、R はステップを半分にして小さな正の値、
  rStats.js は 0 で止まる (BUG-meta-9 と同じ仕組み)。
- **D0668**: meta の tau2 区間 (method.tau.ci QP・J・BJ) にも当てはまる (meta は control をそこへ渡さない)。比べる尺度は
  tau2 / 1.2207e-4 × 1e-6 (tau は二乗して) にした。

### 2. 新しい差異の案 (R が不正確・失敗する、8 種 110 件)

**NEW-meta-1** (r-bug suspected、未解明): 切片なしの rma の QE。

- en: | `rma(yi, vi, mods = x, intercept = FALSE)` | QE is not the sum of the model's squared Pearson residuals: 0.2368
  for yi = (0.7372, 0.2152), vi = (0.02769, 0.03306), x = (1.38, −2.21), whose fitted values b x (b = 0.10325) leave
  18.719; with it QEp, I2, H2 and the estimators built on QE (DL, HS, HSk; tau2 0 where the residuals call for more) |
  QE = sum((yi − x b)² / vi) = 18.719, the sum of R's own squared Pearson residuals |
- ja: | `rma(yi, vi, mods = x, intercept = FALSE)` | QE がモデルの Pearson 残差の二乗和にならない: yi = (0.7372, 0.2152)、
  vi = (0.02769, 0.03306)、x = (1.38, −2.21) で 0.2368 (当てはめ値 b x、b = 0.10325 の残差では 18.719)。QEp・I2・H2 と QE に
  基づく推定量 (DL・HS・HSk) もずれる (残差が大きいのに tau2 0) | QE = sum((yi − x b)² / vi) = 18.719 (R 自身の Pearson 残差の二乗和) |
- 根拠: probe 1-2 A (case 410: QE 0.996、`residuals(f, type = "pearson")` の二乗和 71.93 = rStats.js の QE、fitted は b x、
  model.matrix は x、yi × 1000 でも同じ比)。最小例は case 716 (上の数)。原因は 2 回で決まらず未解明。rma 17、confint 10、
  predict 9 件。R の誤りの可能性が高いので報告の候補。

**NEW-meta-3** (未解明): EE・FE の当てはめで moderators があるときの R2。

- R は数を返す (37.98、33.39、11.19、3.28 など)、rStats.js は 0 (tau2 が 0 の当てはめ同士)。probe 2 で 9 推定量の
  ランダム効果の R2、QE の減少割合のどれとも一致しない。本文案は書かない (仕組みが分からない)。BUG-meta-3 と同じ件に入っている。

**NEW-meta-4** (r-inaccurate): 丸め程度の tau2 から作る R2。

- en: | `rma(..., mods)` whose tau2 with and without the moderators are at the rounding level (REML with a tight threshold
  stopping at 6.5e-14) | R2 = 80.8% from the ratio of the two rounding residues | 0 (both tau2 are 0) |
- ja: | moderators の有無どちらの tau2 も丸め程度の `rma(..., mods)` (締めた閾値の REML が 6.5e-14 で止まる) | 二つの丸め残差の比から
  R2 = 80.8% | 0 (どちらの tau2 も 0) |
- 根拠: rma#508 ほか 11 件 (EE/FE の R2 と組のものを含む)。

**NEW-meta-5** (r-fails): tau2 の区間の上限が R の探索区間の端で止まる。

- en: | `confint(rma(...))` and meta's tau2 interval (Q-profile, Jackson, Biggerstaff-Jackson) whose upper bound lies
  beyond the end of R's search interval (100 at least; also 10 tau2 and other ends; ?confint.rma: R "may only be able to
  determine that a bound is ... above a certain limit") | the end of the interval (100) as the bound; I2 and H2 from it |
  the root of the defining equation (e.g. 7312.35 for two studies where R gives 100) |
- ja: | 上限が R の探索区間の端 (100 以上。10 tau2 などのこともある。?confint.rma に「上限がある値より上としか分からないことがある」) を
  超える `confint(rma(...))` と meta の tau2 区間 (Q-profile・Jackson・BJ) | 区間の端 (100) を上限として返す (I2・H2 もそこから) |
  定義の方程式の根 (2 研究で R が 100 のところ 7312.35 など) |
- 根拠: confint 15、metagen 32、metabin 6、metacont 9、metacor 4、metainc 1 件 (metagen#1480、confint#745 ほか)。rStats.js の根の
  正しさは R では確かめていない (R が出さないので)。

**NEW-meta-6** (design か BUG か、判断を仰ぐ): Q-profile の信頼集合が空 (Q(0) が下側の分位点より小さい)。

- R は上限 0 (I2 0、H2 1)、rStats.js は NaN (confintRma の `qAtZero <= qLower ? NaN`)。17 件 (confint#895: ML、5 研究)。
  R に合わせるなら上限 0、NaN を保つなら設計として差異 DB に載せる。

**NEW-meta-7** (r-fails): 尺度 1e-3 の regtest と Thompson の検定。

- en: | `regtest()` (model "rma") and `metabias(method.bias = "Thompson")` at estimates on the scale 1e-3 (standard errors
  near 1e-4) | error "Model matrix not of full rank. Cannot fit model." | the test; equal to R's on the same data times
  1000 (z 1.6775538397971 against R's 1.6775538397970) |
- ja: | 尺度 1e-3 の推定値 (標準誤差 1e-4 付近) の `regtest()` (model "rma") と `metabias(method.bias = "Thompson")` | エラー
  "Model matrix not of full rank. Cannot fit model." | 検定を返す。同じデータを 1000 倍した R の値と一致 (z 1.6775538397971 対 R の
  1.6775538397970) |
- 根拠: regtest 7、metabias 2 件、probe 3 (case 1073・1091)。

**NEW-meta-8** (r-fails): metagen(method.tau = "PM") の根が tau2.max を超えると R はエラー "Value of 'tau2.max' too low.
Try increasing 'tau2.max' or switch to another 'method'."、rStats.js は区間を広げて根を返す。1 件 (metagen#1543)。
rma の PM でも同じはず (?rma.uni: 既定の端は 100 と 10 mad(yi)² の大きい方)。

**NEW-meta-2** は欠番 (式の 1 水準の因子は両方エラーで、食い違いではなかった)。

### 3. rStats.js の誤り (src は直していない、24 種 584 件)

**BUG-meta-1** knha が 1 で切った Knapp-Hartung (metafor の "adhoc") になっている。

- 再現 (rma#444): `rma([-0.01154, -0.005755], [0.0001852, 0.00041], { method: "HE", test: "knha" })` → se 0.011295、
  R は 0.0026783 (s2 = QE / (k − p) = 0.0562 < 1 をそのまま掛ける)。
- ?rma.uni: knha は調整のみ、"adhoc" が「調整後の標準誤差が調整前より小さくならない」制限つき。R の se は rStats.js の se に全係数
  共通の係数 sqrt(s2) < 1 を掛けたもの (54 件: rma 32、predict 22)。
- 原因: src/models/metaAnalysis.ts の rma の `const kh = test === "knha" && df > 0 ? Math.max(1, fit.qe / df) : 1;`。
- 直し方: `fit.qe / df` をそのまま使う。"adhoc" を足すならそこで max(1, ·)。meta の HK (method.random.ci) は別の経路なので
  確かめること (meta の HK は fuzz では一致した)。

**BUG-meta-2** test "t" (と knha) で係数が 2 つ以上のとき、QM が F でなく Wald 統計量。

- 再現 (rma#492): `rma([-0.02494, 0.07108, 0.2808, 0.3694], [0.02495, 0.03676, 0.03398, 0.0406], { method: "ML", test: "t", level: 80, mods: [[0.6, 0.15], [0.02, 0.33], [0.71, 0.7], [0.65, 0.59]] })`
  → QM 2.7224、R 1.3612 (= 2.7224 / m、m = 2)。QMp は一致 (0.51831)。
- 原因: rma の `qm = dot(z, solve(c, z))` を test によらず QM に入れ、p 値だけ `qm / m` で F を取っている。
- 直し方: test が "z" 以外で m > 1 のとき QM = qm / m。33 件。

**BUG-meta-3** EE・FE の H2 を 1 で切る (R は QE / (k − p))、k = p で I2 が 100 (R は 0)。

- 再現 (rma#321): 15 研究、`mods: "~ x + g"` の EE → H2 1、R 0.66681 (= QE 7.33487 / 11)。25 件 (NEW-meta-3 の R2、BUG-meta-1・2
  と同じ件に重なる)。
- 原因: rma の `H2 = ... Math.max(1, baseFit.qe / df)` と `I2` の df 0 の扱い。直し方: H2 = QE / (k − p)、df 0 で I2 = 0。

**BUG-meta-4** (または記録する選択) moderators つきの Sidik-Jonkman の初期値。

- 再現 (rma#411): `rma([0.4124, 0.001633, 0.7324], [0.06409, 0.01074, 0.01613], { method: "SJ", mods: [0.28, 1.43, 2.04] })`
  → tau2 0.207354、R 0.209940。
- probe 1: R の tau2 は初期値 sum((yi − mean(yi))²) / k (moderators を無視した重みなし平均からの偏差) からの更新と全桁一致 (4 件)。
  rStats.js は moderators の最小二乗の残差平方和 / k。どちらが論文どおりかは確かめていない。metafor と合わせるなら初期値を
  平均からの偏差に。合わせないなら差異 DB に design-choice で載せる。11 件 + confint・predict・subgroup に波及。

**BUG-meta-5** moderators つきの HSk の補正が k / (k − 1)。

- 再現 (rma#453): 4 研究、`mods: "~ x + g"`、HSk → tau2 0、R 84.486。probe 1: R は max(0, (k / (k − p) QE − k) / sum(w)) と
  全桁一致 (2 件)。原因: tauEstimate の `(k / (k - 1)) * base.qeScaled`。直し方: k / (k − p) (tau2StandardError の
  `(k - 1) / k` も同様に確かめること)。9 件。

**BUG-meta-6** k = p の rma。

- 再現 (rma#322): `rma([0.4741, -0.02299], [0.01185, 0.1534], { mods: [0.39, 0.35] })` → tau2 4.2e-16 を返す。R はエラー
  "Number of parameters to be estimated is larger than the number of observations." (REML など)。逆に rma#512 (EE、2 研究、式に
  冗長な列) は R が冗長な列を落として当てはめるのに rStats.js は落とす前の列数で同じエラーを投げる。
- 直し方: 冗長な列を落とした後で k と p を比べ、ランダム効果の推定量では k ≤ p をエラーに。28 件 (rma 15、confint 10、predict 3)。

**BUG-meta-7** escalc の 2×2 (RR OR RD PETO) が ±Inf を NA にせず警告もしない。

- 補正なし (add 0 か to "none") で 0 の度数があると yi/vi が ±Inf。R は NA にして "Some 'yi' and/or 'vi' values equal to +-Inf.
  Recoded to NAs." と警告する (rStats.js も IRR・IRD・PLO・IRLN の経路ではそうしている: metaAnalysis.ts の escalcCounts)。
  escalc 8 件、rma.mh・rma.peto の警告にも出る。直し方: 2×2 の経路にも同じ処理。

**BUG-meta-8** escalc("SMD") に R の警告 "One or more SMD values are unusually large (i.e., abs(yi) > 2).\nMaybe SEs were used in
place of SDs to compute them?" がない。1 件 (escalc#118)。

**BUG-meta-9** REML (ML) が 0 に張り付いて止まる。

- 再現 (metacor#2322): 40 研究、sm "COR"、r = 0.99・n = 1000 の研究 (seTE 6.3e-4) を含む → tau2 0、TE.random 0.9886。R は
  tau2 0.027497、TE.random 0.5237。REML 対数尤度は 0 で −860.0、0.0275 で 35.99 (テストの条件で毎回計算している)。
- 原因: tauEstimate の Fisher scoring が `next = Math.max(0, tau2 + step)` で 0 に切り、0 での歩幅 score / information は
  分散の小さな研究で information が巨大なため閾値 (絶対) より小さく、収束とみなす。metafor はステップを半分にして負を避ける (?rma.uni)。
- 直し方: 負になる歩をステップ半減に。少なくとも 0 に落ちた後は相対の歩幅で判定する。1 件 (D0806 の尺度 1e-3 の件も同じ仕組み)。

**BUG-meta-11** 他の推定量 (DL HE HS HSk SJ EB PM) の当てはめの profile likelihood 区間。

- probe 2: R の端は 2 (ll_ML(推定値) − ll_ML(tau2)) がカットオフになる所 (ML 尤度を当てはめの推定値に対して: 3.841459 が両端で
  2 件、下限 0 の 2 件は上側)。rStats.js の端では REML 尤度で 3.80〜3.98 (probe 1)。confintRma の PL は `weightedFit(...).logLik`
  を当てはめの tau2 と比べているが、REML でない当てはめでも同じ尤度を使っている。12 件。
- 直し方: method が ML でも REML でもないとき ML の対数尤度を使う (R に合わせる)。

**BUG-meta-12** predict(predtype "Riley") で k − p − 1 = 0 のとき NaN。R は t(1) の分位点 (probe 1: 臨界値 12.706 が 3 件)。
predict の 22 件は BUG-meta-1 と同じ KNOWN にまとめた。直し方: 自由度 max(1, k − p − 1)。

**BUG-meta-13** regtest(model "lm", predictor "vi") が分散 1e-9 付近で "the system is computationally singular" を投げる。
R は値を返す (regtest#1110: z 2.81523)。原因: linearRegression の正規方程式 (列 vi / sei と 1 / sei の尺度が 1e-5 と 1e4)。
直し方: QR か列の尺度合わせ。2 件。

**BUG-meta-14** rma.mh・rma.peto に R の警告 "n studies with NAs omitted from model fitting." がない (2 つ目の drop00 で落ちる表、
NA の推定値)。値は一致。25 件 (BUG-meta-7 と合わせて)。

**BUG-meta-15** 退化した研究値の異質性: IRD で add 0 (分散 0 の研究) のとき R は QE Inf・QEp 0・I2 NaN・H2 Inf、rStats.js は
NaN・NaN・0・NaN。IRR で R の QE が NA のとき R の I2 は NA、rStats.js 0。rma.peto で表が 1 つのとき H2 は R 1、rStats.js 0。
5 件 + 1 件。

**BUG-meta-16** metaprop・metamean・metarate が 0 に対する検定 (statistic・pval の common・random) を返す。meta の既定は
null.effect = NA (?metaprop) で、R はどちらも NA。210 件 (この 3 関数のすべて)。直し方: null.effect を足して既定 NaN。

**BUG-meta-17** metabin で Q.Cochrane を与え、MH と DL の組でないときの R の警告 "Argument 'Q.Cochrane' only considered for
Mantel-Haenszel method in combination with DerSimonian-Laird estimator." がない。65 件。

**BUG-meta-18** metabin(sm "RR") の両群とも全事象の研究を落とす (NaN か seTE 0)。R は残す (TE 0、seTE は incr から: probe 3 で
10/10 対 10/10 が 0.0976、incr 0.5)。metabin 4 件・metabias 5 件。rStats.js の説明 (metabin.ts の doc) も「OR と RR では
全事象も落とす」としている。直し方: RR では二重の 0 だけを落とす (allstudies)。

**BUG-meta-19** 推定値の定まらない研究 (OR の二重の 0) の seTE: R は Inf、rStats.js NaN (重みはどちらも 0)。BUG-meta-17 と同じ
KNOWN にまとめた。

**BUG-meta-20** metabin の MH と DL (Q.Cochrane 既定) で R は tau2 の区間を出さない (lower・upper tau2・tau が NaN)、rStats.js は
出す。5 件 (metabin#1889)。

**BUG-meta-21** metabias(method "Thompson") は R では元の当てはめの推定量で meta-regression する (probe 1: DL の当てはめは
`rma(TE, seTE², mods = seTE, method = "DL")` と全桁一致)。rStats.js は常に REML (metaextra.ts の metabiasTest)。15 件。

**BUG-meta-22** Begg の検定で分散に同値があるとき、R は Kendall の S の標準偏差を同値で補正する (85.8235 対 rStats.js の 85.8293)。
2 件。

**BUG-meta-24** (原因未確認) metabin(sm "RR") の Harbord の検定が 5 件すべて違う (OR では全部一致)。例 metabias.bin#2596:
statistic 0.7351 対 R 0.2929。rStats.js は sm によらず OR の efficient score を使う。R の RR での定義は確かめていない。

**BUG-meta-25** (速さ) metagen の method.tau.ci "BJ" (と "J") で分散が 1e4 倍以上散ると 1 呼び出しに 1.3〜8.5 秒、40 研究の
metainf は 10 秒 (pWeightedChisq の級数か Imhof の積分)。試験全体が 70 秒になる原因。

(BUG-meta-10・23 は欠番: 仕分けの途中で他の番号に吸収した。)

### 4. 試験の写し方の誤り (試験を直した)

- trimfill の `left`: R の left TRUE (左に欠けた研究を補う) は rStats.js の `side: "right"` (右を削る)。逆に写していた。
- R の trimfill (meta の当てはめに対して) は `method.tau` を受け付けない (`...` に落ちる。probe 3: 与えても tau2 が変わらない)。
  rStats.js には渡さないようにした。
- rma の control の tol は R では uniroot の絶対許容 (尺度つき)、rStats.js では相対許容なので threshold と maxiter だけを渡す。
- 実験側: 1 回目の締めた閾値 (絶対 1e-14・1e-12) が尺度 1e3 で R の収束を妨げた (52 件) ので尺度に合わせ、2 回目で平均の生成器に
  足した scale が escalc の `...` に渡った ("Extra argument ('scale') disregarded.") ので 3 回目で外した。

### 5. 許容

- meta の tau2 区間 (D0668、325 件): tau2 / 1.2207e-4 × 1e-6 の尺度で比べる (1.22e-4 未満は絶対、それ以上は 1e-6 相対)。
- rma#506 の se.tau2 だけ 4.4e-6 相対 (尺度 1e3、tau2 は双方 0、原因未確認)。この 1 件だけを理由つきで既知にした。
- 全体の許容 (1e-6) は緩めていない。比べる側の限界: 1 未満の値は絶対 1e-6 で比べるので、尺度 1e-3 の推定値 (1e-4 程度) や
  tau2 (1e-8) の違いは tau (平方根) や I2 で初めて見える。

## 試験の KNOWN の番号の置き換え先

- NEW-meta-1・3・4・5・6・7・8: 上の案を D 番号にするときに置き換える (6 は判断次第で BUG に)。
- BUG-meta-1〜9・11〜22・24: 直すときに既知から外れる (stale で落ちる) ので、そのとき KNOWN を消す。BUG-meta-4 を記録する
  選択にするなら D 番号に置き換える。
- 「the experiment's tight control」(13 件) は実験の制御による R の不収束。差異ではないので D 番号は要らない (R の既定の閾値では
  当てはまる)。
