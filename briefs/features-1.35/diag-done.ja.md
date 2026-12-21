# 1.35.0 診断の精度と一致・生存時間解析・検出力の残り: 報告

作業ツリー `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/wt/diag` (ブランチ dev/diag-1.35、土台 `e0bd8b01`)。
R 4.6.2 (survival 3.8-12、cmprsk、pROC 1.19.1、epiR、clinfun)。乱数のない実験は `rstats-oracle:4.6.2`、乱数・当てはめの
oracle の一部は `rstats-oracle-amd64:4.6.2`。クリーンルーム: R・survival・cmprsk・pROC・epiR・clinfun のソースは読んで
いません。ヘルプ (`feat135-diag-help1.R`、`help2.R`、`ph2single1.R` の先頭) と公開関数の出力と論文 (Therneau and
Grambsch 2000、Fine and Gray 1999、Venkatraman and Begg 1996、Venkatraman 2000、Hand and Till 2001、Hanley 1988、
Zou, Hall and Shapiro 1997) だけです。試行錯誤の記録は `experiments/feat135-diag-log.md` (時系列、外れた試みも)。

範囲の優先順 1 (生存) と 2 (診断の精度) はすべて終わりました。3 (一致) は許可・設計の問題で進めず (5 節)、4 (検出力) は
`ph2single` だけ終えました。

## 1. 足した関数・オプション

| 対象 | 追加 | R |
|---|---|---|
| `coxphResiduals(fit, { type, weighted, collapse })` (新規、`/tests`) | スコア残差・dfbeta・dfbetas (層・重み・計数過程・cluster・offset・init)。`collapse: true` で cluster (または計数過程の行列形式の `id`) ごと、配列でラベルごとの合計 (行は R と同じくラベルを並べた順)。型 `CoxphResidualType`・`CoxphResidualsOptions` | `residuals.coxph()` |
| `survfit` (行列・式の形) | `scale`: `time`・`rmean`・`seRmean`・`median`・表の rmean 以降の列を割る | `summary.survfit(scale)`・`print.survfit(scale)` |
| `crr` | `cengroup` (打ち切りの群ごとの KM、群の最後の時点の後は重み 0、分散の打ち切り項も群ごと) | `crr(cengroup)` |
| `rocTest` | `method: "venkatraman"` (対応あり Venkatraman and Begg 1996、対応なし Venkatraman 2000、R と同じ乱数列) | `roc.test(method = "venkatraman")` |
| `multiclassRoc(response, predictor, { levels, direction })` (新規) | Hand and Till の多クラス AUC。説明変数 1 つ、またはクラス名の列のオブジェクト (スコア)。型 `MulticlassRocOptions`・`MulticlassRocPair`・`MulticlassRocResult` | `multiclass.roc()` |
| `smoothRoc(curve, { method, n, bw, adjust, kernel })` (新規) | 二正規 (閉じた形の AUC) とカーネル密度。型 `SmoothRocOptions`・`SmoothRocResult` | `smooth.roc()` |
| `ciCoords(curve, x, { ret, bestMethod, bestWeights, bestPolicy, confLevel, bootN, bootStratified })` (新規) | 閾値または `"best"` での座標のブートストラップ区間 (R と同じ乱数列)。型 `CiCoordsOptions`・`CiCoordsResult`・`CiCoordsRet` | `ci.coords(input = "threshold")` |
| `diagnosticTests` | 結果に `youden` (Youden 指数) と `nnd` (診断に必要な人数) を区間付きで | `epi.tests` の youden・nndx |
| `ph2single(pu, pa, ep1, ep2, { nsoln, nmax })` (新規、`/tests`) | 正確な 1 段階の第 II 相デザイン。型 `Ph2singleOptions`・`Ph2singleDesign`・`Ph2singleResult` | `clinfun::ph2single()` |

