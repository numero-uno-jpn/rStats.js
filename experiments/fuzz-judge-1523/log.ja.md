# 1.52.2 の公開後のファジング (2027-01-01)

## 判定
- `watch1522r` の未判定の種類を判定した。rStats.js の誤りは 0 (`clm#9900006772` は前に分かっていた弱点)。R の側の新しい違いは D1786 (`anova.loess` が F の符号を落とす、候補 R159) と D1787 (定数データの `grubbs.test` の p が 0、候補 R160)。D0126 (effectsize の限界) はまれに 3 % ずれると書き足した (`cohens-d-limits.*`: 定義の積分で確率 0.025)。

- **`pooled` と `after`** (2027-01-01 午後): 報告の例 62 件と新しい 102 件を見た。
  - 大半は R の探索の幅。`rma` の既定は 1e-5、`PM` は `uniroot` の `tol`、`lme4` は最大の少し手前で止まる。R の側の `control` を締めると消えた。`metacum`・`metainf` は当てはめの `control` を引き継ぐが、`metabias` は引き継がず、`metareg` には渡す必要がある (`tau2-control.R`)。
  - **rStats.js の誤り 1 つ**: 効果量がすべて同じ研究で、`metabias` (Egger・Begg・Peters) と `regtest` の `lm` が丸め誤差を検定していた (5.3 が 8 つで p = 0.003)。`NaN` に直した (`test/equalEffects1523.test.ts`、R も丸めを検定する: D1789)。
  - R の側: `ls_means` は文字列の列で止まる (D1788、候補 R161、`ls-means-character.R`)。`contest` の階数 (D1644)、応答の単位による自由度 (D0182)、推定できない平均 (D1743)、0 から遠い共変量の `ls_means` (D1579)、`lmer` の手前の停止 (D0181)。どれも単位か原点を直すと R が rStats.js の値になる (`chained-units*.R`)。
  - 縮小前から対数尤度が違って見えた `after#10500000023` は、中心化した R が -109.947775331 で rStats.js と同じ。予測の 0.6 の差は R の既定の探索が -110.43 で止まるため。

  - 差し替えた後の 13 種類も R の側か丸め。`glmer` の標準誤差は、ふつうのデータでも共変量が 0 から離れていると R が 3 % ずれ、中心化すると rStats.js の値になる (`after#11100000763p`、`chained-units-4.R`)。
- **`rmst2`**: 片方の群に `tau` までの事象がないと、R は RMTL の比に反復の止まった所 (6.9e-9、p = 0) を返す (D1790、`rmst2-no-events.R`)。

