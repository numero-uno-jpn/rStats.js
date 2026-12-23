# 1.49.2 の計画 (2026-12-23)

状態: 決定 (2026-12-23、ユーザー了承: 重大から軽いものまで 1 つの版、A から)。
もとの報告: `experiments/review2/stage1/*.md`・`stage2/*.md` (32 体)。番号はその報告の番号。

## 1. 決まり
- 直す前に、報告の再現コードを「落ちる試験」にする。直した後に通ることと、ほかの結果が変わらないこと (experiments/dup1491/bits*.mjs で 1.49.1 と比べ、違いは意図したものだけ) を確かめる。
- R にも同じ動きがありそうなものは、先に R の出力を見る (r-experiment-check の後)。R の誤りは模倣せず、differences/ に登録する。
- 1 件ごとに同じ型を全体で探す。新しい関数は足さない。
- 誤りの記録 (reliability/bugs.json) と CHANGELOG に、誤っていた条件と影響を書く。

## 2. 順番
| 塊 | 内容 | 報告 |
|---|---|---|
| A. offset | 式の offset() を取り出す所を 1 か所にまとめ、従属の関数は必ずそこを通す。扱えない関数はエラーにする | causal C2、models-lm M1〜M3、models-glm G1、models-cat F1・F6・F10、models-coxme F1・F5、models-emm E2・E5、htest-2 F3、models-mixed-2 F5、format F1 |
| B. 検定と検出力 | 向き・片側・人数 | htest-1・htest-3・htest-4・htest-5・htest-6、htest-2 F1・F2 |
| C. モデル | 当てはめ・推測 | models-* の残り、causal、ts-*、multivariate |
| D. メタ分析 | | meta、models-metaanalysis |
| E. 読み込み・表示・描画 | | io、format、internal-plot |
| F. 数値の土台 | ほかの関数の結果にも波及するので最後に 1 つずつ | numeric、dist-1、dist-2、linalg、special、random-smoothing、descriptive |
| G. 全関数の機械的な調査 | 知らない選択肢の文字列、長さの違い、null を 0 と読む、行の数が違う当てはめどうしの比較 | 全体 |

## 3. 数値が変わる直し (重大だけ)
正しい入力でも変わるもの (条件つき):
- offset を使う当てはめ: step・add1・drop1・Anova(lm)・geeglm・polr・coxme・mediate・emmeans (counterfactuals)・format(emmGrid)
- 検定: manyOneUTest (人数が違う群の符号)、pageTest (less・両側)、free1waySummary (並べ替えの片側)、mantelhaenTest exact (大きな表)、rocTest (式 + 欠測)、polyserial、ICC (欠測)、smoothRoc fitdistr (logistic・cauchy)、concordance (欠測の status)
- 検出力: wpCorrelation (rho0 が 0 以外)、powerPaired2x2 (帰無のオッズ比が 1 以外)、epiSssup*・epiSsequ* (許容幅の外)
- モデル: lmer (出発点)、confintLmer (相関 ±1)、rlm・rq br・nls port、geeglm unstructured + waves、geeQIC の quasi 族、emmeans (重み 0 のセル、clm・polr・coxph の重み)、survregPredict (頑健な標準誤差)、coxmeAnova (欠測)、cvGlmnet auc (1 - AUC → AUC)、mediate の I()、dummyCoef の levels、列名 T・F
- 時系列: autoArima (xreg・lambda)、rwf (lag + drift)、cvLm
- メタ分析: rmaGlmm CM.EL、netmeta (比較の欠け)、discomb、metaSubgroup、metainf・metacum (metapropGlmm)、confintRma (EE・FE)
- 土台: nlm、nlminb、loess symmetric、pbirthday、emmeans の dunnettx (自由度が約 10 万以上)、qcc (群の大きさ 25・50)、ocCurves、kmeans の null
誤った値やエラーが、正しい値になるだけのもの: readXpt・readSav・readPor、classIntervals dpih、survPlotData・survTableData、emmPlotData、ordinalProbData、forestPlotData、tmerge、format・report の見出し。

