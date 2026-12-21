# A1 照合の残り (1.48.0) の記録 (時系列)

依頼文 experiments/w148/request-agent-a1.ja.md。worktree .claude/worktrees/w148a、ブランチ dev/w148-a1、土台 0716827ba (確認済み)。
計画 briefs/w148/plan.ja.md、全体の記録 experiments/w148-log.md。一時ファイルは $CLAUDE_JOB_DIR/tmp/a1/ (= /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/a1/)。

## 判断待ち

- forecast 9.1.0 の文言の書き直し: rStats.js が写していた forecast の警告 10 種・エラー 18 種を 9.1.0 の文に変えた (推奨: 照合の
  基準を 9.1.0 にしたので文も合わせる)。ほかの案: 9.0.2 の文のまま KNOWN と差異の DB に書く。カタログの英語の文と正規表現と
  警告の台帳 3 つは同じ文に直した。7 言語の訳は ID のまま (P9 で見直す: changelog-lines.md の Warnings)。
- fixture のタグ: forecast を読む oracle と網羅の配列の 2 分野 (na・timeseries) を rstats-oracle-amd64:4.6.2-w147b にした。
  helpers134 だけは arm64 の fixture のまま (forecast の部分は 9.1.0 でも同じ、x86_64 にすると別の部分の最後の桁が変わり
  minRootModulus の試験が通らない)。推奨: このまま。scripts/oracle.sh に `# oracle-image:` を足した (道具の変更)。
- ets の欠測値と乗法誤差 (D1557): R と同じく欠測の時点の log|mu| を数える形にした (推奨: 平方和の項の n に欠測を数える R の形を
  1.20.0 から写しているので、そろえると尺度によらず R と同じ選択になる)。ほかの案: 両方とも観測だけで数える正しい尤度 (欠測の
  ある加法の模型の対数尤度も R と違ってしまう)。
- arima0: 系列の最大が 2^±30 の外のときだけ標準化した (推奨: ふつうの系列をビットまで変えない)。ほかの案: いつも 2 の冪で
  標準化する (arima と同じ。ふつうの系列の結果が Nelder-Mead の止まり方の分 1e-8 ほど動く)。
- emmeans の regrid と biasAdjust (D1560): R は emmeans(regrid =) で 2 回調整する。rStats.js は 1 回 (推奨: R 自身の regrid() と
  同じ)。ほかの案: R に合わせて 2 回。
- 項目 5 の「本物の残り 2 件」の読み方: 102 関数の調査の本物 4 関数 (直したのは 2 件) と、セッション 71 の候補 2 件 (glmConfint・dnbinom)
  のどちらも直っていた。推奨: 項目 5 は閉じる。ほかの案: 別の 2 件を指していたなら、その名前を教えてもらって調べる。
- R018: R-devel r91121 の wilcox の正確な区間は R 4.6.2・rStats.js と広く違い、規則が分からない。推奨: R の公開 (4.7.0) を待つ。
  ほかの案: 外部の読み手 (ChatGPT) に R-devel の新しい規則を言葉と数式で聞き、R-devel で確かめて合わせる。
- rocTest の 2 曲線の dataUsage: 形は変えず TSDoc に読み方を書いた (推奨: ほかの比較と同じ U7 の形を保つ)。ほかの案: rocTest だけ
  上の段を 2 曲線の合計にし、2 つ目の曲線の番号をずらして並べる。

## 残り

- 項目 3: UNRESOLVED-W4-1〜6 は手をつけていない (それぞれ設計した probe が要る、見込み 1 件 半日): W4-1 glmer の gaussian 逆リンクで
  offset が 0 をまたぐと PIRLS が収束しない、W4-2 clm の joint tests ("(confounded)" と R の "cut")、W4-3 尺度の模型の clm の
  emmeans を尺度の因子で平均 (3%)、W4-4 counterfactuals・cov.keep の jointTests、W4-5 offset 引数の当てはめの jointTests、W4-6
  因子として残した共変量の emtrends。