- **`watch1523d` の新しい種類** (2027-01-01 夕方):
  - 「関数がない」(`lmWeightit`・`glmWeightit`・`coxphWeightit`) は束の作り方の誤り。`bundle.sh` の名前の一覧が古く、6 関数が抜けた。入口のファイルから集める形にした。
  - **rStats.js の誤り 3 つ** (`test/jointUnits1523.test.ts`): (1) `jointTests` の "(confounded)" は共変量の単位で F が変わり、行が消えることもあった (`joint-tests-direct.R`・`joint-tests-interaction-units.R`)。(2) `emmTest` の `joint: true` は 1e10 以上の共変量で自由度が 4 から 1 に落ちた (`emm-joint-units.R`)。(3) `classIntervals` の `box` は、境界が最小値・最大値に重なると無限大を返した (`new-kinds-2.R`)。(1)(2) は R も誤る (D1791・D1792)。乱数の 1,500 組で、ふつうの単位の値は前の版と同じ。残り: 1e9 倍で "(confounded)" が欠ける例、原点が 1e7 離れた共変量で F が 1.5 % ずれる例。
  - `glmer` の標準誤差が 2〜3 % 違う例は R の側 (D0555)。定義から書いた対数尤度の 2 階微分 (`tools/laplace.mjs`) が 6 例とも rStats.js と 5 桁以上一致。**`devFunOnly` は使わない** (返る関数を表示するとソースが見えるので、検査が止める)。一度、検査が止めた台本を流してしまった。出力は数値だけで、台本と結果は捨てた。R の実行は検査と `&&` でつなぐ。
  - `metaprop` の tau^2 (0 と 0.020) は、ML の対数尤度が 0.020 のほうで 1.2 高い。`metaSubgroup` の NaN は標準誤差 0 の群で、R は p 1 を返す (D1793)。`ses` は R が低い山で止まる。`cronbachAlpha`・`determinant`・`kappa` は特異な行列、`timeROC` は同時刻の打ち切り (D0792)。
  - `survregResiduals`: **R の `survreg` がふつうのデータで発散**し、警告もない (D1794、候補 R165、`new-kinds-3.R`)。`ca`・`caCoord` は特異値 0 の軸。`ciThresholds` の複数行は同点 (D0138)。
  - `ciThresholds#10500147975p`・`mcreg#10500132509` は R がブートストラップで止まる (D1795・D1796、`bootstrap-stops.R`)。
  - `free1wayConfint` は分かれた群 (D0993)、`powerEpi`・`numDEpi`・`williamsTest` は定まらない入力で rStats.js が理由を示すエラー (D0401・D0979)、`polyserial` は分離したデータ (`new-kinds-4.R`)。
  - `smoothSpline`: 0.001 だけ離れた x があると、50 桁の値 (`tools/smooth-spline-exact.py`) から rStats.js は 5.2e-6、R は 5.6e-6 ずれる。小さいので直していない (弱点の候補)。
  - `regtest` (`ninv`): R の階数の検査が 1/n の小ささで列を落とす。登録 D1797、報告の候補 R168 (`new-kinds-5.R`)。
  - `biasThompson`: rStats.js は metafor の既定と同じ所で止まる (D0806)。R の側だけを厳しくして比べていた。
  - `clmmVcov`・`clmmSummary`: 厳しい設定の clmm が警告つきで崩れる (`clmm-hessian.R`。`clmmSummary` は同じ設定なので同じ原因とした)。
  - `glmerCount` の標準誤差: `tolPwrss = 1e-12` のときだけ R が崩れる (`glmer-count-se.R`、`tools/glmer-count-se.mjs`)。予測値は件数がすべて 0 の群。

## 速さ
- **R は 1 つの親から分ける** (`--r-fork`、`src/engines.mjs` の `ForkedREngine`)。答えは前の形と同じ (930 件で違いは 4、乱数の p 値など 3 と時間切れ 1)。分身は 100 件で作り直す: R のメモリーの整理で共有が約 40 秒で失われるため。
- **乱数の状態が壊れて、R の起動し直しまで後の件がすべて比較不能になる誤り**を直した (`.Random.seed`)。`examples` の比較不能は 10.6 % から 1.7 % に。
- **R の遅い 23 関数** (netmeta の仲間、qmvt など) は 765 関数の時間の 79 % を使っていたので、5 分の 1 に減らした。前の例の番号を再現するときは `FUZZ_ALL=1`。
- 1 分に R と比べる件数は約 12,200 (`watch1523a`) から約 19,000 (`watch1523b`、150 秒の測定) に。`examples` だけなら約 6,000 から約 13,600。

## 道具 (`tools/`)
環境変数 `F` (rstats-fuzz)、`T` (作業用のフォルダ。`next.mjs` に版の束)、`FUZZ_R_IMAGE` が要る。`compare-groups.mjs <秒> <種>` は `pooled` と `after` を R と比べる。`see.mjs <番号...>` は例の違いを表示する。手元の Docker のメモリーは 4 GB なので、R は 3〜4 つまで。
`see-again.mjs <並列> <番号...>` は複数の例を並列で R と比べ、違えば条件を変えてきき直す。`calls.mjs <番号...>` は呼び出しを表示する。`speed.sh` は今の運転の 1 分あたりの件数 (`rstats-fuzz/ops/nucbox.sh` に渡す)。

## `watch1523f` の新しい種類と、対象に足した 30 関数 (2027-01-01)

