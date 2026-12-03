# 1.35.0 診断・生存・検出力の続き (検出力の残りと boot_t_TOST): 報告

作業ツリー `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/wt/diag` (ブランチ dev/diag-1.35、土台 `33ef7aee`)。
R 4.6.2 (survivalROC 1.0.3.1、powerSurvEpi 0.1.5、epiR、exact2x2、TOSTER 0.8.6)。実験は `rstats-oracle:4.6.2` (arm64)、
乱数の再現が要る実験だけ amd64 (最初の power1 は amd64 で遅く、止めて arm64 で流し直した)。

クリーンルーム: R・survivalROC・powerSurvEpi・epiR・exact2x2・TOSTER のソースは読んでいません。見たのはヘルプ
(`feat135-diag3-help1.R`、`help2.R` を `r-experiment-check.mjs` を通して)、公開関数の出力、論文の式 (Heagerty, Lumley and
Pepe 2000、Schmoor, Sauerbrei and Schumacher 2000、Palta and Amini 1985、Rosner 2006 14.12 節、Humphry et al. 2004、Levy and
Lemeshow 1999) と rStats.js 自身のソースです。**TOSTER の vignette "robustTOST" の本文を読みました** (依頼文で伝えられた
ユーザーの許可による。イメージ内の `TOSTER/doc/robustTOST.html` を一時ディレクトリに写してタグを除いた本文だけ。R/ や
関数本体、`.R`・`.Rmd` は読んでいない。他の vignette も読んでいない)。試行錯誤の記録は `experiments/feat135-diag3-log.md`
(時系列、外れた試みも)。R が返らない入力には当たらず、コンテナを止めたのは自分の遅い実験 1 つだけ (power1 の amd64 版、
6 分で停止。もう 1 体のエージェントのコンテナには触れていない)。

範囲の優先順 1 (survivalROC の NNE) と 2 (epiR のほかの族の一部、McNemar のサンプルサイズの探索、powerSurvEpi の
パイロット・交互作用・層別) は終わりました。3 (boot_t_TOST) は vignette を読んで再挑戦しましたが、p 値の規則の一部しか
特定できず見送り (5 節)。4 は `smoothRoc#summary` の訳の修正だけ (Zou 2013 は見送り、5 節)。

## 1. 足した関数・オプション

| 対象 | 追加 | R |
|---|---|---|
| `survivalROC` | `method: "NNE"`、`span`、`lambda`、`window` (`"symmetric"`/`"asymmetric"`)。`method` の既定は span か lambda があれば "NNE"、なければ "KM" | `survivalROC(method = "NNE", span, lambda, window)` |
| `powerCT`・`ssizeCT` (多重定義) | 第 1 引数にパイロットデータ `{ time, status, group }` (group は "C"/"E")。結果に pC・pE・`matLambda`・`matEvent`。型 `CTPilot`・`CTPilotLambdaRow`・`CTPilotEventRow`・`CTPilotEstimates`・`PowerCTPilotResult`・`SSizeCTPilotResult` | `powerSurvEpi::powerCT()`・`ssizeCT()` |
| `powerEpi`・`ssizeEpi`・`numDEpi` (多重定義) | 第 1 引数にパイロットデータ `{ x1, x2, failureFlag }` (numDEpi は failureFlag なし)。結果に p・rho2・psi。型 `EpiPilot`・`EpiPilotEstimates`・`PowerEpiPilotResult`・`SSizeEpiPilotResult`・`NumDEpiPilotResult` | `powerSurvEpi::powerEpi()`・`ssizeEpi()`・`numDEpi()` |
| `powerEpiInt(n, theta, psi, covariates, { alpha })`・`ssizeEpiInt(power, ...)` (新規、`/tests`) | 交互作用の検出力・標本サイズ。共変量は `{ p, G, rho2 }`・`{ p00, p01, p10, p11 }`・`{ mya, myb, myc, myd }` の 3 形。型 `EpiIntCovariates`・`EpiIntOptions`・`EpiIntPilot`・`PowerEpiIntResult`・`SsizeEpiIntResult` | `powerEpiInt.default0/default1`・`powerEpiInt2`、`ssizeEpiInt.*` |
| `powerStratify(n, timeUnit, gVec, PVec, HR, lambda0Vec, { alpha })`・`ssizeStratify(power, ...)` (新規) | 層別ログランク検定 (Palta and Amini)。型 `StratifyOptions` | `power.stratify()`・`ssize.stratify()` |
| `ssizePaired2x2(pb, pc, power, options)` (新規) | 正確な McNemar 検定で目標の検出力に届く最小の対の数 (powerPaired2x2 のオプション + `nmax`)。型 `SsizePaired2x2Options`・`SsizePaired2x2Result` | (R の関数なし。powerPaired2x2 の列で照合) |
| `epiSssimpleestb(Py, epsilon, options)`・`epiSssimpleestc(xbar, sigma, epsilon, options)` (新規) | 単純無作為抽出で割合・平均を推定するための標本サイズ (N・error・se・sp・nfractional・confLevel)。型 `EpiSssimpleestbOptions`・`EpiSssimpleestcOptions` | `epi.sssimpleestb()`・`epi.sssimpleestc()` |

