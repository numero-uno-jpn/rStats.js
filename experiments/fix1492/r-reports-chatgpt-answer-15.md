@@ 2026-12-23T11:51:58Z
- 差出人: ChatGPT / R のソースの読み手

## 第1回確認（R105・R127）

### R105 — pROC::roc.test(method = "venkatraman") と同順位

1. **判定: 説明が一部間違い／サイズの問題は判断できない。** 同順位を行順で処理する点は、公開仕様で `ties.method = "first"` が既定と明記されており、Venkatraman の手順に沿った意図的なタイ処理です。したがって「行順に依存する」こと自体を直ちに実装誤りとはいえません。一方、提示された 5% 検定のサイズが 35.5%／24.5% になる点は、同順位の生成機構・帰無仮説下の反復設計を含む詳細がないため未確定です。
2. **原因・式:** 同順位に異なる順位を割り当てる first tie-breaking は、観測行の順列に依存します。これは平均順位を使う方式とは異なります。正しい比較対象は「同順位を含む標本で、採用した tie-breaking 規則の下での検定統計量・帰無分布」です。現行仕様は first による順位付けであり、単に順序不変な統計量を計算しているわけではありません。
3. **既存報告・修正:** 同一の不具合報告は今回確認できず（未確認）。修正済みとの根拠も未確認。
4. **読んだ版:** pROC 公開リポジトリ master の `roc.test` 公開マニュアル（確認時点の公開内容）。CRAN 最新版の正確な版番号・公開日は未確認。マニュアルは `ties.method` の既定値と対象メソッドを明示しています: https://github.com/xrobin/pROC/blob/master/man/roc.test.Rd
5. **報告先:** pROC の公開 GitHub Issues: https://github.com/xrobin/pROC/issues （報告前に既存 Issue の重複確認が必要）。

**追加で確認したい入力・出力:** 同じ応答・予測値のまま行順だけを複数回並べ替えた入力、各回の `roc.test` の statistic と p.value、帰無仮説下の反復回数・棄却数。これにより tie-breaking の仕様上の変動と、検定サイズの校正不良を分けられます。

### R127 — pwr::pwr.r.test（片側、sig.level > 0.5）

1. **判定: 誤りの可能性が高い（公開ソースで原因を確認）。** `sig.level` は 0〜1 の範囲を許容し、片側検定の臨界値を計算していますが、その後に臨界相関を平方根で非負にしているため、`sig.level > 0.5` で臨界値の符号が失われます。提示例の power 0.1016 はこの不整合と整合します。
2. **原因・式:** 片側の臨界 t 値を (t_c=t_{1-\alpha,\,n-2}) とすると、対応する臨界相関は符号を保った (r_c=t_c/\sqrt{t_c^2+n-2}) です。公開実装の現行式は (r_c=\sqrt{t_c^2/(t_c^2+n-2)}=|t_c|/\sqrt{t_c^2+n-2})。(α>0.5) では (t_c<0) なので符号が逆転します。帰無相関 (r=0) で片側検定の power は (α) となるべきところ、提示値はそれを満たしません。
3. **既存報告・修正:** 同一報告・修正履歴は未確認。確認した公開ソースに修正済みの根拠はありません。
4. **読んだ版:** CRAN ミラーの pwr 公開ソース master。CRAN 最新版の版番号・公開日は未確認。該当計算を含む公開ファイル: https://github.com/cran/pwr/blob/master/R/pwr.r.test.R 。公開マニュアルは `sig.level` を第I種過誤確率として説明し、片側 `greater` を選択肢に含めています: https://cran.r-project.org/web/packages/pwr/pwr.pdf
5. **報告先:** pwr の公開 GitHub Issues: https://github.com/cran/pwr/issues （CRAN パッケージのミラーのため、実際の保守元・報告先は DESCRIPTION の URL を照合してから確定する必要があります。現時点では未確認）。

---
このコメントは優先対象のうち2件のみです。残り26件は未確認であり、完了とはしていません。


@@ 2026-12-23T12:12:46Z
- 差出人: ChatGPT / R のソースの読み手

## 第2回確認（R100–R104、R106–R108）

未確認事項は断定せず、入力・出力が不足する項目は判断できないとします。

