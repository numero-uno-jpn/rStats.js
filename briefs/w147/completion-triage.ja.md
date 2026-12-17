# 1.47.0 の完成版: 見直しの表 (段階 0、ユーザーの確認用)

計画 [completion-plan.ja.md](completion-plan.ja.md) の W7 (決定済みの項目の見直し) と W8 (決定で外した小さな機能) のうち、
入れるか外すかの判断が要るものの表。大きさは S (1 時間まで)・M (半日〜1 日)・L (数日)。**推奨**の欄が Claude の案で、
**ユーザーの確認 (2026-12-18): 推奨どおりに決定。**

## 1. 差異の DB の「対応しない」35 件 (differences/ の classification = unsupported)

| ID | 中身 | 推奨 | 大きさ | 理由 |
|---|---|---|---|---|
| D0612 | 分布の引数のベクトルの使い回し (`rnorm(3, mean = [0, 10, 100])`) | 入れる | M | r 関数すべての引数の型と仕様が変わるが、規則は単純 |
| D0613 | R の既定以外の乱数の種類 | 入れる (一部) | M | 記述が古い (L'Ecuyer-CMRG と sample の Rounding はある)。Wichmann-Hill・Marsaglia-Multicarry・Super-Duper・Knuth-TAOCP(-2002) と正規の Box-Muller・Ahrens-Dieter・Kinderman-Ramage を足す。user-supplied (C の関数) は外す |
| D0614 | fisher の hybrid・workspace、wilcox の digits.rank、Kendall の O(n²) | 入れる (workspace を除く) | M | hybrid と digits.rank は小さい。Kendall は O(n log n) の数え方に。workspace は R のメモリの設定で JS に意味がない |
| D0615 | kappa の inv_z、複素行列、EISPACK・LINPACK | inv_z だけ入れる | S | 複素数の型がない。EISPACK・LINPACK は R でも廃止 |
| D0616 | glm の式 | 記述を直す | S | 今は `glm(formula, data)` がある (古い記述) |
| D0617 | lmer の weights・offset・subset・na.action・start・control、lmerTest の ranova・ls_means・step、lme4 2.0 の共分散の構造 (diag・cs・ar1) | 共分散の構造の他は入れる | L | weights と offset は使い手に効く。共分散の構造は lme4 2.0 の新しい大きな機能で外す |
| D1000 | 応答が変量効果でほぼ当たる lmer で最小化が失敗 | 入れる | M | lme4 は警告つきで推定値を返す |
| D0618 | glmer の subset・na.action・control・mustart・etastart、分散の profile | quasi 以外は入れる | M | quasi は lme4 にもない。分散の profile は基準を決めてから (W8) |
| D0619 | numDeriv の複素ステップ法、grad・jacobian の side | side だけ入れる | S | 複素関数を受ける仕組みがない |
| D0620 | deSolve の適応解法 (lsoda・ode45 …) | ode45 (Dormand–Prince) だけ入れる | M | lsoda は硬い系の切り替えまで要り大きい |
| D0621 | coxph の ties = "exact"、残差 (martingale・deviance・Schoenfeld・partial)、concordance | 入れる | L | 残差は W8 と同じ。exact は組合せの部分尤度 |
| D0622 | omega の minres 以外の因子法、oblimin 以外の回転、n.iter、poly | 外す | L | psych の fa の全体に近い大きさ |
| D1213 | mjca の JCA | 外す | L | 反復の大きな手法 |
| D1174 | weightit の cauchit・cloglog | 入れる | S | |
| D0732 | survey の集落・層・有限母集団の修正、式、quasi 族、AIC | 式・quasi・AIC は入れる。設計 (集落・層・fpc) は外す | M / L | 設計は survey の中心部で大きい |
| D1418 | svyglm の負の二項 | 入れる | S | |
| D0816 | 描画、netmeasures の平均経路長と最小の並列性、supsmu の同じ x | 描画の他は入れる | M | 描画はしない方針 (/plot がデータを出す) |
| D0827 | 描画そのもの、plot.lm の 4・6 枚目、survminer の表、R の配置 | plot.lm の 4・6 枚目のデータだけ入れる | S | 描画はしない方針 |
| D0834 | survreg の cluster、strata・集落・計数過程の Cox からの survfit、offset のない当てはめの offset、aggregate の呼び出し、逆引用符の名前 | 入れる | L | 1 つずつは M |
| D1007 | survfit の表の n.id | 入れる | S | |
| D1017 | offset のある Cox からの survfitCoxph | 入れる | M | |
| D0843 | emmeans の fac.reduce・weights "show.levels"・cov.reduce の式と名前・contr | 入れる | M | |
| D1111 | 残差の自由度が応答より少ない多変量 lm の emmeans | 入れる | M | |
| D1113 | 空のセルが入れ子にする jointTests の by | 入れる | M | |
| D1230 | covKeep の共変量の入れ子の検出 | 入れる | M | |
| D0862 | clm の柔軟なリンク (Aranda-Ordaz・log-gamma)・convergence()・slice()・clm2/clmm2 | clm2/clmm2 の他は入れる | M | clm2/clmm2 は ordinal の古い関数 |
| D1493 | frailty・tt のある coxph の id、id で集落化した survfitCoxph | 入れる | M | |
| D0884 | rma.mv の cvvc・gcd、confintRma の HT、rma.glmm のほかの当てはめのパッケージ、rma.mh・rma.peto の leave1out と cumul | ほかの当てはめのパッケージの他は入れる | M | ほかのパッケージは同じ推定の別の実装 |
| D0971 | regtest の retFit (model "lm") | 入れる | S | |
| D0891 | ScheffeTest の複数の項、Williams の α = 0.01、power.williams.test、pROC の ci.* と coords の入力、平滑化 | α = 0.01 の他は入れる | M | α = 0.01 の表は PMCMRplus にもない |
| D0899 | psmirnov・qsmirnov の simulate・B、qsmirnov の exact = FALSE | 入れる | S | |
| D0911 | smooth.spline の keep.stuff・auxM、同じ x での cv = TRUE の厳密さ、scatter.smooth の描画、疎な出力 | keep.stuff・auxM だけ入れる | S | cv の厳密さは Brent の道筋の違い (平らな基準)、描画と疎な出力は方針の外 |
| D0921 | nlm の print.level と解析的なヘッセ行列の使い方、nlminb の step.min など、mle のベクトルの引数・update、複素係数の polyroot | print.level と複素数の他は入れる | M | |
| D0934 | 多次元の fft、複素の convolve、複数系列の spec.ar と StructTS、arima の tsSmooth、KalmanLike の nit、描画 | 多次元の fft・複数系列の spec.ar・KalmanLike の nit を入れる | M | 複素数・R にもないもの・描画は外す。複数系列の StructTS は R にもない |
| D0944 | ppr の複数の応答 (ww)、rfree1way の offset、interpSpline の式 | 入れる | M | |

## 2. 以前に「このままでよい」と決めた項目

| 項目 | 推奨 | 理由 |
|---|---|---|
| Node 22 の precleanroomBits 4 件の落ち | 直す | 記録の Node の主版を比べる (S) |
| special1b1 の深い点検 | する | |
| rlm の MM の初期値 (R と同じ値の init) | 入れる (W8) | |
| survivalROC の NNE | 入れる (W8) | |
| 極端な尺度で黙って NaN の関数 (102 件の調べで本物 4 件のうち未対応 2 件) | 直す | |
| 網羅の配列の 1e±150 と多数の水準 | 入れる (W4) | |
| glm.nb の遅い交互の当てはめ (maxit 100) | 調べて速くできれば直す | |
| 非整数の y の逸脱度 | **今のまま** | 正しい式。R の誤りは真似ない方針 |
| デモの読み込みのタイムアウト | 入れる | 一定時間で一つ前の版 (PREVIOUS) に戻す。退避の仕組みはもうある |
| D1443 (時系列の端の NA) | 直す (R と同じく受ける) | |
| D1436 (geeglm の行ごとの欄) | 直す (geepack に合わせる) | |
| D1429 (ksmooth) | 調べて小さければ直す | |
| D0678/D1325 (pageTest の長い形の NA) | 直す (R は値を返す) | |
| 日付の iso の範囲外の年 | **今のまま** | toISOString の規則が標準 |
| 1.47.0 の RB2 (report の層の照合) | 入れる | Error 層の要約を report が受けるようにする |
| 1.47.0 の RC4-1 (17 桁の係数で厳しい照合) | 入れる | R で係数と sigma2 を 17 桁で出して固定の当てはめで照合 |
| wilcox の同順位の正確な区間 (R018) | R-devel の直しに合わせる | R が誤りを直した |

## 3. W8 のために照合のイメージに足す R のパッケージ

今のイメージ (rstats-oracle-amd64:4.6.2) にないもの: **statmod** (逆ガウスの乱数)、**sp** (rma.mv の gcd)、**clubSandwich** (CR2)、
**logcondens** (pROC の平滑化)。新しいタグ (4.6.2-w147) で作り、既存の fixture は今のタグのまま。
