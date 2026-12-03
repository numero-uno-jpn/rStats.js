# 1.35.0 metafor の残り: 報告

作業ツリー `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/wt/metafor` (ブランチ dev/metafor-1.35、土台 `e0bd8b01`)。
push・tag・Issue はしていない。差異 DB・CHANGELOG・README・ROADMAP は変えていない (下に案)。

範囲 5 項目のうち、優先順の (1) 推定量 PMM・GENQ・GENQM、(4) vcalc の time2・rvars、(3) robust の clubSandwich
(CR2)、(5) rma.glmm の RR・RD・PLN・PR を実装・照合・点検・訳まで済ませた。**(2) rma.mv の `R`・空間・CAR・GEN の
構造・`sparse` は手を付けていない** (「残ったもの」)。

## 足した関数・オプション・型

新しい関数はない (export の関数は増えていないので `NOT_IN_DEMO_YET` は変えていない)。

| どこ | 足したもの | R |
|---|---|---|
| `MetaMethod` (rma) | `"PMM"`、`"GENQ"`、`"GENQM"` | `method` |
| `RmaOptions` | `weights` (利用者の重み。どの推定量でも係数に効く) | `weights` |
| `RmaResult` | `weights` (`number[] \| null`) | `x$weights` |
| `ConfintRmaOptions.type` | `"GENQ"` (GENQ・GENQM の当てはめの既定) | `type = "GENQ"` |
| `RmaControl` | `tol`・`tau2Max` が PMM にも効く | `control` |
| `VcalcOptions` | `time2`、`rvars` (列の配列) | `time2`、`rvars` |
| `RobustRmaOptions` | `clubSandwich` (CR2、Satterthwaite、HTZ) | `clubSandwich = TRUE` |
| `RobustRmaResult` | `vcov` (`"CR0" \| "CR1" \| "CR2"`)。clubSandwich では `ddf`・`QMdf` が Satterthwaite・HTZ | (R の `robust.rma` の中身) |
| `RmaGlmmMeasure` | `"RR"`、`"RD"` (UM.FS・UM.RS)、`"PLN"`、`"PR"` | `measure` (R では試験的) |
| `EscalcMeasure` | `"PLN"`、`"PR"` | escalc の `PLN`・`PR` |

