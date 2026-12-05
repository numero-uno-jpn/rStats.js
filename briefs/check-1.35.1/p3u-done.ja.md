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