新しいファイル `src/htest/sampleSizeExtra.ts`。`timeROC.ts` に `nneSurvivals`、`sampleSize.ts` に `ctPilot`・`epiPilot`。
新しい export は `test/demo.test.ts` の `NOT_IN_DEMO_YET`、`test/comparisons.json`、日本語 API
(`docs/ja/api/survival-analysis.json`・`effect-sizes-and-power.json`。多重定義でキーが `powerCT(0)` などに変わったので、
変わらない英文の訳は旧キーから写した)、`docs/ja/r-functions.json` と `docs/r-functions.md`・`docs/ja/r-functions.md` に。

## 2. Choices と決め方

すべて「推奨どおりに決めた (ユーザーの確認待ち)」。詳細は `oracle/tdroc-behaviour.md` の最後の節「1.35.0: survivalROC's
NNE」と `oracle/samplesize-behaviour.md` の最後の節、`oracle/methodcomparison-behaviour.md` 4.6 の Choice 6 の追記。

survivalROC の NNE (1.19.0 で 9 回外れた推定量。今回は設計した入力で近傍を直接読んだ):

1. R の近傍をそのまま実装 (論文の |F_n(M_i) − F_n(M_j)| < λ ではなく)。読み取った規則: span では、x の (同順位は最小の)
   順位 r から h 上の順位 min(r + h, n) のマーカー U を上端とし、asymmetric は h = ⌊n span⌋ で x ≤ y ≤ U、symmetric は
   h = ⌊n span + 1/2⌋ (四捨五入、R の round ではない) で x − y ≤ U − x かつ y ≤ U (マーカーの尺度で x について対称。
   上端では両側で狭まり、下端では切れる)。lambda は exp(−((y − x)/λ)²) > 0 (倍精度で |y − x| < 27.297λ。重みは
   使わず 0/1)。各近傍の KM の平均が S(t)、`Survival` は全体の KM。R と 2e-15。
2. `method` の既定: span か lambda があれば "NNE"、なければ "KM" (R の既定は NNE で、どちらもなければ停止。1.19.0 の
   呼び出しを壊さない)。
3. span と lambda の両方: span を使う (R と同じ、黙って)。
4. エラー: 負・非有限の span、正でない lambda、2 つ以外の window、NNE で span も lambda もない (R は負の span で曲線を
   返し、lambda 0 と他の window で無関係なエラー)。span 0 と 1 以上は R の値。
5. S(t) = 1 (予測時点までにどの近傍にもイベントがない: 最初の時間より前、全打ち切り) は TP が NaN (R は停止。KM では
   両者 NaN)。
6. `survival` は R と同じく KM のまま。

検出力 (samplesize-behaviour.md の Choices 1〜7):

1. **epiR のほかの族**: `epi.sssimpleestb`・`epi.sssimpleestc` (推定。モードが 1 つ) を選んだ。`epi.sscompb`・`sscompc` は
   出力を調べたが見送り (compb は割り付けがヘルプと逆: n.treat = 全体/(1 + r)、検出力モードで r・design・N を無視。
   compc の N ありで群の分け方が r を無視し design を掛けない。それぞれ Choices が要る)。`sscohortc`・`sscc`・`ssxsectn`・
   クラスター・層別・診断・サーベイランスの族は未着手。
