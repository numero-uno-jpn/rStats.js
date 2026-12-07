# 1.35.1 P3u の報告: tests 分野の群 C (ROC・生存・メタ分析・ネットワークメタ) (2026-12-05)

土台 49f47b6c (確認済み)。コミットしていない。docker は `p3u-*` だけ。R はすべて標準入力。照合はすべて `FUZZ_FROM_EXPERIMENTS=1`。
記録は `experiments/check1351-p3u-log.md`。p3t の変更 (free1way・omega・群 B ほか) には触れていない。
**進み具合: ROC (pROC・timeROC) は完了、生存は実験と試験まで (仕分けは途中、試験は skip)、メタ分析・ネットワークメタは未着手。**
rmst2 (survRM2) は `scripts/r-experiment-check.mjs` の許可にない (イメージにはある) ので未照合 (私は書けない)。

## 1. ROC: pROC (`fuzz1351-tests-Croc`)

- 関数とケース数 (種 1351701/02/03、+1 は largeN): roc 15/14/15+1、auc 11/14/13+1、ci.auc 20/20/22+1、coords 16/17/15+1、
  var (case 名 var.roc) 40/40/40+1、cov (cov.roc) 40/41/41+1、power.roc.test 130/131/126 (計 827)。R 約 6 分。試験 1.9 秒。
- 種ごとの新しい種類 (KNOWN なしの初回): 19 / 9 / 6 → 片づけの後 **KNOWN 外 0 / 0 / 0**。
- **直したもの** (回帰の試験 `test/check1351Fixes-p3u.test.ts`、根拠は `experiments/fuzz1351-tests-Croc.json` の該当ケース):
  1. powerRocTest: `correct: true` だけ (partialAuc なし) の 2 曲線でエラー "Cannot compute power with corrected partial AUCs" だった。
     pROC は全体の AUC の検出力を返す (case 462、power 0.0573)。→ 部分 AUC があるときだけ拒む。**深刻度: 特定の条件だけ (エラー対値)**。
  2. powerRocTest: 1 曲線で補正つきの部分 AUC を pROC は拒む (case 454 ほか) のに、全体の AUC の検出力を返していた。→ 同じエラー。
     **深刻度: 特定の条件だけ (値対エラー)**。
  3. powerRocTest: `sigLevel: null` で大きさもないとき (数値・リストの形)、pROC は "'sig.level' or 'ncases' and 'ncontrols' must be
     provided." (case 787)、rStats.js は水準 0.05 で大きさを解いていた。→ エラー。**深刻度: 特定の条件だけ**。
  4. varRoc: 非層別ブートストラップで落とした反復の警告に pROC の件数がなかった ("8 NA value(s) ..."、case 195)。→ 件数つき
     (pROC の ci.auc は件数なしなので ciAuc は変えず、cov は該当ケースがなく変えていない)。**深刻度: 警告の文言**。
- **R の誤り・失敗と差異 DB の案**:
  - NEW-Croc-1 (r-bug の疑い、未解明): pROC の `power.roc.test(r1, r2, method = "bootstrap")` は検出力 NaN ("NaNs produced") で、
    直後の乱数が var(r1) のブートストラップ 1 回分と同じ (`experiments/check1351-p3u-powboot1.txt`)。2 曲線のブートストラップの
    9 件すべて。述語は「R の次の一様乱数 = rStats.js で varRoc(第 1 曲線) の後の値」で原因を確かめる。
    案 (英) "pROC's power.roc.test of two curves with the bootstrap draws one bootstrap only (the next random number is that after var of the first curve) and returns NaN (a negative variance); rStats.js bootstraps var, var and cov." / (日)「pROC の 2 曲線のブートストラップの power.roc.test は 1 回分しか引かず (直後の乱数が第 1 曲線の var の後と同じ)、NaN (負の分散) を返す。rStats.js は var・var・cov をそれぞれブートストラップする。」(r-bug、報告の候補)
  - NEW-Croc-2 (r-fails): 同じ応答で片方の予測変数に欠測がある 2 曲線の pROC の cov は "incompatible dimensions"・"subscript out of
    bounds" で止まるか、対にしないまま値を返す (case 413: R 1.6835e-4、R で完全なケースだけにすると 1.1185e-4 = rStats.js、
    `experiments/check1351-p3u-covna1.txt`)。rStats.js は roc.test と同じく完全な観測で対にする。
    案 (英) "covRoc of two curves of one response where a predictor has a missing value pairs them on the complete observations, as rocTest and pROC's roc.test; pROC's cov stops (\"incompatible dimensions\", \"subscript out of bounds\") or uses the curves unpaired." / (日)「片方の予測変数に欠測がある同じ応答の 2 曲線の covRoc は、rocTest・pROC の roc.test と同じく完全な観測で対にする。pROC の cov は止まるか対にせずに計算する。」(D0501 への追記でもよい)
  - D0501 への追記の案: cov も向きの違う 2 曲線では pROC が黙ってブートストラップに切り替える (case 390: boot.n = 0 で NA)。
    rStats.js は method がなければ DeLong。
  - D0890 (既存): Obuchowski の分散の A-B 項。var は「R の値 = rStats.js の値から f g A B / m を引いたもの (補正なし)」を試験の中で
    再計算して確かめる (pROC の cov(r, r) は NaN で使えなかった)。power のリスト形 (FPR 4 つすべてか 0 個) と 2 曲線の obuchowski も
    項なしの式で R の値を再現して確かめる。ほかに R の水準が (0, 1) の外・NaN、負の分散、部分 AUC の既定の DeLong での pROC の停止。
  - D0501 (既存): 2 つずつの対照と症例、McClish の補正が対角線の下、非層別の再標本で対照なし。
  - NEW-Croc-3 (design、D0401 の規則): 使われない場面 (部分 AUC なし、x が "best" でない) でも不正な focus・bestMethod はエラー
    (pROC は無視)。案は D0401 の一覧に「auc・ciAuc・varRoc・covRoc の focus、coords の bestMethod (使われないときも検査)」を足す。
