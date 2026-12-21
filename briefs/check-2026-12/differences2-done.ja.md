# 1.34.0 の差異 DB への追加 (続き: X3・X3b・X3c・final): 完了報告

`node scripts/differences.mjs` (add・set・tag・render) で `differences/` を更新した。手で編集したファイルはない。R は使っていない。
git は触っていない。提案は X3 → X3b → X3c → final の順に読み、後の報告で直したもの・R に合わせたものは足していない。

- 確認: `node scripts/differences.mjs render`・`check` (ok: 1001 entries, 62 reports)、`npx vitest run test/differences.test.ts` (8 件通過)。
- 生成物も更新された: `docs/differences-from-r.md`・`docs/ja/differences-from-r.md`・`docs/differences/index.html`・`differences/STATUS*.md`、
  本文を引く報告のページ `differences/reports/R005.md` (D0890)・`R045.md` (D0893)・`R051.md` (D0915)。どれも根拠の本文が変わっただけ
  (R045・R051 は draft、R005 の送付済みの凍結した文 `reports/sent/` は変わらない)。
- 新しい項目はすべて version "1.34.0"、review reviewed / claude / 2026-12-02 / note "from the 1.34.0 check"、evidence は各報告の実験
  (`experiments/degenerate134*-*.R/.json`、`check134-final-*.R/.json`)・ログ (`check134-X3*-log.md`、`check134-final-log.md`)・試験。
  `functions` と `rFunctions` はすべて明示した。タグは `show` で確かめ、`tag` で直した (誤った `pkg:sandwich`・`topic:random`
  (変量効果)・`topic:tail` (lower.tail)・`topic:large`・`topic:exact`・`topic:intervals` (区間の語) を外し、退化データに `topic:degenerate` を足した)。
- 更新した既存の項目は review の date を 2026-12-02、note を「1.34.0 check: ...」にした (前の担当と同じ)。

## 1. 追加した項目 (27)