2. 交互作用: 2 関数 `powerEpiInt`/`ssizeEpiInt` に R の 3 形を判別付きオブジェクトで (案: R のメソッド名で 6 関数)。度数の
   形は R の導出量を `pilot` に返す。
3. 層別: 式の厳密な解 (R の optim の台地と端での停止は模倣しない)。
4. パイロットの CT: 最初の時間の lambda を d_1/n_1 (Rosner の定義)。R はその時間の打ち切りを失敗に数える (NEW-diag3-3)。
5. パイロットの Epi: x1 か x2 が定数ならエラー (R は NA)。
6. McNemar: `ssizePaired2x2` は目標に最初に届く n を返す (検出力はのこぎり状: pb 0.3、pc 0.6 で n = 7、8 が 0.0607、
   0.0523)。`nmax` 既定 2000、超えたらエラー。
7. `epiSssimpleestc` の N なし: 無限母集団の式 (R は N = 10^7 を代入。相対 3e-6)。

boot_t_TOST: 見送り (Choice 6 の追記。案: TOSTER の p 値を名乗らない rStats.js 独自のブートストラップ TOST を出すか、
設計した入力の探索を続けるか。ユーザーの判断)。

## 3. R との照合の結果

| 試験 (fixture、oracle) | 内容 | 結果 |
|---|---|---|
| `test/survivalRocNne.test.ts` (`survivalRocNne`、`oracle/survivalrocnne.R`、109 件) | 乱数データ 6 組 (打ち切り、同時刻、マーカーの同順位) × 2 時点 × span 3 種 × 窓 2 種 + lambda 2 種、span 0・1、span と lambda、cut 値 3 つ・1 つ、全員近傍の lambda、最後の時間の後、欠測、定数マーカー、値の少ないマーカー、ヘルプの mayo 例 | TP・FP・AUC が 1e-13、cut 値と Survival は一致 (丸めたマーカーの −0 は 0 として比較) |
| `test/timeROC.test.ts` (既存) | "NNE は提供しない" の試験を "span か lambda が要る" に変更 | 通過 |
| `test/powerSurvEpi2.test.ts` (`powerSurvEpi2`、`oracle/powersurvepi2.R`、35 件) | 交互作用 6 関数、層別、パイロット CT (Oph、乱数、最初の時間に打ち切りのある小データ)、パイロット Epi (二値・連続の x2) | 1e-14 (整数は一致)。power.stratify は R の点が台地 ceil(ssize) = n にあること (収束した 2 件) と端 0.001/0.999 (2 件) を確認。最初の時間に打ち切りのある 1 件は R の lambda_1 = (d+c)/n を確認し、ほかの行・delta・イベント表は一致 |
| `test/epiSimpleest.test.ts` (`epiSimpleest`、`oracle/episimpleest.R`、28 件) | b・c、N あり・なし、相対・絶対、se・sp、信頼水準、N = 1、負の平均 | 1e-14 (整数は一致)。c の N なし 4 件は R が N = 1e7 の式と 1e-14、rStats.js はその 1 + 3e-6 倍以内で、丸めた値は同じ |
| `test/ssPaired2x2.test.ts` (`ssPaired2x2`、`oracle/sspaired2x2.R`、7 列) | n = 1..nmax の R の検出力の列 (sig.level、one.sided、strict、errbound 0、minlike) | 検出力は R と 2e-6 (R の errbound 1e-6 による)。目標の各値で最小の n が R の列と一致。errbound 0 で pb > pc の列は R が誤り (NEW-diag3-4) なので、鏡像 (pb と pc を入れ替えた既定の列) と照合 |

## 4. 端の点検

点検済み:

