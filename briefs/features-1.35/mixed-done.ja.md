# 1.35.0 混合モデルの残り: 報告

作業ツリー `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/wt/mixed` (ブランチ dev/mixed-1.35、土台 `e0bd8b01`)。
R 4.6.2、lme4 2.0-6、Matrix 1.7-6。乱数の実験と oracle は x86_64 の R (`rstats-oracle-amd64:4.6.2`)。
クリーンルーム: R・lme4・boot のソースは読んでいません。ヘルプ (`feat135-mixed-help.R`、`help2.R`) と公開関数の出力と
論文 (Bates et al. 2015、Davison & Hinkley 1997、Michael, Schucany & Haas 1976) だけです。試行錯誤の記録は
`experiments/feat135-mixed-log.md` (時系列、外れた試みも)。

## 1. 足した関数・オプション

| 対象 | 追加 | R |
|---|---|---|
| `bootMerLmer(fit, statistic, options)`、`bootMerGlmer` (新規、`/mixed`) | パラメトリック・ブートストラップ。options `nsim` (既定 1)・`seed`・`useU`・`reForm`。結果 `{ t0, t, names, failures, failureMessages, messages, warnings }`。型 `MixedBootOptions`・`MixedBootResult`・`MixedBootStatistic`・`MixedBootType` | `lme4::bootMer()` |
| `confintLmer`・`confintGlmer` | `method: "boot"`、`nsim` (既定 500)・`bootType` (`"perc"` 既定・`"basic"`・`"norm"`)・`seed` | `confint(method = "boot")` |
| `confintGlmer` | `nAGQ > 1` の当てはめのプロファイル区間 (AGQ の逸脱度 D_K をプロファイル)。`nAGQ = 0` は従来どおりエラー | `confint(profile)` |
| `confintGlmer` (全 nAGQ) | プロファイルの局外パラメータの最小化を逸脱度の解析的な勾配に (有限差分をやめた)、固定効果は標準誤差の単位で。cbpp で 29 s → 2.7 s (nAGQ 1)、42 s → 4.4 s (nAGQ 5)。x を 1e±150 倍した当てはめで分散の区間が NaN になっていたのを直した | |
| `simulateLmer`・`simulateGlmer` | `newdata`・`newparams` (`theta`・`beta`・`sigma`)・`allowNewLevels`。結果に `warnings` | `simulate(newdata, newparams, allow.new.levels)` |
| `simulateGlmer` | `inverse.gaussian` の応答 (Michael, Schucany & Haas の生成法、内部の `rinvgaussVector`)。これまでは "not supported" のエラー | (R は statmod) |

内部: `glmerFrom` (lme4 の refit と同じく当てはめの推定値から始め、初期 PIRLS を飛ばす)、`refitLmer`・`refitGlmer`、
`mixedNewRows` (predict の組み立てで newdata の変量部分の行を得る)、`tildeIndex` の export。

## 2. Choices と決め方

すべて「推奨どおりに決めた (ユーザーの確認待ち)」。詳細は `oracle/mixedconfint-behaviour.md` と
`oracle/mixedsimulate-behaviour.md` の「Decisions for the user (1.35.0)」。

1. nAGQ > 1 のプロファイル: R と同じく当てはめが最小化した AGQ 逸脱度で行う。
2. ブートストラップの関数: `bootMerLmer`/`bootMerGlmer` (統計量は当てはめを受け取る JS の関数、配列かオブジェクトを返す)
   と confint の `method: "boot"`。
3. bootMer のオプション: `nsim`・`seed`・`useU`・`reForm`。出さないもの: `type = "semiparametric"` (lme4 のヘルプが
   「部分的な実装・実験的」)、並列化と進捗表示。
4. confint のブートストラップ: `nsim`・`bootType`・`seed`。出さないもの: `FUN` (bootMer を使う)、`boot.scale = "vcov"`、
   `...` 経由の bootMer の引数。`"stud"`・`"bca"` は R のヘルプどおり無し。
5. 分散パラメータのある family (Gamma・inverse.gaussian・gaussian) の変量効果の標準偏差: θ (varCorr と simulate と同じ)。
   lme4 の既定の統計量は θσ (NEW-mixed-2、R の誤りとして模倣しない)。