内部: `fitCoxph` の 5 番目の引数を `collectResiduals` にし (頑健分散なしでも残差を計算)、`keep` を返す。coxph の当てはめごとに
残差用の入力を `COX_RESIDUAL_INPUTS` に保存 (frailty・tt() の当てはめは「未対応」の印)。`survFrame` に `clusterLevels`。
`roc.ts` の `labelOf`・`sortedLevels` を export。新しいファイル `src/models/coxphResiduals.ts`、`src/htest/rocVenkatraman.ts`、
`multiclassRoc.ts`、`smoothRoc.ts`、`ciCoords.ts`。

## 2. Choices と決め方

すべて「推奨どおりに決めた (ユーザーの確認待ち)」。詳細は各挙動の文書の 1.35.0 の節 (`oracle/coxph2-behaviour.md`、
`survfit2-behaviour.md`、`competing-behaviour.md`、`roc-behaviour.md` (4 節)、`samplesize-behaviour.md`)。

1. **coxphResiduals の API**: `survregResiduals` と同じ形で `type` は必須 (R の既定 "martingale" をまだ持たないため)。
   martingale・deviance・schoenfeld・scaledsch・partial は今回入れていない (まとめて足し、そのとき既定を "martingale" に、を推奨)。
   1 列でも常に行の配列 (R は 1 共変量でベクトル)。
2. **残差の対象**: 行列・式の形の coxph。frailty・tt() の当てはめは RangeError (R の frailty は罰則付きの当てはめの分散、
   tt() は R がエラー)。
3. **collapse**: `true` または、データの行数か使った行数の長さのラベル配列 (R は使った行数だけ。JS の利用者はデータの長さを
   持つため両方)。結果の行はラベルを並べた順 (R のヘルプは「出会った順」と書くが、出力は並べた順。cluster() は因子の水準の順)。
   欠測ラベルはエラー。
4. **dfbeta の分散**: モデルに基づく分散 (頑健な当てはめでは `naiveVar`)。R の出力で確認 (頑健分散とは 47% 違う)。
5. **survfit の scale**: 以前の決定 6 (提供しない) を変えてオプションに。結果が fit と summary を兼ねるので `time` も割る。
   正の有限数以外は RangeError (R は 0・負・Inf を受け付けて無意味な時間)。survfitCoxph には足していない。
6. **crr の cengroup**: 以前の決定 8 (エラー) を変えて対応。係数・対数擬似尤度・スコア・情報行列・残差・基準ハザードは cmprsk
   と同じ (1e-12)。**分散は cmprsk と違う正しい線形化** (NEW-diag-1、下)。群が交わらないときと 1 群のときは R と一致。
7. **Venkatraman の検定**: 以前の決定 9 (なし) を変えて対応 (対応あり・なし)。対応なしの症例の割合は (m₁ + m₂)/(N₁ + N₂)
   (pROC は (m₁ + m₂)/(2N₁)、NEW-diag-2)。説明変数は向きによらずそのまま (pROC と同じ。向きが違えば pROC の警告)。推定値は
   2 つの AUC のまま (pROC は推定値なし)。
8. **multiclassRoc**: 以前の決定 12 の「多クラス」を対応に。スコアはクラス名の列のオブジェクト。`percent`・式の形・対の roc
   への他のオプション (部分 AUC) は出さない。
9. **smoothRoc**: "binormal" と "density" (帯域幅は rStats.js の density の "nrd0"・"nrd" と数)。"fitdistr"・"logcondens"、
   密度の直接指定、平滑化曲線の ciAuc・rocTest は出さない。
10. **ciCoords**: input は "threshold" だけ (閾値か "best")。`ret` は coords の列名 (`closestTopleft`、`lrPos`、`lrNeg`)。
    "best" の同順位は coords と同じく厳密 (NEW-diag-3)。"omit" はヘルプどおり反復を除いて警告 (pROC は列がずれる)。
    層別しないブートストラップで群の欠ける反復は警告付きで除く (ciAuc と同じ。pROC はエラー)。`ci.thresholds`・`ci.se`・
    `ci.sp` は出さない。