## 4. R の出力で先に確かめるもの
mjca の rowdist・rowinertia、autoArima の差分の次数、mediate の I()、manyOneUTest・pageTest・quadeTest (PMCMRplus)、powerPaired2x2 (exact2x2)、epiSssup*・epiSsequ* (epiR)、wpCorrelation (WebPower)、cvGlmnet auc、lmer の出発点、type II の x:z (lmerTest)、powerRocTest の kappa (pROC)、confintRma の EE/FE。

## 5. 試験と公開
塊ごとに関係する試験。全体の試験 (Node 24・22)、Linux、独立レビュー 1 回は最後にまとめて。その後 1.49.2 を公開し、rstats-ui は文が変わったときだけ上げる。

## 6. その後
重大・中が 3 件以上だった部分の 2 周目 (段階 3) は、1.49.2 の後にユーザーと範囲を決める。

## 7. 切り口を変えたレビュー (2026-12-23、ユーザー了承。token は 12-24 いっぱい潤沢)
1. **型ごとの横断** (見つかった誤りのリストを渡す。A〜F を取り込んだ後のコードで、公開の前。塊 G を広げる): 欠測の行のずれ、重みの無視、片側検定の向き、levels の順、単位への依存、当てはめ直しでの情報の抜け、選択肢の文字列、長さ、null。
2. **関数の組み合わせ** (当てはめ → 予測 → 検定 → 表示)。A〜F を取り込んだ後のコードで。
3. **「確かめていない」と報告された所** (各報告の Coverage)。
4. **同じ範囲を別の読み手が、リストなしで** (先に始める。前回と同じ版の写しを使う): 4 分野。重なりから残りの数を見積もる (n1*n2/重なり)。

## 8. 塊 C の分け方と、読み直しで増えたもの (12-23)
- C1 (fix1492、A の続き): lm・式・step・aov の表、glm・gee・svyglm・simulateFit、rlm・rq・nls・mle・splines、emmeans。報告: stage2 と again の models-lm・glm・robust・emm、unverified/models1 の M1〜M6
- C2: Cox・生存時間・順序と多項・coxme・glmnet
- C3: 混合モデル、因果推論・時系列・多変量
- 塊 A は完了 (offsets.ts、189 ファイルの試験、1.49.1 との比較 約 7,000 件で意図しない違い 0)