- **未解明**: UNRESOLVED-Croc-2 (リストで FPR11/12/21/22 の一部だけ: 13 件、どの規則でも pROC の値を再現できない。ヘルプは「4 つ
  すべて」)、UNRESOLVED-Croc-3 (部分 AUC の Obuchowski の cov で pROC が NaN、case 394、`check1351-p3u-covobu1.txt`)。依頼文に項目 11〜13。
- 要因の表 (factors/tests.json の auc・ciAuc・coords・varRoc・covRoc・roc・powerRocTest): roc 実験と同じ軸 (single・largeN を配列から
  外す)、bootN を ">=1" (100) とエラーの "0"・"<0" に、不正な文字列をエラーの区分に、roc の controls と cases を同時に。powerRocTest は
  入力の軸なし (曲線の軸は var・cov で見る)、数の区分を意味ごとに、形の違うキーの組 (auc / 曲線のオプション / リストの母数 / 大きさ)
  を理由つきで forbidden に (pROC のヘルプの 3 つの形)。sigLevel に "null" の区分を足したが、網羅の数え方では null が既定と区別
  できない (下の「残り」)。

## 2. 時間依存 ROC: timeROC (`fuzz1351-tests-Ctdroc`)

- 関数とケース数 (種 1351711/02/03、+1 は largeN): timeROC 26/27/28+1、SeSpPPVNPV 27/27/26+1、confint (confint.timeROC) 15/15/15、
  compare (compare.timeROC) 11/10/10、plotAUCcurve (timeROCAucCurve) 18/17/18 (計 292)。R 約 4 分。試験 1.1 秒。
- 種ごとの新しい種類: 28 / 9 / 12 → 片づけの後 **KNOWN 外 0 / 0 / 0**。
- **直したもの**: timeROCAucCurve と timeROCAucDiff の `fp` の既定が 1 だった。R の plotAUCcurve・plotAUCcurveDiff は FP = 2 (ヘルプ)。
  競合リスクで既定のとき別の AUC を描いていた (case 239: R 0.8097、rStats.js 0.8229)。→ 既定 2。**深刻度: 普通の使い方で値が違った
  (競合リスクのデータで fp を与えないとき)**。回帰の試験あり。
- **R の誤り・失敗と差異 DB の案**:
  - D0788 (既存、同順位の時間の iid): 述語は「時間に同順位があり、違う欄が iid に由来する欄 (sd・vect_se・CI/CB・C.alpha・p 値・Cor・
    ci・band) だけ」。
  - D0793 (既存): R の競合リスクの iid の "incorrect number of dimensions"。
  - NEW-Ctd-3 (design、D0401 の規則): marginal の重みで otherMarkers、nSim ≤ 0 は rStats.js ではエラー (timeROC は無視・値を返す)。
  - NEW-Ctd-4 (退化、R も rStats.js も意味のない値): 定数のマーカーでは AUC 0.5・標準誤差 0 (丸めの残り) で、C.alpha と区間は丸めの雑音。
    案 (英) "With a constant marker the AUCs are 0.5 with standard errors of 0 up to rounding: the band's C.alpha and the intervals of timeROCConfint are rounding noise (in R too)." / (日)「定数のマーカーでは AUC 0.5、標準誤差は丸めを除き 0 で、帯の C.alpha と区間は丸めの雑音 (R も同じ)。」 rStats.js をエラー (D0979) にする案もある (判断はユーザー)。
- **未解明**: UNRESOLVED-Ctd-1 (Aalen と Cox の重みで、マーカーが定数・1e±300・1e8 のずれ・外れ値のとき。R は止まる・警告・重み 1 (生の
  割合)。R の Aalen はマーカーの尺度で値が変わる: `check1351-p3u-aalen1.txt`。依頼文の項目 14)、UNRESOLVED-Ctd-2 (4〜5 人で欠測か定数の
  マーカー、原因 1 の事象なし: 実験していない)。
- 試験の側の注意: R の confint は区間を百分率の小数 2 桁に丸める (src の TSDoc どおり) ので丸めて比べる (map)。ROC = FALSE では R の TP・FP
  が NA 1 つ (rStats.js は出さない) なので prepareR で除く。D0787 (時点 1 つで R が 0 を足す) も prepareR で R の 0 の分を除いて比べる。