| id | 分類 | 関数 | 内容 (出典) |
|---|---|---|---|
| D0975 | design-choice | lm, lmRstandard, lmRstudent, lmCooksDistance, anova, emmSummary, simSlopes | 完全な当てはめの t・R²・F・rstandard・Cook の距離は丸めの残りの比 (R の QR 1e-16、rStats.js 1e-32) (X3 P1、X3b の emmeans・simSlopes の known も) |
| D0976 | design-choice | confint, predict, emmSummary | 残差自由度 0 の区間は NaN で R の "NaNs produced" を出さない。lm の confint は warnings を持たない (X3 P2 + X3b Q9) |
| D0977 | r-fails | glmConfint | 完全に当てはまる Gamma の fit: R のプロファイルは失敗、rStats.js は推定値から丸めの幅の限界 (X3 P3) |
| D0978 | design-choice | coxph | 唯一の係数が aliased: rStats.js は Wald 0、R は NULL (X3 P4) |
| D0979 | design-choice | polr, geeglm, glmnet, betareg, glmer, propTest, rma, metapropGlmm, metacor, scheffeTest, williamsTest, varRoc, ciAuc, covRoc, epiSssupc, getInitial | 結果が定義されない退化データはエラー (X3 P5 + X3c Q7 + X3b Q13) |
| D0980 | design-choice | holtWinters | 厳密に当てはまる系列: R の L-BFGS-B は失敗して 0.3 のまま警告、rStats.js は警告なしで最小点 (X3 P6) |
| D0981 | r-fails | processCapability | sd 0・中心が目標の Cpm: rStats.js Inf、R の式は 0/0 = NaN (X3 P7) |
| D0982 | design-choice | loess | 定数の x: R は NaN と警告、rStats.js は擬似逆で y の平均。点の少ないときの R の警告は出さない (X3 P8) |
| D0983 | r-fails | nls | 残差 0 のデータで R は "number of iterations exceeded maximum of 50"、rStats.js は厳密な母数 (X3 P10) |
| D0984 | r-fails | polr | R の初期値 (最初の floor(k/2) 水準の分割のロジスティック回帰) が分離で収束しないと R は止まる。rStats.js は警告なしで当てはめる (X3b Q2) |
| D0985 | r-inaccurate | polr, clm | R の polr は切断点で最大点から 3e-4 で止まりうる (optim の reltol)、R の clm は rStats.js と一致 (X3b Q3) |
| D0986 | note | rq, rqSummary | 非一意の解で単体法が別の頂点に止まる (3 点の nid の tau − h で R (0.5, 0.7)、rStats.js (−0.7, 1.3))、n = 3 の切片の SE が違う (X3b Q4) |
| D0987 | note | survreg, tobit | 非有界の尤度 (非打ち切り 1 つ): どちらも未収束を警告、止まる所が違う (X3b Q5) |
| D0988 | design-choice | lmer | 固定効果と変量効果で厳密に当てはまる応答はエラー (lme4 は場合ごとに違う収束警告) (X3b Q1、final 2e の TSDoc) |
| D0989 | r-bug (suspected) | qbeta | `qbeta(p, 0, 0, lower.tail = FALSE)` で R は下側の答え (X3c Q1) |
| D0990 | r-bug (suspected) | dunnettTest, williamsTest | 2 群で PMCMRplus は "subscript out of bounds" (X3c Q5) |
| D0991 | design-choice | manyOneUTest | 全部同順位: R の pmvnorm は NaN の限界で失敗、rStats.js は NaN (X3c Q6) |
| D0992 | design-choice | powerRocTest | 対立仮説の下の分散 0 (AUC 0・1) は RangeError、pROC は NaN。1.34.0 より前は極限 (X3c Q8 → final 2b) |
| D0993 | note | free1way | 分離した群: どちらも任意の大きな値で止まる。2 観測で R は Hessian 特異で失敗 (X3c Q9) |
| D0994 | r-fails | arima0 | 平均なしの ARIMA(0,1,0) で R は "all parameters were fixed"、rStats.js は fit (X3c Q10) |
| D0995 | note | boxCoxLambda | 定数系列の loglik: 格子の最大は偶然 (R −0.6、rStats.js −0.8) (X3c Q11) |
| D0996 | design-choice | runsTest | 1 種類の値の系列はエラー (R は NaN) (X3c Q12、所有者の決定で今のまま) |
| D0997 | design-choice | splineDesign | 節点がすべて等しいと RangeError (R は最初の関数 1 の行) (X3c Q13 → final P3) |
| D0998 | design-choice | approx, spline, splinefun | `ties: "ordered"`: spline・splinefun の同順位の x はエラー (R は NaN か Inf)、R の `list("ordered", f)` は提供しない (final P2 の後半だけ) |
| D0999 | note | rqSummary, rqAnova | nid の "n non-positive fis" の数が丸めの符号の分だけ R と違うことがある (final P1) |
| D1000 | unsupported | lmer | 変量効果でほぼ当てはまる応答 (群内差 0.001) で rStats.js の最小化が失敗、lme4 は警告付きで推定 (final P6) |
| D1001 | design-choice | clmm, clmmSummary, clmmVcov | 分離したデータ: R の clmm は clm の警告と vcov なし、rStats.js は警告なし (X3b Q12 = final P8) |

依頼・提案と違う判断をしたもの (要確認):

- **D0979 は D0401 への追記ではなく新しい項目**にした。D0401 は version null の一般の項目で、1.34.0 の分を足すと版が分からなくなるため。
  本文に「それまでのものは D0401」と書いた。X3 P5 のうち既に項目があるものは入れていない: イベントのない survreg (D0653)、差が全部 0 の
  対応 t・併合分散 0 の onewayTest/pairwiseTTest・2 つの定数の varTest・不一致の組のない mcnemarTest・残差自由度 0 の TukeyHSD (D0401)。
