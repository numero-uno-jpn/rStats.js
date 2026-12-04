# 1.35.1 P1 の報告 (配列の生成を JS に、fixture の形、検出力・TOSTER の照合)

2026-12-04。ブランチ dev/check-1.35.1 (土台 ece2fc07)。コミットしていない。試行錯誤は `experiments/check1351-p1-log.md`。
**P1 は途中**: 1.35.0 の新しい関数のうち検出力 (10 関数) と TOSTER (log_TOST・wilcox_TOST) だけ済み。残りは末尾。

## 決めたこと
- **生成を JS に**: `scripts/fuzz-array.mjs <name>` が仕様 `briefs/check-1.35.1/arrays/<name>.json` (使う要因・R の名前・custom・
  extra・levels・forbidden・種) と要因の表 (区分・群・forbidden) から貪欲法で配列を作り、実験ファイルの印の間
  (`# ---- begin fuzz-array` 〜 `end`) に FZ_ARRAYS として書く。種は "<種> <関数>" から決まり、種や関数を足しても既存の配列は
  変わらない。`--check <name>` で R の出力が全部の組を含むかを確かめる。lib から `ca_*` を外し、`fz_cover(fn, maker)`・
  `fz_opts`・`fz_has`・`fz_axes` に。smoke を作り直し: 同じ要因で t.test 622・wilcox.test 253 の組を全部満たし、R は 4 秒 (P0 は約 2 分)。
- **fixture**: `oracle/fuzz1351.R` が `_fuzz1351-lib.R` と各実験を連結して流し、分野ごと `test/fixtures/fuzz1351/<area>.json`
  (`experiments` の下に実験名、名前の 2 語目が分野) に書く。tests は 2 実験 792 件で **480 KB**。全分野とも **gzip なしの JSON**
  に決めた (git の差分が効く。fuzz.ts は .json.gz も読めるが使っていない)。出力は実験の出力と一致 (確認済み)。
- 要因の表: 数の区分を関数ごとに直し (`edited`)、R がエラーにする区分に `error` (eqb<0、wilcox_TOST の eqb なし、"string")、
  スカラーだけの関数は axes を [] に、`forbidden` (smallN×outlier) を理由つきで (網羅では除外の組として数える)。
  ph2single の nmax は R にない (exempt.json に理由)。

## 関数ごとのケース数 (種ごと) と種ごとの新しい種類
- tests-power (種 5 つ): ph2single 3×5、gsdesign.normal/binomial/survival 約 21×5、powerEpiInt・ssizeEpiInt・power/ssize.stratify 9×5、
  epi.sssimpleestb 16×5、c 13×5 (計 653)。修正後の新しい種類: 1351001: 4、02: 1、03: 1、04: 1、05: 2 — **すべて既知の原因 (D1075・D1077) の
  大きさの桁違い** (KNOWN で当たる)。未知の種類は 0。
- tests-toster (種 3 つ): log_TOST 約 19×3、wilcox_TOST 27×3 (計 139)。修正後の新しい種類: 01: 2 (既知 D1072)、02: 0、03: 0。

## 違いの種類
- **直した rStats.js の誤り** (回帰の試験 `test/check1351Fixes.test.ts`):
  1. gsdesign*: 両側の無益性の境界を |Z| にしていた。clinfun は Z そのもの (正の境界の下は 0 の下でも止まる、0 以下の境界は止めない):
     `check1351-power-gsd1/2.R` で R の設計は規則 A で検出力 0.8000、rStats.js は 0.749 (標本サイズ最大 10% 違い)。
  2. powerStratify/ssizeStratify: timeUnit < 1 で負の標本サイズ (-1144) を返していた → エラー (R は NaN と警告)。
  3. wilcoxTOST: 内側の wilcox.test の警告 ("requested conf.level not achievable" など) を落としていた。
  4. logTOST: MET の注意を null でなく比 1 の検定と比べていた。対のある定数のデータで R の "the standard deviation is zero"
     (`check1351-toster-sd1.R`: 対のあるときだけ) がなかった。