重みを持つ当てはめを受ける関数も重みを使うようにした (R と同じ): `robustRma` (B = C X'A)、`forestPlotData` の
重み (%)、`baujatPlotData` (1 つ抜きの当てはめも重み付き)、`regtest` (当てはめ直しに重み)、`predictRma`
(サンドイッチの共分散から)。

内部: `src/meta/genq.ts` を新設し、`pWeightedChisq` と `genqInterval` を metagen.ts から移した (metagen.ts から
再 export。公開 API は同じ)。GENQ の求根の eigen は対称 QR (`eigen`) で、k = 200 で 3 倍速い。

ついでに直したもの: vcalc の grp1/grp2 の経路 (1.27.0) で重みが 1e200 付近だと積が範囲外で NaN になっていた
(平方根を別々に取る)。vcalc の phi のエラー文を R の "Must specify 'phi' when 'time1' and/or 'time2' is specified."
にした。

## Choices と決め方

すべて **推奨どおりに決めた (ユーザーの確認待ち)**。本文は oracle/meta127-behaviour.md の「Choices of 1.35.0」
(13〜24)。要点:

- 13 `weights` は R と同じくどの推定量でも係数に効く (tau2 は GENQ・GENQM 以外変わらない)。NaN の重みはエラー
  (yi・vi と同じ。R はその研究を除く)、重み 0 は残す (R の値はその研究を除いた当てはめと一致)、全部 0 はエラー。
- 14 PMM・GENQM は根まで解く (PM と同じ、D0666。R の uniroot の既定は eps^0.25 で tau2 が 6e-5 ずれる)。
- 15 PMM の se.tau2 は rStats.js のデルタ法 (PM の D0667 と同じ。R の式は不明、bcg で 8 % 違う)。
- 16 GENQ の区間の端は厳密な根 (R は control tol 1e-13 でも最大 1e-3、乱数のデータで 6e-3 ずれる。独立の Imhof
  積分で rStats.js の方が正しいことを確認: NEW-metafor-1)。
- 17 R の Q_a の分布が崩れる所 (重み 0 か 1e−9 が混じる、k = 200) では R の GENQM が 0・区間が空。rStats.js は
  方程式を解く (自由度 1 では閉じた形、他は P = 1/2 を 1e-12 で確認): NEW-metafor-3。
- 18 confint(type = "GENQ") は GENQ・GENQM の当てはめだけ (R のエラー文)。
- 19 vcalc の rvars で同じクラスタの行が連続しないときはエラー (R は別のクラスタの行を組にした値を返す)。
- 20 vcalc の重み 1e200 付近の修正 (上)。
- 21 robust の clubSandwich は rStats.js が計算する (clubSandwich はどのイメージにもなく出力とは照合できない)。Pustejovsky
  and Tipton (2018) の CR2 (式 7-8、D_j'D_j = Φ_jj)、Satterthwaite (式 11)、HTZ (式 12-13)。外部の読み手による
  clubSandwich 0.7.0 の手順の説明 (experiments/metafor135-chatgpt-answer.md の項目 5) と突き合わせ済み
  (experiments/feat135-cr2-log.md、cr2-done.ja.md): rma の A_j は同じ (独立に書いた説明どおりの式と 6.7e-16)、
  rma.mv の非対角の Θ_j では説明の「Θ_j = L_j L_j'」を論文の L_j'L_j と読む形だけが基準を満たす。作業モデルの下で
  厳密に不偏、df は二次形式の正規理論のモーメントと一致 (試験)。sandwich の vcovCL(type = "HC2") とはクラスタ内の
  分散が等しい所と 1 推定値のクラスタで 1e-15 で一致し、分散が違う所の差 (例で行列 1.1 %) は sandwich の重み付き
  HC2 が作業モデルの下で不偏でない別の推定量だから (rStats.js の誤りではない)。rStats.js 自身の vcovCL の HC2
  (D0525、白色化したモデルの対称な調整) も不偏な別の解で、例でこの CR2 と 0.44 % 違う (説明と論文の対称な A_j は
  robust の方)。残る違いの可能性は固有値の切り捨て
  (説明は「1e-12 以下」、rStats.js は最大値の 1e-12 倍)。
- 22 rma.glmm の RR・RD・PLN・PR は R の試験的な尺度として R の警告つきで出す。RD・PR の ML は rStats.js の glmer
  が収束しない (identity リンク。R の lme4 はヘッセ行列の警告つきで当てはめる): 残り。
- 23 PLN の割合 1、PR の割合 0 か 1 の EE: R と同じく "Cannot fit saturated model" の警告で検定と逸脱度を NA。
- 24 (2) と confint の type "HT" は未提供のまま。

## R との照合の結果

R 4.6.2 x86_64、metafor 5.2.1、metadat 1.6.0、sandwich。実験 `experiments/feat135-metafor-{help,est1,est2,est3,
est4,vcalc1,cr2help,cr1,cr2,glmm1,glmm2,glmm3}.R` (→ `.json`。help と cr2help の出力は保存していない)、記録
`experiments/feat135-metafor-log.md` (外れた候補・自分の誤り 2 件を含む時系列)、oracle `oracle/metafor135.R`
(写し `oracle/_metafor135-*.R` 10 本) → `test/fixtures/metafor135.json`、試験 `test/metafor135.test.ts` (17 件)。

- **PMM・GENQ・GENQM**: bcg (モデレーターあり・なし、重み n、1/vi、1)、knha・t、predict、重み 0、境界 (tau2 0、
  2・3 研究、1 研究、同点、重み 1〜2 個だけ正)、1e±150/1e±300 の尺度、重み × 1e±200、+1e8 のずれ、200 研究。
  閉じた形 (GENQ、重み付き係数、サンドイッチ) は 1e-12、根 (PMM、GENQM、区間) は 1e-9 (R は tol 1e-12〜1e-13 で
  流した)。PMM の se.tau2 は比べない (D0667)。GENQ の区間は NEW-metafor-1 の許容 2e-3 と、rStats.js の端が
  P(Q_a ≤ q) = 0.975/0.025 を 1e-12 で満たすことの両方。
- **重み付きの当てはめを受ける関数**: QP・PL の区間 (REML・ML・DL・GENQ・PMM)、robust (CR0・CR1)、forest の重み、
  baujat、regtest が 1e-7〜1e-13。
- **vcalc**: time2 の 6 設計と obs の組み合わせが 5e-16、rvars (berkey の例、下三角だけ使う、他の引数の警告、
  NA の警告、正定値でない警告) が 1e-15、エラー文 5 つが R と同じ。
- **CR2**: sandwich の HC2 と 1e-15 (上の条件の所)、CR1 は R の robust と 1e-9。df と HTZ は R の参照がない
  (clubSandwich 不在) ので閉じた形と恒等式 (q = 1 の HTZ = Satterthwaite の t²) で確認。
  (追記) clubSandwich の手順の説明・論文の恒等式との突き合わせは cr2-done.ja.md。
- **rma.glmm**: RR UM.FS ML は R の glmer が収束しなかった (max|grad| 0.0046 の警告) ので 5e-4、coding 1 (R が
  収束) 5e-5、UM.RS 2e-4 (se 1e-2: 既存の OR と同じ lme4 の vcov の差)、EE は glm の収束 (1e-6)、PLN 1e-4、
  検定 1e-13、yi・vi 1e-12。escalc の PLN・PR は to の 4 通りと mi で 1e-14。

## 端のケースの点検

点検済み:

| 軸 | 内容 | 結果 |
|---|---|---|
| 尺度 1e±150・1e±300 | PMM・GENQ・GENQM (効果 × 1e±150、分散 × 1e±300)、CR2・重み付き CR1、vcalc time2・rvars (分散 × 1e±300) | rStats.js は同変。R は × 1e300 で se.tau2 NA、× 1e−150 で GENQM 0・PMM の se が誤り (R の値は上向きの尺度の GENQ・GENQM で照合) |
| 大きな共通の値 | yi + 1e8 (GENQ)、モデレーター + 1e8 (GENQM) | 前者は R と 1e-8、後者は R がエラー (full rank でない)、rStats.js は傾きと tau2 がずれなしと 1e-8 で一致 |
| 重み | 0、1 個だけ正、2 個だけ正、全部 0、負、NaN、× 1e±200、長さ違い | R と一致、または R のエラー文。2 個だけ正は NEW-metafor-3。vcalc の w1/w2 1e200 は修正して同変 |
| 欠測 | 重みの NaN (エラー、Choice 13)、rvars の NA (R の警告と NaN) | 上記 |
| 同点 | yi がすべて同じ (GENQM・PMM) | tau2 0、R と 1e-12 |
| 退化した群 | 1 研究、2 研究、k = p + 1、1 推定値のクラスタ (CR2 = HC2) | 一致 |
| 大きな n・速さ | 200 研究の GENQM 1.4 s・GENQ の区間 2.2 s (R は崩れる)、vcalc 2000 推定値 30 ms、CR2 300 推定値・60 クラスタ 0.5 s | 試験は 20 s の上限で 6 s 程度 |

未点検:

- GENQ・GENQM の極端な重みの比 (1e−9 と 1 の混在で rStats.js の固有値の切り捨て 1e−14 × 最大に近い所)、k が
  500 を超える速さ (固有値分解 k³ を根探しの 20 回)。
- CR2: rma.mv (konstantopoulos で動くことだけ確認。参照なし)、クラスタ内で分散が違う場合 (clubSandwich 未照合)、
  特異な B_j (クラスタが係数を 1 つ決め切る) の擬似逆行列、ユーザーの重み付きの rma の CR2 (Φ と W がずれる)。
- rma.glmm: RR・RD の UM.RS の cor = TRUE、nAGQ 1、t 検定以外の btt、RR・RD の飽和モデルの境界 (群の割合 1)、
  RD UM.FS・PR の ML (当てはまらない)。
- vcalc: time2 と type・subgroup の組み合わせ、rvars と subgroup の組み合わせ (エラー以外)、checkpd FALSE。
- 乱数の入力の照合 (checkFuzz) はしていない。

## 残ったもの

1. **(2) rma.mv の `R` (既知の相関行列、Rscale)、空間 (SPEXP・SPGAU など)・CAR・GEN の構造、`sparse`**: 未着手。
   順に、`R` (~ 1 | id の σ² R) → CAR (AR の連続時間版) → 空間 (距離の関数、`dist` の引数) → GEN → `sparse` (出力が
   同じなら受け付けて無視) が軽い順の見込み。
2. **BUG-metafor-1** (範囲内、未修正): rmaGlmm の RD (UM.FS) と PR の ML を rStats.js の glmer が当てはめられない
   ("the minimisation of the deviance did not converge")。再現: `rmaGlmm({ measure: "RD", ai, bi, ci, di })`
   (dat.bcg)。R は beta −0.02494、tau2 0.001259 を返す (lme4 の Hessian の警告つき)。原因の推定: identity リンクの
   二項で PIRLS の途中の μ が (0, 1) を出る所の扱い (glmer の step halving か、出発値)。直し方の案: glmer に
   linkStart と同じ出発値 (リンクの最小二乗) を渡す口を作るか、PIRLS で μ が範囲外の歩みを半分にする。
3. **CR2 の clubSandwich との照合**: イメージに clubSandwich を足す (ALLOWED_PACKAGES と oracle/Dockerfile.r46)
   と、クラスタ内で分散の違う場合・df・HTZ を照合できる。違えば Choice 21 を見直す。
4. **NEW-metafor-1 / -3** は R 内部の原因を追っていない (実験 2 回で止めた)。報告の要否はユーザーの判断。
5. 実験 1 の `PMMmods` の名前の重複 (重みなしの当てはめが入っている) はそのまま残した (記録 1.5、試験に注記)。
6. oracle/meta127-behaviour.md の Choice 12 ("Not offered") の文は古い (Choice 24 に今の状態を書いた)。統合で
   12 を書き直すとよい。
7. デモの例 (新しい関数はないが、GENQ・vcalc の time2・CR2・RR の rmaGlmm の例があるとよい)。

## 差異 DB の本文の案

新しい節「メタ分析 (1.35.0)」の項目:

1. (R の不正確、NEW-metafor-1) en: `- **The generalized Q interval of tau2.** `confintRma` with type "GENQ" (the default for the GENQ and GENQM estimators) returns the roots of P(Q_a ≤ q_obs | tau2) = 1 − α/2 and α/2 (checked with an independent Imhof integral to 1e-12). R's bounds differ by up to 1e-3 relative on dat.bcg and 6e-3 on random data, also with control tol 1e-13 (its GENQM estimate, the median, agrees to 1e-12): R's distribution of Q_a or its root search is less accurate in the tails.`
   ja: `- **tau2 の一般化 Q の区間。** type "GENQ" (推定量 GENQ・GENQM の既定) の `confintRma` は P(Q_a ≤ q_obs | tau2) = 1 − α/2 と α/2 の根を返します (独立の Imhof 積分で 1e-12 まで確認)。R の端は dat.bcg で最大相対 1e-3、乱数のデータで 6e-3 違います (control tol 1e-13 でも。GENQM の推定値 (中央値) は 1e-12 で一致): R の Q_a の分布か根の探索が裾で不正確です。`
2. (R の失敗、NEW-metafor-3) en: `- **GENQM where R's distribution of Q_a fails.** With a weight 0 (or 1e−9) beside positive ones, and with 200 studies in the example, R's GENQM estimate is 0 and its GENQ interval empty although the equation has a positive root (two positive weights: the closed form 0.272 on dat.bcg; 200 studies: 0.04996, the GENQ estimate 0.049); rStats.js solves P(Q_a ≤ q_obs | tau2) = 1/2.`
   ja: `- **R の Q_a の分布が崩れる所の GENQM。** 正の重みに重み 0 (か 1e−9) が混じるとき、また例では 200 研究のとき、R の GENQM の推定値は 0、GENQ の区間は空になります。方程式には正の根があります (正の重み 2 つ: dat.bcg で閉じた形 0.272。200 研究: 0.04996、GENQ の推定値は 0.049)。rStats.js は P(Q_a ≤ q_obs | tau2) = 1/2 を解きます。`
3. (既知の違いの拡張) D0666 と D0667 の本文の末尾に: en `PMM (1.35.0) as PM: its root solved to 1e-14 (R's uniroot eps^0.25: 6e-5 relative on dat.bcg) and its se.tau2 rStats.js's delta method (R's 8 % apart).` / ja `PMM (1.35.0) も PM と同じです: 根は 1e-14 まで解き (R の uniroot の eps^0.25 では dat.bcg で相対 6e-5)、se.tau2 は rStats.js のデルタ法です (R とは 8 % 違う)。`
4. (意図的な違い) en: `- **rma's weights and vcalc's rvars.** A NaN in `weights` is an error, as in yi and vi (metafor leaves the study out); all weights 0 is an error ("Model matrix is not full rank."; metafor: "singular matrix 'a' in solve"). `vcalc` with `rvars` requires the rows of each cluster (and subgroup) to be consecutive (an error otherwise; metafor pairs rows of different clusters, its help asks for consecutive rows). With weights near 1e200, `vcalc`'s correlations of contrasts are computed (they were NaN in rStats.js before 1.35.0; R computes them).`
   ja: `- **rma の weights と vcalc の rvars。** `weights` の NaN は yi・vi と同じくエラーです (metafor はその研究を除きます)。重みがすべて 0 もエラーです ("Model matrix is not full rank."。metafor は "singular matrix 'a' in solve")。`rvars` の `vcalc` は各クラスタ (と部分群) の行が連続していることを求めます (そうでなければエラー。metafor は別のクラスタの行を組にします。ヘルプは連続した行を求めています)。重みが 1e200 付近でも `vcalc` の対比の相関を計算します (1.35.0 より前の rStats.js は NaN。R は計算します)。`
5. (意図的な違い・未照合) en: `- **robust with clubSandwich.** rStats.js computes the CR2 estimator (Pustejovsky and Tipton 2018), Satterthwaite's degrees of freedom and the HTZ test itself; the clubSandwich package that metafor calls was not available for comparison. Its CR2 matrix equals sandwich's vcovCL(type = "HC2") where the variances are equal within each cluster and for clusters of one estimate, and differs (3 % in the example) where they are not; the degrees of freedom were checked against their closed forms only.`
   ja: `- **clubSandwich の robust。** CR2 推定量 (Pustejovsky and Tipton 2018)、Satterthwaite の自由度、HTZ 検定は rStats.js が自分で計算します。metafor が呼ぶ clubSandwich パッケージとは照合できていません。CR2 の行列は、クラスタ内の分散が等しい所と 1 推定値のクラスタでは sandwich の vcovCL(type = "HC2") と一致し、そうでない所では違います (例で 3 %)。自由度は閉じた形とだけ照合しました。`
6. (R の失敗・rStats.js の未対応) en: `- **rmaGlmm's experimental measures.** RR, RD, PLN and PR follow metafor's experimental models (binomial with the log and identity links, with its warning). Where metafor's glmer stops early (RR UM.FS: max|grad| 0.0046) rStats.js's estimates differ by up to 2e-4 (maximised to the optimum, as Choice 1 of 1.27.0). RD (UM.FS) and PR with ML are not fitted by rStats.js (an error) where R's lme4 fits with a Hessian warning.`
   ja: `- **rmaGlmm の試験的な尺度。** RR・RD・PLN・PR は metafor の試験的なモデル (log と identity リンクの二項、警告つき) に従います。metafor の glmer が途中で止まる所 (RR の UM.FS: max|grad| 0.0046) では、rStats.js の推定値は最大 2e-4 違います (1.27.0 の Choice 1 と同じく最適点まで最大化)。RD (UM.FS) と PR の ML は rStats.js では当てはめられません (エラー)。R の lme4 はヘッセ行列の警告つきで当てはめます。`
7. (R の失敗) en: `- **Scales of rma's new estimators.** As for the other estimators (log 110 of 1.20.0), PMM, GENQ and GENQM are equivariant from 1e−150 to 1e150 (variances 1e±300) and with weights × 1e±200; R's se.tau2 is NA at 1e300 and with weights × 1e±200, its GENQM 0 at 1e−150; moderators + 1e8: R "Model matrix not of full rank", rStats.js fits.`
   ja: `- **rma の新しい推定量の尺度。** 他の推定量 (1.20.0 の log 110) と同じく、PMM・GENQ・GENQM は 1e−150 から 1e150 (分散 1e±300) と重み × 1e±200 で同変です。R の se.tau2 は 1e300 と重み × 1e±200 で NA、GENQM は 1e−150 で 0 になります。モデレーター + 1e8 では R は "Model matrix not of full rank"、rStats.js は当てはめます。`

## CHANGELOG の案 (英語)

- `rma`: the estimators `"PMM"` (median-unbiased Paule-Mandel), `"GENQ"` (generalized Q-statistic) and `"GENQM"` (its median-unbiased version), and user-defined `weights` for every estimator (weighted coefficients with the sandwich covariance; metafor's `weights`); the fit's `weights`. `confintRma`: type `"GENQ"`, the generalized Q interval (the default for GENQ and GENQM fits), and profile-likelihood intervals of weighted fits. `robustRma`, `forestPlotData`, `baujatPlotData` and `regtest` use a fit's weights.
- `vcalc`: `time2` (contrasts between time points, within and between subjects) and `rvars` (the clusters' correlation matrices row by row).
- `robustRma`: `clubSandwich`, the CR2 estimator with Satterthwaite degrees of freedom and the HTZ test (computed by rStats.js); the result's `vcov`.
- `rmaGlmm`: metafor's experimental measures `"RR"`, `"RD"` (UM.FS, UM.RS), `"PLN"` and `"PR"`; `escalc`: `"PLN"` and `"PR"`.
- Fixed: `vcalc`'s correlations of contrasts were NaN with weights near 1e200; its error for `time1` without `phi` is R's text.

## README・ROADMAP の更新の案

- ROADMAP.md / ROADMAP.ja.md「決めて含めていないもの」のメタ分析の行を: 「**メタ分析** (metafor、1.5.0・1.27.0):
  rma.mv の既知の相関行列 `R`、空間・CAR・GEN の構造と `sparse`。confint の type "HT"。rma.glmm の RD・PR の ML
  (rStats.js の glmer が当てはめられない)。(推定量 `PMM`・`GENQ`・`GENQM` と `weights`、robust の clubSandwich
  (CR2)、vcalc の `time2`・`rvars`、rma.glmm の RR・RD・PLN・PR は 1.35.0 で足した)」。英語版も同様。
- README の表: 新しい関数はないので行は増えない。meta の行の説明に「GENQ/PMM 推定量、CR2」を足すかは任意。

## 確認

- `npx tsc --noEmit -p tsconfig.json`: エラーなし。
- `npx --yes typedoc@0.28.20 --emit none`: 警告 0。
- `node scripts/api-ja-extract.mjs`: 未訳 0・stale 0 (meta-analysis.json の 29 項目を訳した。新しく使った訳語:
  median-unbiased → 中央値不偏、working model → 作業モデル、root search → 求根探索 (既存))。
- `node scripts/option-keys.mjs --write` (rma・robustRma・vcalc)、`test/comparisons.json` に metafor135 を 10 関数分追記。
- 全体の `npx vitest run`: 801 ファイル、8124 件成功・34 件 skip・失敗 1 (test/unknownOptions.test.ts: metagen.ts の
  再 export の位置で生成されたキーの検査がずれた。`option-keys.mjs --write` で直し、その試験と関係する試験を個別に
  流して通ることを確かめた。全体はその後流し直していない)。その前の全体の実行で見つけた categories・docExamples・
  rNames・rIndexDoc の失敗 (移した `pWeightedChisq` の定義の場所) は、entries から genq.ts を export して直した
  (docs/r-functions.md を再生成。vcalc の説明が変わった)。

## コミットの一覧

- c1c8f69c rma の PMM・GENQ・GENQM、weights、confint の GENQ と重み付きの PL、重み付きの当てはめを受ける robust・forest・baujat・regtest (実験 est1〜4、oracle metafor135)
- e80121c5 vcalc の time2 と rvars (実験 vcalc1)
- 504042c8 robustRma の clubSandwich (CR2、Satterthwaite、HTZ。実験 cr1・cr2)
- b4e0bd1f rmaGlmm の RR・RD・PLN・PR、escalc の PLN・PR (実験 glmm1〜3)
- fb0922e4 端の点検 (CR2 の 1e±300、vcalc の重み 1e200 の修正、2000 推定値)
- e3f55a3f 日本語 API (29 項目)、rmaGlmm のオプションの文書、比較の台帳
- caad9fa9 実験の記録 (feat135-metafor-log.md) と挙動の文書 (Choices 13〜24)
- 038f61b6 pWeightedChisq・genqInterval を genq.ts から export、R の関数の索引の再生成
- 4a909806 metagen.ts の再 export の後の生成されたオプションの検査
- (この報告のコミット)
