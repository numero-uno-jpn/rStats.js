# 1.35.0: ユーザーの確認が要るもの

1.35.0 の各分野のエージェントが「推奨どおりに決めた (ユーザーの確認待ち)」とした Choices と、ユーザーの判断が要る残りもの
をまとめた。ユーザーの離席中に、統合 (2026-12-03) でもすべて推奨どおりのまま進めた。項目ごとに、決めた内容・推奨の理由・
別の選択肢・選択を変えたときの影響を書く。本文の詳細は各報告 (`briefs/features-1.35/*-done.ja.md`) と挙動の文書
(`oracle/*-behaviour.md` の 1.35.0 の節) にある。差異 DB の番号は統合で付けたもの (D1044〜D1083 が新規。D1082・D1083 は 2 回目の統合で足した bootTTOST の分)。

確認の仕方の提案: 「別の選択肢」に変えたいものだけ番号で指示すれば足りる。何も言わなければ推奨どおりで公開する。

**2026-12-03: ユーザーが「私の判断は、全て推奨通りです」と回答**。この一覧の A〜I はすべて「いまの状態 (推奨)」・「決めた内容」のとおりで確定 (報告の候補は送らない、イメージにパッケージは足さない、など)。

## A. ユーザーの判断が要る残りもの (先に見てほしいもの)

| # | 内容 | いまの状態 (推奨) | 別の選択肢 | 影響 |
|---|---|---|---|---|
| A1 | **R のイメージにパッケージを足すか**: statmod (lme4 の逆ガウスの乱数)、clubSandwich (robust の CR2・Satterthwaite・HTZ)、sp (rma.mv の大圏距離 `dist = "gcd"`) | 足していない。逆ガウスの乱数は論文の生成法 (R と未照合、D1054)、CR2 は論文から計算 (sandwich の HC2 と一致する所だけ照合、D1058)、gcd はエラーで距離行列を案内 (D1066) | 3 つを `oracle/Dockerfile.r46` と `scripts/r-experiment-check.mjs` の ALLOWED_PACKAGES に足し、照合の試験を書く | 足せば未照合の 3 か所を R と照合できる (違えば Choice の見直し)。イメージの作り直しと amd64 版の再ビルドが要る |
| A2 | **mcr と TOSTER を実験の許可パッケージに足したこと** | diag2 のエージェントが ALLOWED_PACKAGES と REFERENCE_FUNCTIONS に足した (注釈に「ユーザーの確認待ち」) | 外す (mcreg の 5 方法・logTOST・wilcoxTOST の照合を取り消すか、別の方法にする) | 外すなら 1.35.0 の mcreg・TOST の実験・oracle がクリーンルームの方針外になる |
| A3 | **分散パラメータ自体のプロファイル** (Gamma・逆ガウス・gaussian の glmer の `.sigma` の行) | 作っていない (NaN と警告のまま、D0674)。ROADMAP に理由つきで残した | (a) lme4 と同じ基準 (分散 1 固定のラプラス) の上で分散を局外にしない独自の基準を決めて実装、(b) 見送りのまま | 基準を決めない限り R とも論文とも照合できない。決めるならユーザーが基準を選ぶ |
| A4 | **TOSTER の boot_t_TOST** | 統合の後に、外部の読み手の答えを R の出力で確かめて `bootTTOST` として実装した (再標本・反復値・区間・t 検定は TOSTER と同じ、p 値は Efron-Tibshirani の統計量で TOSTER と違う)。Choices は E4 の 6〜11、報告は A15 | (以前の選択肢: 見送り、または TOSTER の p 値を名乗らない独自の関数) | E4 を参照 |
| A5 | **emmPlotData の列の既存の違い** (1.23.0 から): df Inf でも区間の列が lower.CL・upper.CL (R は asymp.LCL・asymp.UCL)、type "response" の SE が逆変換した SE (R の plot のデータは線形予測子の SE) | 直していない。差異 DB の D1049 に記録 | R に合わせて直す | 直すと既存の利用者の列名と SE の値が変わる (互換性の変化。CHANGELOG の Changed に書く) |
| A6 | **反復測定の一致限界の信頼区間 (Zou 2013 の MOVER)** | 実装した (I8) | — | — |
| A7 | **mcr の PBequi・TS の解析的な区間** | 実装した (I15) | — | — |
| A8 | **TOSTER の vignette "robustTOST" を読んだこと** | diag3 のエージェントが依頼文で伝えられた許可により本文だけ読んだ (R/ や関数本体は読んでいない) | (方針の確認だけ) | クリーンルームの記録としての確認 |
| A9 | **R の誤りの疑い (r-bug、suspected) の報告** | 報告していない。候補: D0644 (cmprsk crr の cengroup の分散)、D1051 (lme4 の boot の θσ)、D1053 (lme4 simulate の newdata の試行回数)、D1064 (metafor の GEN 1 列の AIC)、D1067 (pROC の対応のない Venkatraman の割合)、D1068 (pROC ci.coords の omit)、D1069 (mcr PaBaLarge の未定義の区間)、D1076 (powerSurvEpi のパイロットの最初の時間)、D0663 への追記 (exact2x2 の errbound 0、既存の報告 R039 と同じ不具合の別の現れの可能性)。TOSTER の符号 (D1072) は design-choice にした | どれを報告するか選び、`report new` で下書き (送るのはユーザーが別 LLM で) | 報告するなら差異 DB の reports と STATUS が増える |
| A10 | **NEW-diag2-4 の分類** (wilcoxTOST の mu と符号) | design-choice (D1072)。TOSTER の対応あり・1 標本の rb の符号は R の誤りの可能性もある | r-bug (suspected) に分けて報告候補にする | 分類と STATUS の数が変わる |
| A11 | **未解明の違い** (D1046 の事前の重みのある反事実の SE、D1047 の lmer の (confounded) の df2、D1055・D1056 の R の Q_a の分布) | 候補 2〜3 個で止めた | 実験を続ける | 解明できれば差異 DB の文が具体的になる |
| A12 | **ICC の欠測の置き場所** | `/tests` (全部入り) に 2 成分の交差モデル専用の小さな REML を書いた (混合モデルを全部入りに含めない 2026-11-05 の決定を守る) | 欠測ありの ICC だけ `/mixed` に置く、または見送り | 別の置き場所にすると import の仕方が変わる |
| A13 | **epiR の epi.sscompb・epi.sscompc** | 見送り (出力がヘルプと合わない: compb の割り付けが逆、検出力モードで r・design・N を無視。compc の N ありで r を無視) | R の挙動に合わせて実装するか、ヘルプに合わせて差異 DB に書く | どちらでも Choices が要る |
| A14 | **D1042 の版** (glmer の分離の警告) | 1.34.1 で足した項目の本文を 1.35.0 の挙動に書き換え、版を 1.35.0 にした (1.34.1 は別に公開するので、そちらの差異 DB は 1.34.1 の本文のまま) | 1.34.1 のまま版を残し、1.35.0 の違いを別の項目にする | 差異 DB の版の数え方だけ |
| A15 | **TOSTER の作者への報告 R067 を送るか** (boot_t_TOST の再標本の分散が帰無仮説へずらした平均のまわりで、p 値が位置に依存する。差異 DB の D1082、r-bug (suspected)) | 候補 (`candidate`) として `differences/reports.json` に足しただけ。文案はまだない (要約 `summary` に現象と最小の例: x8、x8 + 10、x8 − 5.5、seed 12、R = 50 で下側の限界の p 値が 0、0、0.02。各再標本自身の SE なら 3 つとも 0.02) | 送るなら: ユーザーが別の LLM で文面を作り、`report draft R067` → `report repro R067` (R で再現を流す) → 送付 → `report submit`。送らないなら `withdrawn` に | 送れば reports の STATUS が変わる。誤りかどうかは私たちの判断 (位置に対する不変性、vignette が引く Efron-Tibshirani の手順)。外部の読み手は手順を書いただけで、誤りとは言っていない |