11. **diagnosticTests の Youden・NND**: epiR の限界 (se と sp の限界の和。被覆確率の保証なし) を文書に書いて追加。推定値は
    計数から 1 回の丸め、限界は se + (sp − 1)。
12. **ph2single**: 設計を `{ n, r, typeIError, typeIIError }` の配列で。第 1 種の過誤は上側確率そのもの (R の 1 − pbinom
    を模倣しない)。`pu ≥ pa`・過誤が (0, 1) の外は RangeError (R は返らない)。`nmax` (既定 5000) で探索を止め、設計がなければ
    Error、`nsoln` より少なければ警告。

## 3. R との照合の結果

| 試験 (fixture、oracle) | 内容 | 結果 |
|---|---|---|
| `test/coxphResid.test.ts` (`coxphResid`、`oracle/coxphresid.R`、64 件) | ovarian・lung (欠測あり)・heart。Efron・Breslow、重み (整数・非整数、weighted 両方)、層、cluster と collapse、計数過程、offset、init + iter.max 0、因子、縮退列、事象なし、1 共変量、任意ラベルの collapse、長さ違いの collapse | すべて列の最大値に対して 1e-10 以内 (行が事象時点で一度もリスクにない所は R が 1e-17、rStats.js は 0)。collapse の行の順も一致 |
| `test/survival2.fixture.test.ts` (既存 `survfit2` の scale の件) | rmean 5、scale 2 | 表は R と一致、`time` は R の時間の 1/2 |
| `test/crrCengroup.test.ts` (`crrCengroup`、`oracle/crrcengroup.R`、amd64、9 件) | 2・3 群、群をまたぐ同時刻の失敗、1 失敗だけの群、交わらない群、1 群 | 係数・尤度・スコア (情報行列に対して)・情報行列・残差・基準ハザードは 1e-12。分散は参照 (正しい線形化) と 1e-12。fixture の `rCheck` で、R の分散が「群自身の失敗だけ」の式で 4e-16 まで再現できることを確認 |
| `test/competingRisks.test.ts` (既存 `crr` の cengroup 3 件) | | 分散以外は R と一致 (以前は全体を飛ばしていた) |
| `test/rocTest.test.ts` (既存 `rocTestBoot` の Venkatraman 6 件、新規 `rocVenkatraman`、`oracle/rocvenkatraman.R`、17 件) | 対応あり (向き違い、同順位、欠測、bootN 1、controls/cases の形)、対応なし (同じ大きさ・違う大きさ・向き違い) | 統計量・p 値・呼び出し後の乱数 (`next`) が 1e-13 で一致。大きさの違う対応なしの件は参照 (正しい割合。R のスクリプト自身の実装で、pROC の割合では pROC を厳密に再現: refCheck 0) と一致し、rStats.js の内部関数に pROC の割合を渡すと R の値と乱数を再現 (10 件) |
| `test/multiclassRoc.test.ts` (`multiclassRoc`、`oracle/multiclassroc.R`、23 件) | 説明変数 1 つ (向き、水準の指定と並べ替え、欠測、数値のクラス、1 観測のクラス)、スコア (向き、列の並べ替え、同順位、クラスの欠けと余分な列) とエラー | AUC と対ごとの AUC が 1e-15、クラスと対の順、警告、エラーが一致 |
| `test/smoothRoc.test.ts` (`smoothRoc`、`oracle/smoothroc.R`、22 件) | 二正規と密度 (4 データ、向き ">"、n 100、bw 数値・"nrd"、adjust、カーネル 2 種) とエラー | 全点 1e-13 (絶対)、AUC と係数 1e-13 (相対) |
| `test/ciCoords.test.ts` (`ciCoords`、`oracle/cicoords.R`、16 件) | 閾値 (層別・非層別・水準・向き ">"・データの外)、"best" (stop・omit・random、closest.topleft、重み) | 閾値の件と同順位が一致する "best" の件は限界・中央値・`next` が R と 1e-13。"omit" と同順位を見落とす "random" の 4 件は参照 (厳密な同順位で R のブートストラップを書いたもの。pROC と同順位が一致する件で refCheck 0) と一致 |
| `test/diagnosticTests.test.ts` (既存 `epiTests`) | youden・nndx の行 (117 件) | se・sp の限界が既に違う件 (Jeffreys の端、Clopper-Pearson の直接計算) と epiR の (se + sp) − 1 の丸め (絶対 2^-52) を除いて 1e-13 |
| `test/ph2single.test.ts` (`ph2single`、`oracle/ph2single.R`、9 件) | 既定、nsoln 10・3・1・4・2、小さい α (1e-4)、大きな n (549)、pu = 0、pa = 1 | (n, r) の並びが一致、第 2 種の過誤は 1e-13、第 1 種は R か参照 (上側確率) と 1e-13 |