- survivalROC NNE (`test/survivalRocNneEdge.test.ts`、27 件): マーカー ×2^±600 (lambda も同倍) でビット単位で同じ、時間
  ×1e±300 で 1e-15、連続マーカー ×1e±150・+1e6 で 1e-12 (半刻みの同順位では対称窓の下端ちょうどの点が非正確な縮尺で
  出入りする。R も同じ式なので同じ性質)、非対称窓は順位だけに依存 (exp で不変)、行の並べ替え、全員を近傍にする lambda で
  TP = FP・AUC 1/2、span 0 と極小の lambda が同じ (同順位の群)、span 1 と 1e6 が同じ、最初の時間より前と全打ち切りで NaN、
  最後の時間の後、定数マーカー、1 人・2 人 (手計算の値)、欠測の除去、method の既定と KM での span の無視、エラー 6 種、
  1 万人を 8 秒以内 (単独で 2 万人 3.3 秒、1 万人約 0.8 秒)。
- 検出力 (`test/power135Edge.test.ts`、17 件): 交互作用の 3 形が同じ表で 1e-14、度数 ×1e±150 で不変、θ = 1・ψ = 0 で α/2、
  θ と 1/θ、ssize が power の逆、エラー。層別の層の並べ替え、同じ 2 層 = 1 層、HR 1 で α と無限大、巨大 n で 1、エラー。
  パイロット CT の行の並べ替え、時間 ×1e±300、実験群のデータに依存しない、欠測の除去、D の和 = pC、既定の形との一致、
  エラー。パイロット Epi の x2 の一次変換 (×1e±150、+1e6) で rho2 が 1e-9、既定の形との一致、定数 x2 のエラー。
  epiSssimpleest の N → 1e300 で無限母集団、×1e±150 の縮尺 (相対誤差)、N = 1、エラー。ssizePaired2x2 ののこぎり、
  エラー、n ≈ 840 を 5 秒以内 (実測 0.13 秒)。

未点検:

- NNE の lambda のちょうど境界の距離 (27.2971λ) は設計した 1 点 (d = 27.2970 は入り 27.2972 は外) だけ。exp の引数の
  計算の順 ((y − x)/λ)² と (y − x)²/λ² の違いが境界で出るかは未確認。
- NNE の重い同順位と大きな n の速さの組み合わせ (異なる値ごとに O(n))、マーカーの尺度 2^±1000 付近。
- power.stratify の R の値は台地の点なので、rStats.js とは「台地にある」ことしか照合できない。
- ssizePaired2x2 の strict・minlike・blaker で nmax が大きい場合の速さ、pb + pc が 1 に近い場合。
- パイロット CT で時間 0 の打ち切り・イベントがある場合 (R の最初の行の扱いと時間 0 の行が重なる)。

点検で見つけたもの (範囲の外、直していない): `docs/ja/api/` の 4 項目でインラインコードが en と ja で食い違う
(regression.json `mleConfint#summary`、descriptive-statistics.json `ewma#summary`・`qcc#summary`、
multiple-comparisons.json `ScheffePostHocResult.names#summary`)。

## 5. 残ったもの

