# 1.34.1 (修正のみ) メタ分析の誤りの修正の報告

土台: dev/check-1.35 の 8038340c (作業開始時に `git log --oneline -3` で確認)。git は読み取りだけ。差異 DB・test/helpers・
oracle・他の分野のファイル・CHANGELOG には触れていない。R・GPL のソース (metafor・meta を含む) は読んでいない (公開関数の出力・
ヘルプ・論文だけ)。サブエージェントは起こしていない。試行錯誤の記録は `experiments/check135-fixmeta-log.md` (時系列、外れた試みも)。

## 要約

- 直した: BUG-meta-1〜9、11〜18、20〜22、25 と NEW-meta-6 (R に合わせた)。
- 直していない: **BUG-meta-19** (一度直したが、既存の `test/meta.test.ts` が落ちるので戻した。下の該当節)、**BUG-meta-24**
  (実験 2 回で原因不明)。どちらも fuzz の試験で既知のまま。
- fuzz の試験は 70 秒 → 約 17 秒 (OS のキャッシュが効くと 9 秒)。1 呼び出しの最大は 0.2 秒程度。400 秒の timeout は外した。

## 誤りごとの結果

### BUG-meta-1 (knha が 1 で切っていた) — 直した

- `src/models/metaAnalysis.ts` の rma: s2 = QE(tau2) / (k − p) をそのまま掛ける (1 未満でも)。"adhoc" は足していない (ユーザーの決定)。
- 照合: fuzz の rma 32 件・predict 22 件が一致。回帰試験 rma#444 (se 0.0026783 など) が 1e-8 で一致。
- 互換性: knha の se・zval・pval・ci・covariance が変わる (s2 < 1 のとき小さくなる)。

### BUG-meta-2 (test t・knha の QM) — 直した

- m > 1 で test が "z" 以外のとき QM = Wald / m (F 統計量)。QMp は従来どおり。照合: fuzz 33 件、回帰試験 rma#492 (QM 1.3612)。
- 互換性: QM の値が変わる (m 分の 1)。

### BUG-meta-3 (EE・FE の H2 と k = p の I2) — 直した

- H2 = QE / (k − p) (1 で切らない)、k = p では I2 0・H2 1。照合: fuzz 25 件 (R2 は NEW-meta-3 のまま)、回帰試験 rma#321・#676。
- 互換性: EE・FE の H2 が 1 未満になりうる。

### BUG-meta-4 (moderators つきの SJ の初期値) — R に合わせた (論文では決められなかった)

- ユーザーの決定 (論文どおり、決まらなければ R) に従い、Sidik & Jonkman (2005a J Biopharm Stat 15:823、2005b JRSS C 54:367、
  2007 Stat Med 26:1964) と二次資料 (Viechtbauer et al. 2015 Psychol Methods 20:360、Stata の `meta regress` の手引き、
  Veroniki et al. 2016) を探したが、**本文を読めなかった** (出版社は有料、um.es 502、core.ac.uk・ResearchGate 403、Stata の
  PDF は文字を取り出せず、PMC はブラウザ確認)。読めた Veroniki et al. に moderators つきの SJ の式はない。2005b・2007 の
  moderators なしの初期値 sum (yi − mean(yi))^2 / k は既知だが、moderators つきへの拡張の定義は確かめられなかった。
  ?rma.uni は「crude estimate から始め、2005b・2007 のとおり更新」とだけ書く。
- よって R に合わせた: 初期値は moderators によらず重みなし平均からの偏差 (`sjCrudeStart`、SJ の標準誤差の初期値も)。
- 照合: fuzz の rma 11 件・confint・predict・subgroup が一致。回帰試験 rma#411 (tau2 0.209940)。
- 差異 DB は不要 (R と同じ)。論文を読める環境で確かめる余地は残る (下の「残ったもの」)。
- 互換性: moderators つきの SJ の tau2 とその後のすべてが変わる。

### BUG-meta-5 (moderators つきの HSk) — 直した

- 補正 k / (k − p)。tau2 の標準誤差の分母も (k − p) / k に (fuzz で R と一致を確認)。回帰試験 rma#453 (tau2 84.4855、1e-6:
  QE が 2e-8 の差、因子つきの 4 研究で増幅)。互換性: moderators つきの HSk の値が変わる。