### 塊 G に足す型: オプションの代わりに数や文字を渡した呼び出し (12-23、私が見つけた)
`rnorm(3, 100, 1)`・`pnorm(1, 5, 2)`・`tTest(x, y, "less")`・`pAdjust(p, "BH")`・`cor(x, y, "spearman")` は、R の書き方のまま渡すと、エラーも警告もなく既定の設定で計算する (checkOptions が物でない options を素通しにする)。TypeScript では型の誤りになるが、JavaScript では気づけない。再現: experiments/review2/unverified/options-not-object.mjs。
- 文字列と真偽値: エラーにする (正しい呼び出しではありえない)。
- 数: `xs.map(mean)` や `[1, 2].map(pnorm)` は 2 番目に番号が渡るので、単純にエラーにすると正しいコードを壊す。**決定 (ユーザー、12-23): 数もエラーにする。ただし `map` などから呼ばれた場合 (次の引数が配列) は今までどおり通す。**
- 注意: `Array.from(xs, mean)` は番号だけを渡し、配列を渡さないので区別できず、エラーになる。エラーの文に書き方 (`{ mean: ... }` と `Array.from(xs, (x) => mean(x))`) を入れる。
- 全関数の checkOptions の行 (scripts/option-keys.mjs が作る) を変えるので、A〜F を取り込んだ後に行う。
- 乱数の関数 (`rgamma(2, { shape: 2, scale: 3 })`・`rnorm(2, { mean: "5" })`・`rbinom(2, "10", "0.5")` など約 14 関数): パラメータに物や文字列を渡すと recycleDraws が無限に再帰し「Maximum call stack size exceeded」で止まる。黙って誤ることはない (軽) が、文を分かりやすいエラーに。再現: experiments/review2/again/rg.mjs
- 塊 B (12-23): 大半が済み (f946b9214 まで)。1.49.1 との比較 約 7,000 件で違いは 1 件だけ (epiSssupc の文書の例: 0.850 → 7.5e-6。平均が同じ 2 群で「5 以上優れる」と言える確率なので、直した後が正しい)。残りは B2 のエージェント。icc の平均の区間 (H5-6) は被覆率を比べ、今のまま (experiments/fix1492/checks/icc-average-coverage.mjs)。
- 塊 D (12-23): 済み (dev/fix-1.49.2-d)。1.49.1 との比較 約 7,000 件で、変わった数値は trimfill の tau2 の上限だけ (0.005114 → 0.005130。元の当てはめの区間の方法 (J) を受け継ぐ直し)、ほかは足した欄。新しい試験 393 件のうち 141 件が直す前のコードで落ちることを確かめた (残りは、もとから正しい組み合わせ)。netmeta の欠けた比較はエラーに (D1346 は差異から消す)。残り: fuzzCoverage の因子の表を統合の後に作り直す。
- C2 は fix1492d (dev/fix-1.49.2-d に dev/fix-1.49.2 を取り込んだもの、7309bf911) で始めた (12-23)。
- 未確認の所の検証 2 (experiments/review2/unverified/models2.md、12-23)。行き先:
  - C2 (依頼済み): N2 survfit の ctype 2 の頑健 SE (重大、再現済み)、N5 crr の遅さ、N9 coxphResiduals の極端な尺度。
  - **D2 (塊 D の後に見つかった分、未着手)**: N1 rmaMv の UN・HCS・HAR が最大に届かず止まる (重大、再現済み: REML -55.548 対 -53.893)、N3 metainf・metacum・trimfill が nullEffect を落とす (重大、再現済み: p 0.377 が 0)、N4 知らない選択肢 (D で直した分を除いた残りを確かめる)、N10 baujat の studlab、N11 netconnection の長さ。
  - C3: N6 boxCoxLambda、N7 bizdays などの frequency、N8 findfrequency、疑い N12 (caCoord)・N13 (NYSE の休場日)。
- **読み直し (切り口 4) は全 32 分野が済み (12-23)。** 確認済みの件数: 1 人目 239 (重大 69)、2 人目 257 (重大 81)。2 人目のうち新しいのは約 130、重なりは約 127。
  - 残りの見積もり (n1*n2/重なり): 全体 約 480 で、見つかったのは約 370、残りは約 110。重大は、2 人目の 81 件のうち 51 件を 1 人目も見つけていた (約 63 %)。どちらかが重大とした約 105 件に対し、残りは 15〜20 件ほど。
  - 2 人とも同じモデルで、見つけやすい誤りに偏るので、これは下限。実際、未確認の所の検証 (切り口 3) は、2 人とも見落とした重大を別に見つけた (rmaMv の UN、survfit の ctype 2 など)。
  - 同じ読み方の 3 回目より、切り口 1・2 を先に行う。
- D2 に足す分 (again/models-metaanalysis.md と stage2/models-metaanalysis.md): 収束しない rma の REML/ML に警告がない、escalc の負の度数、confintRma の EE/FE (重大)、分散 0 の EE/FE、escalc の ±Inf、regtest、mods の typed array、drop00 の文書。lm の dfbetas などの極小の応答 (influenceMeasures F3・F7) と M9・S1 も D2 で直す。
- 塊 E (io・format・plot) は worktree fix1492e、ブランチ dev/fix-1.49.2-e (12-23 開始)。
- **塊 C1 (12-23): 済み** (dev/fix-1.49.2、f2e37df8d)。1.49.1 との比較 6,979 件で、違いは rlm の 1 例の丸め (0 に収束する係数 5.6e-14 → 1.5e-14) だけ。lm・glm・emm・robust の再現の例は、again 3 のほかは直った後の値が正しい。C1 の試験 9,327 件通過 (エージェントの報告)。
  - 残り → D2 で直す: **again 3 (重大): rq の順位の区間の絶対許容値** (y を 1e-9 倍で失敗、1e-12 倍で幅 0)、F5 の残り (0..3 の例)、F6 (rq fn の Cholesky)、F12 (SSlogis の減少するデータ)、S2 (nlsConfint port の境界)、rnegbin(theta = Infinity)。
  - R が要る疑い: S1・S3 (robust)、emmeans の S1・S2。G10 (glmNb の start) は R との照合に反したので今のまま。
  - 混合モデルの M6 (極端な尺度) は C3 へ。