6. 当てはめ直し: lme4 の refit と同じく当てはめの推定値から始め、glmer の初期 PIRLS を行わない。結果は厳密な最適値。
7. 当てはめ直しのメッセージと警告: bootMer の結果には件数付きで (`"4 message(s): ..."`)。confint の結果には
   bootMer の警告 "some bootstrap runs failed (k/nsim)" と区間の警告だけ。
8. newparams: R のリストと同じ `{ theta, beta, sigma }` (R の別名 `par` は出さない)。省いた部分は当てはめの値と R の警告
   "some parameters not specified in setParams()" (lmer は sigma も必要、glmer は theta と beta)。条件付けする項は
   球面化された条件付きモード u を保ち b = Λ(θ_new) u (R の挙動)。
9. newdata と allowNewLevels: R の挙動どおり (newdata に現れる水準だけ新しい効果を生成、因子の水準の順に整列、
   新しい水準・欠測したグループは allowNewLevels が無ければ R のエラー、行の無い newdata は R のエラー)。
10. newdata での二項分布の試行回数 (NEW-mixed-4): newdata のもの (`cbind()` の 2 列の和、重みを列名で与えた当てはめでは
    その列、それ以外は 1)。R は当てはめの試行回数を使う (行数が違うと警告付きで使い回す)。
11. 逆ガウス分布の乱数: Michael, Schucany & Haas (1976)、1 回の呼び出しの n 個の正規乱数のあと n 個の一様乱数。
    statmod が oracle に無いので R とは照合できない。分散パラメータは σ²/w。内部関数のまま (公開の `rinvgauss` は
    d/p/q と合わせて後で)。
12. 分散パラメータ自体 (`.sigma` の行) のプロファイル区間は作っていない (下の「残ったもの」)。

## 3. R との照合の結果

| 試験 | 内容 | 結果 |
|---|---|---|
| `test/mixedProfileAgq.test.ts` (fixture `mixedProfileAgq.json`、`oracle/mixedprofileagq.R`) | cbpp nAGQ 1・5・25、Poisson nAGQ 7、Bernoulli nAGQ 3 の既定のプロファイル (8 呼び出し) | 相対 2e-4 以内 (R は区間の端をプロファイル表の補間で求めるため最大 1.7e-4 ずれる: NEW-mixed-1。R での offset の当てはめ直しで R の端は ζ が 3e-5〜2e-4 ずれ、rStats.js の端は 1e-6 以内: probe1・probe2)。rStats.js 自身の offset の当てはめ直しで ζ = ±z を 1e-8 で確認 (4 件) |
| `test/mixedBoot.test.ts` (fixture `mixedBoot.json`、`oracle/mixedboot.R`、amd64) | Dyestuff (ML、use.u を含む)、sleepstudy (REML、相関あり)、cbpp、Poisson (nAGQ 1 と 5)、Bernoulli、Gamma。bootMer の反復を 1 つずつ、confint の 3 種類・水準・parm・signames・level 1.1 | R の推定値からシミュレーションして (応答は R と同一)、反復は lmer と nAGQ > 1 で 4e-7、ラプラスの glmer で 1e-3 以内 (lme4 のラプラスの最適値が元のデータでも 3e-4 ずれる: D0555)。R 自身の反復から Davison & Hinkley の式で R の区間を 1e-13 で再現 (perc・basic・norm、警告も)。既知: Gamma の 4 番目の反復は R が失敗し rStats.js は当てはまる (NEW-mixed-3)、5 番目は rStats.js が失敗 (BUG-mixed-1)。Gamma の `.sig` の区間は NEW-mixed-2 |
| `test/mixedSimulateNew.test.ts` (fixture `mixedSimulateNew.json`、`oracle/mixedsimulatenew.R`、amd64) | 29 呼び出し: newparams (完全・一部・長さ違い・二項に sigma)、newdata (新しい水準・欠測グループ・re.form NA/NULL/部分・use.u)、2 項の Penicillin (水準の順)、cbpp・Poisson・Bernoulli・Gamma | 値 (連続は 1e-12、離散は完全一致) と呼び出し後の乱数の状態がすべて一致。既知 1 件 (cbpp の newdata で試行回数が違う: NEW-mixed-4、rStats.js の対が newdata の試行回数に合うことを確認) |
| `test/mixedSimulate.test.ts` (既存) | 逆ガウスの case | R は変量効果を引いたあと statmod が無くエラー。変量効果を引いたあとの乱数の状態が R のエラー時の状態と一致することを確認 |
| `test/mixedInvGauss.test.ts` | 逆ガウスの生成法 | 教科書の根の式で同じ正規・一様乱数から再構成 (1e-9)、乱数の消費、5 組の (μ, λ) で 2 万個の KS 距離と平均 (閉じた形の CDF)。R とは照合していない |
| `test/mixedConfint.test.ts` (既存) | nAGQ > 1 の profile がエラーでなくなった分を更新 | 通る |