## 3. 生存 (`fuzz1351-tests-Csurv`、途中)

- 関数とケース数 (種 1351721/02/03、+1 は largeN): clogit 23/22/21、cuminc 21/22/22+1、timepoints 8/8/8、predict.crr 8/8/8、survSplit
  15/16/16、tmerge 35/34/31、bland.altman.stats 19/20/18+1 (計 385)。R 約 1 分。
- 初回の種ごとの新しい種類: 24 / 8 / 7。**仕分けは途中**: 試験の側の写し方を直したあと約 110 件が残る。試験は `it.skip` (理由をコメントに)。
- **直したもの**: tmerge の最初の呼び出しで tstart だけ (tstop なし): survival は "argument \"tstop\" is missing, with no default"
  (18 件すべて)、rStats.js は事象の時間を終わりにしていた。→ 同じエラー。**深刻度: 特定の条件だけ (値対エラー)**。回帰の試験あり。
  この変更で tmerge の機械の群が [tstart, tstop] になったので factors/tests.json の groups を直した。
- 見えている残り (未調査、ログの 3 節): clogit の欠測の共変量 (rStats.js はエラー、R は行を落とす)、R の summary が logtest などを 2 桁に
  丸める、定数の共変量 (R は落として df 1)、exact の 1e±300 で R が止まる、iter.max < 0 (R はエラー、rStats.js は計算)。
  **survSplit の end・event の名前**: Surv の時間・状態が素の変数でも R は新しい列 (to・ev) を足す。rStats.js は足さない (TSDoc に「素の
  変数でないときだけ」と書いてある): rStats.js の読み違いの疑いが強い (修正の候補)。1e8 のずれの切り点で R が 100000008.8 を 100000008
  にする、欠測の時間の episode (R 2、既存の試験で「模倣しない」と書かれているが差異 DB にない)。tmerge の cumtdc と tdcstart・na.rm、
  cuminc の Gray 検定の stat -1 (R) 対 NaN、層ありの曲線の点の数、timepoints の欠測の警告、predict.crr の 1e-2 と R の警告、
  bland.altman.stats の 1e300 (R の Inf・NaN)。

## 4. メタ分析・ネットワークメタ

未着手 (baujat, metapropGlmm, metareg, confintRmaMv, predictRmaMv, profileRmaMv, discomb, netcomb, netconnection, netleague, netmeasures,
netmeta, netposet, netrank, netsplit)。

## exempt に入れたもの

なし。

## 網羅の数の変化 (`--no-write --from-experiments`、作業の前 → 後。p3t の進みも含む)

tests: 未照合の関数 73 → 48、キー 454 → 330、値 270 → 211、2 個の組 118214 → 92692、3 個の組 39243 → 31379。
全体: 関数 86 → 61、キー 584 → 460、値 443 → 384、2 個の組 165437 → 139915、3 個の組 81609 → 73745。
担当の関数で照合済みになったもの (19): auc・ciAuc・coords・covRoc・varRoc・roc・powerRocTest・seSpPPVNPV・timeROC・timeROCAucCurve・
timeROCCompare・timeROCConfint・timepoints・clogit・cuminc・predictCrr・survSplit・tmerge・blandAltman (生存は試験 skip のまま数に入る点に注意)。
残る組: ciAuc 22・coords 2・covRoc 9/9・varRoc 6/8・powerRocTest 77/21・seSpPPVNPV 18/7・timeROC 20/7・timeROCAucCurve 1・
timeROCConfint 2・clogit 8・cuminc 1/1・survSplit 15・tmerge 25/3・blandAltman 5 (2 個/3 個)。主な原因は (a) 「オプション 1 つだけ」
(@optionsCombined = no) の組 (htestAprop の fz_single のような 1 要因ずつの行が要る)、(b) powerRocTest の sigLevel の "null" の区分は
記録の null が既定と区別できない (区分を消し、余分の要因 solve で作るのがよい: 配列が変わるので R を流し直し)、(c) tmerge の新しい群の 3 個の組。

## 試験の所要時間

fuzz1351-tests-Croc 1.9 秒、fuzz1351-tests-Ctdroc 1.1 秒、check1351Fixes-p3u 0.2 秒 (fuzz1351-tests-Csurv は skip)。

## TSDoc を変えた所 (日本語 API の訳が古くなる)

- `powerRocTest` の本文 (sigLevel: null と大きさ、補正つき部分 AUC の拒否の一文)。
- `TimeROCAucCurveOptions.fp` (既定 2、R の plotAUCcurve・plotAUCcurveDiff と同じ、1.35.0 までは 1)。
- 変えたがコメントのみ: rocVar.ts の varRoc の警告、survSplit.ts の tmerge の tstop の検査。
- `node scripts/r-index.mjs` は流していない (docs/ は書かない決まり)。統合のときに作り直しが要る。

## 既存の試験の期待値を変えた所