## 4. 端の点検

点検済み (`test/diag135SurvivalEdge.test.ts`、`test/diag135RocEdge.test.ts`、各試験の末尾):

- coxphResiduals: 行列と式の形の一致、共変量 ×2^±500・×1e±150 (スコア残差は比例、dfbeta は反比例、dfbetas は不変、1e-12)、
  共変量 +1e6 (1e-8)、重み ×1e±200 (同じ係数で。スコア不変、重み付きスコアと dfbeta の比例、dfbetas ×√k)、cluster で集めた
  dfbeta の積和が頑健分散 (1e-12)、欠測行、事象なし (0 と NaN)、定数の共変量 (縮退: dfbeta 0、dfbetas NaN)、エラー (type、
  weighted、coxph 以外、tt()、frailty)、5000 行で 2 秒以内 (スコア残差の和 ≈ 0)。
- survfit scale: 1e-300・2^-1000・365.25・1e300 で時間と rmean が割られ、曲線と累積ハザードは不変。0・負・Inf・NaN は
  RangeError、文字列は TypeError。
- crr cengroup: ラベルの付け替え・行の並べ替え (1e-9)、1 群はビット単位で群なしと同じ、時間 ×2^±40、欠測ラベルの行の除外、
  長さ違いのエラー、打ち切りのない群。
- Venkatraman: 説明変数の単調変換 (×1e±300、exp、一次変換) で統計量と p 値が不変、同じ説明変数どうしで E = 0・p = 1、定数の
  説明変数、対応なしで曲線を入れ替えても統計量が同じ (正しい割合は対称)、1 対照、bootN 1、両側以外・部分 AUC・bootN 0 の
  エラー、2000 観測 × 500 置換で 3 秒以内。
- multiclassRoc: 単調変換とクラスの付け替え、向き "<" と ">" の和が 1、全スコア同値で 0.5、エラー、20 クラス 2000 観測
  (190 対) で 2 秒以内。
- smoothRoc: 二正規は単調変換で不変、密度は ×2^±900 で 1e-14、+1e6 で 1e-9、n = 2、完全な曲線 (二正規はエラー、密度は可)、
  エラー、5000 観測 n 4096 で 2 秒以内。
- ciCoords: ×1e300 で座標が同じ、水準 1 と bootN 1、エラー、200 観測 2000 反復の "best" で 4 秒以内。
- ph2single: pu ≥ pa、ep1 0、nmax 不足 (エラーと警告)、pu 0.2・pa 0.21 (n 約 4000) で 3 秒以内。

点検で見つけたもの (今回の範囲の外なので直していない):

- **BUG-diag-1**: `crr` は共変量の尺度に不変でない。共変量 ×1e-150 で係数 0 (R も 0。正しくは 1.289e150)、2 共変量 ×1e150 で
  rStats.js は特異行列のエラー (`experiments/feat135-diag-surv2.txt`)。cengroup の有無によらない。