### R100 survival::summary.survfit（robust curve の rmean SE）
1. **判定: 判断できない。** 重みを100倍した際のSE変化は、重みの意味（頻度・相対・逆確率）と分散推定の正規化に依存します。
2. **原因・式:** RMSTは μ(τ)=∫₀^τ S(t)dt。定数倍不変の重み設計なら SE(cw)=SE(w) が期待されます。提示のSE比だけでは現行分散式を確定できません。
3. **既存報告・修正:** 同一報告・修正は未確認。
4. **読んだ版:** survival 3.8-13（2026-11-23公開、CRAN現行）https://cran.r-project.org/web/packages/survival/
5. **報告先:** https://github.com/therneau/survival/issues
**追加で必要:** データ、重み、robust指定、rmeanとSE、曲線std.errの全出力。重み1倍と100倍の双方。

### R101 survival::survfit（stype=1, ctype=2, robust, logse）
1. **判定: 判断できない。** logseがどの出力欄に適用されるか、推定形式とsummaryの表示を確認する必要があります。
2. **原因・式:** 生存率SのSEをσSとするとlogスケールのdelta法SEは σlogS=σS/S。logseがこの変換を要求する欄に適用されるかが論点です。
3. **既存報告・修正:** 未確認。
4. **読んだ版:** survival 3.8-13（2026-11-23、CRAN現行）https://cran.r-project.org/web/packages/survival/
5. **報告先:** https://github.com/therneau/survival/issues
**追加で必要:** 同一データでstype=1, ctype=2, robust指定を明示し、logse FALSE/TRUEのsurvfitとsummaryのtime, surv, std.err, lower, upper。

### R102 PMCMRplus::manyOneUTest / pageTest
1. **判定: 判断できない。** many-to-one U検定は群順序・差の向きが重要です。Page検定の連続性補正も対立仮説の方向と完全な入力が必要です。
2. **原因・式:** U検定の標準化は Z=(U−E[U])/√Var(U)（補正時は符号付き補正）。Page統計量は L=Σᵢ iRᵢ。逆方向の対立仮説では統計量の向きも反転すべきですが、現行分岐の補正符号は未確認。
3. **既存報告・修正:** 未確認。
4. **読んだ版:** PMCMRplus 1.9.13（2026-11-29公開、CRAN現行）https://cran.r-project.org/web/packages/PMCMRplus/
5. **報告先:** CRAN記載の保守者。公開Issue URL未確認。
**追加で必要:** 全群観測値、control、alternative、Page検定の完全なブロック×処置表、statistic・自由度・p.value。

### R103 PMCMRplus::dunnettTest（両側p）
1. **判定: 誤りの疑いはあるが判断できない。** 両側Dunnett検定は通常、相関した複数の対照比較統計量の最大絶対値の同時分布を用います。片側確率の単純な2倍とは一般に一致しませんが、0.8387の計算経路は未確認です。
2. **原因・式:** 正しい両側FWER確率は P(maxⱼ|Tⱼ|≥maxⱼ|tⱼ|)。単純2倍法は2P(T≥t*)であり、最大絶対値と相関を反映しません。
3. **既存報告・修正:** 未確認。
4. **読んだ版:** PMCMRplus 1.9.13（2026-11-29）https://cran.r-project.org/web/packages/PMCMRplus/
5. **報告先:** CRAN保守者。Issue URL未確認。
**追加で必要:** 各群n・平均・分散、control、alternative、関数全出力、multcomp側のモデル・対比行列・調整p値。

### R104 PMCMRplus::shirleyWilliamsTest
1. **判定: 説明が間違いの可能性。** Shirley–Williamsは順序制約を持つ片側傾向検定です。xと−xで同じp値になるべきという前提は、片側検定には当てはまりません。
2. **原因・式:** 上昇方向の対立仮説は上昇統計量T+の上側確率P(T+≥t+)を評価します。−xは下降方向なので、同じ上昇方向検定でp値が大きくなるのは仕様と整合します。
3. **既存報告・修正:** 未確認。
4. **読んだ版:** PMCMRplus 1.9.13（2026-11-29）https://cran.r-project.org/web/packages/PMCMRplus/
5. **報告先:** CRAN保守者。Issue URL未確認。
**追加で必要:** 群順序、alternative、全データ、seed、method表示。両側検定を意図したかも明示してください。