なし。広めに流した既存の試験 (すべて通る): tests128・tests128edge・degenerate134c-htest2・guide06・unknownOptions・rocTest・roc・
fuzz1351-tests-roc・fuzz1351-tests-cicoords・diag135RocEdge・timeROC・tdroc119Edge・resultWarnings134b・survival126・survival126edge・
guide04・rExperimentCheck。tsc は担当のファイルでエラーなし。fuzzCoverage.test.ts は todo.json (私は書かない) の作り直しが要る。

## CHANGELOG の案 (1.35.1 Fixed)

- "timeROCAucCurve and timeROCAucDiff take the AUC of definition (ii) by default with competing risks (fp = 2), as R's plotAUCcurve and plotAUCcurveDiff; 1.35.0 took definition (i)."
- "powerRocTest refuses a corrected partial AUC also for one curve, and only with a partial AUC (correct alone now gives the power of the full AUCs, as pROC); sigLevel: null without the sizes is an error, as pROC's."
- "varRoc's warning on dropped bootstrap replicates gives their number, as pROC's var."
- "tmerge's first call with tstart and no tstop is an error, as survival's."

## 変更したファイル (正確に)

- 新: `experiments/fuzz1351-tests-{Croc,Ctdroc,Csurv}.{R,json}`、`oracle/_fuzz1351-tests-{Croc,Ctdroc,Csurv}.R`、
  `briefs/check-1.35.1/arrays/fuzz1351-tests-{Croc,Ctdroc,Csurv}.json`、`test/fuzz1351-tests-{Croc,Ctdroc,Csurv}.test.ts`、
  `test/check1351Fixes-p3u.test.ts`、`experiments/check1351-p3u-{powboot1,covna1,covobu1,aalen1}.{R,txt}`、
  `experiments/check1351-p3u-log.md`、この報告。
- 変更: `src/htest/rocVar.ts` (powerRocTest・varRoc の警告)、`src/htest/timeROC.ts` (fp の既定)、`src/models/survSplit.ts` (tmerge)、
  `briefs/check-1.35.1/factors/tests.json` (auc・ciAuc・coords・varRoc・covRoc・roc・powerRocTest・timeROC・seSpPPVNPV・timeROCConfint・
  timeROCAucCurve・timeROCCompare・clogit・cuminc・survSplit・tmerge・blandAltman・timepoints・predictCrr の行だけ)、
  `briefs/check-1.35.1/fn-map.json` (auc・ci.auc・var.roc・cov.roc・power.roc.test・timeROC・SeSpPPVNPV・confint.timeROC・compare.timeROC・
  plotAUCcurve・bland.altman.stats の追記)、`experiments/check1351-p3-chatgpt-request.md` (項目 11〜14 の追記)。
- 書いていない: oracle/fuzz1351.R、scripts/oracle.sh、test/fixtures/、todo.json・coverage.json、docs/、差異 DB、CHANGELOG。

## oracle/fuzz1351.R に足すべき実験とパッケージ

実験 `fuzz1351-tests-Croc`・`fuzz1351-tests-Ctdroc` (と、仕分けが終われば `fuzz1351-tests-Csurv`)。パッケージ: pROC、survival、timeROC、
cmprsk、BlandAltmanLeh (すべてイメージと許可にある)。Csurv の出力には cmprsk の印字を `printed` として値に入れている (標準出力には出ない)。
survRM2 (rmst2) は許可リストへの追加が要る (ユーザーの判断)。

## 残り

1. 生存の仕分け (約 110 件、上の 3 節)。survSplit の列名は修正の候補。
2. 3 つの実験に「1 要因ずつ」の行を末尾に足す (optionsCombined = no の組)、powerRocTest の sigLevel の null を余分の要因に (配列が変わる)、
   tmerge の群の 3 個の組 (配列の作り直し)、その後の 4 つ目の種。
3. メタ分析・ネットワークメタの群 (15 関数) と rmst2。
4. 差異 DB の案 (NEW-Croc-1〜3、NEW-Ctd-3・4、D0501 の追記) の反映、依頼文の項目 11〜14 の送付。

---

# P3w の続き (2026-12-05、別のエージェント p3w)

土台 1b50241a → 途中で dd78b2a8 (設計書だけ)。コミットしていない。docker は `p3w-*` だけ。R はすべて標準入力。照合は `FUZZ_FROM_EXPERIMENTS=1`。
記録は `experiments/check1351-p3u-log.md` の 4 節以降。p3v の変更 (群 B・effectSize・r-experiment-check.mjs ほか) には触れていない。

## A. 生存 (`fuzz1351-tests-Csurv`、完了)

- ケース数 (種 1351721〜25 + 1 要因ずつ + largeN、計 795): clogit 131、cuminc 123、timepoints 51、predict.crr 50、survSplit 96、tmerge 197、
  bland.altman.stats 117。R 約 40 秒、試験 1.2 秒。`it.skip` を外した。