- **`glmConfint` の誤り (直した)**: 応答がすべて 1 の群の下限が NaN (`tables#1104`、400 組中 50 組)。標準誤差が数千で、探索の 1 歩目が当てはめの崩れる所まで飛ぶ。NaN のときだけ、範囲を推定値の側へ狭めて探し直す。`test/glmConfintSeparated1523.test.ts`。
- `ICC`: lme4 の既定の最適化が分散 0 で止まる (D1798、R169。`new-kinds-7.R`)。`splinefun` の `monoH.FC`: R の曲線が単調でない (D1624 に例を追加)。`confintRmaMv`: R の上限が NaN になることがある。rStats.js の上限は尤度の低下がちょうど 3.8415 (`new-kinds-6.R`)。`lsMeans`: 残差の自由度 1 で決まらない。
- 効果量の区間: R の探索の粗さで最大 13 % (D0126 に例を追加。`effect-limits.R`)。`oddsRatio` の上限も R の探索 (D1764)。`binomRatioCI` の片側: D0487 (`binom-ratio-sides.R`)。
- **対象**: `rstats-fuzz` の `tools/reached.mjs` で数えると、949 関数のうち 843 が対象 (`tables` 14、`numeric` 16 を足した)。残る 106 の多くは描画・読み込み・言語。R と比べられるのは `mle`、`ppr`、`clmmPredict`、`lmerStep`、`predictRmaMv`、`netcomb`、`timeROCAucCurve`・`Diff`、`blandAltmanRepeated`・`Regression`、`constrOptim`、`hermiteInterp`、`refGrid` など。

## `glmConfint` と分かれたデータ、2 回目の直し (2027-01-01)

- `watch1523g` の `tables#11600006742` (17 行、係数 6): 1 回目の直しの後も下限が NaN。調べると、完全に、またはほぼ分かれたデータでは、**有限の限界が無限大になる誤り**も前の版からあった。
- 原因は 2 つ。(1) 係数を固定した当てはめが、どの開始値からも最大でない点で止まる、または動かない (プロファイルが平らに見える)。(2) `glmConfint` が土台の当てはめをやり直すとき、逸脱度が 9e-10 から 426 に悪化することがある。
- 直し (logit と log のリンク): NaN と無限大の限界を、逸脱度が必ず下がる当てはめ (`descend`) で確かめ直す。土台が悪化したら、渡された当てはめに戻す。当てはめた平均が 0 か 1 から 1e-6 以内のデータでは、有限の限界も確かめる (`tables#11600015621p` の切片の下限 -12274 は、本当は無限大だった)。
- 確かめ: 0 と 1 を入れ替えたデータと、符号を変えて一致するか (`glm-confint-mirror.mjs`、種 77・99・501・503・601・602)。540 の限界で、食い違いは 87 から 0、NaN は 32 から 0。3 つの値は 40 桁の計算とも一致 (`glm-confint-decimal.py`)。
- `uniroot` の反復回数 (1 回の違い)、`binomRatioCI` の koopman (D0065)、`binomDiffCI` の mee (D0064)、`optim` の CG (D0106)、`baujat` (D1751) は R の側か丸め。台帳に記録。

## `watch1523h` と `glmConfint` の 3 回目の直し (2027-01-01)

- `tables#11700024334p`・`11700028401`・`11700042496`: 遠く (2^17 以上) で逸脱度の丸めの揺れを収束と見なせず NaN のまま。許容幅を予測子の大きさに合わせた。答えは無限大。
- `tables#11700019772` (poisson、全部 0 の群): **2 回目の直しの誤り**。土台の係数が -1e146 に飛び、上限が無限大になっていた (1.52.2 は NaN)。渡された当てはめの係数から調べる。正しい上限は 0.3784。
- 有限の限界の合格幅を 1e-4 から 1e-7 へ。
- 確かめ: 0 と 1 を入れ替えたデータ (種 801・901・902) で食い違い 0、NaN 0。poisson の 180 組で、上限での逸脱度の差が定義どおり (`glm-confint-poisson.mjs`)。
- `ppr`: `beta` の単位が R と違っていた (`ppr.R`・`ppr-beta.R`)。R に合わせ、`betaScale` を付けた。
- `mauchlyTest` (`tests#11700007285`): **rStats.js の誤り**。1 次従属な整数のデータで W が丸めの値 (-7e-33) になり p が NaN。2 倍の精度の消去で 0 を見分ける。従属した 845 組と単位を変えた 3000 組で W は 0、ふつうの 6000 組で前の版と同じ。R も従属した 1000 組中 345 組で NaN (`mauchly-singular.R`、D1802)。
- `timeROCCompare` (`examples#11700069026`): AUC のない時点。意図的な違い (D1801)。
- `optim` の L-BFGS-B の終了コード 52 (`numeric#11700033223`): 最小値は同じ。R も同じ形の関数 4000 個中 5 個で 52、rStats.js は 6 個 (`optim-52.R`)。丸めで決まる。
- `timeROCConfint`: 台帳に登録済み (同時帯の分位点は乱数による)。