- **BUG-diag-2**: `coxph` で重みを ×1e200 すると反復が 4 回から 3 回になり係数が 1e-8 ずれる (R はそこで "infinite argument
  in coxph.wtest" のエラー、×1e-200 で NA)。収束の判定が重みの尺度に依存している可能性。

未点検:

- coxphResiduals の大きな共通の時間・時間の尺度 (2^±600)、同順位の多い計数過程での collapse、多数の層。
- crr cengroup の共変量の尺度 (BUG-diag-1 のため) と大きな n の速さ (分散の計算は O(n² × 失敗時点) のまま。n 数百まで)。
- Venkatraman の対応なしの重い同順位と大きな n、乱数列の長さの R との照合は fixture の範囲だけ。
- smoothRoc の密度で重い同順位と外れ値 (帯域幅が極端に小さい・大きいとき)。
- ciCoords の非層別で "best" + "omit"、ret の lrPos・lrNeg・closestTopleft の R との照合 (closest.topleft は 1 件だけ)。
- ph2single の nsoln が非常に大きいとき。

## 5. 残ったもの

範囲 3 (一致):

- **mcr の `PaBaLarge`・`LinReg`・`WLinReg`・`PBequi`・`TS`、TOSTER の `log_TOST`・`wilcox_TOST`・`boot_t_TOST`**: mcr と
  TOSTER は oracle のイメージにはあるが、`scripts/r-experiment-check.mjs` の ALLOWED_PACKAGES にない。指示どおり使っていない
  (ヘルプを読む実験も検査で落ちる)。**両方を ALLOWED_PACKAGES と REFERENCE_FUNCTIONS に足すかはユーザーの判断**。
- **欠測した評価のある `ICC`**: psych は lme4 の REML (交差した変量切片) の分散成分から平均平方を作る
  (`oracle/methodcomparison-behaviour.md` 3.1)。rStats.js の `lmer` を使えば作れるが、ICC は `/tests` (全部入りの
  `dist/rstats.js`) にあり、混合モデルを全部入りに含めない決定 (2026-11-05) に反する。(a) 2 成分の交差モデル専用の小さな
  REML を `/tests` に書く、(b) 欠測ありの ICC だけ `/mixed` に置く、(c) 見送る、の判断が要る (推奨は (a)。行と列の 2 つの
  分散比の最小化で、データが小さければ密行列で足りる)。
- **回帰に基づく一致限界・反復測定の一致限界**: 対応する R の関数 (SimplyAgree・MethComp・blandr) がイメージにも許可にもない
  (以前の決定 3 と同じ)。式は論文 (Bland and Altman 1999、2007) からすぐ書けるが、照合は base R の lm/aov で式を計算するだけ
  になる。SimplyAgree を足すかの判断を推奨。

範囲 4 (検出力) のうち未着手: epiR のほかの族、McNemar の検定のサンプルサイズの探索、powerSurvEpi のパイロットデータ・交互作用・
層別の形、群逐次デザイン (clinfun の `gsdesign.binomial`・`gsdesign.normal`・`gsdesign.survival` は許可済みなので R と照合
できる)、survivalROC の最近傍の推定量 (survivalROC は許可済み)。

その他:

- `coxphResiduals` の martingale・deviance・schoenfeld・scaledsch・partial、survfitCoxph の `scale`、`ci.thresholds`・`ci.se`・
  `ci.sp`、pROC の coords の input "sensitivity"/"specificity" (ciCoords もそれに依存)、smooth の "fitdistr"。
- `demo.test.ts` の `NOT_IN_DEMO_YET` に `coxphResiduals`・`multiclassRoc`・`smoothRoc`・`ciCoords`・`ph2single` を足したので、
  CHANGELOG の Unreleased に名前が入るまで「CHANGELOG に新しい名前がある」の検査が落ちる (統合で通る)。
- 実験の途中で ph2single の R が返らない入力 (pu > pa、ep1 = 0) で 2 回止まった。自分のコンテナだけを止めた (もう 1 体の
  エージェントのコンテナには触れていない)。

## 6. 差異 DB の本文の案

節: NEW-diag-1 は「Survival analysis」(「生存時間解析」)、NEW-diag-2・3 は「Diagnostic accuracy」(「診断の精度」) を想定。

**NEW-diag-1** (r-bug、報告するならユーザーが別 LLM で)

- en: `- **crr with cengroup, the variance:** cmprsk's censoring term of a censoring group counts only that group's own
  failures in the risk-set means it differentiates (q of the group summed with d_g(u), the group's failures at u,
  reconstructed from crr's var to 4e-16 on nine data sets). The score's risk-set mean at a failure time depends on the
  group's censoring curve through the weights of the group's competing events whatever the group of the failure, so
  the linearisation needs all failures d(u). rStats.js uses d(u); the two agree with one group, or when the groups'
  times do not interleave, and differ by 0.03% to 1.5% in the fixture's other cases. The coefficients and everything
  else are cmprsk's.`
- ja: `- **cengroup のある crr の分散:** cmprsk は打ち切りの群の項で、微分するリスク集合の平均にその群自身の失敗だけを数えます
  (群の q を、時点 u の群の失敗数 d_g(u) で合計。crr の var から 9 つのデータで 4e-16 まで再現)。失敗時点でのスコアの
  リスク集合の平均は、失敗の群によらず、その群の競合イベントの重みを通じて群の打ち切り曲線に依存するので、線形化には
  すべての失敗 d(u) が要ります。rStats.js は d(u) を使います。1 群のとき、または群の時間が交わらないとき両者は一致し、
  fixture のほかの件では 0.03% から 1.5% 違います。係数ほかは cmprsk と同じです。`
- 根拠: `experiments/feat135-diag-cengroup1.R` 〜 `cengroup4.R` (`.txt`)、`oracle/crrcengroup.R` の rCheck、
  `test/crrCengroup.test.ts`。

**NEW-diag-2** (r-bug、既知の「Easy to get wrong 10」を差異 DB に)

- en: `- **roc.test's unpaired Venkatraman test:** pROC pools the proportion of cases as (m₁ + m₂)/(2 N₁) instead of
  (m₁ + m₂)/(N₁ + N₂), so with curves of different sizes the statistic depends on which curve is first (0.1920 and
  0.1639 for the two orders of one pair; 0.1866 for both with the right proportion). rStats.js uses (m₁ + m₂)/(N₁ +
  N₂); with N₁ = N₂ the values are pROC's.`
- ja: `- **roc.test の対応のない Venkatraman の検定:** pROC は症例の割合を (m₁ + m₂)/(N₁ + N₂) でなく (m₁ + m₂)/(2 N₁) で
  まとめるため、大きさの違う曲線ではどちらを先に渡すかで統計量が変わります (ある 1 組の 2 つの順で 0.1920 と 0.1639。正しい
  割合ではどちらも 0.1866)。rStats.js は (m₁ + m₂)/(N₁ + N₂) を使います。N₁ = N₂ なら pROC と同じ値です。`
- 根拠: `oracle/rocvenkatraman.R` の reference と refCheck、`test/rocTest.test.ts`。

**NEW-diag-3** (r-bug と既存の design-choice の延長)

- en: `- **ci.coords at the best threshold:** with best.policy = "omit" pROC misaligns the replicates (the warning "'drop'
  argument will be ignored", a specificity interval [0.5, 1, 8]); rStats.js leaves the replicate out with the warning
  "NA value(s) produced during bootstrap were ignored.", as pROC's help says. The ties of the best threshold are found
  exactly, as in coords, so a replicate where pROC's rounded criterion misses a tie can give another threshold
  ("random": a lower limit −0.229 instead of −0.31 in one case). A non-stratified replicate without controls or cases
  is left out with the same warning (pROC stops, as in ci.auc).`
- ja: `- **最良の閾値での ci.coords:** best.policy = "omit" で pROC は反復の列をずらします (警告 "'drop' argument will be
  ignored"、特異度の区間 [0.5, 1, 8])。rStats.js はヘルプのとおりその反復を除き、警告 "NA value(s) produced during bootstrap
  were ignored." を返します。最良の閾値の同順位は coords と同じく厳密に見つけるため、pROC の丸めた基準が同順位を見落とす
  反復では別の閾値になることがあります ("random" のある件で下限 −0.31 に対して −0.229)。層別しない反復で対照か症例が
  ないものは同じ警告で除きます (pROC は ci.auc と同じく停止します)。`
- 根拠: `oracle/cicoords.R` の reference と refCheck、`test/ciCoords.test.ts`。

**design-choice の追加の案** (既存の項目に足すか新規)

- `diagnosticTests` の Youden・NND: en `Youden's index and the NND have epiR's limits (sums of the limits of se and
  sp); the limits are se + (sp − 1), where epiR's (se + sp) − 1 rounds to an absolute 2^-52.` / ja `Youden 指数と NND の
  限界は epiR のもの (se と sp の限界の和) です。限界は se + (sp − 1) で計算し、epiR の (se + sp) − 1 は絶対 2^-52 に
  丸まります。`
- `ph2single`: en `The type I error is the binomial upper tail (clinfun's 1 − pbinom loses digits below 1e-4); inputs
  without a design (pu ≥ pa, ep1 = 0), for which clinfun does not return, are errors.` / ja `第 1 種の過誤は二項分布の
  上側確率です (clinfun の 1 − pbinom は 1e-4 より下で桁を落とします)。clinfun が返らない、デザインのない入力 (pu ≥ pa、
  ep1 = 0) はエラーです。`
- `survfit` の scale (0・負の scale を拒む)、`coxphResiduals` の collapse (データの長さのラベルも受け付ける) は design-choice
  の候補 (軽微)。

## 7. CHANGELOG の案 (英語)

```
### Added

- `coxphResiduals` (`/tests`): the score, dfbeta and dfbetas residuals of a coxph fit (survival's `residuals.coxph`),
  with strata, weights (`weighted`), counting-process data and clusters; `collapse` sums them over the fit's clusters
  or over given labels (the cross-product of the collapsed dfbeta residuals is the robust variance).
- `survfit`: `scale`, which divides the times, the restricted mean and its standard error and the medians, as
  `summary.survfit(scale)`.
- `crr`: `cengroup`, censoring distributions estimated within groups (cmprsk's weights); the variance counts every
  failure in each group's censoring term (cmprsk counts only the group's own; see the differences from R).
- `rocTest`: `method: "venkatraman"`, Venkatraman's permutation tests of the equality of two ROC curves, paired and
  unpaired, with R's random stream (the unpaired test pools the proportion of cases over both curves; pROC divides by
  twice the first curve's size).
- `multiclassRoc`: Hand and Till's multi-class AUC from one predictor or from scores per class (pROC's
  `multiclass.roc`).
- `smoothRoc`: binormal and kernel-density smoothing of a ROC curve (pROC's `smooth`).
- `ciCoords`: bootstrap intervals of the coordinates of a ROC curve at given thresholds or at the best threshold
  (pROC's `ci.coords`), with R's random stream.
- `diagnosticTests`: Youden's index and the number needed to diagnose, with epiR's limits.
- `ph2single`: exact single-stage phase II designs (clinfun's `ph2single`).
```

## 8. README・ROADMAP の更新の案

- README.md の表「Diagnostic accuracy and agreement」: `roc.test` の後に「(DeLong, bootstrap and Venkatraman)」、
  「`multiclass.roc`, `smooth`, `ci.coords` (1.35.0)」を足す。README.ja.md も同様に「`roc.test` (DeLong、ブートストラップ、
  Venkatraman)」「`multiclass.roc`・`smooth`・`ci.coords` (1.35.0)」。
- README の「Survival analysis」: `coxph` の後に「(score and dfbeta residuals)」、cmprsk の `crr` に「(with `cengroup`)」。
- README の検出力の行 (clinfun の `ph2simon` のある所) に `ph2single`。
- ROADMAP.md の「Left out by decision」:
  - Survival: 「`survfit`'s `scale`, `crr`'s `cengroup`, the score and dfbeta residuals of `coxph`」を
    「the martingale, deviance and Schoenfeld residuals through `coxphResiduals` (the score and dfbeta residuals are in
    1.35.0); `scale` of the curves of a Cox fit」に置き換える。
  - Diagnostic accuracy and agreement: 「pROC's Venkatraman test, smoothed curves, multiclass curves, intervals of
    coordinates. Youden's index interval.」を削り、「pROC's `ci.thresholds`, `ci.se`, `ci.sp`, the inputs
    sensitivity/specificity of `coords` and `ci.coords`, smoothing by `fitdistr`/`logcondens`」を足す。残す: 回帰に基づく・
    反復測定の一致限界、mcr の 5 つ、欠測のある ICC、TOSTER の 3 つ (理由: パッケージが許可されていない、全部入りの束に
    混合モデルを入れない決定)。
  - Sample size: 「`ph2single`」を削る。
- ROADMAP.ja.md も同じ変更 (「生存時間解析: `coxphResiduals` の martingale・deviance・Schoenfeld 残差 (スコア残差と dfbeta 残差は
  1.35.0)、Cox の当てはめの曲線の `scale`」、「診断の精度と一致: pROC の `ci.thresholds`・`ci.se`・`ci.sp`、`coords`・
  `ci.coords` の input sensitivity/specificity、`fitdistr`/`logcondens` による平滑化」、サンプルサイズから `ph2single` を
  削る)。

## 9. 確認

- `npx tsc --noEmit -p tsconfig.json`: エラー 0。
- `npx --yes typedoc@0.28.20 --emit none`: 警告 0 (最後のコミットの後にも確認)。
- `node scripts/api-ja-extract.mjs`: 未訳 0・stale 0 (survival-analysis.json、hypothesis-tests.json、
  effect-sizes-and-power.json に追加)。
- `node scripts/option-keys.mjs --write`: 生成ブロックを更新 (新しい関数とオプション)。
- `docs/r-functions.md`・`docs/ja/r-functions.md` を再生成 (日本語の説明は `docs/ja/r-functions.json`)。
- `test/comparisons.json` に `coxphResiduals`・`multiclassRoc`・`smoothRoc`・`ciCoords`・`ph2single` と crr の新しい試験。
- 全体の `npx vitest run`: 808 ファイル中 807 通過、8288 試験通過・34 skip。落ちるのは `test/demo.test.ts` の
  「`coxphResiduals` is not new in CHANGELOG.md's Unreleased section」の 1 件だけ (NOT_IN_DEMO_YET に足した新しい export が
  CHANGELOG にまだ無いため。CHANGELOG は変えない指示なので統合で通る)。