- 項目 3: 網羅の配列の 1e±150 と多数の水準の軸を全分野に: 119 の配列の仕様に軸を足して作り直し、全分野の R の実験を流し直して
  仕分ける。見込み数日 (regression だけで R 約 1.5 時間、全体で十数時間と仕分け)。着手していない。
- 項目 2: UNRESOLVED-mv-2 (adjusted の部分集合の sv、R の実験 3 回)、UNRESOLVED-plot-2 (#289・#294、R の実験 3 回)。
- 項目 7: R018 (R-devel の新しい規則が分からない、判断待ち)。
- 気づいた差 (着手していない):
  - ets の AAN で alpha を固定したとき rStats.js の最適化が R の推定値より悪い点で止まる (欠測なしでも: -53.74 対 -52.81。
    experiments/w148/a1/c04b-ets-na-at.mts、test/etsMissing.test.ts の注)。rStats.js の誤りの可能性が高い。
  - stlm に季節の etsModel ("AAA"・"ZZZ") を渡すと、R は警告して季節を外すが rStats.js は "AAA" でエラー、"ZZZ" で黙って外す
    (c08-stlm-seasonal-model.mts)。
  - ca の mjca(lambda = "adjusted") は 09 の 3 変数の表で全体の分析でも "non-conformable arguments" で止まる (rStats.js は返す)。
  - autoArima は 1 つの値で "Not enough data to proceed." を出すが、R の auto.arima(5) は当てはめる (04-forecast-messages.txt)。
  - differences.mjs の set で r-bug から別の分類に変え verdict を n/a にするのは 1 回ではできない (検査が古い分類で走る)。2 回に分けた。

## 2026-12-21 開始
- 決まりの変更 (コーディネーターから、作業中に): 新しい警告は英語の文を src に書くだけ。8 言語のカタログ・when・契約は
  P9 でメインのセッションが作る。新しい警告は changelog-lines.md の「## Warnings (to catalogue in P9)」に 1 行ずつ。
  warning:audit は流さない。

## 項目 6 RC4-1: forecastFromArima を R の 17 桁の係数で固定して照合 (直した: 試験)

- 02-rc41-arima-17.R (4.6.2-w147b, forecast 9.1.0): 試験の 2 つの当てはめ (AR(1)、ARIMA(2,1,1)) の係数・sigma2・forecast() の平均と
  区間を 17 桁で。係数を固定した当てはめ (fixed、transform.pars = FALSE) でも R の予測は同じ。
- c02-rc41.mts: rStats.js の arima を R の係数で固定すると sigma2 は AR(1) で一致、(2,1,1) で 2.5e-13、予測の平均・区間は 4.6e-14 以内
  (推定させた当てはめの係数は 5e-7 と 2.6e-5 ずれる: 0.0051 の許容はこの差の分)。
- oracle/forecastFromArimaStats.R → test/fixtures/forecastFromArimaStats.json (イメージ 4.6.2-w147b)。test/forecastFromArimaStats.test.ts に
  「R の 17 桁の係数で固定した当てはめで 1e-12 (相対)」の試験を足した (sigma2・平均・区間)。既存の許容 0.0051 の試験は当てはめの差の
  試験としてそのまま。R の実験 1 回。

## 項目 5 極端な尺度で黙って NaN の「本物の残り 2 件」(既に直っていた: 記録)

- HANDOFF-until-1.42.1 の節「極端な尺度で黙る 102 関数の調査と 2 件の修正」: 本物 (W) は 4 関数 (coxme・predict.coxme・anova.coxme と
  summary.tobit) で、直したのは 2 件 (coxme の時刻のまとめ、tobit の Log(scale) の z と p)。4 関数とも 1.41.1 で直っている
  (test/scalesilent.test.ts 3 件、今も通過)。節の中に「未対応 2 件」に当たるものはない。
- 同じ頃の「この版の外の候補」(セッション 71) の 2 件、(a) glmConfint の重み ×1e-10・×1e100 で NaN と (b) dnbinom(1e100, 1e300, mu 1e100, log)
  の −3.6e34 は 1.47.0 の W1 で直っている: c01-silent-candidates.mts で (b) は −116.048 (正しい)、(a) は重み ×1e100 で推定値そのもの
  (正しい: 必要な逸脱度の変化が 3.8e-100)、×1e-10 で NaN は当てはめが倍精度で計算できない所の NaN として D1495 (r-fails、R はエラー) と
  glmConfint の TSDoc に書いてある。
- 結末: 残りなし (どちらの読み方でも直っている)。判断待ちに書いた (読み方の確認)。

## 項目 1 forecast の fixture を 9.1.0 に (直した・記録した)

**fixture のタグ: rstats-oracle-amd64:4.6.2-w147b (forecast 9.1.0、ほかのパッケージは 4.6.2-w147 と同じ)。**
- 道具: scripts/oracle.sh に `# oracle-image: <image>` の行を足した (その oracle だけそのイメージで流す。`# oracle-platform: amd64`
  が要る)。oracle/fuzz1351.R は forecast を読む実験のある分野 (na と timeseries) を、forecast が 9.1.0 より古いイメージでは
  分野ごと外す (ファイルに触れない)。その 2 分野は
  `RSTATS_ORACLE_AMD64_IMAGE=rstats-oracle-amd64:4.6.2-w147b FUZZ1351_ONLY='^fuzz1351-(na|timeseries)-' npm run oracle -- fuzz1351`
  で作る。fixture の見出しの packages に forecast を足した。
- 作り直したもの: oracle の ets・forecastSimple・autoArima・stl・options134・degenerate134・degenerate134c・sizeedge (イメージの行つき)、
  forecastArima と demoplots は同じ出力 (変化なし)。helpers134 は arm64 の fixture のまま (forecast の部分 easter・ocsbCritical は
  9.1.0 でも同じと確かめた。x86_64 にすると他の部分が最後の桁で変わり、minRootModulus の「R が不正確」の試験が通らなくなるので
  戻した)。網羅の配列の実験: na-ts と timeseries の forecast を読む 8 本 (arima・decomp・filter は出力が同じ)。
- 外れも含めた R の実験: 01 (NEWS: commonmark がなく失敗)、03 (欠測 1 つの ets を設計)、04・08 (forecast の文言 35 種を 9.1.0 と
  9.0.2 で)、05 (stlm の etsmodel)、06・06b (ocsb の case 40)、07・07b・07c (LakeHuron の ARIMA(1,1,1))。
- 9.1.0 の変化と仕分け:
  - 文言の書き直し: 警告 10 種・エラー 18 種を rStats.js でも 9.1.0 の文に (src/timeseries の ets・autoArima・forecastArima・
    forecastUtils・forecastSimple・forecastDispatch・stl、カタログの英語 en.ts・warningCatalog.ts の文と正規表現、警告の台帳 3 つ
    experiments/w147/warnings-inventory.json・a/warning-source-classification.json・a/warning-catalog-supplement.json の文)。
    ほかの 7 言語の訳は ID のまま (意味は同じ)。
  - D1242 の正規表現に "No model could be fitted." (na-ts・expsmooth)、fcarima の "No suitable ARIMA model found." と
    "No ARIMA model could be estimated." も。
  - 9.1.0 で R が rStats.js と同じになったもの (古い KNOWN を消した): croston の予測 (D0805、R009)、easter (D0805、R040)、meanf
    (D0807、R014)、dm.test (D1442、D1257 の NEW-ts-14)、stlm の biasadj (D1247)、ocsb のラグ (D0804、R007: stl.test の 5 件、
    options134 の sea_ocsb_max2)、auto.arima の探索 (D0803: LakeHuron)、ets の D0801 (ets.test で 3 点も照合するように)、
    ses の定数 (D0814)、ets の 4 件のモデル選択 (#379・385・387・518)。
  - 9.1.0 に合わせて rStats.js を変えたもの: croston の当てはめ値を最初の需要まで NaN に (9.0.2 は 0)。
  - D0957: 9.1.0 は "1 missing value deleted" を出さないので、KNOWN を「最初の 10 個に欠測」の位置で見分けるように
    (ets・forecast.ets・ses・forecast.stlm)。03 で、9.0.2 が当てはめた所では 9.1.0 の値は同じと確かめた。
  - D0814: Box-Cox の後で定数になる系列 (1e-305 付近で lambda 2・0.5) を KNOWN に (#385・#397)。
  - 新しい差: D1555 (r-fails: 9.1.0 の ocsb.test が 13 点・maxlag 3 で止まり nsdiffs が 0 に)、D1556 (r-inaccurate: LakeHuron の
    ARIMA(1,1,1) を R の CSS-ML が鞍点で止まり Inf に)。
  - options134: 9.1.0 の stlm(etsmodel = "MAdN") はエラー (oracle で記録、rStats.js も RangeError で一致)。
- **rStats.js の誤り (見つけて直した): 欠測値のある乗法誤差の ets の対数尤度** (D1557、matched)。03 の設計した当てはめで、R の
  対数尤度は欠測の時点の log|mu| も数える (R から観測だけの値を引くとちょうど -log(当てはめ値)、6 件とも)。rStats.js は平方和の
  項の n は R と同じく長さなのに log|mu| の和だけ欠測を除いていたので、(a) 乗法の模型の基準が R と違い、(b) 系列を 2 の冪 c で
  割って当てはめる仕組みで、加法と乗法の基準の戻し方が 2n log c と 2 nObs log c に分かれ、模型の選択が尺度によった
  (c09: 自分の当てはめの報告の対数尤度が etsAt の値と log 32 ずれていた)。まず戻し方を nObs にする案を試したら、R と逆の選択に
  なる例 (#425) が出た → R と同じく欠測の時点の log|mu| を数える形に (src/timeseries/ets.ts の etsFilter・etsLik)。その結果
  ほかに 2 件 (expsmooth の nearTie、fcstl の #387) が R と一致するようになり、古い KNOWN を消した。test/etsMissing.test.ts
  (oracle/etsMissing.R) で 24 件。
- 見つけたが手をつけていないもの (残り): AAN で alpha を固定したときの rStats.js の最適化が R より悪い点で止まる
  (欠測なしでも: -53.74 対 R の推定値で -52.81)、stlm に季節の etsModel ("AAA"・"ZZZ") を渡したとき R は警告して季節を外すが
  rStats.js はエラーか黙って外す。

## 項目 2 W3 の残り: mv-2 (mjca の部分集合) (直した 1 つ・記録した 2 つ・未解明 1 つ)

- 09-mjca-subset.R (3 変数 2・3・2 カテゴリ 12 行、部分集合 2 つ、3 つの lambda)、09b (4 変数 16 行: 3 変数の表では adjusted が
  全体でも "non-conformable arguments" で止まったため)。c10・c11 で候補の規則を試した。
- indicator の部分集合: R の sv と慣性は全体の分析のもの (どの部分集合でも同じ) で、行の座標は部分集合の行列 S の u/sqrt(r)
  (rStats.js と符号を除いて一致)。R の出力は 1 つの分析になっていない → D1558 (r-bug、suspected)。
- Burt の部分集合の行: R の行 = sum_k z_ik a_k / (Q sv_d) (部分集合のカテゴリについて。比が全行・全次元で 1/sv_d)。推移式から
  部分集合の中心化の項を除いた形で、rStats.js (S の標準の行の座標、中心化されている) と各次元で定数だけ違う → D1559
  (r-bug、suspected)。sv・慣性・列は一致。
- adjusted の部分集合: **総慣性は R の規則が分かったので直した**: Q/(Q-1) × (部分集合の Burt 行列の慣性 − その対角ブロックの慣性)、
  対角ブロックの慣性 = sum_q [sum_k (1/Q − c_k)^2 + (sum_k c_k)^2 − sum_k c_k^2] (変数をまるごと選ぶと (J_sub − Q_sub)/Q^2 で、
  rStats.js の前の式と wg93 の fixture はこの場合)。src/multivariate/mjca.ts。sv (と inertia.e) は未解明: (Q/(Q-1))(lambda^2 − 1/Q)、
  次元ごとに対角ブロックの分を引くもの、Burt 行列から対角ブロックを引いた固有値のどれでもない (R の実験 3 回: 45a・09・09b)。
- oracle/mjcaSubset.R → test/fixtures/mjcaSubset.json、test/mjcaSubset.test.ts (11 件)。網羅の配列の KNOWN を lambda ごとに 3 つに
  分けた (D1558・D1559・UNRESOLVED-mv-2)。
- 気づいたこと (残り): R の mjca(lambda = "adjusted") は 09 の 3 変数の表で全体の分析でも "non-conformable arguments" で止まる
  (rStats.js は返す)。D1215 (r-fails) の種類かもしれないが確かめていない。

## 項目 7 (一部) tobit の numericState、arima0・autoArima の scaledFit (判断して直した)

- 1.41.0 で「数値を変えない」として落とした状態の中身を見た (R なし、尺度の不変性で):
  - tobit (c16-tobit-state.mts): 内側の survreg の numericState がないと、共変量 ×2^-900 で se.fit が NaN、×2^900 で誤り (0.3398 対
    0.4397)、dfbeta も NaN か誤り。**残すことにした**: tobit の結果に内側の numericState を持たせ、応答を 2^e で割った場合は指数を
    e だけずらす (共分散は同じ)。src/models/tobit.ts。係数・要約は前と同じ。
  - autoArima (c17-arima-scaled.mts): 平均は 1e-12 で不変だが、×2^1000 で区間が Infinity、×2^-1000 で誤り。結果の欄は選んだ当てはめ
    そのものなので **scaledFit を残した** (src/timeseries/autoArima.ts)。
  - arima0: 内側の arima の scaledFit は arima0 の係数と合わない。arima0 自身の推定 (Nelder-Mead) が元の尺度で動くので、
    ×2^±500 で予測が 1e-8、×2^±1000 で 1e-3 ずれ標準誤差が Infinity・誤り。**系列の最大が 2^±30 の外のときだけ** 2 の冪で割って
    当てはめ、unscaleArima で戻す (scaledFit もつく) ように直した (src/timeseries/statsTs.ts)。ふつうの系列はビットまで前と同じ。
    遠い尺度どうしは 1e-12 で一致、ふつうの尺度の当てはめとは Nelder-Mead の止まり方で 2.4e-8 違う (標準化しない前と同じ精度)。
- 試験 test/scaleState148.test.ts (5 件)。arima・autoArima・tobit・survreg の関係する 15 ファイル 565 件通過。

## 項目 2 W3 の残り: plot-2 (clm の 19 件) (直した 1・記録した 16・未解明 2)

- 19 件を c12-clm-values.mts (c68 に警告を足した) で見て種類に分けた:
  - offset を確率のモード (prob・cum.prob・exc.prob・mean.class) か regrid と一緒に与えたもの (#26・30・145・147・157・241・258・
    277・282): D1549 の種類 (emmeans は regrid の後に新しい尺度で offset を足し、順序の確率のモードもその regrid にあたる: #145 は
    prob 0.333 + 0.5、#277 は regrid sqrt で (sqrt(7.6823) + 0.5)^2 = 10.7039)。D1549 の文を広げた。
  - 推定値と SE は同じで、clm の当てはめの収束のメッセージだけが違うもの (#34・45・154・219・226): 新しい D1561 (note)。
  - 別名の x の行を rStats.js が NaN、R が値 (#57・69): D0839 の種類。
  - **#71 は rStats.js の誤り**: sigma 1.5 を与えた regrid つきの clm の格子で "Bias adjustment skipped: No valid 'sigma'" を出していた。
    10-emm-regrid-sigma.R (poisson と clm、regrid・bias.adjust・sigma の組合せ) で R の規則: emmeans(regrid =) は regrid で調整し、
    さらに regrid した格子の要約でも bias.adjust と sigma を使ってもう一度調整する (poisson の log で (1 + 1.5^2/2) が 2 回: D1560、
    r-bug suspected。regrid() を後からかけると 1 回)。戻す変換のない latent のモードでは要約で 1 回だけ調整 (0.2945 → 0.4748)。
    **直した** (src/models/emmGrid.ts の buildGrid の regrid): regrid で調整したときは要約で再び調整しない (biasAdjust false)、
    調整しなかったときは sigma を残す。R と同じ値 (2e-8 以内: R は h'' を数値微分する、feat135-emmeans-log.md 6) と同じ警告。
    oracle/emmRegridSigma.R、test/emmRegridSigma.test.ts (8 件)。
  - 残り 2 件 (#289: latent・regrid logit・rescale で 1 つの値が 2e-6、#294: prob・offset 0・regrid probit・rescale で 1%):
    UNRESOLVED-plot-2 (R の実験 3 回: 46・47・10)。

## 項目 2 W3 の残り: D1553 (rqSummary の rank の退化した頂点) (直した)

- 推定値で双対実行可能な制約つきの基底が見つからないとき、推定値ですべての行が厳密に当てはまっていれば (定数の応答など)、
  端点を推定値にする (quantreg と同じ。T が臨界値に届かない向きは前の判定で有界でないとされる)。src/models/rq.ts。
  網羅の配列の #160 は R と一致し、D1553 の KNOWN を消した。D1553 は matched に書き直した。R の実験なし。

## 項目 4 special1b1 の深い点検 (gamma・lgamma・pgamma・qgamma) (記録した: rStats.js の誤りなし)

- 11-special1b1-deep.R: 極の近く (-k ± 1e-15〜0.5、k = 1〜180)、溢れ・下溢れの端 (171.62、-177.5 など)、大きな引数 (lgamma 1e305・1e308)、
  1 と 2 の近く (lgamma の桁落ち)、不完全ガンマの両側 (x = a(1 + k/sqrt(a))、a = 1e-10〜1e10) と極端な x、両方の裾と log、qgamma の
  裾の確率。694 点。
- c15-special1b1.mts: 1e-13 (相対) を超えて違うのは 18 点 (重複を除き 16)。c15-judge.py (mpmath 60 桁、`uv run --with mpmath`、引数は
  倍精度そのもの): どの点も rStats.js が約 1 ulp 以内、R が数百 ulp 以上ずれる (R の gamma は -171 の近くで 0、lgamma は 1 と 2 の近くで
  桁落ち、pgamma の形 1e10 の遠い裾 523 ulp、qgamma の形 1e-10 の p→1 で 600 ulp)。mpmath の下側の級数は a = 1e10 で収束しないので、
  上側から求めた。
- D1562 (r-inaccurate)。test/special1b1deep.test.ts (4 件、mpmath の値)。R の実験 1 回。

## 項目 7 (一部) R018: wilcox の同順位の正確な区間を R-devel の直しに合わせる (未解明: 合わせていない)

- rstats-rdevel-amd64:latest は r91079 (直しの r91087 より前)。直しの後の r91121 は arm64 の rstats-rdevel-src-arm64 (jsonlite なし)。
- 12-r018-rdevel.R (experiments/r018-144 の 126 例を jsonlite なしで): R-devel の区間は R 4.6.2・rStats.js と 24 例で、報告する
  水準は 99 例で違う。端の規則だけではなく、1 標本の水準や内側の端も動く (0 のない系列でも)。12b (NEWS): R-devel の項目は
  「digits.rank の既定を Inf から 7 に、digits.zap を足す (PR#18035、PR#19071)」だけで、PR#19404 (R018) の記述はない。
  c19-r018-compare.mts (r018-144 の候補の規則を R-devel の水準に当てる): どの候補もまとめては合わない。
- 結末: 未解明 (R の実験 2 回)。R-devel は日々変わるので、R が直しを公開する (4.7.0) まで rStats.js の規則のまま。D0079 の followUp に
  書いた。判断待ちに書いた (外部の読み手に新しい規則を聞くか、公開を待つか)。

## 項目 7 (一部) D0135 (omega の Heywood) (記録で閉じた: verdict confirmed)

- 判断が未決だったのは bug.verdict (「minres の勾配は数学的な確認が要る」)。勾配でなく目的関数で確かめた: 13-omega-minres.R で
  網羅の配列の Heywood の 4 例 (c03-omega-heywood.mts で抜き出した) を psych の fa (minres) にかけ、fa 自身の残差行列から
  非対角の残差の平方和を出した。c20-omega-minres.mts: 3 例は rStats.js と 1e-9 で同じ、#44 は psych 0.014745181 に対し rStats.js は
  同じ制約の中で 0.014745083 (psych が最小より上で止まる)。psych の当てはめは文書の目的関数の最小ではない → **verdict を confirmed**
  にした (basis に書いた)。rStats.js は今のまま (最小まで進む)。R の実験 1 回。

## 項目 7 (一部) rocTest の 2 曲線の dataUsage の読みやすさ (文書で直した)

- 2 つの曲線 (当てはめ) の比較の dataUsage は、すべての当てはめの比較と同じ形 (U7: parts "1"・"2" に各曲線、上の段は最初の曲線の
  数) で、数は正しい。形を rocTest だけ変えるとほかの比較と食い違うので、形は変えず、rocTest の TSDoc に読み方を書いた
  (parts "1"・"2" に各曲線の controls・cases、上の段の dropped は最初の曲線の観測の番号)。判断待ちに書いた。

## 項目 3 W4 の残り: UNRESOLVED-W4-7 (trimfill の n.iter.max = 1) (直した)

- 27 件の違いは k0 は同じで、埋めた研究 (2 theta − TE) が一定だけずれていた。rStats.js は最後の繰り返しの後で k0 を更新してから
  theta を出し直していた。最後の繰り返しの theta (k − prev 件の推定) を使うようにすると 19 件が完全に一致し、残り 8 件は反復の
  推定量 (PM・REML・EB・ML) の tau2 の 1e-5 の差だけ (既存の ITERATIVE の KNOWN)。src/meta/metaextra.ts、TSDoc にも書いた。
  KNOWN の W4-7 を消し、ITERATIVE を n.iter.max の条件なしにした。R の実験なし (設計した入力でなく既存の網羅の配列の 27 件で確かめた)。

## 全体の試験 (Node 24、2c997d87b で)

- 1166 ファイル (1 skipped)、13663 件通過 (36 skipped)、失敗 0 (experiments/w148/a1/suite2.log)。tsc --noEmit 通過、differences check
  ok (1562 件、報告 79)、fuzz-coverage は未照合の関数 0。r-index の出力は変わらない。api-ja-extract: 未訳 0・stale 10 (TSDoc を変えた
  ets・forecastUtils・forecastSimple・stl・rocTest・emmGrid・metaextra。docs/ja/api の印は戻した: 訳は Claude が後で)。
- 1 回目 (e92d67d0b): 13645 通過、失敗 1 (differences の STATUS が古い: render で直した)。