## `after` と `rmaMv` に足した 3 関数 (2027-01-01)

- `refGrid`: 14 例で一致。`lmerStep`: 欠損の行を除いたデータを R に渡して 16 例で一致 (欠損があると R は "number of rows in use has changed" で止まる)。
- `predictRmaMv`: **rStats.js の誤り**。HCS・UN などの切片だけのモデルで水準を与えないと、予測区間が知らせなく NaN の 1 行だった。R と同じく水準 (2 項なら組) ごとに返す (`rma-mv-levels.R`)。
- `clmmPredict` は R に同じ関数がなく、`timeROCAucCurve` は R では作図だけの値なので足さない。

## `watch1523i` (2027-01-01 21:23 から)

- `glmConfint`、`tables#11900011868`: **rStats.js の誤り** (1.52.2 から)。土台の当てはめの係数が 3.6e14 まで飛び、丸めで逸脱度が真の最小値より低くなり (8.965、正しくは 9.104)、限界がすべて NaN。ありえない低さも退ける。乱数の 17 組で 1.52.2 は NaN 40・鏡像との食い違い 67、直した後はどちらも 0 (`glm-confint-separated.mjs`)。
- `tables#11900002239`・`11900014102p`: R の誤り。下限 35.954 での逸脱度の上昇は 3.841459 で定義どおり。
- `lblTest` (`tests#11900051211`): 1 行だけに度数がある表。分散は 0 で、R も NaN になる。この例は丸めで分散 7e-15 (`lbl-empty.R`)。
- `clm#9900006772` (以前からの持ち越し): 低い山に止まるのではなく、より高い山は尺度の係数が標準偏差の -6〜-17 倍の過剰適合。始点を増やす案は元の単位で悪化 (-46.26 が -47.97) したのでやめた。ふつうの単位の 200 例で、原点や単位により答えが変わるのはこれだけ。
- 足した関数: `emmipData`・`mleSummary`・`mleConfint`・`tsCV`。どれも一致。
- `lmerStep` (`after#11900000385`): **rStats.js の誤り** (1.48.0 から)。階数の落ちたモデルで Type III の検定を使っていた。項を除いたモデルとの比較に直した。仮説が Type III と同じ項 (空のセルのある交互作用など) は今までの計算のまま、違う項は、その項を最後に置いたモデルの Type III を使う (Satterthwaite の自由度は対比の基底に依るため。最初の直しは全体の試験の `step.w148` 5 例で自由度が R とずれた)。乱数の 1,510 組で F・分子・分母の自由度が項の順に依らず、重なりのない 1,852 例と空のセルのある 1,168 例は前の版と同じ (`lmer-step-order.mjs`)。R の `drop1` は順で自由度が 2 と 3 に変わる (D1803、R172、`step-nested-factors.R`・`drop1-order.R`)。
- `lmerStep` の p と順の違い: 応答の単位がごく小さいときの R の自由度の崩れ (D0182、`new-kinds-11.R`)。`refGrid`: 推定できない組に R が値を返す (D1743)、入れ子の検出 (D1230)。`metamean`: 0 と 1e-16。
- `glmerPredict` (`after#11900001516`): `x1 = 3` が応答 0 の 1 行だけで、傾きが無限に向かう。止めた位置の差。
- 行の並べ替え (`after#11900002841`): 共変量が 1000036 前後 (幅 1) で桁落ちし、`lsMeans` の自由度が 6.961 と 6.975。1e6 を引くとどの並びも 6.968。直さない。
- `rmaMv` の予測 (`11900003619`・`11900006638`): rStats.js の分散のほうが尤度が高い (`rma-mv-stop.R`)。
- `watch1523j`: `glmConfint` の 2 例は分離したデータで R の探索が崩れたもの。行の順による `mle` の違いは、真の値 0 の 1e-7 の差。`clmm` の組に `clmmAnova` を足し、12 例で一致 (R の `anova` は当てはめが大域の環境にないと止まる。`clmm-anova.R`)。
- `lsMeans` (`after#12000001023`): **rStats.js の誤り** (1.48.0 から)。値が 2 種類の数値の共変量を、平均ではなく 2 つの値の中間で計算していた (emmeans の `cov.keep` の既定)。`covKeep: 0` で直し、`z + g`・`z * g`・`x * w + g` で R と 1e-8 で一致 (`ls-means-covariates.R`・`ls-means-se.R`)。R の `ls_means` は `log(x)` などで止まる (D1804、R173、`ls-means-transformed.R`)。
- `binomRatioCI` の koopman: `10/10` と `12/15` で R が止まる (D0065 の続き。`new-kinds-12.R`)。`lmerStep` の `stat` の違いは、R が細かい要因を 1 つ多い自由度で検定する件 (D1803)。
- `watch1523l`: `clmm` の尤度比 (`12200000638`) は、R が既定の設定で手前で止まる差。厳しくすると rStats.js と同じ尤度 (`clmm-stop.R`)。