- **boot_t_TOST** (優先 3): vignette "robustTOST" の本文から、Efron-Tibshirani 16.2 の手順 (群ごとに全体平均へずらした
  データから再標本、Welch で studentize、p = #(t* ≥ t)/B) と分かった。照合 (ログ 19・20): 2 標本の両側 p = 2 min(#≥, #≤)/B
  は全件一致。ただし限界の検定は、比べる閾値が表示の t より少し極端 (2 標本 0.3〜1%、対応あり 6〜7%、60 種の seed で
  一定) で、1 標本は studentize された統計量では説明できない。続けるなら、値の少ない設計したデータ (n = 3、各群 2 値) で
  反復ごとの統計量を数から読む (ログ 21)。
- **Zou (2013) の反復測定の一致限界の信頼区間** (優先 4): 論文の本文が手元になく、記憶の式では照合の手段もない
  (SimplyAgree は許可外) ので見送り。
- epiR の `epi.sscompb`・`sscompc` (出力は調べた。2 節 1)、`sscohortc`・`sscc`・`ssxsectn` とほかの族。
- powerSurvEpi の `powerEpiCont`・`ssizeEpiCont` (連続共変量)、`powerConLogistic.*` (条件付きロジスティック)。
- CHANGELOG に新しい名前がないため `test/demo.test.ts` の「CHANGELOG に新しい名前がある」の検査は落ちる (統合で通る)。

## 6. 差異 DB の本文の案

節の想定: NEW-diag3-1 は「Time-dependent ROC」(既存 D0796 の節)、ほかは「Sample size and power for trial designs」。
**既存の D0796 (KM だけ) は削除**し、NEW-diag3-1 に置き換える。

**NEW-diag3-1** (design-choice) survivalROC の NNE
- en: `- **survivalROC with method = "NNE":** the neighbourhoods are survivalROC's, read from its output (the symmetric
  window is symmetric on the marker's scale and narrows at the top; lambda's neighbours are those whose Gaussian weight
  does not underflow, |y − x| < 27.3 lambda); where no neighbourhood has an event by the prediction time, TP is NaN (R
  stops with "missing value where TRUE/FALSE needed"); a negative span, a lambda that is not positive and other windows
  are errors (R returns curves from a negative span and stops with unrelated messages on the others). Without span and
  lambda the method is "KM" (R's default NNE stops).`
- ja: `- **method = "NNE" の survivalROC:** 近傍は survivalROC の出力から読んだものです (対称窓はマーカーの尺度で対称で、
  上端で狭まります。lambda の近傍は Gaussian の重みがアンダーフローしない対象者、|y − x| < 27.3 lambda です)。予測時点
  までにどの近傍にもイベントがないとき TP は NaN です (R は "missing value where TRUE/FALSE needed" で停止します)。負の
  span、正でない lambda、ほかの窓はエラーです (R は負の span から曲線を返し、ほかは無関係なメッセージで停止します)。
  span も lambda もなければ method は "KM" です (R の既定の NNE は停止します)。`

**NEW-diag3-2** (r-inaccurate) powerSurvEpi の power.stratify
- en: `- **power.stratify:** powerSurvEpi finds the power by optim on (ssize.stratify(power) − n)², which is flat where the
  rounded-up size equals n: it returns a point of that plateau (0.900399 for n = 146, where the formula gives 0.901213)
  and stops at its bounds 0.001 or 0.999 when the plateau is far from its start (n = 50 and 5000 of the fixture).
  rStats.js's powerStratify solves the formula exactly.`
- ja: `- **power.stratify:** powerSurvEpi は (ssize.stratify(power) − n)² を optim で最小化して検出力を求めますが、
  切り上げた標本サイズが n になる所で目的関数は平らです。そのため台地の 1 点を返し (n = 146 で式の 0.901213 に対して
  0.900399)、台地が開始点から遠いと探索範囲の端 0.001 か 0.999 で止まります (fixture の n = 50 と 5000)。rStats.js の
  powerStratify は式を厳密に解きます。`
- 根拠: `oracle/powersurvepi2.R`、`test/powerSurvEpi2.test.ts`。

**NEW-diag3-3** (r-bug) powerSurvEpi の powerCT・ssizeCT (パイロット)
- en: `- **powerCT and ssizeCT with pilot data:** powerSurvEpi's lambda at the control group's first time counts the
  censorings at that time as failures ((d_1 + c_1) / n_1; at every later time d_i / n_i, as Rosner's definition), so pC
  and pE differ when a control is censored at the first time (0.5 instead of 0.25 for one event and one censoring among
  four). rStats.js uses d_1 / n_1; the other rows, delta and the event table are R's.`
- ja: `- **パイロットデータの powerCT と ssizeCT:** powerSurvEpi は対照群の最初の時間の lambda で、その時間の打ち切りを
  失敗として数えます ((d_1 + c_1) / n_1。以降の時間は Rosner の定義どおり d_i / n_i)。そのため、対照が最初の時間に
  打ち切られると pC と pE が違います (4 人中イベント 1・打ち切り 1 で 0.25 でなく 0.5)。rStats.js は d_1 / n_1 を使い、
  ほかの行、delta、イベント表は R と同じです。`
- 根拠: `experiments/feat135-diag3-pilotct1.R`、`test/powerSurvEpi2.test.ts`。報告するならユーザーが別 LLM で。

**NEW-diag3-4** (r-bug、既存 D0663 への追記を推奨) exact2x2 の powerPaired2x2、errbound = 0 で pb > pc
- en (D0663 に足す文): `With pb > pc the errbound = 0 value is far from the exact power (pb = 0.3, pc = 0.1: 0 at
  npairs = 6, 0.0422 at 17, where the exact power, R's value with pb and pc swapped and R's errbound = 1e-12 give
  0.000729 and 0.12935).`
- ja: `pb > pc では errbound = 0 の値は正確な検出力から大きく外れます (pb = 0.3、pc = 0.1 で npairs = 6 のとき 0、17 の
  とき 0.0422。正確な検出力、pb と pc を入れ替えた R の値、R の errbound = 1e-12 はいずれも 0.000729 と 0.12935)。`
- 根拠: `experiments/feat135-diag3-mcnemar1.R`、`test/ssPaired2x2.test.ts`。既存の報告 R039 と同じ不具合の別の現れの
  可能性 (追記の要否はユーザーの判断)。

**NEW-diag3-5** (r-inaccurate と design-choice) epiR の epi.sssimpleestc
- en: `- **epiSssimpleestc:** with N, epiR uses Levy and Lemeshow's z² N σ² / (z² σ² + (N − 1) ε²) (not the help's
  n / (1 + n / N)), as rStats.js; without N it uses the same formula with N = 10^7 (34.5730133 where z² σ² / ε² =
  34.5731294), and rStats.js the infinite population (3e-6 relative; the same rounded sizes in the fixture).`
- ja: `- **epiSssimpleestc:** N があるとき epiR は Levy と Lemeshow の z² N σ² / (z² σ² + (N − 1) ε²) を使い (ヘルプの
  n / (1 + n / N) ではない)、rStats.js も同じです。N がないとき epiR は同じ式に N = 10^7 を入れ (z² σ² / ε² =
  34.5731294 に対して 34.5730133)、rStats.js は無限母集団の式を使います (相対 3e-6。fixture では丸めた値は同じ)。`

**design-choice の追加の案**
- `ssizePaired2x2`: en `Not an R function (exact2x2 has only the power): the first n whose exact power reaches the
  target; the power is not monotone in n.` / ja `R の関数ではありません (exact2x2 には検出力しかありません)。正確な
  検出力が目標に届く最初の n で、検出力は n について単調ではありません。`
- 交互作用の 3 形を 1 関数に (R の 6 関数)、パイロットの Epi で定数の x がエラー (R は NA): 軽微。

## 7. CHANGELOG の案 (英語)

```
### Added

- `survivalROC`: survivalROC's nearest-neighbour estimator (`method: "NNE"`, R's default) with `span` and both windows
  or `lambda`; the method is "NNE" when `span` or `lambda` is given.
- `powerCT`, `ssizeCT`, `powerEpi`, `ssizeEpi`, `numDEpi`: the pilot-data forms (powerSurvEpi's `powerCT`, `ssizeCT`,
  `powerEpi`, `ssizeEpi`, `numDEpi`), a pilot data set as the first argument; the CT forms return the life tables (the
  first time's failure probability as Rosner's definition; see the differences from R).
- `powerEpiInt`, `ssizeEpiInt`: power and sample size for an interaction of two binary covariates in a Cox model
  (powerSurvEpi's `powerEpiInt.*`, `ssizeEpiInt.*`, `powerEpiInt2`, `ssizeEpiInt2`).
- `powerStratify`, `ssizeStratify`: the stratified log-rank test (powerSurvEpi's `power.stratify`,
  `ssize.stratify`; the power solved exactly).
- `ssizePaired2x2`: the smallest number of pairs reaching a power with the exact McNemar test.
- `epiSssimpleestb`, `epiSssimpleestc`: sample sizes to estimate a proportion (with an imperfect test) or a mean by
  simple random sampling (epiR's `epi.sssimpleestb`, `epi.sssimpleestc`).
```

## 8. README・ROADMAP の更新の案

- README.md「Survival analysis」の「time-dependent ROC (timeROC, survivalROC; 1.19.0)」を「(timeROC, survivalROC with
  the KM and nearest-neighbour estimators; 1.19.0, NNE 1.35.0)」に。README.ja.md も同様。
- README の検出力の行 (powerSurvEpi・epiR・exact2x2 のある所): powerSurvEpi に「(also the pilot-data, interaction and
  stratified forms)」、epiR に「`epi.sssimpleestb/c`」、exact2x2 に「(and a sample-size search)」。
- ROADMAP.md「Left out by decision」:
  - Sample size の行 (「epiR's other families, McNemar's sample-size search, powerSurvEpi's pilot-data, interaction and
    stratified forms, ...」) を「epiR's other families (`epi.sscompb/c`, cohort, case-control, cross-sectional,
    cluster, stratified, diagnostic, surveillance), powerSurvEpi's `powerEpiCont`/`ssizeEpiCont` and
    `powerConLogistic.*`」に (ph2single と群逐次は diag・diag2 の案どおり削る)。
  - Time-dependent ROC の行「the nearest-neighbour estimator of survivalROC」を削る (行ごと削除。`entry` が残るなら
    「survivalROC's `entry`」)。
  - 診断の精度と一致の行の TOSTER の `boot_t_TOST` は残す (diag2 の案のまま)。
- ROADMAP.ja.md も同じ (「epiR のほかの族 (`epi.sscompb/c`、コホート、症例対照、横断、クラスター、層別、診断、
  サーベイランス)、powerSurvEpi の `powerEpiCont`/`ssizeEpiCont` と `powerConLogistic.*`」、時間依存 ROC の最近傍推定量を削る)。

## 9. 確認

- `npx tsc --noEmit -p tsconfig.json`: エラー 0。
- `npx --yes typedoc@0.28.20 --emit none`: 警告 0 (EpiIntCovariates の各メンバーに説明を付けて 11 件を解消)。
- `node scripts/api-ja-extract.mjs`: 未訳 0・stale 0。
- `node scripts/option-keys.mjs --dry-run`: 変更 0 (`--write` で survivalROC と新関数のキーを生成済み)。
- `node scripts/r-index.mjs` の再生成: `docs/r-functions.md`・`docs/ja/r-functions.md` を更新 (再実行で差分なし)、
  `test/rIndexDoc.test.ts`・`test/rNames.test.ts` 通過。
- 全体の `npx vitest run`: 820 ファイル中 816 通過、8551 試験通過・34 skip・4 失敗。そのうち 2 件は直した
  (`test/categories.test.ts`: 多重定義の 2 つ目にも `@category` を付けていた → 1 つ目だけに。
  `test/survivalRocNneEdge.test.ts` の速さ: 並列実行の負荷で 2 万人が 17 秒 → 1 万人・8 秒に (単独で約 0.8 秒))、直した
  2 ファイルを流し直して通過。残る 2 件: `test/demo.test.ts` の「CHANGELOG に新しい名前がある」(想定どおり、統合で通る)と
  `test/fuzz135-realdata.test.ts` の 120 秒のタイムアウト (並列実行の負荷。単独では 51 秒で通過。私の変更の関数は
  使っていない)。

## 10. コミットの一覧 (dev/diag-1.35、33ef7aee の後)

```
78385bc6 1.35.0 diag3: survivalROC's nearest-neighbour estimator (method NNE, span with both windows, lambda), its neighbourhoods read from survivalROC's output on designed inputs (the symmetric window reflected on the marker's scale, lambda's neighbours where the Gaussian weight does not underflow); 109 cases to 1e-13
0bda3c27 1.35.0 diag3: powerSurvEpi's interaction (powerEpiInt, ssizeEpiInt), stratified (powerStratify, ssizeStratify) and pilot-data forms (powerCT, ssizeCT, powerEpi, ssizeEpi, numDEpi overloads; R's first-time lambda counts censorings, not followed), ssizePaired2x2 (exact McNemar search; R's errbound 0 wrong when pb > pc), epiSssimpleestb/c (epiR's simple estimation; R's N = 1e7 without N)
a52436b9 1.35.0 diag3: boot_t_TOST probed again with TOSTER's vignette robustTOST read (two-sample two-sided p identified, bound thresholds and the one-sample statistic not: still left out); smoothRoc#summary's Japanese text without the inline code the English lacks
(この報告、EpiIntCovariates の説明、多重定義の @category、NNE の速さの試験のコミット)
```