## 4. 端の点検

点検済み (`test/mixed135Edge.test.ts` ほか、R の挙動は `experiments/feat135-mixed-edge1.txt`):

- 反復の数: nsim 1 → 区間 NaN で警告なし (R の NA)、nsim 0 → R のエラー、nsim 2.7 → 2 (R と同じ切り捨て)。
- 統計量が一部の反復でエラー: NaN の行・件数・メッセージ・R の警告 "some bootstrap runs failed (2/6)"、残りの反復は R と 5e-6。
  統計量の長さ違い・型違い。
- 尺度: 応答 ×1e150、×1e-150、×2^600、×2^-600 でブートストラップ区間がその倍 (相対 1e-7、境界 0 は 0 のまま)。
- 大きな共通の値: 応答 +1e6 で標準偏差の区間は不変、切片は平行移動 (1e-6)。
- 説明変数の尺度: nAGQ 7 の Poisson で x ×1e150・×1e-150 → x の区間が逆数倍、分散の区間は不変 (1e-6)。ここで NaN になる
  不具合を見つけて直した (固定効果を標準誤差の単位で最小化)。
- 退化: newdata の行が 0 → R のエラー。newparams の sigma 0 → 固定部分そのもの (R の 1500)。theta 0 → 新しい効果 0
  (R と同じ値 1504.874 …)。すべて新しい水準で re.form NULL。
- 重み: 逆ガウスの事前の重み 0 → NaN、1e8 → 平均の近く。(1e200 は glmer 自体が尺度のエラー: D0561)
- 欠測: newdata のグループの欠測 (allowNewLevels あり・なし、R と照合済み)。
- 境界: Dyestuff の反復の特異な当てはめ (.sig01 の下限 0、R と一致)。
- 分離に近い反復: cbpp の反復で二項の 1 件の数が R と違う原因を調べた (当てはめの平均の 3e-4 の差、乱数の流れの誤りではない)。
- 大きな n・多数の水準: 2000 行・400 群のブートストラップ (nsim 50、1.7 s)、newdata 500 行 × 100 反復 (0.06 s)。
- 速さ: confintLmer の boot nsim 500 (sleepstudy) 3.9 s、confintGlmer の boot nsim 500 (cbpp) 24 s、
  cbpp のプロファイル nAGQ 1 2.7 s・nAGQ 5 4.4 s (改良前 29 s・42 s)。

未点検:

- 重みが 1e±200 の glmer のブートストラップ (glmer が尺度のエラーを出す範囲)。
- 相関のある 2 列以上の項を持つ glmer のプロファイル (nAGQ > 1 は単一のスカラー項だけなので対象外、ラプラスでの
  解析的勾配の連鎖律 (dθ/d(sd, cor) の中心差分) は既存の試験の範囲でのみ確認)。
- `bootType` ごとの level の端 (0 や 1 ちょうど)。
- newdata に因子の新しい水準 (固定部分) があるとき (predict と同じエラーになるはずだが照合していない)。
- 部分的な reForm と newdata と newparams の 3 つの組み合わせ (2 つずつは照合済み)。
- 逆ガウスの乱数の R との一致 (statmod が無い)。

## 5. 残ったもの

- **分散パラメータ自体のプロファイル区間** (Gamma・inverse.gaussian・gaussian の glmer の `.sigma` の行、現在 NaN と
  警告)。ROADMAP の英語版では「profiles of `nAGQ > 1` fits and of the dispersion」と 2 つに分かれていて、依頼文の (2) は
  nAGQ > 1 の方と読んだ。lme4 のこれらの family のラプラスの基準は、罰則付き IRLS で分散パラメータを 1 に固定しているため
  (G13 と同じ問題)、分散パラメータの尤度プロファイルには基準そのものを決める必要がある (ユーザーの判断)。R は
  これらの当てはめのプロファイルを拒否する。