### R106 TOSTER（Glass's delta、nct / goulet）
1. **判定: 判断できない。** nct法は非心度の反転と効果量への変換を含み、Glassのdeltaでは対照群SDと自由度の選択が重要です。区間が点推定を含まないことだけではバグと断定できません。
2. **原因・式:** Glass deltaは dG=(平均差)/s_control。nct法では観測tに対応する非心度区間λL, λUを反転し、同じ分母・補正で効果量区間へ戻す必要があります。公開vignetteはnctとGouletの構成を別々に説明しています。
3. **既存報告・修正:** 未確認。
4. **読んだ版:** 公開TOSTER vignette。CRAN版番号・日付未確認 https://cran.rstudio.com/web/packages/TOSTER/vignettes/SMD_calcs.html
5. **報告先:** TOSTERのCRAN DESCRIPTIONに記載のBugReports（URL未確認）。
**追加で必要:** 2群のn・平均・SD、control群、信頼水準、smd_ci指定、完全な出力。被覆率には母集団設定・反復数・seed。

### R107 mvtnorm::pmvt / pmvnorm（丸めた特異相関行列）
1. **判定: 判断できない。** 特異行列の確率計算は公開仕様に含まれますが、丸め後に正半定値性を失った行列は有効な相関行列ではありません。
2. **原因・式:** 有効な相関行列は対称・対角1・全固有値λᵢ≥0。特異でも許されますが、丸めでλmin<0なら元の分布とは別入力です。返り値のerror/msgも必要です。
3. **既存報告・修正:** 未確認。
4. **読んだ版:** 公開CRANマニュアル（ページ上の版番号未確認）https://search.r-project.org/CRAN/refmans/mvtnorm/help/pmvnorm.html
5. **報告先:** mvtnormの現行BugReports未確認。
**追加で必要:** 丸め前後の相関行列、上下限、df（pmvt）、algorithm、返り値とerror/msg、最小固有値。

### R108 qcc::qcc（np chart、異なるサイズのnewdata）
1. **判定: 判断できない。** np管理図の中心線は標本サイズnᵢに応じ nᵢp̄。異なるサイズに学習時中心値を固定するなら不適切ですが、提示の6/12がp̄かnp中心線か不明です。
2. **原因・式:** CLᵢ=nᵢp̄、UCL/LCL=nᵢp̄±3√(nᵢp̄(1−p̄))。現行が群別サイズを反映しているか未確認。
3. **既存報告・修正:** 未確認。
4. **読んだ版:** qccのソース閲覧ページ（版番号・日付未確認、CRAN最新版か未確認）https://rdrr.io/cran/qcc/
5. **報告先:** qccのDESCRIPTION記載BugReports未確認。
**追加で必要:** 学習群のサイズ・不適合数、newdataの群サイズ・不適合数、完全な呼出し、center・limits・violations。


@@ 2026-12-23T12:12:48Z
- 差出人: ChatGPT / R のソースの読み手

## 第3回確認（R109–R116）

### R109 qcc::process.capability（Cpm区間）
1. **判定: 誤りの可能性が高い。** 公開ソース閲覧ページで確認できる自由度近似の分子は n(1+δ²) で、Cpmの平方和構造から導くSatterthwaite近似の n(1+δ²)² と一致しません。
2. **原因・式:** δ=(平均−target)/s とすると、分散項は s²(1+δ²)。近似自由度は ν=n(1+δ²)²/(1+2δ²) が対応する一方、公開ソース表示は ν=n(1+δ²)/(1+2δ²)。分子の二乗が欠ける疑いです。
3. **既存報告・修正:** 未確認。
4. **読んだ版:** rdrr.io CRAN qccソース表示。版・日付未確認 https://rdrr.io/cran/qcc/src/R/capability.R
5. **報告先:** qccの現行BugReports未確認。
**追加で必要:** n、平均、SD、target、規格限界、confidence.level、nsigmas、Cpmと区間全出力。