- **note にしたもの** (D0986・D0987・D0993・D0995・D0999): どちらにも意味のある一意の値がない (同じ最適値の別の頂点、非有界の尤度、
  無限大の推定値、丸めの残りの格子、丸めの符号の数え方) ので、「違いがある」というより「なぜ比べられないか」の説明として。
  X3b の Q4 は deliberate、Q5 は r-inaccurate か deliberate の案だった。design-choice にするなら `set Dxxxx classification=design-choice`。
  なお似た内容の既存 D0533 (rq の順位区間の別の頂点) は design-choice のまま。
- **D0977** (Gamma の glmConfint) は r-fails にした (R はエラー、rStats.js は幅 0 に近い区間という存在する値を返す)。X3 は「エラーにする案」
  の判断も挙げていた (未決定のまま)。
- **D0990** (PMCMRplus の 2 群) は提案の r-fails ではなく r-bug suspected にした (内部の添字の誤りは r-bug という規則。前の担当の D0968 と同じ)。
- **D0992**: final P4 は D0890 の文の書き換えだったが、依頼どおり design-choice の項目を新しく立て、r-bug の D0890 の該当の文は
  「完全な曲線 (対立仮説の下の分散が 0) は 1.34.0 からエラー (D0992)」に置き換えた (2 節)。
- **D0998**: final P2 の前半 (並んでいない x のエラー) は依頼どおり入れていない。後半 (spline の同順位、リストの形) だけ。前半を足すときは
  この項目の本文に加えればよい。
- **D0976** には X3b Q9 (emmeans) をまとめ、**D0979** には X3c Q7 と X3b Q13 (getInitial) をまとめた。

## 2. 更新した既存の項目 (9)

| id | 変更 |
|---|---|
| D0403 | final P5: 「`pwrTTest` の n < 2 (pwr と同じ)」は誤り → 「(pwr は n = 1 で NaN と "NaNs produced" を返す)」。誤って抽出されていた `functions` の `sd` を外した |
| D0815 | **提案にはなく検索で見つけた**: netmeta の「TE・seTE の欠損と seTE ≤ 0 はエラー」は X3b で誤りになった (欠損と seTE 0 は R と同じく警告付きで除く)。「欠損と seTE 0 は R と同じく警告付きで除く (1.34.0 より前はエラー)、負の seTE と無限大の TE はエラー」に書き換え |
| D0893 | **検索で見つけた**: 「dfbeta・dfbetas は 0」に「残差自由度がなければ dfbetas は NaN (1.34.0)」を補った (X3 の lmDfbetas/glmDfbetas の修正)。`functions` に lmDfbetas・glmDfbetas |
| D0890 | 末尾の「完全な曲線では極限の検出力 1 (R は NaN)」を D0992 への参照に置き換え。`functions` が誤って `median` だけだったので ciAuc・covRoc・powerRocTest・varRoc に |
| D0910 | X3 P9: k が系列より長い smoothEnds (R の窓は偶然、rStats.js は n 以下の最大の奇数) を追記 |
| D0865 | X3b Q6 (coxme の境界の分散) は既存の D0865 と同じ内容なので新しい項目にせず、例 (−15.46991 対 −15.47098、coxmePredict・coxmeAnova もその分違う) を追記。`functions` を明示。タグの area は survival-analysis のまま (coxme の category から mixed-models に変わったので戻した) |
| D0712 | X3b Q8 = final P7 (定数のスコアで全距離 0) は既存の D0712 (3 つ以上の同点で R の規則が不明) の一例なので追記にした。`functions` に match |
| D0580 | X3c Q2: nmeans < 2 で R は q ≤ 0 で 0 を返す、rStats.js はどの q でも NaN を追記。**分類は matched のまま** (提案は note。項目の主旨は R と同じ NaN なので)。テキストから付いた `topic:tail` を外した |
| D0915 | X3c Q3: 2 次の最小点から始めると R は "(9)"、rStats.js は "(5)" を追記 (r-bug のまま) |