## B. 推定周辺平均 (emmeans、oracle/emmeans-behaviour.md の Choices 22〜32)

| # | 決めた内容 | 推奨の理由 | 別の選択肢 | 影響 |
|---|---|---|---|---|
| 22 | 名前: `biasAdjust`・`sigma`・`multLevs`・`counterfactuals`・`showconf`、両辺の式は文字列 (`"pairwise ~ A"`) で、結果は `EmmList`/`EmtrendsList`。R の `contr` 引数は出さない | R の名前の camelCase。`contr` は R 自身が勧めず、式で同じことができる | `contr` も出す | API が 1 つ増えるだけ |
| 23 | 偏りの補正の h''・h''' は閉じた形 | R の数値微分は相対 1e−9、逆リンクの SE で 5e−6 ずれ、sqrt で η ≥ 1e75 だと補正が消える (D1044) | R と同じ数値微分 | 精度が落ちるが R と桁まで一致 |
| 24 | 補正後の関数が単調でないときの区間の上下は R と同じ。片側の区間の無限の端は ±Inf | R に合わせつつ、NaN より意味のある値 | NaN (R と同じ) | 片側の区間の端の表示だけ |
| 25 | sigma: lm・lmer・gaussian glm は残差の SD、他はなし。与えた sigma はどの族でも使う。対比と regrid は sigma を持たない | R の実際の挙動 (ヘルプは「上書きできない」と書くが) | ヘルプどおり上書きを拒む | 利用者が sigma を与えられる族が変わる |
| 26 | regrid の `biasAdjust` は regrid のオプション (既定 false) | R と同じ | refGrid の既定を引き継ぐ | regrid の結果の既定値 |
| 27 | emmeans の `adjust`: 両辺の式なら対比の、片側なら平均の既定の調整 | R の文書どおり | 常に対比の調整 | 片側の式での `adjust` の意味 |
| 28 | multLevs と multName の併用、モデルの変数と同名、重複した水準はエラー | R はヘルプに反して名前を変える・空のグリッド | R と同じ挙動 | エラーになる入力が R と違う (D1045) |
| 29 | counterfactuals: 順序のあるモデル・多変量応答・nuisance・nesting・regrid とはエラー、lmer・glmer は許す (R は lmer で失敗)、事前の重みでは推定値は R、SE はその推定値のデルタ法 | R の文書の G 計算を正しく計算する | lmer も拒む、SE を R に合わせる (式が不明) | D1046 |
| 30 | `(confounded)` は丸めない F から。df2 は全対比の同時検定のもの。既定で出す (showconf true) | R の 3 桁に丸めた F は精度を落とす (D1047) | R と同じく丸めた F から | F が最大 2e−3 違う |
| 31 | 比較の矢印を R の規則で実装 (`comparisons`・`comparisonAdjust`・`alpha`、警告は `meta.warnings`、負の矢印はエラー) | 規則を出力から特定し 1e−13 で再現した | 実装しない (前のエージェントの案) | なし (新機能) |
| 32a | 同点の許容: 範囲の大きさの 1e−12 | R の許容は不明 (5e−16 は同点) | 厳密な一致だけ | 同点に近い平均の矢印が NaN かどうか |
| 32b | 重みの d/e を 1e4 で頭打ち | 頭打ちしないと条件数が悪化し NaN になった | 頭打ちなし (R と同じ) | 矢印の差は約 1e−9 |
| 32c | 平均や誤差の幅が有限でない・幅 0 の群は矢印なし (NaN) | R の結果は未確認 | エラーにする | その群の表示だけ |
| 32d | `type: "response"` の先端は逆リンクをそのまま適用 | R は log でだけ確認 | 減少する逆変換で左右を入れ替える | inverse リンクなどの表示 |
| 32e | 警告の有意の判定は d > e | vignette の規則 | なし | 丸めで揺れる対は R と同じく揺れる |

## C. 混合モデル (oracle/mixedconfint-behaviour.md・mixedsimulate-behaviour.md の「Decisions for the user (1.35.0)」)

| # | 決めた内容 | 推奨の理由 | 別の選択肢 | 影響 |
|---|---|---|---|---|
| 1 | nAGQ > 1 のプロファイルは当てはめが最小化した AGQ 逸脱度で | R と同じ基準 | ラプラスの逸脱度で | 区間の値 |
| 2 | ブートストラップは `bootMerLmer`/`bootMerGlmer` (統計量は JS の関数) と confint の `method: "boot"` | R の bootMer と confint の両方に対応 | confint だけ | 関数が 2 つ増える |
| 3 | bootMer のオプションは `nsim`・`seed`・`useU`・`reForm`。semiparametric、並列化、進捗表示は出さない | lme4 のヘルプが semiparametric を試験的とする | semiparametric も出す | ROADMAP に残した |
| 4 | confint の boot は `nsim`・`bootType` (perc・basic・norm)・`seed`。`FUN`・`boot.scale`・`...` は出さない | `FUN` は bootMer で足りる | `FUN` も出す | API の大きさ |
| 5 | 分散パラメータのある族の変量効果の SD の統計量は θ | VarCorr・simulate と整合。lme4 の θσ は誤りの疑い (D1051) | R と同じ θσ | Gamma などの boot 区間の値 |
| 6 | 当てはめ直しは当てはめの推定値から (lme4 の refit と同じ)、glmer の初期 PIRLS をしない | R と同じで、厳密な最適値 | 毎回初めから当てはめる | 遅くなり、R と違う解に行くことがある |
| 7 | 当てはめ直しのメッセージと警告は件数付きで bootMer の結果に、confint には失敗の警告と区間の警告だけ | R の出力に近い | すべて confint にも | 警告の数 |
| 8 | newparams は R と同じ `{ theta, beta, sigma }`。省いた部分は当てはめの値と R の警告 | R と同じ | R の別名 `par` も受ける | なし |
| 9 | newdata と allowNewLevels は R の挙動どおり | R と同じ乱数の流れ | なし | なし |
| 10 | newdata での二項の試行回数は newdata のもの | lme4 は当てはめのものを使う (D1053、誤りの疑い) | R と同じ | cbind() の応答の simulate の値 |
| 11 | 逆ガウス分布の乱数は Michael, Schucany and Haas (1976)、正規乱数 n 個のあと一様乱数 n 個。内部関数のまま | statmod がイメージになく照合できない (A1) | 公開の `rinvgauss` (と d/p/q) を作る | 公開するなら照合が先 |
| 12 | 分散パラメータ自体のプロファイル区間は作らない | 基準を決める必要がある (A3) | 作る | A3 |

## D. メタ分析 (oracle/meta127-behaviour.md の Choices 13〜34)

| # | 決めた内容 | 推奨の理由 | 別の選択肢 | 影響 |
|---|---|---|---|---|
| 13 | `weights` はどの推定量でも係数に効く。NaN はエラー、0 は残す、全部 0 はエラー | R と同じ (NaN の扱いだけ yi・vi に合わせる) | NaN の研究を除く (R と同じ) | NaN を含む入力がエラーになる (D1057) |
| 14 | PMM・GENQM は根まで解く | PM と同じ (D0666)。R の uniroot は 6e−5 ずれる | R と同じ許容 | tau2 の下の桁 |
| 15 | PMM の se.tau2 は metafor と同じ式 (EB・PM と共通、外部の読み手の説明を R で確かめた、D0667 は解決) | R と一致 | — | se.tau2 の値 |
| 16 | GENQ の区間の端は厳密な根 | R は最大 1e−3 (乱数で 6e−3) ずれる。Imhof 積分で確認 (D1055) | なし | なし |
| 17 | R の Q_a の分布が崩れる所でも方程式を解く | R の 0・空の区間は誤り (D1056) | R と同じ 0 | その入力での値 |
| 18 | confint の type "GENQ" は GENQ・GENQM の当てはめだけ | R のエラー文と同じ | 他の推定量でも許す | なし |
| 19 | vcalc の rvars で同じクラスタの行が連続しないときはエラー | R は別のクラスタの行を組にする (ヘルプは連続を求める) | R と同じ | エラーになる入力 |
| 20 | vcalc の重み 1e200 付近の修正 | 修正 | なし | なし |
| 21 | robust の clubSandwich は rStats.js が計算 (Pustejovsky and Tipton 2018 の CR2) | clubSandwich がイメージにない (A1)。外部の読み手が説明した clubSandwich の手順と論文の式に照らして一致を確認 (cr2-done.ja.md) | 出さない | D1058 |
| 22 | rma.glmm の RR・RD・PLN・PR は R の試験的な尺度として警告つきで出す | R と同じ | 出さない | なし |
| 23 | PLN の割合 1、PR の割合 0 か 1 の EE は R と同じく検定と逸脱度を NA | R と同じ | なし | なし |
| 24 | confint の type "HT" は未提供 | 範囲外 | 実装 | ROADMAP に残した |
| 25 | 空間の range は複数の初期値から当てはめる | metafor は低い局所最大で止まることがある (D1061) | R と同じ 1 回 | 当てはめの値と時間 (300 点で 7.6 s) |
| 26 | `R`・`dist` の行列の名前は 1 組 `{ names, values }` | R の行名・列名の並びが違うと別の値になる | R と同じ | 入力の形 |
| 27 | `sparse` は受け付けて何も変えない | R の sparse の当てはめは許容内で違い、Matrix の警告が出る | 受け付けない | なし |
| 28 | 空間の range を 0 に固定すると極限 (相関 0) | R は NaN | エラー | その入力での値 |
| 29 | `R` つきの 1 水準の `~ 1 \| id` は警告で sigma² を 0 に固定 | R は警告の後止まる | エラー | その入力での値 |
| 30 | 空間の range の confint は根か境界 (0、Inf) | R の区間は探索の端で終わる (D1062) | R と同じ | 区間の値 |
| 31 | GEN 1 列の AIC は推定した数を数える | R は 1 つ多い (D1064、誤りの疑い) | R と同じ | AIC・BIC・AICc |
| 32 | 乱効果の変数の NA は R のエラー | R と同じ (以前は NA を水準にしていた: 互換性の変化) | 以前の挙動 | CHANGELOG の Changed |
| 33 | Rscale "cor0" ですべて 1 の行列はエラー | 0/0 (R は NaN の当てはめ) | R と同じ | その入力 |
| 34 | `dist = "gcd"` は未提供 (距離行列を案内するエラー) | sp がイメージにない (A1) | 式を論文から実装 | A1 |

## E. 診断の精度・生存時間解析・検出力

### E1. diag (各挙動の文書の 1.35.0 の節)

| # | 決めた内容 | 推奨の理由 | 別の選択肢 | 影響 |
|---|---|---|---|---|
| 1 | `coxphResiduals` の `type` は必須。martingale・deviance・schoenfeld・scaledsch・partial はまだない。1 列でも行の配列 | まとめて足すとき既定を "martingale" にできる | 今から既定を決める | 後で既定を足しても互換 |
| 2 | 残差は行列・式の形の coxph。frailty・tt() はエラー | R の frailty は罰則付きの分散、tt() は R もエラー | なし | なし |
| 3 | collapse は true かラベルの配列 (データの行数か使った行数の長さ)。行はラベルを並べた順 | R の出力どおり (ヘルプは出会った順と書く) | 使った行数だけ | 入力の形 |
| 4 | dfbeta の分散はモデルに基づく分散 | R の出力で確認 | なし | なし |
| 5 | survfit の `scale` をオプションに (以前は提供しない)。`time` も割る。正の有限数以外はエラー | 結果が fit と summary を兼ねる | summary の値だけ割る | `time` の値 |
| 6 | crr の cengroup に対応。分散は正しい線形化 (cmprsk と違う、D0644) | cmprsk の分散は誤りの疑い | cmprsk と同じ分散 | 分散が 0.03〜1.5 % 違う |
| 7 | Venkatraman の検定 (対応あり・なし)。対応なしの症例の割合は (m₁ + m₂)/(N₁ + N₂) | pROC の割合は曲線の順で統計量が変わる (D1067) | pROC と同じ | 大きさの違う曲線での値 |
| 8 | multiclassRoc。スコアはクラス名の列。`percent`・式・部分 AUC は出さない | 範囲を絞った | 出す | なし |
| 9 | smoothRoc は binormal と density。fitdistr・logcondens は出さない | MASS・logcondens の照合が要る | 出す | ROADMAP に残した |
| 10 | ciCoords は input "threshold" だけ。"best" の同順位は厳密。"omit" は反復を除く | pROC の omit は列をずらす (D1068) | pROC と同じ | 区間の値 |
| 11 | diagnosticTests の Youden・NND は epiR の限界 (被覆確率の保証なし) を文書に書いて追加 | epiR と同じ | 正しい区間 (Wilson など) を別に作る | なし |
| 12 | ph2single の第 1 種の過誤は上側確率そのもの。pu ≥ pa はエラー。`nmax` (既定 5000) | clinfun の 1 − pbinom は桁を落とす (D1073) | R と同じ式 | 小さな過誤の値 |

### E2. diag2 (oracle/methodcomparison-behaviour.md・samplesize-behaviour.md の 1.35.0 の節)

| # | 決めた内容 | 推奨の理由 | 別の選択肢 | 影響 |
|---|---|---|---|---|
| mcr 1 | 5 つの方法をすべて `mcreg` に。`nBins` 既定 1e6、上限 1e8 | mcr と同じ | 別の関数 | なし |
| mcr 2 | (I15 で置き換え) PBequi・TS の解析的区間を出し既定に | — | — | — |
| mcr 3 | PaBaLarge の区間が定義されない所は ±Inf と警告 | mcr は意味のない値 (D1069) | mcr と同じ | なし |
| mcr 4 | WLinReg は 0 をエラー (負は受け付ける) | mcr と同じ | なし | なし |
| mcr 5 | PaBaLarge は nBins ≤ 2^24 なら数えるだけ | 速さ | なし | なし |
| mcr 6 | PBequi・TS は差を厳密に比べる (1e−12 の同順位規則なし) | mcr の出力どおり | 同順位規則を入れる | なし |
| mcr 7 | PBequi・TS の `xmean`・再標本の解析的 SE、WLinReg の `@weight` は返さない | 解析的 SE がない | NaN で返す | 結果の欄 |
| TOST 1 | 新規 `logTOST`・`wilcoxTOST`。`tTOST` は変えない。注記は警告、alpha は (0, 0.5) | R の関数ごと | `tTOST` にオプションで | なし |
| TOST 2 | logTOST の 0 と負はエラー、NaN は除く、1 標本はエラー | TOSTER は無関係なエラー・失敗 (D1072) | なし | なし |
| TOST 3 | wilcoxTOST の `mu` は tTOST と同じ規則 | rStats.js の中で一貫 (TOSTER は mu を限界に足さない) | TOSTER と同じ | mu ≠ 0 の値 (A10) |
| TOST 4 | 符号付き順位の SES は x が上回るとき正 | TOSTER の 2 標本と定義に合わせる (TOSTER の対応あり・1 標本は逆符号) | TOSTER と同じ | 符号 (A10) |
| TOST 5 | `"logodds"` を出す | TOSTER は失敗する | 出さない | なし |
| TOST 6 | boot_t_TOST は統合の後に実装した (`bootTTOST`) | A4 | A4 | E4 |
| ICC 1 | `/tests` に 2 成分の交差モデル専用の小さな REML | A12 | A12 | A12 |
| ICC 2 | Bates et al. (2015) のプロファイル REML 基準を最小化 (被験者のブロックを先に消去) | 速く、密な行列で足りる | lme4 と同じ最適化 | 精度 1e−9 |
| ICC 3 | 照合は「厳しい許容の lme4 より基準が大きくない」 | psych の lme4 は 1e−3 で止まる (D1071) | psych と許容で比べる | なし |
| ICC 4 | 欠測ありで `lmer: false` はエラー | psych の ANOVA の経路は失敗か意味のない表 | psych と同じ | なし |
| ICC 5 | 新しい欄 `variances` | psych の `lme` | 出さない | 結果の欄 |
| LoA 1 | 新規 `blandAltmanRegression`・`blandAltmanRepeated`、`blandAltman` は変えない | 論文の 2 つの方法 | `blandAltman` のオプションに | なし |
| LoA 2 | 反復測定の分散は論文の一元配置分散分析 (REML ではない)。負は 0 と警告 | 論文どおり | REML (SimplyAgree など) | 不平衡なデータで値が違う |
| LoA 3 | 平均の差は、変わる型ですべての対の平均、一定の型で被験者の平均の差の平均 | 論文どおり | なし | なし |
| LoA 4 | 回帰型の限界の信頼区間は出さない。反復測定は Zou (2013) の区間 (I8) | 論文 | — | — |
| LoA 5 | 一定の型で反復がなければ通常の限界、変わる型で反復がまったくなければエラー | 論文の帰着 | どちらもエラー | なし |
| gsd 1 | 3 関数、標本サイズは両群の合計、`tol` と pmvnorm の引数は出さない、`drift` を返す | clinfun の出力どおり (ヘルプは "per arm") | なし | なし |
| gsd 2 | 交差確率は再帰的数値積分 (1e−10)、根は 1e−13 | clinfun は 1e−4、3 回以上は乱数 (D1074) | clinfun と同じ | 4 桁目以降 |
| gsd 3 | 両側で 0 以下の無益性の境界は −Inf | clinfun と同じ | なし | なし |

### E3. diag3 (oracle/tdroc-behaviour.md・samplesize-behaviour.md の最後の節)

| # | 決めた内容 | 推奨の理由 | 別の選択肢 | 影響 |
|---|---|---|---|---|
| NNE 1 | R の近傍をそのまま実装 (論文の式ではない) | R と 2e−15 で一致 | 論文の式 | 値が R と違う |
| NNE 2 | `method` の既定: span か lambda があれば "NNE"、なければ "KM" | 1.19.0 の呼び出しを壊さない (R の既定 NNE はどちらもなければ停止) | 既定を "NNE" にして span なしをエラー | 互換性の変化 |
| NNE 3 | span と lambda の両方なら span | R と同じ | エラー | なし |
| NNE 4 | 負・非有限の span、正でない lambda、他の窓はエラー | R は負の span で曲線、他は無関係なエラー | R と同じ | なし |
| NNE 5 | S(t) = 1 で TP は NaN | R は停止 | エラー | なし |
| NNE 6 | `survival` は KM のまま | R と同じ | なし | なし |
| 検出力 1 | epiR は `epi.sssimpleestb`・`epi.sssimpleestc` だけ | 他は出力がヘルプと合わない (A13) | A13 | A13 |
| 検出力 2 | 交互作用は 2 関数 (`powerEpiInt`/`ssizeEpiInt`) に R の 3 形を判別付きオブジェクトで | R の 6 関数より少ない | R のメソッド名で 6 関数 | API の形 |
| 検出力 3 | 層別は式の厳密な解 | R の optim は台地と端で止まる (D1075) | R と同じ | powerStratify の値 |
| 検出力 4 | パイロットの CT の最初の時間の lambda は d_1/n_1 | R は打ち切りを失敗に数える (D1076) | R と同じ | 最初の時間に打ち切りがあるときの値 |
| 検出力 5 | パイロットの Epi で x1・x2 が定数ならエラー | R は NA | NaN を返す | なし |
| 検出力 6 | `ssizePaired2x2` は目標に最初に届く n。`nmax` 既定 2000 | 検出力が n について単調でない (D1078) | それ以上の n で常に届く最小の n | 返す n |
| 検出力 7 | `epiSssimpleestc` の N なしは無限母集団の式 | R は N = 1e7 を代入 (D1077、相対 3e−6) | R と同じ | 丸める前の値 |

### E4. bootTTOST (TOSTER の boot_t_TOST。oracle/methodcomparison-behaviour.md 4.6 の Choices 6〜11、briefs/features-1.35/boottost-done.ja.md)

統合の後に dev/diag-1.35 で実装し、2 回目の統合 (2026-12-03) で取り込んだ。外部の読み手 (ChatGPT) が TOSTER 0.8.6 のソースを
読んで手順を言葉と数式で書いた答え (`experiments/feat135-boottost-chatgpt-answer.md`) を、R の出力で 1 段ずつ確かめてから使った
(1 標本の段と var.equal の段は答えが誤り・不足で、出力から直した)。照合は oracle `bootTTOST` の 53 件。

| # | 決めた内容 | 推奨の理由 | 別の選択肢 | 影響 |
|---|---|---|---|---|
| 6 | API: `bootTTOST(x, y?, options)` (`/tests`)。オプションは tTOST と同じ (`smdCi` なし) に `R` (既定 1999、TOSTER の名前のまま) と `bootCi` (`"stud"` 既定・`"basic"`・`"perc"`)。結果は tTOST と同じ形に `boot: { raw, smd }`・`R`・`bootCi`・`confLevel` | tTOST と同じ使い方。R の名前の camelCase | `R` を `nBoot` などに改名 | 名前だけ |
| 7 | **p 値の統計量は Efron-Tibshirani** (各再標本をそれ自身の SE でスチューデント化、varEqual では併合)。TOSTER の統計量は内部の関数にだけ残す (R との照合の試験用、export しない) | TOSTER は分散を帰無仮説へずらした平均のまわりで取り、1 標本・対で位置に不変でない (D1082)。R の誤りは模倣しない規則。vignette が引くのも Efron-Tibshirani | (b) TOSTER と同じ統計量、(c) 両方をオプションで | (b) なら p 値が R と一致するが位置で変わる。(c) は API が 1 つ増える。いまは p 値だけ TOSTER と違う |
| 8 | mu: tTOST と同じく差から mu を引く (限界の検定も SMD も)。生の反復値 d* − mu は TOSTER と同じ | rStats.js の中で一貫 (tTOST の決定 20〜23) | TOSTER と同じ (限界は mu でずらさない、SMD は d + mu) | mu ≠ 0 の限界の p 値と SMD (D1083) |
| 9 | 退化した再標本: 0/0 の反復は p 値から除いて警告 (分母は統計量のある反復の数)、±Inf は数える、区間の分位点と bootstrap SE は有限の反復値で | 値を返せる所では返す | エラーにする (TOSTER は t 検定が止まる) | 同点の多い小さな標本 |
| 10 | R は 2 から 2^24。boot の警告と TOSTER の注記は warnings に。MET の注記は TOSTER と同じく限界が 0 を含むとき常に。NaN は除く | TOSTER の出力どおり (R = 1 は意味がない) | R ≥ 3 などに制限 | なし |
| 11 | `glass`・`rmCorrection` は tTOST と同じく SMD に適用 | tTOST に同じ意味のオプションがあり、黙って無視すると誤解を招く (TOSTER の boot_t_TOST は受け取って無視する。D1083) | 拒む (エラー) | これらを与えたときの SMD |

## F. rStats.js の誤りの修正 (fixes、briefs/features-1.35/fixes-done.ja.md の Choices 1〜5)

| # | 決めた内容 | 推奨の理由 | 別の選択肢 | 影響 |
|---|---|---|---|---|
| 1 | AGQ の範囲外の節点は尤度 0 | 観測割合が (0, 1) の中なら連続 | (b) μ を [eps, 1 − eps] に詰める、(c) エラー | RD・PR の ML の値 (R は logLik −Inf、D1079) |
| 2 | 分離の止め方: 予測する pdev の減少が相対 1e−13 以下で η を 0.01 以上動かす歩み | 普通の反復と区別できる | lme4 と同じ pdev の相対変化 1e−7 | 分離した係数の止まる所 (D1042) |
| 3 | Gamma の refit は d₀ が評価できず固定効果が与えられたときだけ、その固定効果から d₁ を始める | lme4 の refit と同じ。新規の当てはめは変えない | 常にそうする | ブートストラップの失敗の数 |
| 4 | coxph の判定は重みが 2^64 以上か 2^−64 未満のときだけ [1, 2) に寄せた重みで | 通常の重みは R の判定のまま | 常に寄せる | 極端な重みでの反復の数 (D1081) |
| 5 | crr の判定の境は 2^−16 未満と 2^40 以上の列だけ尺度を戻した列で | その間は R の反復の回数を保つ | 常に尺度を戻す | 極端な尺度の共変量の係数 (D1080) |

## G. 統合で決めたこと

| # | 決めた内容 | 理由 | 別の選択肢 |
|---|---|---|---|
| G1 | CHANGELOG の 1.34.1 の見出しを `## 1.34.1 - unreleased` にし、その上に 1.35.0 の `## Unreleased` | 1.34.1 は公開の準備済みで別に出す。日付は公開のとき入れる | 1.34.1 を 1.35.0 にまとめる |
| G2 | D0644 (crr の cengroup を拒否) と D0796 (survivalROC は KM だけ) は番号を残して新しい違いの本文に書き換えた (D0644 は r-bug に) | 「提供しない」項目がそのまま新しい違いの場所になる。番号は再利用しない規則 | 古い項目を「1.35.0 で対応」とだけ書き換え、新しい項目を別番号で足す |
| G3 | 新規の差異 DB の項目の版はすべて 1.35.0 (D1049 の emmPlotData の列は 1.23.0 からの挙動だが 1.35.0 に記録) | 1.34.1 の項目と同じ数え方 | 挙動の版を入れる |
| G4 | デモの例は 13 件 (新しい関数 21 個と主な新しいオプション)。R が手計算になるもの (一致限界、ssizePaired2x2、powerStratify) は題に R の計算の仕方を書いた | 既存の例 (equivalence-tost) の書き方 | R と照合しない例を作らない |
| G5 | 2 回目の統合: bootTTOST の差異 DB の案 (報告の 8 節、1 項目) を内容で 2 項目に分けた。D1082 (TOSTER の統計量、r-bug、verdict suspected) と D1083 (mu・glass・rmCorrection・0/0・R の design-choice) | 分類は内容で決める規則 (README の differences)。verdict は、手順は外部の読み手の答えと R の出力で確かめたが、誤りという判断は私たちのもので、読み手や作者が認めたものではないので confirmed にしない | 1 項目のまま r-bug に、または verdict confirmed に |
| G6 | デモの例 `tost-boot`: p 値は TOSTER と違うので、R 側では同じ種で同じ再標本を引き直し、各再標本自身の SE でスチューデント化した統計量から p 値を手計算して比べる (区間・SE・t は TOSTER の値と比べる)。R = 499 | 例の R が TOSTER の p 値を出すと一致しない。手計算は oracle の `own.et` と同じ式 | p 値を例から外す | なし |

## I. 外部の読み手 (ChatGPT) の答えから直したもの (dev/metafix-1.35、df55be75 でこの枝に取り込み済み)

答えは experiments/meta135-chatgpt-answer.md・metafor135-chatgpt-answer.md。どれも R の出力で確かめてから使った。

| # | 内容 | 確かめ方 |
|---|---|---|
| I1 | rma の EB・PM・PMM の se.tau2 を metafor の式に (D0667 が解決、1.5.0 から未解明だった) | colditz の例と乱数の照合の全件が R と一致 |
| I2 | metabias の Harbord を sm RR では対数リスク比のスコアに (metabin の結果に sm を足した) | 依頼の例と乱数の照合の全件が R と一致 |
| I3 | EE・FE の moderators つきの R2 を重みつき回帰の調整済み決定係数に (0 だった) | 乱数の照合の 3 件が 1e-14 で一致、既知の違いを外して全件一致 |
| I4 | 切片のない rma の QE を R は y を中心化して作る: R の誤りと確定 (D1025 を confirmed) | 中心化した値が R の 0.2368 と一致。**metafor への報告の候補** (送るか: ユーザー) |
| I5 | GENQ・GENQM で R がずれる理由 (Farebrother 法の精度と異常終了を見ない) を D1055・D1056 に | rStats.js は変えない |
| I6 | CR2 の突き合わせ (計算は変えない)。sandwich の重みつき HC2 は作業モデルの下で不偏でない別の推定量 (D1058 を書き直し) | 論文の恒等式の試験を追加 |
| I7 | supsmu: 同じ x を y の順に並べる (R と同じ)。span を固定した同じ x の多いデータ (faithful・quakes・airquality) が R と一致 (D0909 の一部が解決、"cv" は未解明のまま) | 実データの照合の 4 件 |
| I8 | blandAltmanRepeated に Zou (2013) の MOVER の区間 (`confLevel`、`lowerLimitConfInt`・`upperLimitConfInt`)。"varying" は新しいオプション `method: "zou"` (Zou の推定) のときだけ (**ユーザーが 2026-12-03 に選択**) | 論文の例 (表 1・2) を小数 2 桁で再現、R の qchisq で論文の式を計算した値と 1e-12 |
| I9 | lmer: θ の一部の要素で基準が平らな当てはめ (1 群にしかない水準の変量傾き) を、lme4 と同じく返す (以前は収束しないエラー) | R の基準・固定効果・SE・df と 1e-9 |
| I10 | pbkrtest の KR はデータの単位の絶対の閾値 1e-10 で一般化逆行列に切り替わる: R の不正確さ (D1084、x ≈ 1000 の失敗は D1085)。rStats.js は変えない | 答えの規則で R の値を 1e-7 で再現 |
| I11 | glmer の identity リンクの AGQ: R は範囲外の節点で logLik −Inf、推定値は nAGQ 0 と同じ (D1079 に追記)。rStats.js は変えない (F の 1) | 設計したデータで 6 点中 4 点が −Inf、範囲内は 6e-12 |
| I12 | lmer の jointTests の (confounded) の df2: 推定できる部分の基底を R と同じ Householder の補空間に (6.29 → R の 6.52、D1047 を書き直し)。丸めは模倣しない (emmeans の Choice 35) | R と 2 桁で一致 |
| I13 | jointTests の効果を R の規則に (y ~ A:x で A・x・A:x)。共変量の入れ子 (2 値以上の共変量を項の規則で入れ子に) と、proportional・outer の重みを入れ子の中で数える (Choice 33・36) | 14 の表と R が一致 |
| I14 | 反事実の SE と事前の重み (D1046): 答えの規則は R と一部しか合わず、デルタ法の SE のまま (Choice 34) | 未解明 |
| I15 | mcreg の PBequi・TS の解析的な区間 (Dufey 2020 を mcr と同じく)。両方の係数を出し、2 つの既定の区間を解析的に (重みつき Deming 以外はすべて解析的が既定)。`xmean` と再標本の解析的な SE も返す。入れ子でない bootstrap-t は拒む (mcrfix の Choices 1〜8、methodcomparison-behaviour.md の「1.35.0 (mcrfix)」) | 同順位の曖昧でない 59 件が mcr と 1e-15。x の同順位のある TS・小数の多くの同順位などは違い (D1086) |
| I16 | mcr の既定の Theil-Sen (methodlarge = TRUE) が傾きの中央値を外す: R の誤りと確定 (D1087、mcr の methodlarge = FALSE と比べて)。報告の候補 (A9 と同じく推奨は送らない) | 実験 feat135-mcrfix1 |


依頼 4 の項目 5〜7 は I9〜I11、項目 8 は I7。項目 1〜4 は I12〜I14。依頼 5 の項目 1 は I15・I16、項目 2 は I8。

## H. 1.34.1 側の変更 (dev/check-1.35、コミット 9d6c7281。c1d7b468 でこの枝に取り込み済み)

外部の読み手 (ChatGPT) が R とパッケージのソースを読んで、R への報告の文案 5 件を裏づけた答え
(`experiments/reports135-chatgpt-answer.md`。依頼文は `experiments/reports135-chatgpt-request.md`)。詳細は `differences/reports.json`
の各報告の notes。1.34.1 の CHANGELOG (Fixed) に tsoutliers の行がある。

| # | 内容 | いまの状態 | 別の選択肢 | 影響 |
|---|---|---|---|---|
| H1 | **tsoutliers・tsclean に季節性の強さの段階を足した**: ロバストな MSTL の季節性の強さ F = 1 − Var(残差) / Var(データ − 傾向) が 0.6 以上のときだけ季節調整し、未満なら系列をそのまま平滑化する (forecast と同じ) | 実装済み (`src/timeseries/forecastUtils.ts`、試験 `test/options134.test.ts`)。規則は外部の読み手の答え (項目 5) から取り、R の出力 42/42 (`experiments/reports135-tsoutliers-probe6.R`) で確かめてから入れた。差異 DB の D0972 は r-bug から note に書き換え | なし (R と同じになった) | 季節の弱い系列で、以前は R が外れ値としない点まで外れ値としていた (USAccDeaths の 10・40・41 月を変えた系列で強さ 0.41〜0.50)。結果が変わるので 1.34.1 の Fixed に書いた |
| H2 | **報告 R066 (forecast の tsoutliers) の取り下げ** | `withdrawn`。R が正しく、rStats.js に段階が欠けていた | なし | 送る報告が 1 件減る |
| H3 | **R036 (pbeta・qbeta の形状母数 0・Inf) と R063 (PMCMRplus の 2 群の dunnettTest・williamsTest) を確認済みに** | 差異 DB の D0989・D0990 の verdict を confirmed (外部の読み手のソースの読みで、最新の R-devel・PMCMRplus 1.9.13 でも未修正)。報告の analysis と suggestion を答えに沿って書き直した。どちらも `draft` のまま | 送るかどうかはユーザー (以前からの A9 と同じ扱い) | 送れば STATUS が変わる |
| H4 | **R064 (meta の非有限の TE・seTE の数え方) を保留** | D0962 は confirmed (8.5.0 での原因)。ただし答えによると meta 9.0-0 (2026-11-13) で非有限を除く処理が足され、trimfill だけ残る可能性。送る前に 9.0-0 で再現を流し (参照のイメージは 8.5.0)、残る所 (trimfill) に絞る | 8.5.0 の内容のまま送る | 9.0-0 を入れたイメージか一時的な環境が要る |
| H5 | **R065 (stats4 の profile の which を名前で) を要望に** | ヘルプは名前での指定を約束していない (confint は名前を位置に直す)。D0968 は r-bug から r-fails (verdict n/a) に。報告の題を「名前を受けるか、分かるエラーを」という要望に | 送らない | 送るなら要望として |