### BUG-meta-6 (k = p) — 直した

- `buildDesign` に `dropFirst` (rma だけ): 冗長な列を落としてから k と比べる。rma は k = p かつ p > 1 で EE・FE 以外の推定量なら
  R の文面 "Number of parameters to be estimated is larger than the number of observations." のエラー (CONTRIBUTING の設計の規則 1)。
  最初は p > 1 の条件なしにしたが、R は 1 研究・moderators なしを REML・DL・HE・PM で当てはめる (test/degenerate134-mixmeta の
  rma.one、numerics15、metaAnalysis の case 25) ので p > 1 を足した。rma.mv・rma.glmm の buildDesign は従来どおり。
- 照合: fuzz の rma 15・confint 10・predict 3 件が一致。回帰試験: rma#322 はエラー、rma#512 (EE、2 研究、冗長な列) は当てはめる。
- 互換性: moderators つきで k = p のランダム効果の rma がエラーになる (以前は tau2 0 の当てはめ)。冗長な列を含む式で列数が k を
  超える rma が当てはまる (以前はエラー)。

### BUG-meta-7・8 (escalc の ±Inf と SMD の警告) — 直した

- 2×2 (RR OR RD PETO) で yi・vi の ±Inf を NaN にし、R の警告 "Some 'yi' and/or 'vi' values equal to +-Inf. Recoded to NAs."。
  PETO は V = 0 で vi = 1/V = Inf (R と同じく警告が出る)。SMD は |yi| > 2 で R の警告 (改行を含む R の文面)。
- 照合: fuzz の escalc 9 件、rma.mh・rma.peto の警告。回帰試験 escalc#40・#118。互換性: 2×2 の yi・vi が ±Inf でなく NaN になる。

### BUG-meta-9 (REML が 0 に張り付く) — 直した (R との違いは残る、下の D0806)

- 0 より下に行く一歩: 0 でのスコアが 0 以下 (0 から尤度が下がる、最大は境界) なら 0 へ、そうでなければステップを半減 (?rma.uni の
  step halving)。最初は常に半減にしたが、境界の最大で tau2 が 6e-14 (丸めの残り) に止まり、既存の test/meta.test.ts の
  tau 比較が落ちた (R も 4e-15 程度の残り) ので、境界のときは 0 にした。
- 照合: metacor#2322 が R と一致 (tau2 0.0275、回帰試験)。D0806 の 4 件 (rma#352・582・593・685) と metabias#2482 は R が
  正の小さな値・rStats.js が 0 のまま。どれも rStats.js の 0 の方が (RE)ML 対数尤度が高い (log 2 節: 例 352 は 56.985 対 55.218)。
- 互換性: 一歩目が負に出て最大が内部にあるデータの REML・ML の tau2 が変わる (以前は 0)。

### BUG-meta-11 (他の推定量の PL 区間) — 直した

- confintRma の PL: REML の当てはめは REML 尤度、他 (ML を含む) は ML 尤度を当てはめの推定値に対して。照合: fuzz の 12 件と
  ML の 1 件が一致 (2 件の下限は R の uniroot の絶対許容 1e-12 による 8e-14・2e-13 の差、D0668 で既知)。回帰試験 confint#743・#807。
- 互換性: REML 以外の当てはめの PL 区間が変わる (ML の当てはめも、以前は REML 尤度だった)。

### BUG-meta-12 (Riley の自由度) — 直した: max(1, k − p − 1)。回帰試験 predict#907。

### BUG-meta-13 (regtest の lm で特異) — 直した: 2 列を 2 のべきで割って解き、戻す。回帰試験 regtest#1110。

### BUG-meta-14・15 (rma.mh・rma.peto の警告と退化した異質性) — 直した

- 警告 "n study/studies with NAs omitted from model fitting." (n = k.all − k)、順序は escalc の警告の後、"Some yi/vi values are NA."
  の前 (fuzz 25 件の順)。分散 0 の研究があれば QE は素直な和 (Inf)、QE が NaN・Inf なら I2 NaN、方法の表が 1 つなら H2 1。
- 照合: fuzz の 31 件、回帰試験 rmamh#1243・#1304、rmapeto#1404・#1407。互換性: 警告が増える、QE・I2・H2 の退化した値。