## `watch1523l` の 1 時間と、以前の運転の残り (2027-01-01 23:20)

`watch1522r` から `watch1523k` までの報告と台帳を照合し、ふつうの関数で値が違うのに記録のなかったものを調べた。rStats.js の誤りはなかった。

- `survregPredict` (`examples#12200235356p`): R が 30 回の上限で発散して警告 (D1758)。`init` か `maxiter = 1000` で rStats.js と同じ (`survreg-strata-start.R`)。
- `classIntervals` の fisher (`12200000620`): 2 つの区切り方の平方和が完全に同じ (総当たり)。
- `balTab` (`11300228096`): entropy balancing の処置群に釣り合う重みが存在せず、両方とも警告する (`bal-tab-weights.R`)。
- `wilcoxTest` (`11500000393p`)・`biasBegg` (`11400006790p`): 10 進で正確な同順位を R が丸めで見落とす。`pearsonTest` (`11600150412`): 境界上の値 (D1654)。
- `polr` (`10500374447p`): R が発散 (逸脱度 194.7 と 34.3)。`clmm` の尤度 (`12200006177`・`12100001689`): R が低い山で止まる。
- `emmprep`: metafor は `emmprep` で、rStats.js は次の `emmeans` で、同じ理由で断る。
- `prcomp` (`examples#12200379159`): 2 列の相関がちょうど 0 で、主軸の向きが決まらない。台帳に入れた。
- 「前より大幅に多い」5 種類 (`clmScaleTest`・`clmmVcov`・`powerCT`・`supsmu`・`nls(logis)`): 1.52.2 と今のコードで同じ例を計算し、結果は完全に同じだった (各 520〜556 例、`nls` は 60 例)。今日の直しのせいではない。
- `tables(glmConfint) | value` 8 件 (2027-01-01 23:52): 独立に書いた Levenberg-Marquardt でプロファイル逸脱度を計算し、286 例 (報告の 2 例と、同じ生成器の 284 例) の限界がすべて定義どおりだった (`tools/glm-profile-check.mjs`、`LIB=<束>` で流す)。R の値のほうが違う。台帳には入れない (再発を隠さないため)。
- `polyserial` (`examples#12200469121p`): 階級が 1 つしかない。R は止まり、rStats.js は警告つきで NaN。
- `holtWinters` (`tsTools#12200020388`): 飛び値のある掛け算の季節モデルで、単位を 2^-20 倍すると平方和が 1.5 % 変わる (1.52.2 も同じ)。谷がいくつもあり、探索の道筋が変わるため (D1715)。R は 7 倍以上悪い解に止まり、単位でさらに 3 倍変わる (`holt-units.R`)。直さない。