- 種ごとの新しい種類 (KNOWN なし): 13 / 6 / 5 / 4 / 3 → 片づけの後 **KNOWN 外 0 / 0 / 0 / 0 / 0** (種 4 で新しい種類が出たので種 5 を足した)。
- **直したもの** (回帰の試験は `test/check1351Fixes-p3u.test.ts` の「P3w fixes」):
  1. survSplit: `end`・`event` (と計数過程の `start`) を与えると、素の変数のときも新しい列に分けた値が入り、元の列は元の値のまま
     (R は既定と同じ "tstop" を明示しても列を足す)。rStats.js は素の変数では名前を無視していた (ユーザーの推奨どおり確かめて修正)。
     根拠 `experiments/check1351-p3w-split1.txt`。**深刻度: 普通の使い方で値が違った (end/event を与えたとき)**。
  2. clogit: 共変量などが欠測の行を落とす (R の na.omit。rStats.js はエラー)。**普通の使い方 (欠測のあるデータ)**。
  3. clogit: 検定 (logtest・waldtest・sctest) の自由度を別名でない係数の数に (定数の共変量で R 1、rStats.js 2)。**特定の条件だけ**。
  4. clogit: iterMax < 0 はエラー (R "Invalid value for iterations")、iterMax 0 は警告なし・iter 0 (R と同じ)。**特定の条件だけ / 警告**。
  5. tmerge の cumtdc: 和を init、なければ tdcstart (NaN なら 0) から始める (rStats.js は 0 から)。na.rm FALSE で欠測の値を足すと以後は
     欠測 (rStats.js は 0 を足していた)。値なしの数え上げは init によらず 0 から。根拠 `check1351-p3w-cumtdc1.txt`。**特定の条件だけ**。
  6. tmerge: delay < 0 はエラー (R "delay option must be a number >= 0")。後の呼び出しで ops なしは data1 の行を返す (R と同じ、
     `ops` を省略可に)。**特定の条件だけ**。
  7. cuminc: 内部の Kaplan-Meier を survfit から取っていたため、丸め誤差の範囲の時間 (1e8 付近で 1.5 未満の差、1.5e-8 未満の時間) が
     まとめられていた。cmprsk はまとめない (timepoints の旧 case 133: R 0.1429、rStats.js 0.0714)。異なる時間の順位で作るように。
     **特定の条件だけ (大きなずれのある時間)**。crr の打ち切りの曲線は R がまとめる側に合う (1e8 で 0.1〜15 離れた時間で一致) ので変えない。
- **R の誤り・失敗と差異 DB の案** (英/日):
  - NEW-Csurv-1 (r-fails): "R's clogit stops with a covariate constant but for rounding (1.41: the exact likelihood, \"NA/NaN/Inf in foreign function call\"; 0 and 1 work) or on scales of 1e±200 and beyond (the exact likelihood, and the approximate one's Wald test: \"infinite argument in coxph.wtest\"); rStats.js gives the fit." /「R の clogit は丸めの残る定数の共変量 (1.41。0 と 1 は動く) と 1e±200 以上の尺度で止まる。rStats.js は当てはめを返す。」(`check1351-p3w-clogit1/2.txt`)
  - NEW-Csurv-2 (r-bug、D0871 への追記): "survSplit: R's event of a row with a missing time is 0 or the row's status from one call to the next of the same call; rStats.js keeps the status." /「時間が欠測の行の event は、R では同じ呼び出しを繰り返すたびに 0 か元の値になる。rStats.js は元の値。」(`split2.txt`)
  - NEW-Csurv-3 (design): "survSplit splits at the times and cut points given; R merges those within rounding error first (timefix = TRUE): times near 1e-300 become one, 100000008.8 becomes 100000008." /「survSplit は与えた時間と切断点で分ける。R は丸め誤差の範囲を先にまとめる (timefix)。」(rStats.js に timefix を入れるかはユーザーの判断。試験は「まとめた入力での rStats.js = R」で確かめる)
  - 追記の候補: R の survSplit は status が欠測の行も分ける (ヘルプは「そのまま写す」、rStats.js はヘルプどおり。配列にはない)。
  - NEW-Csurv-4 (r-fails): "cuminc's Gray test with rho < 0 where an incidence reaches 1: R stops (\"NA/NaN/Inf in foreign function call\")." /「rho < 0 で累積発生が 1 に達すると R の Gray 検定は止まる。」
  - NEW-Csurv-5 (r-overflow): "bland.altman.stats near 1e300: R's standard deviation overflows (Inf, NaN); rStats.js's is finite." /「1e300 付近で R の標準偏差があふれる。」
  - NEW-Csurv-7 (R の 0 での不連続): "crr with times of 0: R's fit differs from its fit with the zeros at 0.001 or 1e-9 (those agree with each other and with rStats.js, which takes 0 as any time before the first positive one)." /「時間 0 があると R の crr は 0 を 0.001 や 1e-9 にしたときと違う当てはめを返す (後者どうしと rStats.js は一致)。」(`crr2.txt`)
  - NEW-Csurv-8 (r-fails): "crr where every time is within rounding error of the others: R stops (\"missing value where TRUE/FALSE needed\")." /「すべての時間が丸め誤差の範囲で等しいと R の crr は止まる。」
  - NEW-Csurv-9 (r-bug): "tmerge: a later call with options = list() after a first call that renamed tstart or tstop stops R (\"id2 and y2 have different lengths\"); without the empty list R gives rStats.js's value." /「tstart/tstop の名前を変えた後の呼び出しに空の options を渡すと R は止まる。」(`cumevent2.txt`)
  - NEW-Csurv-10 (r-bug、ヘルプと食い違う): "tmerge's cumevent counts the events at or before a subject's start (early or on the leading edge, discarded by the help page and by event()) in its running count; rStats.js leaves them out." /「cumevent は対象者の開始時点以前の事象 (ヘルプでは捨てる) も累計に数える。rStats.js は数えない。」(`cumevent1.txt`)
  - 既存: D0871 (episode 2)、D1010 (打ち切りで定数の係数 0)、D0274 (Wald 検定が共変量を落とす、R の統計量は 1 つの係数の b²/V か対角の和)、D0643 (Gray の -1/1)。