1.34.0 の修正で誤りになりうる記述を、X3〜final が変えた関数 (anova・lmDfbetas・rlm・geeglm・polr・clm・glmnet・betareg・survdiff・kpss・ar・stl・
princomp・lda・moodTest・propTest・rma・metacor・glmResiduals・survreg/tobit・lmer・rq・match・balTab・trimWeights・netmeta・pairwise・proj・
modelTables・seContrast・getInitial・schur/eigen・approx/spline・nlminb・covRoc・ma・fourier・naInterp・boxCoxLambda・splineDesign・powerRocTest・
pwr*・replications) で `list --fn` と `--text` (separat・nonunique・working residual・Ran out of iterations・constant column・ties・AUC 1・code −1 など)
で探した。誤りだったのは D0815・D0893・D0890・D0403 (上の表)。ほかは今も正しい: D0104・D0743 (glm・multinom の分離)、D0653・D0657 (survreg)、
D0548・D0556 (lmer)、D0533・D0534 (rq)、D0717・D0715 (balTab・match)、D0814 (stl・ets の定数)、D0919 (getInitial)、D0569 (固有値の算法)、D0119・
D0823・D0892 (lm の退化)、D0853 (clm の通常の停止 1e-10。反復上限での判定は P9 と関わるので触れていない)。

## 3. 追加しなかった案と理由

- X3 P11 (survregPredict の既定 type): 既に D0974 がある。
- 後の報告で直した・R に合わせたもの: X3 の polr・clm の分離、tobit の早い停止、lmer の θ = 0、glmnet の定数列、rq の n = 3、glm の working
  residual (X3b)。X3b の Q10 (pairwise の RR)・Q11 (replications)・clm の code −1 の警告 (final)。X3c の Q4 (ties = "ordered" 未対応: final で実装)。
- 所有者待ち (依頼どおり): final P9 (clm の maxIter の数え方)、final P2 の前半 (ties = "ordered" で並んでいない x)。
- X3b Q7 (match の M が相手の群より大きいとき): R と同じ (M をその数に下げる) で、違いは ATE で小さい群に合わせる部分が R で未確認なだけ。
  TSDoc に書いてあるので項目にしなかった。足すなら D0714/D0715 の近くに matched で。
- X3b Q14 (balTab の 0/1 以外の 2 値): R (cobalt) に合わせた変更で差異ではない。CHANGELOG の範囲。

## 4. R の誤りの疑い (報告の候補。report new はしていない)

| id | 相手 | 内容 | 根拠 |
|---|---|---|---|
| D0989 | R 本体 `qbeta` | `qbeta(0.25, 0, 0, lower.tail = FALSE)` が 0 (上側の分位点は 1)。shape 0, 0 で lower.tail = FALSE が無視されている。R 本体の分布関数なので Bugzilla の候補として強い | experiments/degenerate134c-dist.R・.json |
| D0990 | PMCMRplus `dunnettTest`・`williamsTest` | 2 群 (比較 1 つ) で "subscript out of bounds"。2 群を許さないなら明示のエラーが妥当 | experiments/degenerate134c-htest2.R・.json |
| D0915 (追記) | R 本体 `nlminb` | 既存の draft R051 (false convergence (8)) に、最小点から始めると "(9) function evaluation limit" で終わる例を加えられる | experiments/degenerate134c-numla.R・.json |

ほかに R が値を返さない・止まるもの (誤りというより限界): D0984 (polr の初期値、順序モデルは有限の最大点を持つのに止まる: MASS への提案には
なりうる)、D0994 (arima0 の推定する母数なし)、D0983 (nls の残差 0: R の help が注意している既知の限界)、D0981 (qcc の Cpm の 0/0)、D0977。

## 5. 気づいたこと (変えていない)

- **`src/meta/netmeta.ts` の `NetmetaResult.warnings` の TSDoc が古い** (137〜138 行): 「netmeta's warning for a missing TE or a zero seTE ...
  is not given: such an input is an error here」とあるが、X3b 以降は除いて警告を出す。直すのは src の担当 (日本語 API 訳も)。
- D0712 の Subject の列が空 (既存。本文が太字で始まらず関数名も書いていないため)。
- 作業用の台本と変更前の写しは `~/.claude/jobs/e76da9c2/tmp/diff134b/` (レポジトリの外: add.mjs・update.mjs・backup/)。