## 1.52.2 と今の版の比較 (2027-01-02 0:10)

ファジングの全関数 (1,112 種類) の同じ 359,697 例を両方の版で計算した (`tools/version-regress.mjs`、R は使わない)。結果が変わったのは次だけで、調べた例はどれも意図した変化だった。

- `after(emmTest)`・`after(jointTests)`: 調べた各 18 例は相対 1e-9 未満の丸めだけ。
- `rmaMv` (`HCS`・`UN`): `predictRmaMv` の予測の行が増えた。
- `tables(glmConfint)` 8 例: `NaN` などが有限の限界になり、8 例とも定義どおり。
- `after(lmerStep)` 6 例: 重なった要因の検定が `NaN` になった (D1803)。
- `pooled(metamean)` 2 例・`pooled(regtest)` 1 例: 効果量がすべて同じとき、丸め誤差の検定をやめて `NaN` にした (D1789)。

`lsMeans` の直し (2 値の共変量) はこの比較に現れなかった。ファジングの `lsMeans` に 2 値の数値の共変量がないため。

## 0/1 の共変量の種類を足す (2027-01-02 0:20)

`rstats-fuzz` の枝 `dummy-covariates` (作業ツリー `~/repos/EMUYN/rstats-fuzz-dummy`) に `lsMeansDummy`・`emmTestDummy`・`jointTestsDummy`・`refGridDummy` を足した。`watch1523l` は朝まで続けるので、main には入れていない (種の番号と例の対応が変わるため)。

- `lsMeansDummy`: 1.52.2 は 12 例中 8 例で R と違い、今のコードは 60 例すべて一致。
- **rStats.js の誤り**: `jointTests` が、2 つの要因の群が 1 対 1 のとき「(confounded)」の行を落としていた (1.49.2 から)。`offset()` だけの共変量を外す判定 `movesLinfct` が要因まで外していた。`test/jointTestsAliased1523.test.ts`、R は `joint-aliased-covariate.R`。
- D1805: 入れ子の要因と共変量の交互作用を、R は「(confounded)」に含める。

## `watch1523l` の 2027-01-02 01:05 までの種類 (約 258 万件)

rStats.js の誤りはなかった。

- `multinomPredict` (`12200659633`): 2 つの階級の確率の差が 2e-6 (0.42525115 と 0.42524918)。独立なニュートン法の解と rStats.js が一致し、R は手前で順が逆。
- `coords` (`12200705400`): 閾値 0.375 と 0.795 が正確に同点。`coxph` (`12200639160`): D0352。`balTab` (`12200664023`): D0731。
- `meta | survreg | rows permuted` (`survreg#12200019607`): `drug2` の群がすべて打ち切りで、推定値が無限大。途中で止まる位置が行の順で違うだけ。
- `tables(glmConfint) | value` は 56 件。別の種の範囲の 453 例も、限界がすべて定義どおり。

## 2027-01-02 02:30 の報告 (`watch1523l`、385 万件を比較)

- **`meta / tables / rows permuted / value / exl` (`tables#12200588818`、`glmConfint` の poisson): rStats.js の誤り。直した。** 応答がすべて 0 の群があると、正しくは無限大の上限が、行の順しだいで `NaN` になる (49 通り中 20 通り。1.52.2 にもある)。限界を遠くまで探すとき、(1) 応答と重みを取り出すための下準備でオフセットだけの平均 `e^1000` があふれて例外になり、(2) 出発点の逸脱度が無限大で当てはめが始まらなかった。(1) はオフセットを渡さず、(2) は指数の上を 2 次式で延ばした関数で先に下ろす。
  - 分かれやすい乱数のデータ (`tools/glm-rows.mjs`): poisson 59 組・590 の限界で、`NaN` が 72 から 0、行の順への依存が 45 から 0。変わったのは `NaN` だった限界だけ。binomial 63 組・630 の限界は同じ。
  - 埋まった 115 の限界 (すべて無限大) は、別に書いた計算で定義どおり。`glm-profile-check.mjs` は 332 例で食い違い 0。