- **R の不正確 (既存の項目)**: D1074 (clinfun の根の許容。3〜4 回の解析・水準 0.01 で 5e-3 まで: `check1351-power-gsd3.R`、R の境界の
  第一種の誤り 0.009677・0.010281・0.009751。そこだけ許容 1e-2、理由は試験に)、D1075 (optim)、D1077 (N の既定)、D1072 (TOSTER の
  mu・符号・NaN・logodds)、D0078 (P0 の NEW-smoke-1 はこれ)。**未解明: なし**。
- **差異 DB の案**: D1074 の本文に追記 (英) "With three or four looks at a level of 0.01 the boundaries and sizes differ by up to
  5e-3 (R's efficacy boundary has the type I error 0.00968 where 0.01 is asked)" / (日) 「3〜4 回の解析・水準 0.01 では境界と標本サイズが
  最大 5e-3 違う (R の有効性の境界の第一種の誤りは 0.01 に対し 0.00968)」。D1075 に追記 (英) "A timeUnit for which the fraction of events
  is not positive: R NaN with a warning, rStats.js an error" / (日) 「事象の割合が正にならない timeUnit: R は NaN と警告、rStats.js はエラー」。
- **CHANGELOG の案 (1.35.1 Fixed)**: 上の 1〜4 を各 1 項目 (gsdesign は「両側の無益性の境界は Z そのもの (clinfun と同じ)。1.35.0 は |Z|
  で、早い中間解析では標本サイズが最大 10% 小さかった」)。

## 網羅の一覧 (P0 → P1。変わったのは tests だけ)
tests: 未照合の関数 183→171、キー 885→810、値 664→646、2 個の組 219170/254876→205471/243969、3 個の組 74444/82855→74215/83215
(全体の数は区分の直しで変わる)。計: 関数 593→581、キー 2333→2258、値 1454→1436、2 個の組 598891→585192、3 個の組 218911→218682。
P1 の 12 関数のうち gsdesign*・epi*・ph2single・stratify は組まで 0。残る組は powerEpiInt/ssizeEpiInt 1324 (共変量のキーの区分と
形の禁止の組が未整備)、logTOST 283・wilcoxTOST 698 (配列に入れていない軸: constant・single・scale・offset・pow2・largeN と lowEqbound/highEqbound)。

## 変更したファイル
新: scripts/fuzz-array.mjs、briefs/check-1.35.1/arrays/{fuzz1351-smoke,fuzz1351-tests-power,fuzz1351-tests-toster}.json、
experiments/fuzz1351-tests-{power,toster}.{R,json}、experiments/check1351-{power-gsd1,power-gsd2,power-gsd3,toster-sd1}.{R,txt}、
experiments/check1351-p1-log.md、oracle/fuzz1351.R、oracle/_fuzz1351-{lib,tests-power,tests-toster}.R、test/fixtures/fuzz1351/tests.json、
test/fuzz1351-tests-{power,toster}.test.ts、test/check1351Fixes.test.ts、この報告。
変更: experiments/fuzz1351-lib.R・-smoke.R・-smoke.json、test/fuzz1351-smoke.test.ts、test/helpers/fuzz.ts (fuzz1351 の fixture、`set`、
newBySet)、scripts/fuzz-coverage.mjs (forbidden、入力の 1 段下のキー、smoke/shrink を除く)、briefs/check-1.35.1/{factors/tests.json,
exempt.json,fn-map.json,todo.json,coverage.json}、src/htest/{gsdesign.ts,sampleSizeExtra.ts,tostExtra.ts}、oracle/samplesize-behaviour.md。
sampleSizeExtra.ts の生成ブロックのキーの順は `option-keys.mjs --write` が並べ替えた (unknownOptions の試験のため)。

## 試験
fuzz1351-smoke・-tests-power・-tests-toster (fixture から)、check1351Fixes、fuzzCoverage、unknownOptions、rExperimentCheck、fuzz135-* 7 本、
gsdesign・powerSurvEpi2・power135Edge・ph2single・epiSimpleest・tosterExtra(Edge)・bootTTOST(Edge) が通る。tsc エラーなし。

## 残り・注意
- 未着手の P1: emmeans (biasAdjust・sigma・両辺の式・multLevs・counterfactuals・showconf)、emmPlotData の comparisons、mixed (bootMer*・
  confint の boot・nAGQ>1・simulate の newdata 等)、meta (rma の PMM/GENQ/GENQM・weights、confintRma GENQ、rmaMv、vcalc、rmaGlmm、escalc
  PLN/PR、robustRma の clubSandwich は R の参照なし=除外の候補)、生存 (coxphResiduals・survfit scale・crr cengroup・survivalROC NNE)、
  ROC (rocTest venkatraman・multiclassRoc・smoothRoc・ciCoords・diagnosticTests)、mcreg・ICC、bootTTOST、powerCT 等の pilot 形。
- **終わりの条件の決め方の相談**: 種類の鍵に大きさの桁が入るため、既知の原因 (optim の失敗など) は種を足すたびに別の桁で「新しい種類」に
  なる。「KNOWN に当たらない種類」だけを新しいと数える案。
- 英文を直したので日本語 API の訳が古くなる: gsdesignNormal・powerStratify の説明、LogTOSTResult/WilcoxTOSTResult の warnings。
- P0 の experiments/fuzz1351-smoke-shrink80.{R,json} は作り直した smoke と合わない (P0 の見本として残した)。
- **私の誤り**: 確認のつもりで `git stash -q; git stash pop -q` を 1 回打った (直後に戻し、stash は空、作業ツリーの変更は全部あることを確認)。

---

# P1 の続き (2 人目の担当、2026-12-04、土台 b56299d0、コミットなし)

## 途中経過 (分野ごとに追記)
- **12-04 の決定の反映**: (1) FUZZ_SUMMARY の `newBySet` は KNOWN に当たらない種類だけ (全部は `newBySetAll`)。(2) gsdesign の許容を
  すべて 5e-4 に。違う 75 件はすべて R の有効性の境界の第一種の誤り (実験の中で Miwa で計算、`alphaR`) が水準から相対 8.7e-4 以上
  ずれる → KNOWN「alphaR が相対 5e-4 を超えてずれる」(D1074)。一致した件にも 2.8e-3 までのずれがあるが、違いの出る件はすべて条件の
  中。(3) largeN は配列から外し関数ごと 1 件。(4) powerEpiInt/ssizeEpiInt の共変量のキーを要因に (有効・エラーの区分、形をまたぐ
  40 組と形の中の欠け 50 組を禁止)、TOST の軸と low/high_eqbound を配列に。
- **tests-power** (種 5): 996 件、KNOWN 外の新しい種類 0/0/0/0/0。powerEpiInt の範囲外の共変量は rStats.js がエラー、R は値か NaN
  (D0401 の新項目の案)。
- **tests-toster** (種 3): 445 件、新しい種類 1351001: 0、02: 0、03: 0。直した: wilcoxTest の正規近似の区間で 2 標本とも定数のとき
  1e-300 倍で退化した区間を返していた (R はどの尺度でもエラー)。KNOWN の追加: low > high (TOSTER は受ける、rStats.js はエラー:
  D0401 の案)、mu ≠ 0 で全差が mu+境界に一致 (D1072 と符号付き順位のゼロのみ)、1e300 で R の区間の探索が 1000 回で収束しない (新)。
- **tests-pilot** (新、種 3): powerCT 15×3+1、ssizeCT 17×3+1、powerEpi・ssizeEpi・numDEpi 各約 15×3+1、powerPaired2x2 20×3 (計 297)、
  新しい種類 0/0/0。直した: powerPaired2x2 の strict で tsmethod minlike/blaker (R の 2 倍まで違った)、Epi の X2 が 1e300 (rho2=0)・
  1e-300 (「定数」)・1e8+小 (桁落ち)、X2 の欠測 (R は rho2 からだけ外す)、CT の生存時間を survfit と同じく timefix で併合。
- **tests-surv** (新、種 3): survfit 77×3 前後 (scale と vector 形のオプション)、residuals.coxph 21×3、crr 28×3、survivalROC 28×3 (計 468)、
  KNOWN 外の新しい種類 0/0/0。直した: crr の failcode = cencode をエラーに (cmprsk は何もない当てはめ、D0401 の案)。KNOWN の新顔:
  rmean が最初の時点より前 (R が止まる)、collapse: false (rStats.js 独自)、cengroup+cencode 2 などで cmprsk が止まる、survivalROC の
  定数のマーカー (R が "0" で止まる)、collapse のラベルがデータ行の長さ (行が落ちたとき)、scale ≤ 0 (D0401)。**未解明** (実験せず):
  crr の maxiter 2・極端な尺度の同順位・欠測で 1e-4〜1e-1 の差、survivalROC の cut.values 指定で TP/FP が 0.1 違う。
- **tests-boottost** (新、種 3): boot_t_TOST 143×3+1 (計 431)、新しい種類 0/0/0。KNOWN: TOSTER の t 検定が定数の再標本で止まる (D1083)、
  mu と MET の注意 (D1083)、low > high (D0401 の案)、TOSTER が止まるその他 4 種 (R の失敗、入力は未調査)。**未解明**: 2 標本・欠測・
  SMD の境界で生の境界が 3 割違う (1 件)。
- **tests-roc** (新、種 3): smooth 25×3+1、multiclass.roc 12×3、roc.test 57×3、epi.tests 16×3 (計 332)、新しい種類 0/0/0。KNOWN: binormal
  での bw/adjust/kernel は rStats.js がエラー (pROC は無視、D0401 の規則・新)、epi.tests の非整数・Jeffreys の 0 (D0502)。**未解明**
  (幅広い条件のまま): roc.test の欠測・定数・1e-300 (R が NaN、rStats.js が 0/0.5 か停止)、負の sensitivity (pROC が bootstrap に
  切り替える)、bootstrap/specificity 法での partial AUC (推定 0.02 対 R 0.5)、1e±300 の同順位の density 平滑化、class scores の欠測。
  **ci.coords は外した**: pROC が 1.2 GB で落ちる (定数のデータ、ほか小標本+同順位+欠測+1e-300+offset の行)。constant 軸は
  exempt に、残りの原因は未調査。

## まとめ (2 人目の担当の最後)

### 関数ごとのケース数 (種 1351001/02/03[/04/05]、+1 は largeN の 1 件) と種ごとの KNOWN 外の新しい種類
| 実験 | 関数とケース数 | 新しい種類 (種ごと) |
|---|---|---|
| tests-power (996) | ph2single 3×5、gsdesign.normal 21/22/21/20/22、binomial 21/23/20/20/21、survival 19/18/22/22/21、powerEpiInt 約 43×5、ssizeEpiInt 約 43×5、power/ssize.stratify 9×5、epi.sssimpleestb 16×5、c 約 13×5 | 0/0/0/0/0 |
| tests-toster (445) | log_TOST 21/21/20+1、wilcox_TOST 127×3+1 | 0/0/0 |
| tests-pilot (297) | powerCT 15/17/16+1、ssizeCT 17/16/17+1、powerEpi 15/15/16+1、ssizeEpi 15×3+1、numDEpi 15×3+1、powerPaired2x2 20/18/20 | 0/0/0 |
| tests-roc (332) | smooth 25/26/25+1、multiclass.roc 12×3、roc.test 57/58/56、epi.tests 16×3 | 0/0/0 |
| tests-surv (468) | survfit 77/78/79、residuals.coxph 21×3、crr 28/27/28、survivalROC 28/30/30 | 0/0/0 |
| tests-boottost (431) | boot_t_TOST 143/144/143+1 | 0/0/0 |
(KNOWN も含めた種類の初出は toster 4/1/0、power 16/7/2/2/5、pilot・roc・surv・boottost は初回の種に集中。)

### 違いの要約
- **直した rStats.js の誤り** (回帰の試験は `test/check1351Fixes.test.ts`):
  1. wilcoxTest: 2 標本とも定数のとき、1e-300 倍で退化した区間を返していた → どの尺度でもエラー (R と同じ)。
  2. powerPaired2x2: strict の両側で tsmethod の minlike/blaker を無視していた (minlike は central の、blaker は strict でない検出力。R の
     最大 2 倍違う) → tsmethod の両側 p 値 (exactci の定義、相対誤差 1+1e-7) で棄却 (`check1351-pilot-paired1/2.R`)。
  3. powerEpi/ssizeEpi/numDEpi の pilot: X2 が 1e300 で rho2 = 0 (平方和のあふれ)、1e-300 で「定数」、1e8+1e-6 で桁落ち → X2 を 1 つの値で
     ずらし最大距離で割ってから計算。X2 の欠測はエラーだった → R と同じく rho2 からだけその組を外す (p と psi は全員)。
  4. powerCT/ssizeCT の pilot: 生存時間を survfit と同じく timefix (aeqSurv) で併合 (1e8 の 1 違い・1.5e-8 未満の時間は 1 つ)。
  5. crr: failcode = cencode をエラーに (cmprsk は対象の事象のない当てはめで NaN)。
- **R の誤り・失敗 (差異 DB の案)** (仮の名前は試験の理由と同じ):
  - D1074 に追記 (英) "With three or four looks or a level of 0.01 the type I error of clinfun's efficacy boundary is off the level by up to 4e-2 relatively (8.7e-4 in the smallest case that differs); rStats.js's roots are to 1e-13" / (日) 「3〜4 回の解析や水準 0.01 では clinfun の有効性の境界の第一種の誤りが水準から相対で最大 4e-2 ずれる (違いの出る最小の件で 8.7e-4)。rStats.js の根は 1e-13」。
  - NEW-toster-2 (r-inaccurate、新項目): (英) "wilcox.test's normal-approximation interval on data of about 1e300 with zeros and ties: its root search (absolute tolerance 1e-4) does not converge in 1000 iterations and stops anywhere near the jump at 0 (−2.46e58 where the limit is 8.8e-5 at scale 1); rStats.js converges" / (日) 「零と同順位のある 1e300 程度のデータでの wilcox.test の正規近似の区間: 根の探索 (絶対許容 1e-4) が 1000 回で収束せず 0 の跳びの近くの任意の点で止まる (尺度 1 で 8.8e-5 の限界が −2.46e58)。rStats.js は収束する」。
  - NEW-pilot-1 (r-fails、新): (英) "powerCT/ssizeCT with pilot data whose control group has one distinct time (one subject, equal times, or times survival's timefix merges): powerSurvEpi stops (\"replacement has length zero\", \"non-character argument\"); rStats.js gives the one-row life table" / (日) 「対照群の異なる時点が 1 つ (1 人・同じ時間・timefix が併合する時間) の pilot: powerSurvEpi は止まり、rStats.js は 1 行の生命表を返す」。
  - NEW-surv-1/3/4、NEW-boottost-2 (r-fails、新): survfit の rmean が最初の時点より前、cmprsk の "missing value where TRUE/FALSE needed"
    (cengroup と cencode 2 など)、survivalROC の定数マーカー ("0")、TOSTER の boot_t_TOST が止まる 4 種。本文は試験の理由を英文の案に。
  - D0401 (意図的な違い「意味のない入力はエラー」) への追加の案: powerEpiInt/ssizeEpiInt の範囲外の共変量、pilot の定数の X1/X2・2 人未満、
    wilcoxTOST/bootTTOST の low_eqbound > high_eqbound、crr の failcode = cencode と gtol ≤ 0、survivalROC の負の span/lambda、survfit の
    scale ≤ 0、smoothRoc の binormal での bw/adjust/kernel。
  - 設計の違いの新項目の案: coxphResiduals の `collapse: false` (R は FALSE を長さ 1 のベクトルとして "Wrong length")、collapse のラベルが
    データ行の長さ (行が落ちたとき R は使った行の長さを要求)。
- **未解明** (実験していない。次の担当か P4 で 2 回まで): UNRESOLVED-surv-1 (crr の maxiter 2・極端な尺度の同順位・欠測)、surv-2
  (survivalROC の cut.values)、boottost-1 (欠測と SMD の境界)、roc-1〜3 (上記)。ci.coords のメモリ。**条件の幅が広い KNOWN** は
  roc-1 と surv-1 (軸 1 つで当てている): 縮める必要がある。

### exempt に入れたもの
- diagnosticTests の prevalence (epiR の epi.tests にない。rStats.js 独自のベイズの予測値) とその組。
- numDEpi の failureFlag (R の numDEpi は受けない) とその組。
- ciCoords の軸 constant (pROC が 1.2 GB で落ち、比べる R の値がない)。

### 網羅の一覧の数 (tests、前の担当の終わり → いま、`--from-experiments`)
関数 171 → 157、キー 810 → 727、値 646 → 602、2 個の組 205471/243969 → 184785/233065、3 個の組 74215/83215 → 68081/80919 (分母は
largeN を外すなど要因の表の直しで変わる)。全体: 関数 581 → 567、キー 2258 → 2175、値 1436 → 1392、2 個の組 585192 → 564506、
3 個の組 218682 → 212548。関数ごとに残る組: logTOST 17、wilcoxTOST 33、numDEpi 20、smoothRoc 20、rocTest 37、survfit 249 (coxph の
survfit・start/id/newdata/times を配列に入れていない)、crr 186 (cov2/tf/init/names)、survivalROC 52、coxphResiduals 5、bootTTOST 45、
ciCoords 743 (外した)。

### 英文を直した所 (日本語 API の訳の更新が要る)
- コメントのみで公開の TSDoc は変えていない: wilcoxTest (rankSumNormalCI)、powerPaired2x2 の実装内、epiPilot、ctPilot、crr。
  ただし挙動が変わったので、powerPaired2x2 の `strict`/`tsmethod`、powerEpi 系の pilot の欠測 (エラー → 除外)、powerCT 系の時間の併合、
  crr の failcode = cencode のエラーは TSDoc に書き足すのがよい (P6 で英日)。

### 変更したファイル (この担当)
新: experiments/fuzz1351-tests-{pilot,roc,surv,boottost}.{R,json}、oracle/_fuzz1351-tests-{pilot,roc,surv,boottost}.R、
briefs/check-1.35.1/arrays/fuzz1351-tests-{pilot,roc,surv,boottost}.json、test/fuzz1351-tests-{pilot,roc,surv,boottost}.test.ts、
experiments/check1351-{toster-eqb1,pilot-paired1,pilot-paired2,pilot-ct1}.{R,txt}。
変更: src/htest/{wilcoxTest,sampleSize}.ts、src/models/competingRisks.ts、test/helpers/fuzz.ts (newBySet)、test/check1351Fixes.test.ts、
test/fuzz1351-tests-{power,toster}.test.ts、experiments/fuzz1351-tests-{power,toster}.{R,json}、oracle/_fuzz1351-tests-{power,toster}.R、
briefs/check-1.35.1/{factors/tests.json,arrays/fuzz1351-tests-{power,toster}.json,exempt.json,fn-map.json,coverage.json,todo.json}、
test/fixtures/fuzz1351/tests.json (oracle で作り直し)、experiments/check1351-p1-log.md (13〜22)、この報告。

### 残り (P1)
- 未着手: emmeans (biasAdjust・sigma・両辺の式・multLevs・counterfactuals・showconf)、emmPlotData の comparisons、mixed (bootMer*・
  confint の boot・nAGQ>1・simulate の newdata/newparams)、meta (rma PMM/GENQ/GENQM・weights、confintRma GENQ、rmaMv、vcalc、rmaGlmm、
  escalc PLN/PR、robustRma の clubSandwich は exempt の候補)、mcreg、ICC (D0130/D1071 の lmer の許容が絡む)、ci.coords (メモリ)。
- 上の未解明 6 件と幅の広い KNOWN 2 件の縮小。survfit・crr の残りのキー。
- 値の区分の警告: bootTTOST R=0・rocTest bootN=0 は区分 "<=0" (範囲の上端を含まない) に入らない → 次に配列を作るとき区分を "<0" と "0" に。

### 試験 (この担当の最後)
`npm run oracle -- fuzz1351` で test/fixtures/fuzz1351/tests.json を作り直し (6 実験、**7.5 MB**: largeN の 1 件ずつ (pilot の 1 万人など)
が大きい。gzip にするかはユーザーの判断)。fixture から fuzz1351-* 8 本・check1351Fixes、`--write-todo` の後の fuzzCoverage、
unknownOptions (`option-keys.mjs --write` を流した)、rExperimentCheck、wilcox・fuzz135-htest・gsdesign・powerSurvEpi2・ssPaired2x2・
power135Edge・competingRisks・crrCengroup・bootTTOST・tosterExtra・diagnosticTests・smoothRoc・rocTest・survival が通る。tsc エラーなし。
git は読む操作だけ (コミットなし)。