- **BUG-mixed-1** (rStats.js の誤り): Gamma (逆リンク) の当てはめで、lme4 の refit が θ 0.1243 に当てはめる応答を、
  rStats.js の glmer は「the minimisation of the deviance did not converge」で失敗する (当てはめの推定値からも、lme4 の
  最適値からも)。最小の再現 (データ全部) は `experiments/feat135-mixed-log.md` の「BUG-mixed-1」。推定される原因: 逆リンクで
  η が負になる領域に近い試行点で、glmerDeviance の PIRLS が失敗し (Infinity)、頑健な最小化が収束を判定できない。
  直し方の案: 試行点の失敗を信頼領域の縮小で扱う既存の仕組みが Gamma の逆リンクで働いているかを、この再現で追う
  (glmer の最小化の領域なので今回は触っていない)。
- **逆ガウスの乱数の流れ**: statmod を oracle のイメージと許可パッケージに足せば照合できる (ユーザーの判断)。
- 公開の `rinvgauss` (と d/p/q) は作っていない。
- `demo.test.ts` の `NOT_IN_DEMO_YET` に `bootMerLmer`・`bootMerGlmer` を足したので、CHANGELOG の Unreleased に名前が
  入るまで demo.test の「CHANGELOG に新しい名前がある」検査が落ちる (統合で CHANGELOG を書くときに通る)。

## 6. 差異 DB の本文の案

節は既存の「Mixed models: confint and simulate」(「混合モデルの confint と simulate」) を想定。

**NEW-mixed-1** (r-inaccurate)

- en: `- **Profile intervals of glmer fits:** R's endpoints are interpolated in its profile table and are off by up to
  1.7e-4 relative (cbpp, nAGQ 1, 5 and 25; a Poisson fit with nAGQ 7; a Bernoulli fit with nAGQ 3): at R's endpoints
  offset refits give ζ = 1.96019 (cbpp period2, nAGQ 1) and −1.960003 / 1.959937 (Bernoulli x), not ±1.959964.
  rStats.js finds the roots of ζ to 2e-10 (ζ = ±z to 1e-8 by its own offset refits). Since 1.35.0 the profiles of
  nAGQ > 1 fits are computed (on the AGQ deviance).`
- ja: `- **glmer の当てはめのプロファイル区間:** R の端はプロファイル表の補間で、相対で最大 1.7e-4 ずれます (cbpp の nAGQ
  1・5・25、nAGQ 7 の Poisson、nAGQ 3 の Bernoulli)。R の端での offset による当てはめ直しの ζ は 1.96019 (cbpp の period2、
  nAGQ 1)、−1.960003 / 1.959937 (Bernoulli の x) で、±1.959964 ではありません。rStats.js は ζ の根を 2e-10 まで求めます
  (自身の offset による当てはめ直しで ζ = ±z を 1e-8 で確認)。1.35.0 から nAGQ > 1 の当てはめのプロファイルも
  (AGQ の逸脱度で) 計算します。`
- 根拠: `experiments/feat135-mixed-agq-probe1.txt`、`probe2.txt`、`probe3.txt`、`test/mixedProfileAgq.test.ts`。

**NEW-mixed-2** (r-bug の候補。報告するならユーザーが別 LLM で)

- en: `- **The bootstrap's standard deviations for families with a dispersion:** lme4's default statistic of
  \`confint(method = "boot")\` multiplies the random-effect standard deviations of a Gamma, inverse Gaussian or gaussian
  glmer by sigma (θσ; R's \`.sig01\` interval is that of θσ, checked from R's own replicates), although \`VarCorr\` reports
  θ and \`simulate\` draws b = Λ_θ u with u ~ N(0, I). rStats.js's statistic is θ, the fit's \`varCorr\`.`
- ja: `- **分散パラメータのある family のブートストラップの標準偏差:** lme4 の \`confint(method = "boot")\` の既定の統計量は、
  Gamma・逆ガウス・gaussian の glmer の変量効果の標準偏差に sigma を掛けます (θσ。R の \`.sig01\` の区間は θσ のもので、
  R 自身の反復から確認)。\`VarCorr\` は θ を返し、\`simulate\` は u ~ N(0, I) で b = Λ_θ u を引きます。rStats.js の統計量は
  θ (当てはめの \`varCorr\`) です。`
- 根拠: `test/mixedBoot.test.ts` の「R's own replicates」の gamma、fixture `mixedBoot.json`。