- `meta / tables / rows permuted / value /` (`tables#12200692313p`): `TIMEOUT`。行の順を変えても答えは同じで、遅いだけ (15 行で約 2 秒)。
- `meta / pooled / rows permuted` の `metareg`・`pool` は 1e-15 の丸め。`metainfcommon` は判定済みの R の `uniroot` のエラーと同じ形。ほかは前回までに判定済み。

## 2027-01-02 02:37・02:50 の報告 (407 万件を比較)

- ML の尤度の山 (定義から格子で計算): `metainc` の `metacum` (rStats.js 6.4587、R 6.3785)、`metarate` の `metacum` (10.5127 と 10.1245)、`metarate` の `metainf` (20.9138 と 20.2415)。どれも rStats.js が最大にいる。
- `metaSubgroup` の `NaN`: D1793。標準誤差が 0 の群。丸めで 1e-16 が残ると meta は検定の値 (96.98) を返し、ちょうど 0 だとその群を外す (`meta-subgroup-zero-se.R`)。
- `metacor`・`metamean` の `metacum` の標準誤差は 0 と 1e-16 の丸め。`uniroot` のエラーの 4 例は以前のものと同じ形で、個別には確かめていない。

## 2027-01-02 03:21 の報告 (439 万件を比較)

- **`pooled(metaSubgroup) / groups / value / stat` (`pooled#12200088488`): rStats.js の弱点。直した。** 効果がすべて同じ群の標準誤差 (HK) が 0 のとき、ちょうど 0 なら `NaN`、丸めで 1e-16 が残れば値 (6719.87) と、丸めしだいで変わっていた。いつも極限の値を返す (標準誤差 0 の群が 2 つ以上なら `NaN`)。D1793 の本文を直した。02:37 の判定で「意図した `NaN`」としたのは、値になる場合を見ていなかったため。
- 尤度の最大 (定義から格子で計算): `metainc` の ML (15.6327、R の tau2 0 で 14.9083)、`metainc` の `metainf` の REML (87.7174、もう 1 つの山は 87.5035)、`regtest` の REML (2.314634、tau2 0 で 2.314510)。どれも rStats.js が最大にいる。
- `uniroot` のエラーの 4 例 (どれも tau2 は PM) は、R を単独で動かすと起きない (`uniroot-alone.R`)。ファジング側の R の使い回しのため。
- `after#12200007837` の自由度 (4.7288 と 4.7226) は、共変量が 1,000,000 前後に固まっているときの桁落ち (前に判定したものと同じ)。

## 2027-01-02 03:36 の報告 (454 万件を比較)

- メタ分析の ML・REML の違い (`metarate`・`metaprop`): R が低い山か tau2 0 で止まる。1 例ずつでなく `tools/tau2-peaks.mjs` でまとめて確かめた: 乱数の約 7,500 例・121,000 の当てはめ (`metainf`・`metacum` を含む。山が 2 つのもの 413) で、rStats.js の tau2 はすべて尤度の最大にある。同じ形の新しい種類は朝にこの道具で判定する。

## 2027-01-02 04:19 の報告 (517 万件を比較)

- **`meta / given / rows permuted / wald / lo` (`given#12200022141p`、`clm` の `scale`): rStats.js の誤り。直した。** 尤度の山が 2 つあるとき、高い山を見つけても、そこからの仕上げの反復が丸めで収束と判定されない (状態 1) と捨てていた。行の順で 30 通り中 1〜10 通りが低い山になる。頂上で収束済みなら採用する。
  - ファジングの作り方のデータ (`tools/clm-row-order.mjs`): 行の順で変わる例は 8,650 例中 8 例 → 6,532 例中 1 例。残る `given#12400038660p` は、どの出発点からも高い山に届かない順がある (30 通り中 11)。標本から出発を増やすと 4 に減るが、時間が 4 倍になるので入れない。
  - 自作のデータ 5,141 組 (`tools/clm-scale-peaks.mjs`) では、直す前から順への依存も、多数の出発点で見つかるより高い山もなかった。