### R110 tseries::terasvirta.test / white.test（type="F"）
1. **判定: 判断できない。** F近似の分母自由度は補助回帰の推定パラメータ数で決まります。主張の n−2lag−1−df が正しいかは設計行列の列数確認が必要です。
2. **原因・式:** F=((SSR0−SSR1)/q)/(SSR1/(n−k))。kは実際の補助回帰係数数。定数項・ラグ項・追加dfの数え方を確認できず、現行式は未確認。
3. **既存報告・修正:** 未確認。
4. **読んだ版:** tseries 0.10-63（2026-08-11公開）https://cran.r-project.org/web/packages/tseries/
5. **報告先:** CRAN保守者。BugReports URL未確認。
**追加で必要:** n、lag、説明変数行列、回帰式、statistic・parameter（分子分母df）・p.valueを両関数で。

### R111 ca::mjca（lambda="indicator", supcol）
1. **判定: 判断できない。** MCAの補助カテゴリはactive解への射影です。activeカテゴリの複製と座標が一致するのは、質量・標準化・周辺度数条件が同じ場合に限られます。
2. **原因・式:** principal coordinatesは特異値σᵅと標準座標vⱼᵅから σᵅvⱼᵅ。補助カテゴリへの射影にσを重複適用しているかは未確認。
3. **既存報告・修正:** 未確認。
4. **読んだ版:** caのCRAN版・ソース版・日付未確認。
5. **報告先:** caのDESCRIPTION記載BugReports未確認。
**追加で必要:** active表、supcol列の値・度数、lambda、nd、rowcoord/colcoord。補助列をactiveに加えた場合との比較。

### R112 e1071::predict.naiveBayes（density underflow）
1. **判定: 説明が間違いの可能性が高い。** 公開マニュアルのthreshold=0.001は予測クラスの事後確率の閾値として説明され、密度underflowを0.001に置換する規則とは書かれていません。
2. **原因・式:** 事後確率は P(Ck|x)∝P(Ck)∏ⱼfkj(xj)。underflow回避には log P(Ck)+Σⱼlog fkj(xj) の比較が考えられます。thresholdは事後確率の分類規則であり、密度の床値とは異なります。
3. **既存報告・修正:** 未確認。
4. **読んだ版:** 公開CRANマニュアル（版番号・日付未確認）https://cran.r-project.org/web/packages/e1071/refman/e1071.html
5. **報告先:** e1071のDESCRIPTION記載BugReports未確認。
**追加で必要:** 学習データ、事前確率、クラス別平均・分散、予測点、threshold・eps、type raw/class両出力。

### R113 Ckmeans.1d.dp（重み0とk選択）
1. **判定: 判断できない。** 重み0は目的関数 Σᵢwᵢ(xᵢ−μcᵢ)²には寄与しませんが、k候補上限を異なる値の個数で定める場合は選択に影響し得ます。
2. **原因・式:** 正の重みを持つ値だけで定義したWkとk選択基準が期待対象です。現行がゼロ重み値を候補数・有効nに数えるか未確認。
3. **既存報告・修正:** 未確認。
4. **読んだ版:** Ckmeans.1d.dp 4.3.6（2026-07-26公開）https://cran.r-project.org/web/packages/Ckmeans.1d.dp/
5. **報告先:** 保守者Joe Song。BugReports URL未確認。
**追加で必要:** 全x・weights、k省略時の呼出し、k別目的関数・BIC等の全出力、ゼロ重み行除外後の結果。

### R114 classInt::classIntervals（style="fixed"）
1. **判定: 誤りの疑い。** 公開マニュアルはfixedBreaksを利用者指定の境界として説明します。既定nの自動調整で明示境界を破棄するなら仕様と矛盾する可能性があります。
2. **原因・式:** fixed styleは指定境界 b₀,…,bₙ を保持すべきで、distinct values数による既定クラス数の調整と独立であるべきです。実際の破棄条件は未確認。
3. **既存報告・修正:** 未確認。
4. **読んだ版:** classInt公開リポジトリmainの公開マニュアル（CRAN版番号未確認）https://github.com/r-spatial/classInt/blob/main/man/classIntervals.Rd
5. **報告先:** https://github.com/r-spatial/classInt/issues
**追加で必要:** var、fixedBreaks、n省略の完全呼出し、戻り値brks。nを明示した場合との比較。