### BUG-meta-16 (metaprop・metamean・metarate の 0 に対する検定) — 直した

- 新しいオプション `nullEffect` (型 `MetaNullEffectOptions`、src/entries/tests.ts から export)。既定 NaN で statistic・pval
  (common・random) は NaN。値はデータの尺度で与え、sm で変換 (probe 1 で R と全桁一致: PLOGIT はロジット、PFT・PAS は
  asin(sqrt(p))、PRAW そのまま、PLN・MLN・IRLN は log、IRS・IRFT は sqrt)。TSDoc と日本語訳 (docs/ja/api/meta-analysis.json) に書いた。
  `node scripts/option-keys.mjs --write` は metaother.ts だけを変えた (全 src の checksum で確認)。
- 照合: fuzz の 210 件、回帰試験 (5 つの sm と HK、MRAW・MLN、4 つの sm、既定)。
- **互換性**: 3 関数の既定の statistic・pval が NaN になる。
- 残り: `metapropGlmm` (meta の metaprop の既定 GLMM) は依頼の範囲外として 0 に対する検定のまま。metainf・metacum・trimfill を
  metaprop などの結果に使うときの pval も 0 に対する (R での挙動は未確認)。

### BUG-meta-17・18・20 (metabin) — 直した

- 17: Q.Cochrane = TRUE を与え、MH と DL の組でないときに R の警告 (fuzz の表: FALSE は警告なし)。
- 18: RR では両群とも事象なしの研究だけを落とす。両群とも全事象の研究は TE 0、seTE sqrt(1/n1 − 1/(n1 + incr) + 1/n2 − 1/(n2 + incr))
  (probe 3 と fuzz の 13 研究で全桁一致。片方の群だけ全事象の研究は従来の式で一致)。metabin の TSDoc と訳を直した。
- 20: MH と DL (Q.Cochrane) で tau2・tau の区間を NaN に。
- 照合: fuzz の 65 + 4 + 5 件と metabias.bin の 5 件、回帰試験 metabin#1702・#1727・全事象 (incr 0.5・1)。
- 互換性: RR で全事象の研究が k に入る、警告が増える、MH・DL の tau2 区間が NaN。

### BUG-meta-19 (除いた OR の研究の seTE: R Inf、rStats.js NaN) — **直していない**

- 一度直した (MH・逆分散の OR で除いた研究の seTE を Inf、Peto で allstudies なしは R と同じ NaN)。しかし既存の
  `test/fixtures/meta.json` は jsonlite の `na = "null"` で R の Inf を null として持ち、`test/meta.test.ts` ("metabin > zero") が
  Inf 対 NaN で落ちた。test/meta.test.ts は書き込んでよいファイルの外 (変更は拒否された) なので、修正を戻した。fuzz の試験では
  BUG-meta-19 (6 件) で既知のまま。**直すなら test/meta.test.ts の metabin の比較で seTE の Inf を null と同一視する 1 行が要る** (判断を仰ぐ)。

### BUG-meta-21・22 (metabias) — 直した

- 21: Thompson の meta-regression を当てはめの methodTau で。22: Kendall の S の分散を両方の順位の同値で補正 (Kendall の式)。
  metabias#2491 85.823462215565897・metabias.bin#2601 53.282267219028881 が R と全桁一致。回帰試験 metabias#2485・#2491。

### BUG-meta-24 (RR の Harbord) — 未解明 (実験 2 回で切り上げ)

- 実験 1: log RR の efficient score Z = (ad − bc)/(b + d) と V = n1 n2 m1 / (N m2) (と N − 1) → t 0.834 対 R 0.859 など、合わない。
  実験 2: 増分 0.5 を足したセル、OR の score との組み合わせ → どれも合わない。詳細は log 4 節。fuzz では 5 件を既知のまま。

### BUG-meta-25 (速さ) — 直した

- `pWeightedChisq` の級数の上限 K 20000 → 2000 (それ以上は Imhof の積分): J・BJ の 376 件で最大 2.2e-10 相対の変化。
- `genqInterval` の二分法 (約 50 回) を Illinois 法の regula falsi (半分にならない歩では二分) に: 最大 4.2e-9 相対。
- `genqInterval` の行列 M は階数 k − 1 なので最小固有値 (理論上 0) を除く: 丸めの残りが重みの散らばり 1e14 に見えて遅かった。
  2 研究の閉じた式と 1e-13 で一致するようになった (#1594 の上限 1945.18243 → 1945.12320、閉じた式 1945.12320000515。**以前の値は
  3e-5 ずれていた**。R はここで探索の端 100、NEW-meta-5)。