- 塊 C3 を分ける: C3 = 混合モデルと因果推論 (fix1492、12-23 開始)、C4 = 時系列と多変量 (作業場所が空いたら)。
- **切り口 3 は済み (12-23)**: 残りの分野の検証 (unverified/rest.md) は約 60 項目で、新しい誤りは中 2・軽 1、重大なし。F1 shewhartRules の配列の center と F2 barylag は再現済み → 塊 F。F3 (オプションの代わりの文字列) → 塊 G。疑い S1 (processCapability の Cpm の自由度) は F で R の出力と論文の式で決める。
- 塊 F を分ける: F1 = 記述統計・分布・乱数・平滑化 (fix1492f、dev/fix-1.49.2-f、12-23 開始)、F2 = numeric・linalg・special (その後)。
- **塊 B2 (12-23): 済み** (dev/fix-1.49.2-b。A と C1 を取り込み済み)。1.49.1 との比較 6,979 件で、違いは epiSssupc の例だけ (0.850 → 7.5e-6、直した後が正しい)。新しい試験のうち先に落としていなかった 21 件は、直す前のコードで 16 件落ちることを確かめた。私の判断: aov の Error() + offset() は A の計算を残し、B2 のエラーを外した。pwrRTest の片側で水準 0.5 超は pwr を模倣せず直した (照合の既知の違い 95 件を 1 つの条件で登録。片側の水準の逆算は R では必ずエラーだったが解けるようになった)。
  - 統合の後: spec:ui-metadata・locales の --sync と訳 (epiSsequb・epiSsequc・powerPaired2x2 の説明 3 件)、spec:scaffold。
- 塊 C4 (時系列・多変量) は fix1492b で 12-23 開始。
- **塊 C2 (12-23): 重大はほぼ済み** (dev/fix-1.49.2-d、1a1589a7e。その後 A・B・C1 を取り込み 5fb1cf8e0)。1.49.1 との比較 6,979 件で、数値の違いは survfitCoxph の 2 例 (最初の事象より前の生存率 NaN → 1) だけ (ほかは塊 D の分)。A・B・C1・C2・D を合わせて型検査と新しい試験 817 件が通過。
  - 私の判断 (R の誤りは模倣しない、の方針): survfit の ctype 2・stype 1 の頑健 SE は R 4.6.2 も同じ誤りなので直し、D0633 と fhRobust の試験を改める。btm の結果のない対戦は patch を採用し、誤りから出るエラーを期待していた試験を改める。
- D2 = C2 の残り + メタ分析の追加 + C1 の残り (rq など)。fix1492d で 12-23 開始。
- **塊 E (12-23): 済み** (dev/fix-1.49.2-e)。代表例の結果を format・format full・report に通した 2,226 件の文面を 1.49.1 と比べ、59 件が変わった。私が見つけて直した 2 点: coxph・coxZph の p 値の見出しが "p" になっていた、rmaMv の分散成分の表が崩れていた。未了: コードページ 437・850 (TextDecoder に無い)、ordinalProbData の at の知らない名前 (G へ)。
  - ほかの塊へ: survdiff の rho・metagen の seTE = 0 の理由 → D2 に依頼済み。forecast の level [0.95] → C4 に依頼済み。手引き 12 章 13 節の「lm and glm」の文 → 文書の仕上げで。