- **未解明**: UNRESOLVED-Csurv-1: crr で時間が 1e8 付近で 1e-6〜2e-4 しか離れないとき R の当てはめが違う (まとめても分けても再現しない、`crr1.txt`)。
- 試験の側: clogit の Wald 統計量は R の summary が小数 2 桁に丸めるので丸めて比べる (p 値は丸めない値のもの)。timepoints は実験が捨てる
  cmprsk の印字 "cases omitted" を除く。

## B. rmst2 (`fuzz1351-tests-Crmst`、完了)

- ケース数 132 (種 1351741〜47 各 14、1 要因ずつ 2 通り、largeN 1)。R 約 10 秒、試験 0.6 秒。
- 種ごとの新しい種類: 5 / 0 / 1 / 1 / 0 / 1 / 0 → **KNOWN 外 0** (最後の種 1351747 で新しい種類 0)。
- **直したもの**:
  1. 共変量ありで時間が 1e8 付近: 打ち切りの重みを survfit から取っていたため丸め誤差の範囲の時間がまとまり、調整済みの差が違った
     (R -0.2119、rStats.js -1.506。R はずらした時間でも同じ値: `check1351-p3w-rmst1.txt`)。cuminc と共通の「まとめない KM」
     (`src/models/kaplanMeierUnmerged.ts`、新) に。**特定の条件だけ (大きなずれのある時間 + 共変量)**。
  2. 共変量ありで時間が 1e-300 付近: Poisson の当てはめが収束せずエラーだった。2^-500 未満も 2 の冪で割るように (2^500 超と同じ)。
     **極端な入力**。
- **差異 DB の案**:
  - NEW-Crmst-1 (r-fails): "rmst2 with covariates where every time is equal: R stops (\"incorrect number of dimensions\"); rStats.js gives the fit." /「共変量ありで全員の時間が同じとき R は止まる。」
  - NEW-Crmst-2 (r-fails): "rmst2 with covariates where a censoring time equals an event time in the same arm: R stops (\"invalid 'times' argument\"); the same data with the ties broken give a value." /「共変量ありで同じ群に打ち切りと事象の同順位があると R は止まる (同順位を崩すと動く)。」(`check1351-p3w-rmst2.txt`、普通のデータで起きるので報告の候補)
  - NEW-Crmst-3 (R の警告): 1e8 付近の時間で R の glm が "algorithm did not converge" と警告するが値は一致。
  - D0638 への追記: 1e-300 付近では R の分散が 0 にアンダーフローする (標準誤差 0、比が 1 のまま)。rStats.js は 2 の冪で割る。
  - 既存: D0635 (tau ≤ 0 はエラー)、D0639。
- 要因の表: rmst2 の tau を default / <0・0 (エラー) / given に、軸から single と largeN を外す、covariateNames は covariates と一緒だけ (forbidden)。

## C. メタ分析: baujat・metareg・metaprop の GLMM (`fuzz1351-tests-Cmeta`、完了)

- ケース数 368 (種 1351761〜66 + metapropGlmm の 1 要因ずつ): baujat 68、metareg 71、metapropGlmm 229。R 約 3 分、試験 1.1 秒。
- 種ごとの新しい種類: 10 / 7 / 5 / 2 / 4 / 2 → **KNOWN 外 0 (6 種すべて)**。
- **直したもの**:
  1. metapropGlmm: 統合した割合の検定 (statistic・pval の common と random) を logit 0 (割合 0.5) に対して出していた。meta は既定で
     帰無の値がなく NA → NaN に。**普通の使い方で値が違った (検定の欄)**。
  2. metapropGlmm: methodRandomCi "HK" を無視していた。random の区間を t(k-1) に (R の半幅の比 = qt/qnorm)。**普通の使い方 (HK を選んだとき)**。
  3. metapropGlmm: 件数が欠測の研究があるとエラーだった。当てはめから外し (TE は NaN のまま)、metafor の 2 つの注記を warnings に。**特定の条件だけ**。
  4. metapropGlmm: level 類が (0, 1) の外でも受けていた (qnorm が NaN)。meta と同じエラー "Argument 'level' must be a numeric between 0 and 1."
     (level・level.ma・level.predict・level.hetstat)。**特定の条件だけ**。ほかの meta 関数 (metagen など) も同じく無検査のまま (候補)。
  5. baujat: 効果の差だけで決まるので、最初の効果を引いてから計算 (1e8 付近で 1e-4 しか離れない効果で 2% の桁落ち。R は今も落ちる)。**極端な入力**。