**NEW-mixed-3** (r-fails)

- en: `- **Bootstrap refits:** a refit that lme4 fails (a Gamma replicate, "some bootstrap runs failed (1/5)") can be
  fitted by rStats.js, whose refits are exact optima started from the fit's estimates; the intervals then use one more
  replicate than R's.`
- ja: `- **ブートストラップの当てはめ直し:** lme4 が失敗する当てはめ直し (Gamma の反復、"some bootstrap runs failed (1/5)")
  を rStats.js は当てはめることがあります (当てはめの推定値から始める厳密な最適値)。区間は R より 1 つ多い反復で
  求めます。`
- 根拠: fixture `mixedBoot.json` の gamma、`test/mixedBoot.test.ts` の KNOWN_REPLICATES。

**NEW-mixed-4** (r-bug)

- en: `- **simulate with newdata for a binomial cbind() response:** lme4 takes the numbers of trials from the fit, not
  from newdata (newdata of the fit's 56 rows with every size + 5: the simulated pairs add up to the fit's sizes; with
  9 rows R recycles the fit's 56 sizes with the warnings "longer object length is not a multiple of shorter object
  length"). rStats.js uses newdata's: the sum of the two response columns (or the weights' column when the fit's
  weights were a column name, otherwise 1).`
- ja: `- **二項分布の cbind() の応答で newdata を与えた simulate:** lme4 は試行回数を newdata ではなく当てはめから取ります
  (当てはめの 56 行で試行回数をすべて +5 した newdata: シミュレーションした対の和は当てはめの試行回数。9 行では当てはめの
  56 個を警告 "longer object length is not a multiple of shorter object length" 付きで使い回します)。rStats.js は newdata の
  ものを使います (応答の 2 列の和。当てはめの重みを列名で与えた場合はその列、それ以外は 1)。`
- 根拠: `experiments/feat135-mixed-sim1.txt`、`sim2.txt` (c)、`test/mixedSimulateNew.test.ts` の KNOWN。

**design-choice (逆ガウス)**

- en: `- **Inverse Gaussian responses in simulateGlmer:** lme4 needs statmod's rinvgauss, which the oracle does not
  have (R itself has no inverse Gaussian generator); rStats.js uses Michael, Schucany & Haas's (1976) generator, the n
  standard normals of a replicate first, then its n uniforms, with the dispersion σ²/w. The random effects before
  the responses are R's stream; the responses are not verified against R.`
- ja: `- **simulateGlmer の逆ガウス分布の応答:** lme4 は statmod の rinvgauss を使い、oracle にはありません (R 本体に逆ガウスの
  生成法はない)。rStats.js は Michael, Schucany & Haas (1976) の生成法で、反復の n 個の標準正規乱数のあと n 個の一様乱数、
  分散パラメータ σ²/w です。応答の前の変量効果は R の乱数の流れどおりで、応答は R と照合していません。`

**既存項目の更新の案**: D0618 の「`simulate`、`confint`、`profile` (see ROADMAP)」は古い記述 (`simulateGlmer`・
`confintGlmer` は既にある)。この行から外し、残る「分散パラメータのプロファイル」だけを書くのがよい。D0674 (分散
パラメータの行) はそのまま。

## 7. CHANGELOG の案 (英語)

```
### Added

- `bootMerLmer` and `bootMerGlmer` (`/mixed`): the parametric bootstrap of a mixed-model fit (lme4's `bootMer`):
  `nsim` responses simulated with R's random stream (as `simulateLmer`/`simulateGlmer`, with `seed`, `useU` and
  `reForm`), the model refitted to each from the fit's estimates (as lme4's `refit`), and a statistic of every refit
  given as a JavaScript function; failed refits are rows of NaN with R's warning.
- `confintLmer` and `confintGlmer`: `method: "boot"`, the bootstrap intervals of lme4's `confint(method = "boot")`
  (`nsim`, default 500; `bootType` `"perc"`, `"basic"` or `"norm"`, Davison & Hinkley's formulas and boot.ci's
  warnings; `seed`).
- `confintGlmer`: profile intervals of fits with `nAGQ > 1`, on the adaptive Gauss-Hermite deviance.
- `simulateLmer` and `simulateGlmer`: `newdata`, `newparams` (`theta`, `beta`, `sigma`) and `allowNewLevels`, as
  lme4's `simulate` (new effects for newdata's levels in R's order and random stream; conditioned terms keep the
  spherical modes); the result has `warnings`. For a binomial `cbind()` response the numbers of trials are newdata's
  (lme4 uses the fit's).
- `simulateGlmer` simulates the inverse.gaussian family (Michael, Schucany & Haas's generator; lme4 needs statmod,
  so the responses are not compared with R).

### Changed

- `confintGlmer`'s profiles minimise the nuisance parameters with the analytic gradient of the deviance and the fixed
  effects in units of their standard errors: about ten times faster, and a predictor in units of 1e±150 no longer
  makes an interval NaN.
```