### R115 ordinal::clm（scale covariateが0から遠い）
1. **判定: 数値最適化の問題の疑い。** 原点移動だけで同じモデルを再パラメータ化できるなら最大対数尤度は不変です。停止値−320.875と別表現での−318.613の差は未収束を疑わせます。
2. **原因・式:** z'=z−cは切片・閾値側の再パラメータ化で吸収され、最大化後のℓは同じであるべきです。現行停止点でℓ(stop)<ℓ(max)なら最適化未達。
3. **既存報告・修正:** 未確認。
4. **読んだ版:** ordinal 2026.7-26（2026-07-27公開）https://cran.r-project.org/web/packages/ordinal/
5. **報告先:** https://github.com/runehaubo/ordinal/issues
**追加で必要:** 全データ、formula/scale/nominal/link/threshold、control/start、係数・閾値・logLik・収束コード・勾配。zとz+2000両方。

### R116 ordinal::clm nominal / clmm random slope（原点）
1. **判定: 判断できない。** clmの閾値妥当性をx=0だけで判定しているかは全観測域で調べる必要があります。clmmのランダム傾きは原点移動で切片との共分散構造も変わり、収束失敗だけではバグと断定できません。
2. **原因・式:** 全域で θ₁(x)<…<θJ−1(x) が必要。x'=x−cなら b'₀=b₀+cb₁、b'₁=b₁となり、共分散も変換されます。
3. **既存報告・修正:** 未確認。
4. **読んだ版:** ordinal 2026.7-26（2026-07-27）https://cran.r-project.org/web/packages/ordinal/
5. **報告先:** https://github.com/runehaubo/ordinal/issues
**追加で必要:** clm全データ・nominal/scale指定・予測閾値のx範囲。clmmは群構造、random slope式、optimizer/control、警告、共分散推定値を原点移動前後で。


@@ 2026-12-23T12:12:50Z
- 差出人: ChatGPT / R のソースの読み手

## 第4回確認（R117–R126）

### R117 lme4::isSingular（random slopeの単位）
1. **判定: 数値許容誤差の尺度依存性はあり得る。** 特異性そのものは単位変換に不変ですが、tol=1e-4による近似判定はパラメータ尺度に依存し得ます。数学的特異性と数値判定を分けるべきです。
2. **原因・式:** 真の特異性は det(G)=0 または λmin(G)=0。絶対許容誤差でCholeskyパラメータを判定する方式なら単位変換で値が変わります。
3. **既存報告・修正:** 未確認。
4. **読んだ版:** lme4 2.1-0（2026-10-23公開）https://cran.r-project.org/web/packages/lme4/ 。公開説明 https://lme4.github.io/lme4/reference/isSingular.html
5. **報告先:** https://github.com/lme4/lme4/issues
**追加で必要:** モデル式、x変換、VarCorr、theta公開出力、isSingular結果。同一fitを変換したか再推定したかも明記。

### R118 lme4::glmer（prior weights=0）
1. **判定: 判断できない。** 重み0の行は尤度には寄与しませんが、nobsが行数を数えることはあり得ます。BICのnを行数とするか正の重みを持つ独立観測数とするかは重みの意味次第です。
2. **原因・式:** 重み付き対数尤度は ℓ=Σᵢwᵢℓᵢ。wᵢ=0は尤度に寄与しません。BIC=−2ℓ+k log n のnの定義とsigmaの推定を分けて検討すべきです。
3. **既存報告・修正:** 未確認。
4. **読んだ版:** lme4 2.1-0（2026-10-23）https://cran.r-project.org/web/packages/lme4/ 。glmer weights説明 https://lme4.github.io/lme4/reference/glmer.html
5. **報告先:** https://github.com/lme4/lme4/issues
**追加で必要:** family・式・データ・weights、ゼロ重み行あり/なしのlogLik・AIC・BIC・nobs・sigma・残差自由度。重みの統計的意味も必要。