- **差異 DB の案**:
  - NEW-Cmeta-1 (r-fails): "baujat of one study: meta stops (\"'x' and 'y' lengths differ\"); rStats.js gives the study's coordinates." /「1 研究の baujat は R が止まる。」
  - NEW-Cmeta-2 (r-fails): "The fit under baujat or metareg fails in R where rStats.js scales: standard errors whose squares under/overflow (\"non-positive sampling variances\"), PM's \"tau2.max too low\", REML's Fisher scoring near 1e8." /「R の当てはめが失敗する (分散のアンダー/オーバーフロー、PM、1e8 付近の REML)。」
  - NEW-Cmeta-3 (丸め): 効果がすべて等しいとき、傾き・寄与は 0 で、R と rStats.js の値は丸めの雑音。
  - NEW-Cmeta-4: "metareg with redundant moderators dropped (as many coefficients as studies): metafor's se.tau2 is NA, rStats.js's the inverse information." /「冗長な説明変数を落とした metareg で metafor の se.tau2 は NA、rStats.js は情報行列の逆数。」
  - NEW-Cmeta-5 (design): "metapropGlmm with equal proportions in every study, or one study left: rStats.js stops; meta reports the common-effect fit with NA for the random effects (metafor's error kept as a warning)." /「全研究で割合が同じか 1 研究しか残らないとき rStats.js はエラー、meta は共通効果に退避。」
  - NEW-Cmeta-6 (R の警告): 5000 例・90% の研究で R の glm が "algorithm did not converge" と警告するが値は一致。
  - NEW-Cmeta-7 (R の丸め): "baujat on effects near 1e8 apart by 1e-4: R loses up to 2% in TE - TE.common; rStats.js works on the effects' differences." /「1e8 付近の近い効果で R の baujat は 2% 桁落ちする。」
  - 既存の D0874 (rma.glmm の最適化の止まり方と有限差分の Hessian) に metaprop の GLMM も含める (1e-5〜1.1e-4、bobyqa の code 3 の警告)。
  - NEW-meta-1 (P1 の案) は metareg の欠測の効果にも当たる (rStats.js の metagen がエラー)。
- **未解明**: UNRESOLVED-Cmeta-1: 効果が 1e294 付近 (scaleHuge と pow2) か 1 研究で 1e300 付近の metareg で、rStats.js の metagen が
  "non-positive sampling variances" で止まり R は値 (またはその逆)。調べていない (rStats.js 側の極端な入力の扱いの疑い)。
- 要因の表: metapropGlmm の軸を件数に意味のあるもの (na・ties・constant・smallN・outlier) に、baujat・metareg の軸から largeN を外す。
  metapropGlmm の level の "percent" はエラーの区分にしてよい (今は普通の区分のまま、配列の 1/4 ほどが R のエラーの行)。

## 網羅の数の変化 (`--no-write --from-experiments`、前は P3u の報告の「後」の数、→ P3w の後。p3v の進みも含む)

tests: 未照合の関数 48 → 22、キー 330 → 211、値 211 → 144、2 個の組 92692 → 64200、3 個の組 31379 → 23814。
全体: 関数 61 → 35、キー 460 → 341、値 384 → 317、2 個の組 139915 → 111423。
担当で照合済み・組 0 になったもの: clogit・cuminc・survSplit・tmerge・blandAltman・timepoints・predictCrr・rmst2・baujat・metareg・metapropGlmm
(2 個と 3 個の組とも 0)。

## exempt に入れたもの (`briefs/check-1.35.1/exempt.json` の combos)

- cuminc: group=given × strata=given × optionsCombined=no、tmerge: tstart=string × tstop=string × optionsCombined=no、
  rmst2: covariateNames=given × optionsCombined=no。いずれも「2 つのオプションを与える」ことが optionsCombined no の定義に反する組。
- 注意: factors/tests.json と exempt.json の私の編集は、p3v のコミット 1ea722dd に一緒に入った (共有ファイル)。

## 試験の所要時間

fuzz1351-tests-Csurv 0.7〜1.2 秒、fuzz1351-tests-Crmst 0.6 秒、fuzz1351-tests-Cmeta 1.1 秒、check1351Fixes-p3u 0.2 秒。

## TSDoc を変えた所 (日本語 API の訳が古くなる)

- `SurvSplitOptions.start`・`end`・`event` (与えると素の変数の横に新しい列)。
- `clogit` の本文 (欠測の行を落とす、検定の自由度)。
- `TmergeOptions.ops` (省略可)、`TmergeOptions.delay` (>= 0)、`TmergeOptions.tdcstart`、`TmergeOperation.init` (cumtdc の和の始まり)。
- コメントのみ: competingRisks.ts (cuminc の KM)、rmst2.ts (重み・時間の尺度)、metaother.ts (metapropGlmm)、metaextra.ts (baujat)。
- `node scripts/r-index.mjs` は流していない (docs/ は書かない)。

## 既存の試験の期待値を変えた所