## 8. README・ROADMAP の更新の案

- README.md の表の混合モデルの行: `confintLmer`, `confintGlmer`, `simulateLmer` and `simulateGlmer` →
  `confintLmer`, `confintGlmer` (profile, Wald and parametric bootstrap), `simulateLmer` and `simulateGlmer` (with
  `newdata` and `newparams`), `bootMerLmer` and `bootMerGlmer` (lme4's `bootMer`)。README.ja.md も同様に
  「`confintLmer`・`confintGlmer` (プロファイル、Wald、パラメトリック・ブートストラップ)・`simulateLmer`・`simulateGlmer`
  (`newdata`・`newparams` も)・`bootMerLmer`・`bootMerGlmer` (lme4 の `bootMer`)」。
- README.md 179-180 行 (と README.ja.md 179-180 行) の説明: 「profile likelihood by default, Wald intervals with
  `method: "Wald"`, parametric bootstrap intervals with `method: "boot"`」を足す。
- ROADMAP.md の「Left out by decision」の Mixed models: 「the profile of the dispersion (the `.sigma` row of Gamma,
  inverse Gaussian and gaussian glmer fits); the comparison of inverse Gaussian simulation with R (statmod is not in
  the oracle)」に置き換える。ROADMAP.ja.md: 「**混合モデル**: 分散パラメータのプロファイル (Gamma・逆ガウス・gaussian の
  glmer の `.sigma` の行)、逆ガウス分布の乱数の R との照合 (statmod が oracle にない)」。

## 9. 確認

- `npx tsc --noEmit -p tsconfig.json`: エラー 0。
- `npx --yes typedoc@0.28.20 --emit none`: 警告 0。
- `node scripts/api-ja-extract.mjs`: 未訳 0・stale 0 (mixed-models.json の新しい 39 項目と更新 3 項目を訳した)。
- `node scripts/option-keys.mjs --write`: 生成ブロックは手書きと一致 (変更 0)。
- `docs/r-functions.md`・`docs/ja/r-functions.md` を再生成 (日本語の説明は `docs/ja/r-functions.json` に追加)。
- 全体の `npx vitest run`: 805 ファイル中 804 通過、8181 試験通過・34 skip。落ちるのは `test/demo.test.ts` の
  「`bootMerLmer` is not new in CHANGELOG.md's Unreleased section」の 1 件だけ (NOT_IN_DEMO_YET に足した新しい export が
  CHANGELOG にまだ無いため。CHANGELOG は変えない指示なので統合で通る)。

## 10. コミットの一覧 (dev/mixed-1.35)

```
2b32fdaa 1.35.0 mixed: profile intervals of glmer fits with nAGQ > 1; the parametric bootstrap (bootMerLmer, bootMerGlmer) and confint's method "boot" (perc, basic, norm), checked against lme4 2.0-6 replicate by replicate
176b58b5 1.35.0 mixed: simulateGlmer for the inverse.gaussian family (Michael, Schucany & Haas's generator; normals then uniforms, not verified against statmod, which the oracle lacks)
f819e045 1.35.0 mixed: simulateLmer and simulateGlmer with newdata, newparams and allowNewLevels (R's random stream, checked against lme4 2.0-6; binomial sizes from newdata)
c81e5618 1.35.0 mixed: edge cases (R's NA for fewer than two replicates, R's errors for nsim 0 and newdata without rows); glmer profiles minimise with the analytic gradient and the fixed effects in units of their standard errors (10 times faster; a predictor in units of 1e150 no longer fails)
bc1cdbb5 1.35.0 mixed: the behaviour documents' 1.35.0 sections and Choices (decided as recommended, awaiting the user), the record of the experiments, the TSDoc of confint's new methods, the Japanese API translations, the report
(この報告の追記のコミット)
```