## 10. コミットの一覧 (dev/diag-1.35)

```
93d89540 1.35.0 diag: coxphResiduals (score, dfbeta, dfbetas; weighted, collapse), survfit's scale, crr's cengroup (cmprsk's fit; the variance with every failure in the censoring term, NEW-diag-1), checked against survival 3.8-12 and cmprsk
e3bf8c73 1.35.0 diag: Venkatraman's paired and unpaired tests in rocTest (pROC's draws and ranks; the unpaired pooled proportion of cases over both curves, NEW-diag-2)
5ac71bf4 1.35.0 diag: multiclassRoc (Hand and Till's multi-class AUC, one predictor or scores per class, as pROC's multiclass.roc); Youden's index and the number needed to diagnose in diagnosticTests (epiR's limits)
072813a2 1.35.0 diag: smoothRoc (pROC's binormal and density smoothing: the closed-form binormal AUC, the density curve from the sums above each grid point)
2e359861 1.35.0 diag: ciCoords (pROC's ci.coords at thresholds or the best threshold; exact ties of the best threshold, "omit" leaving the replicate out where pROC misaligns, NEW-diag-3)
70399196 1.35.0 diag: ph2single (clinfun's exact single-stage phase II designs; the type I error from the binomial upper tail; errors where clinfun does not return)
(この報告のコミット)
```