- `test/check1351Fixes-p3u.test.ts` の p3u の tmerge の試験: 対象のケースの絞り込みに「id がある」を追加 (値は変えていない)。根拠は
  1 要因ずつの行で id なしの tstart は R が "the data1, data2, and id arguments are required" になるため (`experiments/fuzz1351-tests-Csurv.json`)。
- ほかは変えていない。広めに流した既存の試験 (37 ファイル、710 件: survSplit・tmerge・clogit・cuminc・crr・timepoints・rmst2・metagen・
  metaprop を使う test/*.test.ts すべてと fuzz135-survival・fuzz135-meta・rExperimentCheck) はすべて通る。unknownOptions の 1 件の失敗は
  p3v の `src/htest/sampleSizeExtra.ts` のキーの並び (option-keys.mjs を写しで流して確認、私のファイルは差なし)。

## CHANGELOG の案 (1.35.1 Fixed、P3w の分)

- "survSplit's end, event and (counting data) start, when given, name new variables also for plain response variables, which keep their values, as R's."
- "clogit drops rows with a missing value, counts the tests' degrees of freedom without aliased coefficients, refuses iterMax < 0 and does not warn with iterMax 0."
- "tmerge's cumtdc sums from init or tdcstart and stays missing after a missing value kept (naRm false); a count starts at 0; delay < 0 is an error; ops may be left out in a later call."
- "cuminc (and timepoints) no longer merges times within rounding error (near 1e8 apart by less than 1.5), as cmprsk; rmst2 with covariates likewise in its censoring weights, and fits times near 1e-300."
- "metapropGlmm: no test of the pooled proportions (meta has no null effect by default), Hartung-Knapp's t interval, studies with a missing count left out, meta's checks of the levels."
- "baujat is computed from the effects' differences (effects near 1e8)."

## 変更したファイル (正確に、P3w)

- 新: `src/models/kaplanMeierUnmerged.ts`、`experiments/fuzz1351-tests-{Crmst,Cmeta}.{R,json}`、`oracle/_fuzz1351-tests-{Crmst,Cmeta}.R`、
  `briefs/check-1.35.1/arrays/fuzz1351-tests-{Crmst,Cmeta}.json`、`test/fuzz1351-tests-{Crmst,Cmeta}.test.ts`、
  `experiments/check1351-p3w-{split1,split2,clogit1,clogit2,cumtdc1,cumevent1,cumevent2,timepoints1,cuminc1,crr1,crr2,rmst1,rmst2}.{R,txt}`。
- 変更: `src/models/{survSplit,clogit,competingRisks,rmst2}.ts`、`src/meta/{metaother,metaextra}.ts`、`experiments/fuzz1351-tests-Csurv.{R,json}`、
  `oracle/_fuzz1351-tests-Csurv.R`、`briefs/check-1.35.1/arrays/fuzz1351-tests-Csurv.json`、`test/fuzz1351-tests-Csurv.test.ts` (skip を外し KNOWN)、
  `test/check1351Fixes-p3u.test.ts`、`briefs/check-1.35.1/{factors/tests.json (rmst2・metapropGlmm・metareg・baujat の行だけ), exempt.json, fn-map.json (metapropGlmm)}`、
  `experiments/check1351-p3u-log.md` (4〜6 節)、`experiments/check1351-p3-chatgpt-request.md` (項目 15)、この報告。
- 消したもの: 私が誤って作った 0 バイトの `src/models/.!10990!competingRisks.ts` (中断した sed の一時ファイル)。
- 書いていない: oracle/fuzz1351.R、scripts/oracle.sh、scripts/r-experiment-check.mjs、test/fixtures/、todo.json・coverage.json、docs/、差異 DB、CHANGELOG。

## oracle/fuzz1351.R に足すべき実験とパッケージ

`fuzz1351-tests-Csurv` (仕分け済み、5 種と 1 要因ずつ)、`fuzz1351-tests-Crmst` (survRM2)、`fuzz1351-tests-Cmeta` (meta・metafor・lme4)。
加えて P3u の `fuzz1351-tests-Croc`・`fuzz1351-tests-Ctdroc`。パッケージはすべてイメージと許可にある。

## 残り

1. P3u の残り 2 のうち ROC 側: Croc・Ctdroc の「1 要因ずつ」の行、powerRocTest の sigLevel null の区分の作り直しと R の流し直し、4 つ目の種
   (生存は済み)。
2. rma.mv の後処理 (predictRmaMv・confintRmaMv・profileRmaMv) とネットワークメタ (discomb・netcomb・netconnection・netleague・
   netmeasures・netmeta・netposet・netrank・netsplit): 未着手 (すべて未照合)。
3. ほかの meta 関数の level の検査 (metagen など、percent の level を受けてしまう)。UNRESOLVED-Cmeta-1。
4. 差異 DB の案 (NEW-Csurv-1〜10、NEW-Crmst-1〜3、NEW-Cmeta-1〜7、D0871・D0638・D0874 の追記) の反映と、依頼文の項目 15 の送付。
   NEW-Crmst-2 (同順位の打ち切りと事象で survRM2 が止まる) と NEW-Csurv-10 (cumevent がヘルプと食い違う) は作者への報告の候補。