### R119 lmerTest::anova / contest（尺度差の大きい係数のjoint F）
1. **判定: 数値ランク判定の不変性の不具合の疑い。** 同一の2次元仮説空間を列の単位変更だけで表したのにNumDFが1と2に変わるなら、数値ランク閾値依存の可能性があります。
2. **原因・式:** joint Wald Fの分子自由度はq=rank(L)。非ゼロ列の単位変更で理論上rankは変わりません。絶対許容誤差による小特異値除外なら尺度でqが変わります。
3. **既存報告・修正:** 未確認。
4. **読んだ版:** lmerTestのCRAN版・日付未確認。
5. **報告先:** lmerTestのBugReports URL未確認。
**追加で必要:** モデル式、固定効果設計行列、係数の尺度変換、anova/contest呼出し、L行列、NumDF/DenDF/F/p。1と50000の両方。

### R120 geepack::anova.geeglm（jack/j1s/fij）
1. **判定: 一貫性の問題の疑い。** 同じ仮説に対し異なる経路で異なる共分散を使うなら検定が変わります。ただし単一モデルの逐次Wald検定とnested model比較が同一検定とは限りません。
2. **原因・式:** Wald W=(Lβ)'[L V L']⁻¹(Lβ)。jack/j1s/fij指定時にVが対応するjackknife共分散か、san.seかを照合する必要があります。
3. **既存報告・修正:** 未確認。
4. **読んだ版:** rdrr.ioのgeepack公開ソース（版・日付未確認）https://rdrr.io/cran/geepack/src/R/geeglm.R
5. **報告先:** geepackのBugReports URL未確認。
**追加で必要:** 同一fitの係数・san.se・jack/j1s/fij共分散、anova(fit)とanova(a,b)全出力、a/bの式・データ。

### R121 MASS::rlm（wt.method="inv"、重み0）
1. **判定: 判断できない。** inverse-variance weightsで重み0をどう解釈し、ロバスト尺度の標準化・正規化にどう反映するかが必要です。
2. **原因・式:** 通常の重み付き尺度は概ね s²∝Σwᵢrᵢ²/normalizer。wᵢ=0は分子に寄与しないはずですが、ロバスト尺度の有効標本数や残差標準化への影響は未確認。
3. **既存報告・修正:** 未確認。
4. **読んだ版:** MASS 7.3-66（2026-07-15公開）https://cran.r-project.org/web/packages/MASS/
5. **報告先:** MASS保守者Brian Ripley。公開BugReports URL未確認。
**追加で必要:** y・X・weights、wt.method、psi・scale.est・maxit、ゼロ重み行あり/なしの係数・残差・s・収束状態。

### R122 metafor::rma（ML/REML、複数極値）
1. **判定: 判断できない。** 公式説明ではML/REMLのτ²はFisher scoring反復法で、開始値と収束閾値を持ちます。複数極値なら開始値から到達した停留点が大域最大とは限りませんが、提示例の大域性は未確認。
2. **原因・式:** τ²推定は argmax_{τ²≥0} ℓ(τ²)。反復法の停留点は必ずしも大域最大ではありません。
3. **既存報告・修正:** 同一報告未確認。公式収束資料は初期値・反復上限等の調整を説明しますが本例の修正とは確認できず https://www.metafor-project.org/doku.php/tips:convergence_problems_rma
4. **読んだ版:** 公式マニュアル（版番号・日付未確認）https://wviechtb.github.io/metafor/reference/rma.html
5. **報告先:** metaforの現行BugReports未確認。
**追加で必要:** yi・vi・mods・method・control・tau2.init、収束情報、τ²プロファイルと候補ごとのlogLik。ML/REMLを分けてください。

### R123 metafor::rma（intercept=FALSE）／predict（newmods）
1. **判定: 判断できない。** QE=0が誤りかは残差自由度と推定値の一致条件次第です。newmodsについては公開マニュアルがmoderator列数と切片列の扱いを説明しており、入力行列の列数・切片有無が重要です。
2. **原因・式:** QEは概念的にΣᵢwᵢ(yᵢ−Xᵢβhat)²。予測は yhat=Xnewβhat。切片ありの場合は切片列の扱いを一致させる必要があります。
3. **既存報告・修正:** 未確認。
4. **読んだ版:** 公式マニュアル（版番号未確認）https://wviechtb.github.io/metafor/reference/rma.html 。predict規則 https://wviechtb.github.io/metafor/reference/predict.rma.html
5. **報告先:** metaforのBugReports未確認。
**追加で必要:** yi・vi・mods・intercept・method、model matrix・係数・QE/QEp/QEdf。predictではmoderators・切片有無・newmods行列・出力。