- metainf・metacum の各ステップは tau2 区間を計算しない (報告しないため。内部の `noTauCi`)。
- 結果: fuzz の meta の全呼び出しで metainf 計 18.1 s → 0.43 s、metacum 8.6 s → 0.47 s、metagen 23.5 s → 1.6 s、1 呼び出しの
  最遅 0.19 s (以前は metainf#2755 9.9 s、metagen#1564 8.5 s)。回帰試験で #1564 と #2755 が 1 秒未満であることを確かめる。
- 互換性: J・BJ の tau2 区間が 1e-9 程度 (2 研究では 3e-5 まで) 変わる。

### NEW-meta-6 (Q-profile の信頼集合が空) — R に合わせた

- 根拠: ?confint.rma「上下の限界がともに 0 未満になることがある。両方が母数空間の外なので信頼区間は空集合になる。あるいは限界
  [0,0] の区間、または非常に均質なデータを示すと解釈できる」。probe 1 (fuzz case 895): R は [0, 0] (I2 0、H2 1)、`ci.null` TRUE、
  `lb.sign`・`ub.sign` "<"、警告・注記はなし (fuzz の 17 件も警告なし)。Viechtbauer (2007) Stat Med 26:37 の本文は確かめていない。
- confintRma: 上限 0、`ci.null` true、符号 "<" (TSDoc と訳を直した)。回帰試験 confint#895。
- 互換性: 空集合で上限が NaN → 0、`ci.null`・`lb.sign`・`ub.sign` が変わる。

## 変えた src のファイル

- `src/models/metaAnalysis.ts` (BUG-meta-1〜9、11〜13、NEW-meta-6: rma、buildDesign、tauEstimate、tau2StandardError、
  weightedFit の mlLogLik、escalc、confintRma、predictRma、regtest の linearRegression)
- `src/meta/metagen.ts` (BUG-meta-16 の nullTE、BUG-meta-25: pWeightedChisq・genqInterval・noTauCi、MetaResult の TSDoc)
- `src/meta/metaother.ts` (BUG-meta-16: `MetaNullEffectOptions`、生成されたキーの一覧)
- `src/meta/metabin.ts` (BUG-meta-17・18・20)
- `src/meta/metaextra.ts` (BUG-meta-21・22・25)
- `src/meta/rmaMh.ts` (BUG-meta-14・15)
- `src/entries/tests.ts` (`MetaNullEffectOptions` の export を 1 語足しただけ)
- `docs/ja/api/meta-analysis.json` (stale になった 8 項目と新しい 2 項目を訳した。抽出スクリプトが他の分野の
  `generalized-linear-models.json` も更新したが、それは他のエージェントの src の変更によるものなので、実行前の写しに戻した)

## 試験

- 書き換え: `test/fuzz135-meta.test.ts` (直した誤りの KNOWN と使われなくなった補助を削除。残り: NEW-meta-1・3・4・5・7・8、
  D0666・D0667・D0668・D0806・D0829、実験の制御、allowed 1 件、BUG-meta-19・24。D0806 の 4 項目は尤度の比較を理由に書き直し、
  metaprop などは NEW-meta-5 だけに。timeout 400 s を外した)。
- 新規: `test/fix135-meta.test.ts` (20 件)。期待値は `experiments/check135-fixmeta-oracle.R` の R の出力
  `experiments/check135-fixmeta-oracle.json` (fixture にまとめるならこの 2 つを移す)。入力は fuzz の 27 件 (試験に写した) と probe。
- 実験: `experiments/check135-fixmeta-help.R` (ヘルプの印字、出力は残していない)、`experiments/check135-fixmeta-probe1.R`/`.json`。
- `FUZZ_FROM_EXPERIMENTS=1 npx vitest run test/fuzz135-meta.test.ts`: 通る (約 9〜17 秒)。
- メタ分析の既存の試験 (meta・meta127・meta127edge・meta134・metaAnalysis・metaEdge120・metaLevel121・degenerate134-mixmeta・
  degenerate134b-netmeta・netmeta・numerics15・guide05・helpers134・glmerRare120・pairwiseRr134・plot・plotting・plotEdge121・
  options134・resultWarnings134/134b・emm*): 25 ファイル 689 件すべて通る。
- `npx tsc --noEmit -p tsconfig.json`: 私のファイルのエラー 0 (残る 2 件は `test/fuzz135-descdist.test.ts`、別の分野)。
- 全体の `npx vitest run` (1 回、260 秒): 798 ファイル中 6 つが落ち、8083 件が通った (35 skipped)。落ちたのは
  `test/fuzz135-meta.test.ts`・`fuzz135-models`・`fuzz135-survival`・`fuzz135-emmixed`・`fuzz135-descdist` (環境変数なしでは
  `test/fixtures/fuzz135.json` に実験がない)、`test/differences.test.ts` ("every entry is reviewed": differences/ の私以外の変更による。
  私は差異 DB に触れていない)。

## 互換性を壊す変更 (まとめ)

結果の値が変わる: knha の se など (BUG-1)、t・knha の QM (BUG-2)、EE の H2・k = p の I2 (BUG-3)、moderators つきの SJ・HSk
(BUG-4・5)、一歩目が負に出る REML・ML (BUG-9)、REML 以外の PL 区間 (BUG-11)、Riley (BUG-12)、2×2 の escalc の ±Inf → NaN
(BUG-7)、rma.mh・rma.peto の QE・I2・H2 の退化した場合 (BUG-15)、**metaprop・metamean・metarate の statistic・pval が既定で NaN**
(BUG-16)、metabin RR の全事象の研究と k (BUG-18)、MH・DL の tau2 区間 NaN (BUG-20)、Thompson・Begg (BUG-21・22)、J・BJ の
区間の小さな変化 (BUG-25)、空の Q-profile の上限 0・`ci.null` (NEW-6)。エラーになる・ならない: moderators つき k = p の
ランダム効果の rma がエラー、冗長な列で列数が k を超える rma が当てはまる (BUG-6)。警告が増える: BUG-7・8・14・17。
新しいオプション: `nullEffect`。

## 差異 DB に載せるべき事柄 (案)

**D0806 の本文の更新** (REML・ML の止まり方): rStats.js は 1.34.1 から、0 より下に行く一歩を、0 でのスコアが 0 以下なら 0 へ、
そうでなければ半減する。R は常に半減し、絶対 1e-5 の閾値で止まる。

- en: (add to the rStats.js column) "From 1.34.1 a Fisher scoring step that would go below 0 goes to 0 where the
  likelihood decreases from 0 (the maximum on the boundary) and is halved otherwise (?rma.uni's step halving); before,
  it was clamped at 0, which could stop the iteration at 0 far from the maximum (r = 0.99 with n = 1000, sm "COR":
  tau2 0 where the maximum is 0.0275)."
- ja: (rStats.js の欄に追記) 「1.34.1 から、0 より下に行く Fisher scoring の一歩は、0 から尤度が下がる (最大が境界) なら 0 へ、
  そうでなければ半減する (?rma.uni の step halving)。以前は 0 で切っていたため、最大から遠い 0 で止まることがあった (r = 0.99、
  n = 1000、sm "COR" で最大 0.0275 のところ tau2 0)。」
- 根拠: experiments/check135-fixmeta-log.md 2 節 (尤度の比較)、test/fix135-meta.test.ts (metacor#2322)。

**D0806 と D0829 の食い違い** (meta-done の補足のとおり): 本文の整理は従来の提案どおり。

**NEW-meta-6 は R に合わせた** (behaviour matched to R、04 に載せるなら):

- en: | `confint(rma(...))` (Q-profile) where Q at tau2 = 0 is below the lower quantile (the confidence set is empty) |
  [0, 0] (I2 0, H2 1), `ci.null` TRUE and the signs "<" (?confint.rma: "the null/empty set ... or a confidence interval
  with bounds [0,0]") | the same from 1.34.1 (the upper bound was NaN) |
- ja: | Q(0) が下側の分位点より小さい (信頼集合が空の) `confint(rma(...))` (Q-profile) | [0, 0] (I2 0、H2 1)、`ci.null` TRUE、
  符号 "<" (?confint.rma「空集合 ... または限界 [0,0] の区間」) | 1.34.1 から同じ (以前は上限 NaN) |
- 根拠: experiments/check135-fixmeta-probe1.R (b)。

**BUG-meta-4 (SJ)**: R と同じにしたので差異ではない。論文の確認ができなかったことは log に残した。

**BUG-meta-19 (未修正)**: 直さないなら次の案で載せる (deliberate ではなく暫定):

- en: | `metabin(..., sm = "OR")` by MH or the inverse variance, a study with no or all events in both groups (left out) |
  seTE Inf | NaN (the weight is 0 in both) |
- ja: | MH・逆分散の `metabin(..., sm = "OR")` で両群とも事象なし・全事象の研究 (除外) | seTE Inf | NaN (重みはどちらも 0) |

**NEW-meta-4 の本文**: 変わらず (rStats.js の tau2 は境界の最大 0、R2 0)。meta-done の案のまま。

**BUG-meta-24**: 未解明のまま (差異 DB には書かない、または unresolved として)。

## CHANGELOG に書くべき事柄 (案、1.34.1)

- `rma`: `test = "knha"` no longer truncates the Knapp-Hartung factor at 1 (that is metafor's `"adhoc"`); with `test`
  `"t"` or `"knha"` and several tested coefficients `QM` is the F statistic (the Wald statistic over m); `H2` of
  equal-effects models is `QE / (k - p)` (not truncated at 1), and `I2` is 0 when k = p.
- `rma`: the Sidik-Jonkman estimator with moderators starts from the variance of the estimates about their unweighted
  mean, and the Hunter-Schmidt estimator with the small-sample correction uses k / (k - p), as metafor.
- `rma`: redundant moderator columns are dropped before the number of coefficients is compared with k; a model with
  moderators and as many coefficients as estimates is an error for the random-effects estimators, as metafor.
- `rma`: a Fisher scoring step of ML and REML that would go below 0 is halved unless the maximum is at 0 (it could stop
  at 0 far from the maximum when a study variance is tiny).
- `confintRma`: profile likelihood intervals of fits by estimators other than REML use the ML likelihood; an empty
  Q-profile set is [0, 0] with `ci.null` true (the upper bound was NaN).
- `predictRma`: Riley's prediction interval with k - p - 1 = 0 uses the t quantile on 1 df (it was NaN).
- `regtest`: `model = "lm"` with `predictor = "vi"` no longer fails at variances near 1e-9.
- `escalc`: RR, OR, RD and PETO recode +-Inf to NaN with metafor's warning; SMD values above 2 in absolute value give
  metafor's warning.
- `rmaMh`, `rmaPeto`: the warning on the tables left out of the fit; degenerate heterogeneity statistics as metafor
  (QE Inf with a study variance 0, I2 NaN, H2 1 with one table).
- `metaprop`, `metamean`, `metarate`: new option `nullEffect`; by default no test of the pooled values (statistic and
  p-value NaN), as meta's `null.effect = NA` (they were tested against 0 on the scale of `sm`). **Breaking.**
- `metabin`: the warning on `QCochrane` with another method or estimator; with `sm = "RR"` studies with all events in
  both groups are kept, as meta; no tau2 interval with Mantel-Haenszel and DerSimonian-Laird (`QCochrane`).
- `metabias`: Thompson's test fits the meta-regression with the meta-analysis's tau2 estimator; Begg's test corrects the
  variance of Kendall's S for ties.
- `genqInterval` (the Jackson and Biggerstaff-Jackson tau2 intervals of meta's functions), `metainf`, `metacum`:
  much faster (a call took up to 10 s); the generalised Q interval leaves out the zero eigenvalue (two studies: the
  closed form, 3e-5 relative from before).

## 残ったもの

- BUG-meta-19 (試験の変更待ち)、BUG-meta-24 (未解明)。
- SJ の moderators つきの初期値は論文で確かめられなかった (R に合わせた)。読める環境があれば Sidik & Jonkman (2005a) で確認したい。
- metapropGlmm の 0 に対する検定、metainf・metacum・trimfill に metaprop などを渡したときの pval (R 未確認)。
- NEW-meta-1・3・4・5・7・8 と D0667 は meta-done の案のまま (変わっていない)。
