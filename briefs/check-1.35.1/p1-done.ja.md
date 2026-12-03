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