- `given(betareg)` の標準誤差: 共変量が 1,000,000 前後。中心化しても rStats.js の傾きの標準誤差は 0.40790476 で同じ。R の桁落ち。
- `meta / rma / the data times 2^20 / fit / hi`: tau2 の止める幅が単位による既知の形 (0.016078 と 0.016022)。`type1 / p` (0.2023 と 0.2022) は共変量 1,000,000 前後の丸め。`rlm` の 4e-13 は丸め。

## 2027-01-02 04:58 の報告 (564 万件を比較)

- `given(coxRobust)` の推定値: 10000 という遠い観測がある。部分尤度 (定義から、縮小した例) は rStats.js -6.0010、R -14.2652。R が途中で止まる。
- `given(lmerTypes)`・`given(rlmMM)` は R のエラー (応答 1e12、1e6 前後の共変量)。`glmer` の行の入れ替えの標準誤差は、分かれたデータで推定値が無限大。

## 2027-01-02 朝の判定 (`watch1523l` の終わり、約 740 万件を試した)

- 未確認は `tables(glmConfint) | value` (263 件) だけ。定義との照合は、別の種の約 1,200 例でも食い違い 0。極端に遅い 3 例のうち実際に遅いのは `glmConfint` の 1 例 (63 → 356 ms、答えは同じ)。
- 夜の R の件を既定の設定で再現した (`ml-lower-maximum.R`): metafor の ML は警告なしに低い山で止まる (D1806、報告の候補 R174)。`betareg` の標準誤差の桁落ち (D1807、候補にはしない)。`coxph` の遠い値は登録済み (D1759)。
- `watch1523m` に差し替えた (06:49、版 `fdb725cda`、`rstats-fuzz` は `ae1a63d`、種は 12600000000 から、`--changed tables,given`)。枝 `dummy-covariates` を main に入れた。`watch1523l` は 03:07 にメモリ不足で一度落ち、自動で再開していた。

## 公開前の集中チェック (2027-01-02、`focus3/`)

ふつうの使い方で結果が変わる 3 関数。台本は束と 1.52.2 の束を相対パスで読む (`../b17/fixed.mjs`、`../old1522.mjs`)。

- `ppr`: 1.52.2 と 186 例で、`beta` は前の値 × `ys` (差は最大 4e-16)、ほかは同じ。保存した結果の予測も同じ。R とは 24 例中 23 例で `beta` が一致、残る 1 例は R が当てはまりの悪い向きで止まる。
- `lsMeans`: R と 72 例中 66 例で一致。6 例は 2 値の列とその 2 乗の式で、どちらも推定できない (R は `I(z^2)` の行も出す)。1.52.2 は 72 例とも R と違った。
- `predictRmaMv`: R と 60 例すべて一致 (予測値、区間、水準の名前)。
- `watch1523m` の新しい種類 (07:39 まで、約 50 万件): `glmConfint` の `exl` は定義どおり。`lsMeansDummy` の `NaN` と自由度は 1.52.2 と同じ結果 (片方の値しかない群は推定できない、R が単位で変わる)。`jointTestsDummy` は R が止まる。`refGrid` は 1e-9 の共変量で 4 行。R を使わない 2 つは、桁落ち (ほぼ同じ 2 列、0 から遠い共変量)。
- 全体の試験: Node 24 で 22,405 件、Node 22 で 22,390 件合格 (失敗 0)。
- `after(lsMeansDummy) | means | value | est` (`after#12600037813p`) は元の `lmer` の違い: REML の基準は rStats.js 128.3528、R の既定 128.5459。R も `start = 3.5` なら rStats.js と同じ (D0543)。`after(glmerPredict)` のエラー (`12600036496p`) は 1.52.2 と同じ。
- Linux x86_64 (Node 22) の照合 15 ファイル、ブラウザの試験 1,796 項目も合格。