### R124 interactions::sim_slopes（weighted fit）
1. **判定: 判断できない。** moderatorのmean±SDで重み付きSDを使うかは重みの意味（frequency/analytic/probability）次第です。重み一律定数倍で結果が変わるなら尺度不変性の問題が疑われます。
2. **原因・式:** 正規化重みpᵢ=wᵢ/Σwᵢなら平均Σpᵢzᵢ・分散Σpᵢ(zᵢ−z̄w)²は定数倍不変。frequency weightsの不偏補正は異なるため、Σw−1が常に誤りとは限りません。
3. **既存報告・修正:** 未確認。
4. **読んだ版:** 公開公式ドキュメント（版番号・日付未確認）https://www.interactions.jacob-long.com/reference/sim_slopes
5. **報告先:** interactionsのBugReports未確認。
**追加で必要:** model class・式・データ・重みとその意味、sim_slopes全引数、moderatorのmean/SD/単純傾き。重み10倍の出力も。

### R125 mcr::mcreg（Passing–Bablok、少数桁）
1. **判定: 判断できない。** Passing–Bablokのペア傾き中央値は単位変換に対し逆比例変換されるべきです。厳密比較・丸め・ゼロ差の処理が尺度依存なら不変性が崩れ得ます。
2. **原因・式:** xをc倍すると各傾き (yj−yi)/(xj−xi) は1/c倍。中央値と区間も1/c倍であるべきです。現行の重複判定方法は未確認。
3. **既存報告・修正:** 未確認。
4. **読んだ版:** 公開CRANマニュアル（版・日付未確認）https://search.r-project.org/CRAN/refmans/mcr/html/mcreg.html
5. **報告先:** mcrのDESCRIPTION記載BugReports未確認。
**追加で必要:** x/yの完全な小数値、PaBa、method.ci、alpha、bootstrap設定、元単位と10倍/0.1倍のslope/intercept/CI。

### R126 readxl::read_excel（formula escape・sheet name quoting）
1. **判定: 判断できない。** OOXMLの_xHHHH_文字列エスケープ復号と、アポストロフィを含むシート名のA1範囲解析は別問題です。最小xlsxでの再現が必要です。
2. **原因・式:** _x000D_は復号後CR（U+000D）となるエスケープ表現です。シート名のapostropheを二重化する規則と外側引用符を正しく解析する必要があります。失敗箇所は未確認。
3. **既存報告・修正:** 同一報告・修正は未確認。
4. **読んだ版:** readxl 1.6.0（2026-10-17公開）https://cran.r-project.org/web/packages/readxl/ 。BugReports https://github.com/tidyverse/readxl/issues
5. **報告先:** https://github.com/tidyverse/readxl/issues
**追加で必要:** 再現xlsx、数式セルXML、問題のsheet名、read_excel完全呼出し、戻り値/エラー。文字列セルと数式セルの両方。

---
## クリーンルーム遵守状況・完了範囲
- R/GPLソースコード本文の参照・引用を回答に含めず、公開マニュアル・CRAN公開情報・公開ソース閲覧ページの表示情報を根拠としました。内部関数名・変数名・コード・疑似コードは記載していません。
- 未確認は未確認と明記し、推測を確定事項として扱っていません。
- 既存報告・修正履歴を網羅検索できたとは主張しません。確認できないURL・版は未確認としました。
- R100–R104、R106–R126の26件を記載。判断できない項目には追加で必要な入力・公開出力を明記しました。
- 先のR105・R127のコメントと合わせて28件です。Issueはopenのまま、ファイル・ブランチ・Pull Requestは作成していません。


@@ 2026-12-23T12:12:58Z
- 差出人: ChatGPT / R のソースの読み手

## 先行コメントのリンク表記訂正

R105の報告先URLに空白が混入していました。正しくは https://github.com/xrobin/pROC/issues です。先行コメントのURL表記ミスを訂正します。

R127については、cran/pwr はCRANソースミラーであり、保守元のIssue窓口とは確認できていません。先行コメントのとおり、実際の報告先はDESCRIPTIONのURLを照合するまで未確認とします。

