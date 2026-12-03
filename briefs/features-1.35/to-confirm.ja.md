# 1.35.0: ユーザーの確認が要るもの

1.35.0 の各分野のエージェントが「推奨どおりに決めた (ユーザーの確認待ち)」とした Choices と、ユーザーの判断が要る残りもの
をまとめた。ユーザーの離席中に、統合 (2026-12-03) でもすべて推奨どおりのまま進めた。項目ごとに、決めた内容・推奨の理由・
別の選択肢・選択を変えたときの影響を書く。本文の詳細は各報告 (`briefs/features-1.35/*-done.ja.md`) と挙動の文書
(`oracle/*-behaviour.md` の 1.35.0 の節) にある。差異 DB の番号は統合で付けたもの (D1044〜D1081 が新規)。

確認の仕方の提案: 「別の選択肢」に変えたいものだけ番号で指示すれば足りる。何も言わなければ推奨どおりで公開する。

## A. ユーザーの判断が要る残りもの (先に見てほしいもの)

| # | 内容 | いまの状態 (推奨) | 別の選択肢 | 影響 |
|---|---|---|---|---|
| A1 | **R のイメージにパッケージを足すか**: statmod (lme4 の逆ガウスの乱数)、clubSandwich (robust の CR2・Satterthwaite・HTZ)、sp (rma.mv の大圏距離 `dist = "gcd"`) | 足していない。逆ガウスの乱数は論文の生成法 (R と未照合、D1054)、CR2 は論文から計算 (sandwich の HC2 と一致する所だけ照合、D1058)、gcd はエラーで距離行列を案内 (D1066) | 3 つを `oracle/Dockerfile.r46` と `scripts/r-experiment-check.mjs` の ALLOWED_PACKAGES に足し、照合の試験を書く | 足せば未照合の 3 か所を R と照合できる (違えば Choice の見直し)。イメージの作り直しと amd64 版の再ビルドが要る |
| A2 | **mcr と TOSTER を実験の許可パッケージに足したこと** | diag2 のエージェントが ALLOWED_PACKAGES と REFERENCE_FUNCTIONS に足した (注釈に「ユーザーの確認待ち」) | 外す (mcreg の 5 方法・logTOST・wilcoxTOST の照合を取り消すか、別の方法にする) | 外すなら 1.35.0 の mcreg・TOST の実験・oracle がクリーンルームの方針外になる |
| A3 | **分散パラメータ自体のプロファイル** (Gamma・逆ガウス・gaussian の glmer の `.sigma` の行) | 作っていない (NaN と警告のまま、D0674)。ROADMAP に理由つきで残した | (a) lme4 と同じ基準 (分散 1 固定のラプラス) の上で分散を局外にしない独自の基準を決めて実装、(b) 見送りのまま | 基準を決めない限り R とも論文とも照合できない。決めるならユーザーが基準を選ぶ |
| A4 | **TOSTER の boot_t_TOST** | 見送り (2 標本の両側 p は特定、限界の検定の閾値と 1 標本の統計量は未特定。diag3 ログ 19〜21) | (a) TOSTER の p 値を名乗らない rStats.js 独自のブートストラップ TOST を出す、(b) 設計した小さな入力 (n = 3) での探索を続ける | (a) なら R と照合できない関数が 1 つ増える (差異 DB に書く)。(b) は実験が数回要る |
| A5 | **emmPlotData の列の既存の違い** (1.23.0 から): df Inf でも区間の列が lower.CL・upper.CL (R は asymp.LCL・asymp.UCL)、type "response" の SE が逆変換した SE (R の plot のデータは線形予測子の SE) | 直していない。差異 DB の D1049 に記録 | R に合わせて直す | 直すと既存の利用者の列名と SE の値が変わる (互換性の変化。CHANGELOG の Changed に書く) |
| A6 | **反復測定の一致限界の信頼区間 (Zou 2013 の MOVER)** | 見送り (論文の本文が手元になく、参照の R パッケージもない) | 論文を入手して実装し、R では式を手計算で照合 | 入手できれば小さな追加 |
| A7 | **mcr の PBequi・TS の解析的な区間** | 出さない (RangeError、既定はジャックナイフ)。Dufey (2020) の式が手に入らない | Dufey (2020) を入手して実装 | 入手できれば mcr と照合できる |
| A8 | **TOSTER の vignette "robustTOST" を読んだこと** | diag3 のエージェントが依頼文で伝えられた許可により本文だけ読んだ (R/ や関数本体は読んでいない) | (方針の確認だけ) | クリーンルームの記録としての確認 |
| A9 | **R の誤りの疑い (r-bug、suspected) の報告** | 報告していない。候補: D0644 (cmprsk crr の cengroup の分散)、D1051 (lme4 の boot の θσ)、D1053 (lme4 simulate の newdata の試行回数)、D1064 (metafor の GEN 1 列の AIC)、D1067 (pROC の対応のない Venkatraman の割合)、D1068 (pROC ci.coords の omit)、D1069 (mcr PaBaLarge の未定義の区間)、D1076 (powerSurvEpi のパイロットの最初の時間)、D0663 への追記 (exact2x2 の errbound 0、既存の報告 R039 と同じ不具合の別の現れの可能性)。TOSTER の符号 (D1072) は design-choice にした | どれを報告するか選び、`report new` で下書き (送るのはユーザーが別 LLM で) | 報告するなら差異 DB の reports と STATUS が増える |
| A10 | **NEW-diag2-4 の分類** (wilcoxTOST の mu と符号) | design-choice (D1072)。TOSTER の対応あり・1 標本の rb の符号は R の誤りの可能性もある | r-bug (suspected) に分けて報告候補にする | 分類と STATUS の数が変わる |
| A11 | **未解明の違い** (D1046 の事前の重みのある反事実の SE、D1047 の lmer の (confounded) の df2、D1055・D1056 の R の Q_a の分布) | 候補 2〜3 個で止めた | 実験を続ける | 解明できれば差異 DB の文が具体的になる |
| A12 | **ICC の欠測の置き場所** | `/tests` (全部入り) に 2 成分の交差モデル専用の小さな REML を書いた (混合モデルを全部入りに含めない 2026-11-05 の決定を守る) | 欠測ありの ICC だけ `/mixed` に置く、または見送り | 別の置き場所にすると import の仕方が変わる |
| A13 | **epiR の epi.sscompb・epi.sscompc** | 見送り (出力がヘルプと合わない: compb の割り付けが逆、検出力モードで r・design・N を無視。compc の N ありで r を無視) | R の挙動に合わせて実装するか、ヘルプに合わせて差異 DB に書く | どちらでも Choices が要る |
| A14 | **D1042 の版** (glmer の分離の警告) | 1.34.1 で足した項目の本文を 1.35.0 の挙動に書き換え、版を 1.35.0 にした (1.34.1 は別に公開するので、そちらの差異 DB は 1.34.1 の本文のまま) | 1.34.1 のまま版を残し、1.35.0 の違いを別の項目にする | 差異 DB の版の数え方だけ |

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
| 15 | PMM の se.tau2 は rStats.js のデルタ法 | PM と同じ (D0667)。R の式は不明 (8 % 違う) | R の式を探し続ける | se.tau2 の値 |
| 16 | GENQ の区間の端は厳密な根 | R は最大 1e−3 (乱数で 6e−3) ずれる。Imhof 積分で確認 (D1055) | なし | なし |
| 17 | R の Q_a の分布が崩れる所でも方程式を解く | R の 0・空の区間は誤り (D1056) | R と同じ 0 | その入力での値 |
| 18 | confint の type "GENQ" は GENQ・GENQM の当てはめだけ | R のエラー文と同じ | 他の推定量でも許す | なし |
| 19 | vcalc の rvars で同じクラスタの行が連続しないときはエラー | R は別のクラスタの行を組にする (ヘルプは連続を求める) | R と同じ | エラーになる入力 |
| 20 | vcalc の重み 1e200 付近の修正 | 修正 | なし | なし |
| 21 | robust の clubSandwich は rStats.js が計算 (Pustejovsky and Tipton 2018 の CR2) | clubSandwich がイメージにない (A1) | 出さない | D1058 |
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
| mcr 2 | PBequi・TS の解析的区間は出さない (既定はジャックナイフ、ブートストラップ t も拒む) | 式が手に入らない (A7) | 近似の式で出す | 区間の既定 |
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
| TOST 6 | boot_t_TOST は見送り | A4 | A4 | A4 |
| ICC 1 | `/tests` に 2 成分の交差モデル専用の小さな REML | A12 | A12 | A12 |
| ICC 2 | Bates et al. (2015) のプロファイル REML 基準を最小化 (被験者のブロックを先に消去) | 速く、密な行列で足りる | lme4 と同じ最適化 | 精度 1e−9 |
| ICC 3 | 照合は「厳しい許容の lme4 より基準が大きくない」 | psych の lme4 は 1e−3 で止まる (D1071) | psych と許容で比べる | なし |
| ICC 4 | 欠測ありで `lmer: false` はエラー | psych の ANOVA の経路は失敗か意味のない表 | psych と同じ | なし |
| ICC 5 | 新しい欄 `variances` | psych の `lme` | 出さない | 結果の欄 |
| LoA 1 | 新規 `blandAltmanRegression`・`blandAltmanRepeated`、`blandAltman` は変えない | 論文の 2 つの方法 | `blandAltman` のオプションに | なし |
| LoA 2 | 反復測定の分散は論文の一元配置分散分析 (REML ではない)。負は 0 と警告 | 論文どおり | REML (SimplyAgree など) | 不平衡なデータで値が違う |
| LoA 3 | 平均の差は、変わる型ですべての対の平均、一定の型で被験者の平均の差の平均 | 論文どおり | なし | なし |
| LoA 4 | 限界の信頼区間は出さない | A6 | A6 | A6 |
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