- **塊 C4・F1 (12-23): 済み**、dev/fix-1.49.2-b に統合。代表例などの 7,679 件で、1.49.1 との違いは epiSssupc (B2) と rlm の丸め (C1) だけ。
  - 私の判断: mjca の rowdist・rowinertia はカイ二乗距離に直した (R の ca と違う。total と合う)。lda の tol は今のまま (差異に記録)。classIntervals の fixed は R と同じまま (警告が出る)。Cpm の自由度は SAS・qcc と同じまま。loess で局所の点が無いときは NaN + 警告 (警告の目録と 7 言語の訳が要る)。
  - デモの ROC の例は、Obuchowski の分散が R と違うので DeLong の分散に替えた。
  - 最後にまとめて: fuzzCoverage の因子の表、spec の rpareto の a・b の説明 (8 言語で形と尺度が逆)、timeseries の locales の古い文、generated の作り直し。
- F2 を fix1492f で 12-23 開始。
- **塊 A〜F はすべて済み、1 本に統合 (12-23、e7d10c771)**。代表例などの比較で、1.49.1 との違いは説明のつくものだけ (epiSssupc・rlm の丸め・survfitCox の NaN → 1・極端に小さい y の lm の影響度・trimfill・足した欄)。直した誤りの一覧は experiments/fix1492/*/bugs.json (243 行)。
  - 私の判断: coxphResiduals の重みつき偏差残差は sqrt(w) d に (R は事象の行で違う値か NaN)。lmer・glmer の追加の出発点で、(x | g) の当てはめは約 3 倍遅い (300 行で lmer 5 → 15 ms、glmer 65 → 250 ms)。既知の谷で打ち切る案は、よりよい解を取り逃がしたのでやめた。
  - C3 の残り: 1e+-155 以上の単位での lsMeans の SE・Kenward-Roger。
- 塊 G (オプションの検査、fix1492) と、切り口 1・2 の横断の調査 3 体 (欠測・重み・水準・単位 / モデルのつなぎ目 / 検定・分布・検出力の整合) を 12-23 昼に開始。依頼文は briefs/debug/cross-review-1492.md。全体の試験 (Node 24) を統合した木で流している。

## 総レビュー (3 人目) と、その直し (2026-12-23 の決定)

ユーザーが 1.49.2 の公開を見合わせ、1.49.3 に分けず、総レビューの誤りも 1.49.2 で直して 1 回で公開すると決めた。
- 報告は experiments/review3/<分野>.md。直しの決まりは fix-1492-rules.md と同じで、記録は experiments/fix1492/<塊>/。
- 塊 J1 = emm・lm (dev/fix-1.49.2-d)、J2 = htest1・meta・surv (dev/fix-1.49.2-b)。L8〜L10・M6 は直し済み (8078f56de)。
- H2 (wilcoxTest の差 0 のある正確な区間、D0079) はユーザーの判断待ち。直さない。
- 公開の前に、数値が変わる直しと新しくエラーになる入力の一覧をもう一度見せる。
- 塊 J1 は済み (5e734b5d0・393954905)。J3 = causal・mixed1・mixed2 (dev/fix-1.49.2-d)、J4 = robust・cat・htest3 (dev/fix-1.49.2-e)。残り: htest4・htest6・multivariate・tsmodels とこれから届く分野。
- ユーザーの判断待ち (公開前の一覧と一緒に聞く): H2 (wilcoxTest)、切片のない式の Anova II (car と同じ表のままか、項の順によらない表にするか)、重み 0 の行を lm の AIC の n に数えること (D0750、R と同じ)。
- 一巡した後に全関数で機械的に調べる型: 単位と原点、丸めで割れる同順位、欠測の行を残す/除く、名前の衝突 (因子 g の水準 "2" と列 g2)、重み 0 の行。
- **決定 (ユーザー、2026-12-23): 順位の検定では、丸め誤差だけの違いは同じ値とみなすのを既定にする** (wilcoxTest・wilcoxTOST・flignerTest・quadeTest・ansariTest など)。`digitsRank: Infinity` を明示すれば R と同じ付け方。R との違いとして記録する。
- 塊 J5 = htest2・htest6 とこの決定 (dev/fix-1.49.2)。
