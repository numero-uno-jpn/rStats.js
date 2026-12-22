# 信頼性

[English](../reliability.md) | 日本語

> この文書は [英語版](../reliability.md) の訳です。内容が食い違うときは英語版が正です。

rStats.js の結果をどこまで信頼できるかを、数で示します。印のついたコメントの間の数は、公開のたびに
`node scripts/reliability.mjs` が元のファイルから書きます。まわりの文は手で書いています。R との照合 1 件の合格の
条件は [精度](accuracy.md) に、rStats.js が意図して R と違う所とその理由は [R との違い](differences-from-r.md) にあります。

## 要約

<!-- reliability:summary -->
| 項目 | 値 |
|---|---|
| 照合の相手 | R 4.6.2 (x86_64)、CRAN のパッケージは日付を決めたスナップショットから (oracle/Dockerfile*) |
| R と照合した関数 | 848 (網羅の配列で照合していないもの 0) |
| 網羅の配列のケース (R と照合) | 153,332 (126 の実験) |
| 試験 | 12,302 件 |
| src の行の網羅率 | 98.1 % (105,579 行) |
<!-- /reliability:summary -->

試験の件数と行の網羅率は、網羅率つきで全体の試験を最後に流したときのものです (試験の件数はその後も増えます)。

## 結果の確かめ方

- **R との照合。** 公開しているすべての関数を、試験の入力で R と照合しています。1.35.1 からは網羅の配列でも照合して
  います: 選択肢のすべての対とその値のすべての対、ソースが一緒に読む選択肢の 3 つ組を、乱数と実データ、欠測値・同順位・
  極端な尺度などの端のケースで (`briefs/check-1.35.1/`)。R 自身が誤る所は高精度の計算 (Rmpfr、gmp) を参照値にし、
  違いを記録しています。
- **R を使わない点検。** 不変性の監査 (データの移動・尺度・並べ替えで、結果が数学の言うとおりに変わること) と、
  公開しているすべての関数の契約の監査: 入力を書き換えない、同じ呼び出しは同じ結果、欠測の行・重み 0・短い入力・
  空の入力・`null` と `NaN` が文書どおりに振る舞う、エラーが JavaScript のエンジンのものでなくライブラリのもの、
  止まらない呼び出しがない。
- **独立レビュー。** 1.44.1 から、コードの経緯を知らない読み手が分野ごとに読みます (モデルの当てはめの共通部、
  データファイルの読み込み、emmeans、生存時間解析、各版の変更)。所見はすべて、ライブラリを呼ぶスクリプトで示します。
- **2 つの環境。** 試験は macOS (arm64) と Linux (x86_64) で流します。数学関数の最後の桁が違うためです。

## 試験の行の網羅率 (分野別)

<!-- reliability:coverage -->
| 分野 | 行 | 網羅率 | 呼ばれない関数 |
|---|---:|---:|---:|
| causal | 1,148 | 98.7 % | 2 / 84 |
| descriptive | 3,202 | 99.4 % | 2 / 231 |
| distributions | 11,741 | 96.6 % | 16 / 954 |
| emmeans | 2,775 | 98.3 % | 19 / 240 |
| format | 1,849 | 98.9 % | 0 / 86 |
| internal | 1,530 | 98.5 % | 0 / 97 |
| io | 5,842 | 94.6 % | 7 / 340 |
| linalg | 3,493 | 98.3 % | 2 / 193 |
| locales | 3,684 | 100.0 % | 0 / 6 |
| mixed | 4,414 | 95.9 % | 7 / 265 |
| multivariate | 3,646 | 97.8 % | 0 / 161 |
| numerics | 3,470 | 99.2 % | 0 / 169 |
| plot | 1,526 | 99.0 % | 1 / 69 |
| regression | 16,265 | 97.9 % | 10 / 1034 |
| smoothing | 1,890 | 99.9 % | 0 / 108 |
| special | 4,905 | 97.0 % | 5 / 225 |
| tests | 30,126 | 99.1 % | 9 / 1871 |
| timeseries | 4,073 | 99.5 % | 1 / 342 |
| **全体** | 105,579 | 98.1 % | 81 / 6475 |
<!-- /reliability:coverage -->

## NIST の統計参照データ

[StRD](https://www.itl.nist.gov/div898/strd/) は、統計ソフトウェアを試すために作られた、15 桁まで認証された結果を
持つデータです。表は各データの認証値 (1 変量は平均・標準偏差・ラグ 1 の自己相関、分散分析は平方和・平均平方・F・R²、
線形・非線形回帰は係数とその標準誤差) にわたる最小の対数相対誤差 (LRE: 正しい桁数のおよその数、NIST が認証する
桁数が上限) です。非線形の問題は NIST の 1 つ目と 2 つ目の開始値から流します。「0」は正しい桁がないことを示します:
非線形の問題ではその開始値から収束しなかったこと、Filip では 10 次の多項式の 1 列が最小 2 乗の当てはめの階数の判定で
落ちること (rStats.js も R も同じ) です。

R の列は R 4.6.2 の **既定の設定** (`nls` の相対の収束判定 1e-5) で、多くの利用者が流すとおりのものです。収束判定を
厳しくすれば、R も非線形の問題で桁が上がります。rStats.js は当てはめを最適点まで反復するので、この判定に縛られません。

<!-- reliability:nist -->
| 群 | データ | rStats.js | R |
|---|---|---:|---:|
| 1 変量 | PiDigits | 14.8 | 13.0 |
| 1 変量 | Lottery | 14.9 | 15.0 |
| 1 変量 | Lew | 14.8 | 15.0 |
| 1 変量 | Mavro | 13.1 | 13.1 |
| 1 変量 | Michelso | 13.4 | 13.4 |
| 1 変量 | NumAcc1 | 15.0 | 15.0 |
| 1 変量 | NumAcc2 | 15.0 | 14.4 |
| 1 変量 | NumAcc3 | 9.5 | 9.5 |
| 1 変量 | NumAcc4 | 8.3 | 8.3 |
| 分散分析 | SiRstv | 13.1 | 12.7 |
| 分散分析 | SmLs01 | 15.0 | 15.0 |
| 分散分析 | SmLs02 | 15.0 | 14.8 |
| 分散分析 | SmLs03 | 15.0 | 13.4 |
| 分散分析 | AtmWtAg | 10.2 | 9.6 |
| 分散分析 | SmLs04 | 10.1 | 9.6 |
| 分散分析 | SmLs05 | 9.9 | 9.6 |
| 分散分析 | SmLs06 | 9.9 | 9.6 |
| 分散分析 | SmLs07 | 4.0 | 3.6 |
| 分散分析 | SmLs08 | 3.9 | 3.5 |
| 分散分析 | SmLs09 | 3.9 | 1.8 |
| 線形回帰 | Norris | 13.9 | 12.6 |
| 線形回帰 | Pontius | 13.5 | 11.9 |
| 線形回帰 | NoInt1 | 14.7 | 14.4 |
| 線形回帰 | NoInt2 | 14.9 | 15.0 |
| 線形回帰 | Filip | 0.0 | 0.0 |
| 線形回帰 | Longley | 14.5 | 12.8 |
| 線形回帰 | Wampler1 | 15.0 | 9.1 |
| 線形回帰 | Wampler2 | 13.2 | 12.9 |
| 線形回帰 | Wampler3 | 13.5 | 9.5 |
| 線形回帰 | Wampler4 | 13.5 | 7.9 |
| 線形回帰 | Wampler5 | 13.5 | 5.9 |
| 非線形回帰 | Misra1a start1 | 10.5 | 6.7 |
| 非線形回帰 | Misra1a start2 | 10.5 | 7.4 |
| 非線形回帰 | Chwirut2 start1 | 8.9 | 4.9 |
| 非線形回帰 | Chwirut2 start2 | 8.6 | 5.9 |
| 非線形回帰 | Chwirut1 start1 | 8.6 | 5.9 |
| 非線形回帰 | Chwirut1 start2 | 10.0 | 5.9 |
| 非線形回帰 | Lanczos3 start1 | 8.6 | 5.1 |
| 非線形回帰 | Lanczos3 start2 | 8.7 | 0.0 |
| 非線形回帰 | Gauss1 start1 | 10.6 | 6.8 |
| 非線形回帰 | Gauss1 start2 | 10.6 | 6.6 |
| 非線形回帰 | Gauss2 start1 | 9.9 | 6.2 |
| 非線形回帰 | Gauss2 start2 | 9.9 | 6.3 |
| 非線形回帰 | DanWood start1 | 11.0 | 7.4 |
| 非線形回帰 | DanWood start2 | 10.7 | 6.6 |
| 非線形回帰 | Misra1b start1 | 9.9 | 6.2 |
| 非線形回帰 | Misra1b start2 | 9.0 | 6.2 |
| 非線形回帰 | Kirby2 start1 | 10.1 | 6.3 |
| 非線形回帰 | Kirby2 start2 | 9.0 | 5.8 |
| 非線形回帰 | Hahn1 start1 | 10.2 | 6.1 |
| 非線形回帰 | Hahn1 start2 | 9.8 | 5.2 |
| 非線形回帰 | Nelson start1 | 8.8 | 0.0 |
| 非線形回帰 | Nelson start2 | 8.9 | 5.3 |
| 非線形回帰 | MGH17 start1 | 0.0 | 0.0 |
| 非線形回帰 | MGH17 start2 | 9.9 | 5.2 |
| 非線形回帰 | Lanczos1 start1 | 2.9 | 0.0 |
| 非線形回帰 | Lanczos1 start2 | 2.8 | 0.0 |
| 非線形回帰 | Lanczos2 start1 | 9.0 | 0.0 |
| 非線形回帰 | Lanczos2 start2 | 8.5 | 0.0 |
| 非線形回帰 | Gauss3 start1 | 10.3 | 5.9 |
| 非線形回帰 | Gauss3 start2 | 10.5 | 5.9 |
| 非線形回帰 | Misra1c start1 | 10.5 | 6.7 |
| 非線形回帰 | Misra1c start2 | 10.6 | 6.7 |
| 非線形回帰 | Misra1d start1 | 10.8 | 6.6 |
| 非線形回帰 | Misra1d start2 | 10.9 | 7.6 |
| 非線形回帰 | Roszman1 start1 | 10.2 | 5.5 |
| 非線形回帰 | Roszman1 start2 | 8.7 | 5.4 |
| 非線形回帰 | ENSO start1 | 8.7 | 4.1 |
| 非線形回帰 | ENSO start2 | 8.6 | 4.0 |
| 非線形回帰 | MGH09 start1 | 0.0 | 0.0 |
| 非線形回帰 | MGH09 start2 | 8.7 | 4.9 |
| 非線形回帰 | Thurber start1 | 8.4 | 4.8 |
| 非線形回帰 | Thurber start2 | 8.3 | 4.9 |
| 非線形回帰 | BoxBOD start1 | 0.0 | 0.0 |
| 非線形回帰 | BoxBOD start2 | 9.1 | 5.7 |
| 非線形回帰 | Rat42 start1 | 9.2 | 0.0 |
| 非線形回帰 | Rat42 start2 | 9.2 | 6.8 |
| 非線形回帰 | MGH10 start1 | 0.0 | 0.0 |
| 非線形回帰 | MGH10 start2 | 8.6 | 5.5 |
| 非線形回帰 | Eckerle4 start1 | 0.0 | 0.0 |
| 非線形回帰 | Eckerle4 start2 | 10.4 | 7.0 |
| 非線形回帰 | Rat43 start1 | 0.0 | 0.0 |
| 非線形回帰 | Rat43 start2 | 9.0 | 5.7 |
| 非線形回帰 | Bennett5 start1 | 6.8 | 4.3 |
| 非線形回帰 | Bennett5 start2 | 6.4 | 5.1 |
<!-- /reliability:nist -->

## R との違い

知られている R との違いはすべて [違いのデータベース](differences-from-r.md) に、理由と、R の誤りの場合は R の保守者への
報告とともに載せています。

<!-- reliability:differences -->
| 分類 | 件数 |
|---|---:|
| 設計上の選択 | 659 |
| R が失敗する入力 | 411 |
| R が不正確 | 239 |
| R の誤り | 144 |
| R に合わせた | 67 |
| 注記 | 37 |
| 未対応 | 35 |
| **全体** | 1592 |
<!-- /reliability:differences -->

## 公開した版で見つかった誤り

1.44.1 から、公開した版で見つかった誤りを、このプロジェクト自身が見つけたものも含めてすべてここに載せます: 何が
誤っていたか、重さ (高: 誤った数を警告なしに返した、中: 誤ったエラーや警告の欠け、低: そのほか)、直した版、見つけ方。
「入った版」は分かっていればその誤りを含む最初の版です。

<!-- reliability:bugs -->
| 番号 | 内容 | 重さ | 入った版 | 直した版 | 見つけ方 |
|---|---|---|---|---|---|
| CO1 | cumulRmaMh は、order に欠測のキーがあると、エラーなしに誤った累積の結果を返した: null は 0 と読まれ、NaN では研究の並びが壊れた。今は metafor の cumul() と同じくその研究を除き、dataUsage に記録する | 中 | 1.48.0 | 1.49.0 | 機械の点検 |
| DU3 | qccGroups は、サンプルの id が NaN の観測値を 1 つの群 ("NaN") に数え、null の id は除いていた。欠測の id の 2 つの書き方で群が違った (契約の監査の null-vs-nan、10 件)。R の qcc.groups は NA の id を除き、R の NaN だけを群にする。今は NaN の id も null と同じく欠測 (D1494) | 低 | 1.44.1 | 1.46.0 | 契約の試験 |
| DU2 | 右側打ち切りのデータ (start なし) の coxph に id を与えると、2 回以上のイベントを持つ id があってもモデルに基づく分散を返し、robust: true のクラスターも id でなく行だった。survival の coxph は start の有無によらず分散をロバストにし、id ごとにクラスター化する (rStats.js は start があるときだけそうしていた)。式の形の新しい id の R の probe で見つけた (experiments/levels146/09-fixes/02〜03)。今は start の有無によらず同じ規則 | 中 | ? | 1.46.0 | 試験 |
| DU1 | metamean は平均が欠測 (NaN) の研究を何も知らせずに除いていた (TE が NaN になり、統合と k から落ちる)。1.43.0 でほかの meta の関数は研究の値の欠測をエラーにしていた (D1425、rma と同じ、D1335)。sd・n の欠測はすでにエラーだった。今は平均の欠測と無限大を、metacont と同じくエラー "metamean: means must be finite" にする | 低 | 1.43.0 | 1.46.0 | 独立レビュー |
| EM1 | 式の levels で数の列を因子にした lm・glm の fit に emmeans (参照グリッド) を使うと、列を共変量として平均にまとめ、"factor dose has new level 5.33333333333333" で止まった。R の emmeans は同じ fit (列をその levels の因子にしたもの) で水準を並びの順に返す。今はグリッドが fit の因子を読み、levels の順を保つ | 中 | 1.23.0 | 1.46.0 | 試験 |
| PF1 | format と print が、分散分析と模型の比較の表の欠けたセルを NaN や NA と表示した (複数の当てはめの lmerAnova・glmerAnova、nlsAnova、polrAnova、drop1、add1、step、glmNbAnova、multinomAnova、clmAnova、anovaLoess、coxmeAnova、loglmAnova)が、R の print.anova は空欄にする (lm と glm の anova では rStats.js もすでにそうしていた)。今は空欄 | 低 | 1.39.0 | 1.45.1 | 機械の点検 |
| OR6 | データフレームの loglm が数の列の水準を文字として並べた (1、10、2) が、R の因子は数として並べる (1、2、10): 当てはめ値・表・パラメータが R と違う順序だった (逸脱度と検定は同じ) | 低 | 1.17.0 | 1.45.1 | 独立レビュー |
| OR5 | lda が数のグループ分けのクラスを文字として並べた (1、10、2、行列と式の両方の形) が、R の lda は数として並べる (1、2、10): lev・prior・クラスの平均・事後確率の列が R と違う順序だった (当てはめそのものは同じ) | 低 | 1.9.0 | 1.45.1 | 独立レビュー |
| OR4 | contrast が trt.vs.ctrl1 と trt.vs.ctrlk で ref を無視した (黙って最初か最後の水準を対照にした) が、emmeans は与えた ref を使う。今は使う (exclude・include とともにでも) | 中 | 1.23.0 | 1.45.1 | 機械の点検 |
| OR3 | 多項の family の glmnet と cvGlmnet が、数の y のクラスを文字として並べた (1、10、2) が、glmnet は数として並べる (1、2、10): クラスと、切片・自由度の行が R と違う順序だった | 低 | 1.8.0 | 1.45.1 | 機械の点検 |
| OR2 | naiveBayes が数のクラスを文字として並べた (1、10、2) が、e1071 は数として並べる (1、2、10): 水準・事前の度数・表・raw の予測の列が R と違う順序だった (各クラスの値は正しい) | 低 | 1.38.0 | 1.45.1 | 機械の点検 |
| OR1 | 観測されたクラスを除いた groupLevels での lda が、その行を残した: クラスの平均からは除き n には数えたので、クラス内の共分散と判別関数が誤った (黙って)。今はその行を欠測とし、R の式で factor(g, levels =) とした lda と同じく落とす (naAction "fail" ではエラー。D1484) | 中 | 1.9.0 | 1.45.1 | 機械の点検 |
| EV7 | survreg の配列の形がイベントを Number() で読んだ: 文字 "dead" は黙って欠測になり、2 が 1 つでもあれば 1/2 の符号化を選んだ (R は最大の値が 2 のとき)。今は右と左の打ち切りで Surv() の符号化を読み、ほかの値はエラー (区間の符号 0〜3 は変えない) | 低 | 1.4.0 | 1.45.1 | 機械の点検 |
| EV6 | 式の Surv() (survfit・coxph・survreg・coxme) が、すべての値が 1 か 2 のときだけ 1/2 の符号化を選んだが、R の Surv() は最大の値が 2 のときに選ぶ: 0・1・2 の status で rStats.js は 0/1 のまま 2 を欠測にし、R は 1/2 と読んで 0 を欠測にする (同じ警告で違う推定値)。1.45.1 の R との照合で見つけた (experiments/levels/02-surv-rule.txt) | 中 | 1.22.0 | 1.45.1 | 機械の点検 |
| EV5 | rmst2 の既定の tau が、1 が打ち切りである 1/2 で符号化した群でも、生の 1 をイベントとして数えた (survRM2 と同じ): 両群が打ち切りで終わるとき、既定の tau が大きい方の最大の時間になり、もう一方の群の追跡を超えた。今は群の符号化で読む (D1482)。群の 1/2 の符号化も Surv() と同じ選び方 (2 が 1 つでもあるときではなく、最大の値が 2 のとき) にした | 中 | 1.4.0 | 1.45.1 | 機械の点検 |
| EV4 | trimWeights が 1 と true 以外の treat の値 (2 や欠測も) を対照群とし、群の中で等しい重みへの警告が変わった。今は treat は 0/1 か論理値で、ほかの値は weightit の tr と同じくエラー | 低 | 1.35.1 | 1.45.1 | 機械の点検 |
| EV3 | btm が文字の outcome の列を Number() で読んだ: "1" と "0" は数とし、ほかの文字は黙ってその対戦を欠測にした。今は outcome は数か論理値でなければならない (見つかった値を示す TypeError。R の BTm も止まる) | 中 | 1.18.0 | 1.45.1 | 機械の点検 |
| EV2 | survSplit が文字の status を黙って欠測にし ("1" は 1、"dead" は NaN)、どの符号化にも当たらない数を写した (3。0・1・2 では 0/1 のまま 2 を写した): 今は文字の status は Surv() と同じ TypeError、status は R の Surv() と同じく読む (最大の値が 2 なら 1/2 の符号化、ほかの値は R の警告とともに NaN) | 中 | 1.26.0 | 1.45.1 | 機械の点検 |
| EV1 | start を与えた coxph の配列の形 (counting process のデータ) が、1/2 で符号化した status を 0/1 として読んだ: 2 (イベント) を警告とともに落とし、1 (打ち切り) をイベントとして数えた (警告のほかは黙って誤った係数)。今は右打ち切りの形と R と同じく、Surv() の符号化 0/1・1/2・論理値を読む | 高 | 1.4.0 | 1.45.1 | 機械の点検 |
| LB18 | ppr が小数の optlevel を丸めた (0.5 を 1、2.5 を 3) が R は切り捨てる (0.5 は 0) ので、0.5 と 1.5 で R と違うバックフィットの段階になった。今は切り捨て | 低 | 1.33.0 | 1.45.0 | 機械の点検 |
| LB17 | monthdays・bizdays・easter が小数の startYear・startPeriod・n を受けた: 2000.5 年の 2 月をうるう年とし、1.5 期を独自の月とした (黙って誤った日数)。今は整数でなければならない | 中 | 1.20.0 | 1.45.0 | 機械の点検 |
| LB16 | ocsbTest が負の maxlag を受け (-1 で独自の統計量 -0.301、maxlag 0 は -2.099)、小数では "0 (non-NA) cases" で失敗した。今は forecast と同じくエラー "'maxlag' must be a non-negative integer" | 中 | 1.20.0 | 1.45.0 | 機械の点検 |
| LB15 | powerRocTest が 1 曲線と binormal のパラメータでは未知の focus を黙って受けた (2 曲線では拒んだ)。今はどの形でもエラー (pROC はそこでは無視; D1477) | 低 | 1.28.0 | 1.45.0 | 機械の点検 |
| LB14 | funnelPlotData が未知の reference を黙って受けた (共通効果、または rma の推定値)。今は選択肢を示すエラー | 低 | 1.21.0 | 1.45.0 | 機械の点検 |
| LB13 | lmDiagnosticsData が負の idN や点の数を超える idN を受けた。今は plot.lm の id.n と同じく切り捨てて 0 から n まで ("'id.n' must be in {1,..,n}") | 低 | 1.21.0 | 1.45.0 | 機械の点検 |
| LB12 | 式をとるモデル (lm・glm・multinom・polr など) がオブジェクトでない contrasts を受け、文字列の文字を変数名として読んだ。今は TypeError (R の lm と multinom は警告して無視、polr は失敗; D1477) | 低 | 0.12.0 | 1.45.0 | 機械の点検 |
| LB11 | zmax なしで alpha が (1, 2) の mleProfile が推定値だけを返した。今は R の profile と同じくエラー ("missing value where TRUE/FALSE needed")。alpha 1 は R と同じく推定値だけ | 低 | 1.35.1 | 1.45.0 | 機械の点検 |
| LB10 | loglin と loglm が負の start を受けて当てはめ、逸脱度が負になった (-12.07)。今はエラー "'start' must be non-negative" (R: "incorrect specification of 'table' or 'start'"。0 の start は R と同じく受ける) | 中 | 1.17.0 | 1.45.0 | 機械の点検 |
| LB9 | R を与えない rmaMv が未知の Rscale を黙って受けた。今は metafor と同じく常に検査する ("'arg' should be one of ...") | 低 | 1.35.0 | 1.45.0 | 機械の点検 |
| LB8 | confintRma・predictRma・regtest・predictRmaMv・confintRmaMv・rmaGlmm が 0 未満の level (両端が入れ替わった区間) や 100 超 (NaN) を受けた。今は metafor と同じくエラー "level must be between 0 and 100" | 中 | 1.35.1 | 1.45.0 | 機械の点検 |
| LB7 | epiR の標本サイズ・検出力 (epiSsequb・epiSssupb など) が D1314 に反して alpha 0 や 1 を受けた (alpha 1 で epiSssupb の検出力が epiR と同じく 2)。今は alpha は 0 と 1 の間 (両端を除く) | 中 | 1.5.0 | 1.45.0 | 機械の点検 |
| LB6 | epiSsninfb・epiSsninfc・epiSssupb・epiSssupc が未知の type を黙って受けた (epiR のこれらに type はない: "unused argument")。今は sidedTest と同じくどの設計でも type を検査する | 低 | 1.5.0 | 1.45.0 | 機械の点検 |
| LB5 | method が trt.vs.ctrl・dunnett で ref が小数 (1.5) の contrast が、存在しない水準との対比 ("a - undefined"、誤った推定値) を返した。今は emmeans の "'ref' levels are out of range" と同じくエラー "invalid 'ref'" | 中 | 1.23.0 | 1.45.0 | 機械の点検 |
| LB4 | 小数の lag や differences (1.5、2.5) の diffinv がエンジンの "Invalid array length" で失敗した。今は R と同じく切り捨て、R と同じ値 | 低 | 1.20.0 | 1.45.0 | 機械の点検 |
| LB3 | 小数の nknots (4.5) の smoothSpline がエンジンの "Invalid array length" で失敗した。今は "'nknots' must be an integer" のエラー (R は "should never happen!" と警告して無意味な当てはめを返す; D1476) | 低 | 1.30.0 | 1.45.0 | 機械の点検 |
| LB2 | nbins (または最大の bin) が 2^31 近くの tabulate がプロセスごと落ちた (heap out of memory)。2^27 を超える bin の表は確保の前に RangeError になった (R: "cannot allocate vector of size 8.0 Gb"; D1475) | 高 | 0.6.1 | 1.45.0 | 機械の点検 |
| LB1 | n が 2^31 近く (文書の範囲内) の pretty がプロセスごと落ちた (V8 の "invalid table size")。2^27 個を超える結果は確保の前に RangeError になった (R はメモリで止まる: "cannot allocate vector of size 13.9 Gb"; D1475) | 高 | 0.6.1 | 1.45.0 | 機械の点検 |
| SI1 | sampleInt の重みなし・非復元の経路が、n < 2^31 の検査より前に出力の配列を確保していて、抽出数 2^32 以上ではエンジンの "Invalid array length" が先に出て rStats.js のエラーの文にならなかった。今は文書どおりのエラー (乱数は引かず、ほかの変化はない) | 低 | 0.8.0 | 1.45.0 | 利用者 |
| OB1 | varRoc の Obuchowski の分散と powerRocTest の Obuchowski の分散が、Obuchowski と McClish の式 4 が (保守的な標本サイズのため) 意図して外す A-B の共分散の項を入れていて、論文と pROC と違った (全体の AUC で検出力が高すぎ、標本サイズが小さすぎた)。今は式 4 で R と同じ | 中 | 1.28.0 | 1.44.7 | 利用者 |
| PA3 | kmeans の centers が NaN (R の NA) のとき内部の関数の選択肢 (sampleInt の size) の文で止まった。今は centers を名指すエラー | 低 | ? | 1.44.6 | 機械の点検 |
| PA2 | powerFree1wayTest の n が NaN (R の NA) か正の整数でないとき配列の長さの誤りで失敗した。今はエラー (R は NA で止まり、10.5 は受ける。D1474) | 低 | ? | 1.44.6 | 機械の点検 |
| PA1 | kpssStatistic の lag が NaN (R の NA)・負・1 未満の端数のとき lag 0 の統計量を返し、ma の order が NaN・1 未満・整数でないとき配列の長さの誤りで失敗した (forecast の ma は止まる)。今はエラー | 中 | ? | 1.44.6 | 機械の点検 |
| NA1 | 関数と選択肢の 65 組で NaN (欠測の数、R の NA) の選択肢が既定値になり (naiveBayesPredict の eps・threshold、メタ分析の level、boxTest の fitdf、ppoints の a、ksmooth の bandwidth、qmvt の maxpts、管理図の中心や標準偏差 ほか。契約の監査の性質 option-nan で発見)、3 組で中で失敗した (kmeans の nstart、specPgram の pad、ar の orderMax)。今は 1.44.3 からの null と同じく checkOptions でエラー (分布の母数、NaN に意味のあるもの、関数が自分で確かめるものを除く) | 中 | ? | 1.44.5 | 契約の試験 |
| GD2 | cpgram が R と同じく点の数が偶数のとき最後の点を落とし、n ≡ 3 (mod 4) で Fourier 周波数を落とし n ≡ 0 (mod 4) で Nyquist を残した。今は n が偶数のとき Nyquist だけを除く (ユーザーの決定、D1472) | 中 | 1.32.0 | 1.44.4 | 独立レビュー |
| GD1 | 重みつきの supsmu が重みなしと同じ x の尺度の正規化をせず、x が 1e300 付近で単位の重みが答えを変えた (1 2 3 4 対 2.5) | 低 | 1.30.0 | 1.44.4 | 独立レビュー |
| PN1 | 位置の引数の null が既定値になった (optionalArgs の cohenES("r", null)・glmResiduals(fit, null)、seq(null, 5) が 1:5) か、おかしな答えになった (null の horizon の predictAr・predictArima は予測 0 個、solve(a, null) は TypeError)。今はエラー | 中 | ? | 1.44.4 | 契約の試験 |
| HL5 | 3 つの値の tukeySmooth の種類 "3" が端を残し、Tukey の端の規則を当てなかった (R の答えはデータの平行移動に従わない。ユーザーの決定で Tukey の規則、D1219) | 低 | 1.30.0 | 1.44.4 | 独立レビュー |
| HL4 | naiveBayesPredict で newdata に当てはめの予測変数がないとき、R の警告なしに残りで予測した | 低 | 1.38.0 | 1.44.4 | 独立レビュー |
| HL3 | 途中で目的関数が NaN になる nlminb が警告を出さず、線探索が失敗したのに X-convergence (convergence 0) と報告した。今は R と同じ警告 "NA/NaN function evaluation" と false convergence (8) | 中 | 1.31.0 | 1.44.4 | 独立レビュー |
| HL2 | nd が階数より小さい caSummary が qlt と cor を保持した軸だけで割り、能動の点がすべて 1000 になった (R の全次元の要約では 832 など。nd を指定すると R は止まる) | 中 | 1.11.0 | 1.44.4 | 独立レビュー |
| HL1 | constrOptim の value が par での f でなく、barrierValue を最後の内側の最小化の slack でなく終わりの slack で測っていた (R は value = f(par))。外側 1 回で 0.85010 のところ 0.85102 | 中 | 1.31.0 | 1.44.4 | 独立レビュー |
| GL12 | 関数と選択肢の約 580 組で null の選択肢が既定値になった (契約の監査の性質 option-null で発見)。今は checkOptions でエラー (型が null を許すもの、関数が自分で扱うもの、分布の母数 (NaN) を除く) | 中 | 0.5.0 | 1.44.3 | 独立レビュー |
| GL11 | (x, y) の形の `naiveBayes` が `naAction` を無視した (式の形だけ効いた)。nd を超える dim の `caCoord` が残した次元の外を読んだ (R は subscript out of bounds)。prob も渡した `distSummary("nbinom")` が黙って mu を使った (GLM-5.3 Flash が発見、Claude が点検) | 中 | 1.20.0 | 1.44.3 | 独立レビュー |
| GL10 | 二項の極限の `dhyper` が台の外の x (x > m) に小さな正の密度 (1e-89) を返した。正しくは 0 (GLM-5.3 Flash が発見、Claude が点検) | 高 | 0.5.0 | 1.44.3 | 独立レビュー |
| GL9 | 長さ 0 のベクトルと行列の要素ごとの演算が NaN の行列を返し (R は長さ 0)、`outer` が "constructor" などの名前を関数として受けた (GLM-5.3 Flash が発見、Claude が点検) | 低 | 0.5.0 | 1.44.3 | 独立レビュー |
| GL8 | null・NaN の `replace` の `sample` が非復元で抽出し、null の tol の `mvrnorm` が既定値を使った。今は R の NA と同じくエラー (GLM-5.3 Flash が発見、Claude が点検) | 中 | 0.5.0 | 1.44.3 | 独立レビュー |
| GL7 | Wilcoxon・一様・Weibull の分布の関数で null の `log`・`lowerTail`・`logP` を false として扱った (普通の密度や下側)。今は R の NA と同じくエラー (GLM-5.3 Flash が発見、Claude が点検) | 高 | 0.5.0 | 1.44.3 | 独立レビュー |
| GL6 | null の選択肢が既定値になった: `uniroot` の fLower/fUpper、`approx` の yleft/yright (今はデータの外で NA)、`grad`・`jacobian`・`hessian`・`ode` の method、`optim` の control (fnscale・maxit・abstol)。`spline`・`splinefun` が省略した method を R の match.arg のように受けなかった (GLM-5.3 Flash が発見、Claude が点検) | 中 | 0.5.0 | 1.44.3 | 独立レビュー |
| GL5 | `qqPlotData` の軸のラベルが "Theoretical quantiles"・"Sample quantiles" だった。R の qqnorm は "Theoretical Quantiles"・"Sample Quantiles" (GLM-5.3 Flash が発見、Claude が点検) | 低 | 1.21.0 | 1.44.3 | 独立レビュー |
| GL4 | 未知の選択肢で黙って当てはめた: `arima` の method ("css")、`croston` の type、`dmTest` の alternative、`ndiffs` の test、`ets` の ic。`arima` が系列と長さの違う xreg の列を受けた (GLM-5.3 Flash が発見、Claude が点検) | 中 | 1.5.0 | 1.44.3 | 独立レビュー |
| GL3 | 式の `loess` が欠損の重みの行を残し (s が NaN)、未知の `surface`・`statistics` を受け、どの点も入らない小さな span を当てはめた (R は "span is too small") (GLM-5.3 Flash が発見、Claude が点検) | 高 | 0.10.0 | 1.44.3 | 独立レビュー |
| GL2 | `dist` が "" を 0 にし (R は NA)、数の文字列にも "NAs introduced by coercion" を出した。1 観測の群のある CV の `lda` がエラーになった (R はその観測を NA の群に) (GLM-5.3 Flash が発見、Claude が点検) | 中 | 0.10.0 | 1.44.3 | 独立レビュー |
| GL1 | 未知・null の選択肢が既定値になった: `hist` の breaks の規則、`rank` の tiesMethod (省略形は R の match.arg と同じく受ける) と naLast (null は na.last = NA で欠損を除く)、`table` の useNA、`tabulate` の nbins、`mad` の center・constant。長さ 1 の breaks の `cut` は区間の数として扱う (GLM-5.3 Flash が発見、Claude が点検) | 中 | 0.5.0 | 1.44.3 | 独立レビュー |
| TS24 | 一致・ICC・Bland-Altman・方法比較・同等性・ポリコリックの関数で null を渡した選択肢 (`exact`・`r0`・`confLevel`・`errorRatio`・`nsamples`・`alpha`・`mu`・`ML`・`stdErr` など) が既定値になった。今は R の NA と同じくエラー | 中 | 0.10.0 | 1.44.3 | 独立レビュー |
| TS23 | 差が定数の `tTOST` (対応のある・1 標本): rmCorrection で根の探索の素のエラー、SMD の SE と区間が警告なしで NaN。今は TOSTER の "the standard deviation is zero" と理由を言うエラー (D1470)。省略した hypothesis ("ME") の `logTOST` が MET の注記を落とした | 中 | 1.3.0 | 1.44.3 | 独立レビュー |
| TS22 | x が定数・無限の `polyserial` が黙って rho NaN を返した (stdErr では関係のないエラー)。今は polycor と同じくエラー (D1318 を更新)。`polychor(table, undefined, options)` が選択肢を無視した | 中 | 0.10.0 | 1.44.3 | 独立レビュー |
| TS21 | `cronbachAlpha` が定数の項目を「削除した」と警告しながら残していた: psych の 0.919 のところ raw alpha 0.689、stdAlpha・G6・averageR は NaN。今は定数の項目を先に除いてから全ての量を計算する (2 項目の alphaDrop で残る 1 項目の alpha は NaN のまま、D1469) | 高 | 0.10.0 | 1.44.3 | 独立レビュー |
| TS20 | 解く量にならないサンプルサイズ・検出力の選択肢 (`strict`・`tol`・`alpha`・`r`・`sidedTest`・`nfractional`・powerPaired2x2 の `sigLevel`・gsdesign の `r`・`sd`・`probability` など) の null が既定値になり、`wpRmanova` の alpha の null は power NaN を返した。今はエラー。`sidedTest` の 1・2 以外はエラーにし、`nfractional` の TSDoc が挙動と逆だったのを直した | 中 | 0.10.0 | 1.44.3 | 独立レビュー |
| TS19 | sigLevel を解く `powerTTest` が 1 を超える値を警告なしで返した。今は power.prop.test の警告 (D1467)。片側の水準以下の power の `gsdesign` が極端に小さいサンプルサイズを返した。今はエラー (D1468) | 中 | 0.10.0 | 1.44.3 | 独立レビュー |
| TS18 | `n` を与えて power を求める `epiSsninfb`・`epiSsninfc` が、真の差が帰無の側にあるとき "Target power is not reachable" で止まった。epiR は power を返す | 中 | 1.5.0 | 1.44.3 | 独立レビュー |
| TS17 | power が alpha 以下のとき、`wpRmanova` が n を解いて n = 2.008 を返した (その n での検出力は 0.05。ng の直上で検出力が 0 に跳ぶ所を根と取った)。今は WebPower と同じくエラー | 高 | 1.44.0 | 1.44.3 | 独立レビュー |
| TS16 | 効果 0 で power が水準に等しいとき、`pwrAnovaTest` (n・k を解く) と `pwrF2Test` (u・v を解く) が探索区間の端 (n = 1e9、k = 93.4、u = v = 1) を返した。今は他の pwr の関数と同じくエラー (D1466) | 高 | 0.10.0 | 1.44.3 | 独立レビュー |
| TS15 | ROC の関数で null を渡した選択肢 (`correct`・`confLevel`・`bootN`・`bootStratified`・`bestWeights`・`smoothRoc` の `n`・timeROC の `iid`・`cause`・`level` など) が黙って既定値になり、文字列の選択肢 (`method`・`alternative`・`focus`) の null は共通の補助関数で素の TypeError になった。今はどれも選択肢の名前を言うエラー | 中 | 1.19.0 | 1.44.3 | 独立レビュー |
| TS14 | `timeROCCompare`・`timeROCAucDiff` が、マーカーの欠損で落とした行の時刻と状態が同じなら 2 つの当てはめを同じ対象と見なし、違う対象の iid の項を引き算した。今は残した行が違えばエラー (D1465) | 高 | 1.19.0 | 1.44.3 | 独立レビュー |
| TS13 | クラスごとのスコアの列を渡した `multiclassRoc` で、null のスコアが 0 になり、どれか 1 列に欠損のある行を全部の対から落とした (pROC はその列を使う曲線からだけ落とす) | 高 | 1.35.0 | 1.44.3 | 独立レビュー |
| TS12 | 1 つの応答の 2 本の曲線について、残した行のラベルの並びが同じなら、欠損の行が違っても (同じ群の続きの中で各予測変数に 1 つずつ欠損)、`rocTest` (対応のある DeLong・bootstrap)・`covRoc`・`powerRocTest` が曲線をそのまま使い、違う対象どうしを対にした。今は R の roc.test と同じく共通の行で作り直す (powerRocTest は D1464) | 高 | 1.28.0 | 1.44.3 | 独立レビュー |
| TS11 | 事後検定・`pAdjust`・`free1way`・`grubbsTest`・効果量で null を渡した選択肢 (`n`・`mu`・`B`・`nperm`・`type`、`poolSd`・`paired` などの論理値、`pAdjustMethod`) が黙って既定値になった。今は R の NA と同じくエラー | 中 | 0.5.0 | 1.44.3 | 独立レビュー |
| TS10 | `free1way` が欠損のある行を一貫して落とさなかった: NaN の群のラベルや欠損のブロックが独自の水準になり、欠損の `event` は打ち切りとして扱われ、欠損の重みはエラーになり、`nbins` は後で落とす行も含めて分位点を求めた。今はそのような行を区切りの前に一度で落とす (R と同じ) | 高 | 1.33.0 | 1.44.3 | 独立レビュー |
| TS9 | `fisherTest` にベクトル (表でない) を渡すと "all entries of the table are zero" になった。今は R と同じ "if 'x' is not a matrix, 'y' must be given" | 低 | 0.5.0 | 1.44.3 | 独立レビュー |
| TS8 | `levels` に重複のある `jonckheereTest` が群の順を黙って並べ替えた (JT 12 のところ 4)。今は R と同じ "factor level [k] is duplicated" | 中 | 0.10.0 | 1.44.3 | 独立レビュー |
| TS7 | 数の選択肢に null (`binomTest` の `p`・`confLevel`、`poissonTest` の `r`・`T`、`fisherTest` の `or`、割合・表・区間の関数の `confLevel`) を渡すと黙って既定値になった。今は NaN と同じくエラー (D1463) | 中 | 0.5.0 | 1.44.3 | 独立レビュー |
| TS6 | 2 × 2 より大きい表の `fisherTest` の正確検定に上限がなく、n = 250 の 5 × 5 表で約 90 秒後にメモリを使い切ってプロセスが落ちた (捕まえられない)。今は 1e8 手順 (約 1.5 GB) で simulatePValue を勧めるエラー (D1462) | 中 | 0.5.0 | 1.44.3 | 独立レビュー |
| TS5 | `chisqTest` (と `propTest`・`propTrendTest`) で度数が文字列 (ファイルから読んだセル) のとき、文字列として連結して誤った統計量を返した (1.456 のところ X-squared 328)。今は R と同じ "invalid 'type' (character) of argument"。`fisherTest`・`binomTest` は誤解を招くエラーだった | 高 | 0.5.0 | 1.44.3 | 独立レビュー |
| TS4 | 数の選択肢に null (t・Wilcoxon・F・z・相関・Ansari・Brunner-Munzel の検定と `TukeyHSD` の `mu`・`ratio`・`confLevel`・`tolRoot`) を渡すと黙って既定値になった。null は欠損 (R の NA) なので、今は NaN と同じくエラー | 中 | 0.5.0 | 1.44.3 | 独立レビュー |
| TS3 | `friedmanTest`・`quadeTest`・`pageTest` が変換した応答 (`"log(y) ~ w | b"`) で "object 'log(y)' not found" で止まった。`tTest`・`wilcoxTest` が `Pair()` の中の式を受けなかった | 中 | 0.11.0 | 1.44.3 | 独立レビュー |
| TS2 | `Error()` の項のある `aov` が `naAction: "fail"` を無視し、欠損の行を除いて当てはめた。R は "missing values in object" で止まる | 中 | 1.43.0 | 1.44.3 | 独立レビュー |
| TS1 | `aov(x, g)` (1 つの標本と群のラベル) が残差・当てはめ値・y を群の順に並べ替えて返し、`rows` は入力の順のままだったため、`residuals[i]` が `x[i]` の残差でなかった。欠損の値は `rows`・`inputRowCount`・`naAction` に跡を残さず落ちた | 高 | 0.6.1 | 1.44.3 | 独立レビュー |
| MT9 | `baujat` が重みのある研究だけの x と y を、どの研究かを示さずに返し、重みのない研究の後では位置で研究と対応しなくなった (今は `studlab` も返す) | 低 | 1.20.0 | 1.44.3 | 独立レビュー |
| MT8 | `rmaMv`・`rmaGlmm`: 範囲外の `btt` で metafor の文でなく素の TypeError になった | 低 | 1.27.0 | 1.44.3 | 独立レビュー |
| MT7 | 長さを確かめていなかった: `metabias` の `counts` (Harbord・Peters、短いと少ない研究で検定し、長いと切り捨て)、`metareg` の `mods` の行数 (余りは無視、足りないと TypeError)、`rmaMv` の `slab` (null のラベル) | 中 | 1.20.0 | 1.44.3 | 独立レビュー |
| MT6 | `netmeta` が未知の `referenceGroup` をそのまま保存し、`netsplit` の比較のラベルが黙って変わった。今は netmeta と同じ規則で処置に照合し (完全一致・大文字小文字を無視・一意な先頭)、無ければエラー | 中 | 1.20.0 | 1.44.3 | 独立レビュー |
| MT5 | 調整変数のある `rma` の当てはめに対する `regtest` が調整変数を落として検定し、未知の `predictor` (metafor の "ni" など) を黙って "vi" として扱った。今は調整変数を残し、"ni"・"sqrtni"・"sqrtninv" に対応、それ以外はエラー | 高 | 1.5.0 | 1.44.3 | 独立レビュー |
| MT4 | `metaSubgroup(..., {tauCommon: true})` が全体の当てはめの推定法によらず REML で共通の tau² を推定し、部分群の変量効果と Q.b が誤った | 高 | 1.20.0 | 1.44.3 | 独立レビュー |
| MT3 | `trimfill`・`metainf`・`metacum` が当てはめの `levelMa` を無視して 95 % の区間を出し、`trimfill` は Hartung-Knapp の区間も引き継がなかった。meta は両方を使う | 高 | 1.20.0 | 1.44.3 | 独立レビュー |
| MT2 | 欠損・無限の調整変数 (NaN・null・±Inf、式の data 経由も) で、`rma`・`rmaMv`・`rmaGlmm`・`metareg` がその調整変数を「冗長」として列ごと落とし、研究はすべて残した (式では「variable lengths differ」という誤ったエラー)。今は `rmaMv`・`metareg` は R と同じくその研究を除き、`rma`・`rmaGlmm` はエラー (D1335・D1460) | 高 | 1.5.0 | 1.44.3 | 独立レビュー |
| MT1 | 調整変数が 2 つ以上のモデルで数値ベクトルの `newmods` を渡すと、`predictRma` が要素ごとに切片を二重に足して予測し、誤った予測を要素の数だけ返した。metafor はベクトルを 1 行として扱う | 高 | 1.5.0 | 1.44.3 | 独立レビュー |
| RG12 | `polrAnova`: モデルのラベルに連続した空白が残った (パターンが空白でなく逆スラッシュに当たっていた) | 低 | 1.7.0 | 1.44.3 | 独立レビュー |
| RG11 | `btm`: 欠損の選手が "null" という選手になり、独自の能力を持った。R はその対戦を落とす | 中 | 1.18.0 | 1.44.3 | 独立レビュー |
| RG10 | newdata なし・`naAction: "exclude"`・重み 0 の行のある `clmPredict` が、欠損の行を埋めずに返し、後の行がずれた | 中 | 1.25.0 | 1.44.3 | 独立レビュー |
| RG9 | `dummyCoef` が当てはめの記録した対比を、もう一度渡さない限り無視した。`contr.sum` で値が誤っていた | 高 | 1.33.0 | 1.44.3 | 独立レビュー |
| RG8 | データフレームの `loglm`: 因子の NaN・undefined が水準になり、その空のセルを構造的 0 に数えた (R の df 7 に対して 6)。負の度数を受け付けた (今は `loglin` と同じエラー、D1459) | 高 | 1.17.0 | 1.44.3 | 独立レビュー |
| RG7 | `glmnet` と `cvGlmnet`: 欠損の下限・上限で係数がすべて 0、文字列や多項の y の欠損のラベルが独自のクラス、欠損の fold の番号で cvm がすべて NaN になった (R はどれも止まる)。長さの違う 0 だけの多項の offset を受け付けた。Infinity の罰の係数と減少しない lambda をエラーにしていた (R は変数を除く・並べ替える) | 高 | 1.8.0 | 1.44.3 | 独立レビュー |
| RG6 | `polr`: 式の `offset()` の列の欠損を 0 と読み、その行を残した (R は落とす)。データより長い `offset` の選択肢を黙って切り詰めた | 高 | 1.7.0 | 1.44.3 | 独立レビュー |
| RG5 | `nlsPredict` がモデルの変数のない newdata にエラーでなくすべて NaN を返した | 低 | 1.7.0 | 1.44.3 | 独立レビュー |
| RG4 | `multinom`: すべての行の重みが 0 の応答の水準で、係数が発散しても警告がなかった (nnet も同じ)。`multinomSummary` の擬似 R² の n が重み 0 の行を数えた | 低 | 1.14.0 | 1.44.3 | 独立レビュー |
| RG3 | `multinomPredict` が式の中で作った因子 (`y ~ factor(g)`) の後の newdata で "object 'factor(g)' not found" で失敗した | 中 | 1.14.0 | 1.44.3 | 独立レビュー |
| RG2 | `nls`: 欠損 (NaN・null) の重みがエラーだった。R は欠損値としてその行を落とす | 中 | ? | 1.44.3 | 独立レビュー |
| RG1 | `nls` の自己開始モデルが開始値をパラメータの位置ではなく名前で引いた (尺度の違う `SSlogis(x, a, m, s)`、`SSmicmen(conc, K, Vm)`、`SSasymp(t, a, b, c)`)。SSfol は Dose を時間とし、lCl の開始値が固定だった。R が当てはめる所で失敗した | 中 | 1.31.0 | 1.44.3 | 独立レビュー |
| MX7 | `lmerAnova` と `clmAnova` (Type II・III) の「ある項を含む項」の規則が lmerTest と違い、大きい項が周辺の項のない変数を含むモデル (`y ~ x + f:x`、`y ~ h + h:f`、`y ~ h + h:x:f`) で黙って別の F・Chisq を返した。lmerTest は対比で符号化された変数だけを数える | 高 | 0.14.0 | 1.44.3 | 独立レビュー |
| MX6 | `kenwardRoger(fit).ddf(L)` が幅の違う L に NaN を返した (pbkrtest はエラー)。結果がキャッシュそのもので、変更が以後の呼び出しと emmeans に及んだ | 中 | 1.23.0 | 1.44.3 | 独立レビュー |
| MX5 | `confintLmer`・`confintGlmer` が数でない `level` ("0.9") を黙って読んだ (Wald と profile は NaN、bootstrap は 0.9)。順不同の `parm` の行を並べ替えて返した | 中 | 1.10.0 | 1.44.3 | 独立レビュー |
| MX4 | glmerPredict が `newoffset` の長さを newdata の最初の列 (モデルの使わない列でも) と比べた。newdata の `undefined` を欠測として扱わなかった | 中 | 1.0.0 | 1.44.3 | 独立レビュー |
| MX3 | glmer が重み・offset の欠けた行を、式の関数 (`scale(x)`・`poly`・`ns`) の計算の前に落とした。R より少ない行で計算され (推定値が違う)、glmerPredict の予測も当てはめと合わなかった | 高 | 1.0.0 | 1.44.3 | 独立レビュー |
| MX2 | `simulate` の `reForm` が列名の一部で列を選んだ (`(0 + x2 | g)` が `x` も選ぶ)。空白のある `"~ 0"` と因子の列を拒んだ | 高 | 1.6.0 | 1.44.3 | 独立レビュー |
| MX1 | `simulate` に `useU: true` か `reForm: null` と theta なしの `newparams` を渡すと、変量効果を 2 回足した (当てはめ値ではなく Xβ̂ + 2Zb̂ が中心) | 高 | 1.6.0 | 1.44.3 | 独立レビュー |
| CS7 | 長い空白の並びを削る時間が長さの 2 乗で増えた (80,000 個で 10 秒) | 低 | 1.36.0 | 1.44.3 | 独立レビュー |
| CS6 | EUC-JP で読んだときの警告が Shift_JIS として正しいバイトでも「UTF-8 でも Shift_JIS でもない」と言った。strict の誤りの行番号が見出しと空行を数えた (R の 2 行目を 3 行目)。壊れたバイトが 1 つの短い UTF-8 を丸ごと windows-1252 で読んだ | 中 | 1.36.0 | 1.44.3 | 独立レビュー |
| CS5 | `encoding: "UTF-16"` を常にリトルエンディアンで読んだ (ビッグエンディアンのファイルは警告なしに文字化け)。`encoding` なしでは BOM つきの UTF-16 (Excel の Unicode テキスト) を windows-1252 で、ISO-2022-JP をエスケープを残したまま UTF-8 で読んだ | 高 | 1.36.0 | 1.44.3 | 独立レビュー |
| CS4 | make.names が不正な文字で始まる名前の前に X を付けなかった: `#` が `.` (R は `X.`)、`(円)` が `.円.` (R は `X.円.`)、全角空白で始まる 氏名 が `.氏名` | 高 | 1.36.0 | 1.44.3 | 独立レビュー |
| CS3 | 前に空白のある数 (` 1`、TSV のタブ) が整数の列を実数にした。R は整数のまま (後ろの空白だけが実数にする)。整数の `-0` が -0 だった | 高 | 1.36.0 | 1.44.3 | 独立レビュー |
| CS2 | readCsv が閉じ引用符の後の空白を落とした (`"x" ,1` が `x`)。R 4.6.2 は strip.white でなければ `"x "` | 高 | 1.36.0 | 1.44.3 | 独立レビュー |
| CS1 | readCsv が引用符の中の改行を書かれたまま (`"x\r\ny"`・`"x\ry"`) 読んだ。R は `"x\ny"` | 高 | 1.36.0 | 1.44.3 | 独立レビュー |
| FM15 | `rma` に調整変数をベクトルで渡すと係数の名前が "" になった (metafor は "mods") | 低 | 1.20.0 | 1.44.2 | 独立レビュー |
| FM14 | 9999.7 を `1.000e+4` と表示した。拡張漢字・絵文字・結合文字で表の桁がずれた。セルの改行で表が崩れた (Markdown も)。一次従属の係数を NaN と表示した (R は NA)。`prop 3` と代わりの語 `parameter` を訳さなかった。列 `warnings` だけのデータを 2 回表示した | 低 | 1.39.0 | 1.44.2 | 独立レビュー |
| FM13 | `labels`・`messages`・`terms` のどれかがない自作の locale が TypeError になった。`localeEn()` などがライブラリの辞書そのものを返し、変更が以後の出力すべてに及んだ。`resolveText({ msg: "toString" })` が例外を投げた | 中 | 1.39.0 | 1.44.2 | 独立レビュー |
| FM12 | two.sided・less・greater 以外の対立仮説 (jonckheereTest の increasing) を辞書の鍵 `alternative.increasing.plain` のまま表示した | 中 | 1.39.0 | 1.44.2 | 独立レビュー |
| FM11 | 分割表 (`xtabs`・`propTable`・`addmargins`・`marginTable`) を水準名なしの数の並びで (`addmargins` は数もなしで) 表示した。medpolish の行の効果・列の効果・反復の履歴が同じ長さのとき 1 つの表にした | 中 | 1.39.0 | 1.44.2 | 独立レビュー |
| FM10 | モデルの変数の名前が要約の列 (`df`・`SE`・`p.value` など) と同じとき、`emmSummary` が変数をその列で上書きした (水準の代わりに自由度を表示)。変数の名前を変えるよう求めるエラーにした | 高 | 1.23.0 | 1.44.2 | 独立レビュー |
| FM9 | `split()` の群 (データの水準) を label として表示した: 水準 `df`・`estimate`・`se`・`aic` が自由度・推定値・標準誤差・AIC になった | 高 | 1.39.0 | 1.44.2 | 独立レビュー |
| FM8 | 利用者のデータの列 `names`・`labels`・`levels`・`groups`・`values`・`strata` が行名になった (見出しと行番号が消えた)。内部の欄と同じ名前の列 (`standardErrors`・`usedRows`) は黙って消えた | 高 | 1.39.0 | 1.44.2 | 独立レビュー |
| FM7 | tapply の結果 `{ dim, dimnames, values }` を名前なしで、値が 5 個以上では値もなしで (「dimensions 12」だけ) 表示した | 中 | 1.39.0 | 1.44.2 | Jev (判定 AI) |
| FM6 | p 値でない `P` という名前の行列 (kalmanLike の共分散) を「p-value」と表示し、「< 0.0001」と書くことがあった | 中 | 1.39.0 | 1.44.2 | Jev (判定 AI) |
| FM5 | `emmeans(fit, "pairwise ~ g")` (平均と対比のリスト) を format すると空の文字列になった | 中 | 1.39.0 | 1.44.2 | Jev (判定 AI) |
| FM4 | `{ rows, columns, values }` の形の行列 (rlmSummary・rlmVcov・polr と nls の confint) を行名・列名なし ([1,]、[,1] の番号) で表示した。表だけで表示する結果は警告が落ちた | 中 | 1.39.0 | 1.44.2 | 機械の点検 |
| FM3 | 母数が 2 つの検定が `num df,denom df = 4, 4` と表示した (R は `num df = 4, denom df = 4`。var.test、oneway.test)。語の統計量の名前 (number of successes) を訳さなかった | 中 | 1.39.0 | 1.44.2 | 機械の点検 |
| FM2 | 結果のプロパティ名と R の表の列名 約 470 (glmAnova の Deviance・Resid. Df、前に空白のある polrAnova の `   Df` など) が辞書になく、どの言語でも英語のまま (語に分けて) 表示された | 低 | 1.40.0 | 1.44.2 | 機械の点検 |
| FM1 | format が利用者のデータの列名を訳したり書き換えたりした: `fromRows`・`readCsv` などの結果の列 `df`・`mean`・`p` を自由度・平均・p 値として (日本語では「自由度」)、`Sepal.Length` を「sepal length」と表示した | 中 | 1.39.0 | 1.44.2 | 機械の点検 |
| Q1 | `qccGroups` が欠測のラベルの行の値を「null」という群に入れた。R はその行を落とす (NaN のラベルは 1 つの群) | 中 | ? | 1.44.1 | 独立レビュー |
| M10 | `lmerPredict` と `glmerPredict` が、モデルの使わない列でも `newdata` の最初の列から行数を取った (`lm` は予測できるのに「variable lengths differ」) | 中 | ? | 1.44.1 | 独立レビュー |
| F8 | 選択肢で `null` を与えた分布の母数が既定値になった (`dnorm(1, { mean: null })` が平均 0)。R の `NA` は NA を返す | 中 | ? | 1.44.1 | 契約の試験 |
| F7 | 数の入力の `null` の欠測値を約 330 の関数が 0 と数えた (`mean([1, null, 3])` が 4/3)。文書とデータファイルの読み込みは欠測値を `null` で返す | 高 | ? | 1.44.1 | 契約の試験 |
| F6 | データの長さの配列を引数に展開する呼び出し (`Math.max(...x)`) が約 10 万を超えると「Maximum call stack size exceeded」になった (30 万行の `survfit`・`survreg`、`rbind`・`cbind`・`lda`) | 中 | ? | 1.44.1 | 独立レビュー |
| F5 | `arima` が負の order (-1, 0, 0 など) をエラーなしで当てはめ、空・短い・小数の order でエンジンのエラーになった (R はエラー、1.5 は 1) | 高 | ? | 1.44.1 | 契約の試験 |
| F4 | 空の入力でエンジンのエラー (「Cannot read properties of undefined」) になった: 列のない行列の `cov`・`cor`、`netmeta`、`discomb`、`betareg`、`rq`、`rma.mv`、`rma.glmm`、`manova`、`terasvirtaTest`、形の合わないスプラインの `predictSpline`・`polySpline` | 低 | ? | 1.44.1 | 契約の試験 |
| S13 | `survfit` の頑健な分散が、300 被験者を超える (右打ち切り、id なし) と重みが 1e200 や 1e-200 付近で NaN だった | 高 | ? | 1.44.1 | 試験 |
| S12 | `survSplit` が 1/2 の状態を最後の断片にそのまま、ほかの断片に 0 と書き (0/1/2 が混ざる)、TRUE/FALSE を真偽値のまま書き、状態だけ欠測の行を分けなかった。R は Surv の読み方で書く | 低 | ? | 1.44.1 | 独立レビュー |
| E13 | 交互作用に関わる `nuisance` の因子 (や前の `emmeans` で平均した因子) について、注記「Results may be misleading due to involvement in interactions」が出なかった | 低 | ? | 1.44.1 | 独立レビュー |
| S11 | `survreg` が数の層を文字の順 (1, 10, 11, 2) に並べた | 低 | ? | 1.44.1 | 独立レビュー |
| S10 | `survfitCoxph` の `times` の NaN がエラーでなく行を返した | 低 | ? | 1.44.1 | 独立レビュー |
| S9 | `survfit` の制限付き平均の分散・計数過程のリスク集合・頑健な分散が 3 乗・2 乗の時間だった | 中 | ? | 1.44.1 | 独立レビュー |
| S8 | Inf で打ち切られた観測があると `survfit` の既定の制限付き平均でエラーになった | 中 | ? | 1.44.1 | 独立レビュー |
| S7 | 式の `survfit` が重みや id の欠損で除いた行を記録しなかった | 中 | ? | 1.44.1 | 独立レビュー |
| S6 | `survfitCoxph` が fit の除いた行も含めて同時刻をまとめた | 高 | ? | 1.44.1 | 独立レビュー |
| S5 | `seFit` なしの `survregPredict` が exclude の行を NaN で埋めなかった | 高 | ? | 1.44.1 | 独立レビュー |
| S4 | `survreg` が除いた行も含めて層を作った (データのない層に尺度がついた) | 高 | ? | 1.44.1 | 独立レビュー |
| S3 | ベクトルの形の `survreg` が null の状態を打ち切りとし、"null" という層を作った | 高 | ? | 1.44.1 | 独立レビュー |
| S2 | ベクトルの形の `coxph`・`survfitCoxph` が null・undefined の時間や共変量を 0 として読んだ | 高 | ? | 1.44.1 | 独立レビュー |
| S1 | `survdiff` が時間 null・undefined の行を時間 0 として数えた | 高 | ? | 1.44.1 | 独立レビュー |
| E14 | `regrid: "response"` の `emtrends` が `log(x)` のような変換した `var` を無視した (dμ/dx を返した) | 高 | ? | 1.44.1 | 独立レビュー |
| E12 | `counterfactuals` つきの `emtrends` が誤解を招くエラーを出した | 低 | ? | 1.44.1 | 独立レビュー |
| E11 | 定数の共変量の `emtrends` が `deltaVar` についての誤解を招くエラーを出した (R も止まる。理由を述べるエラーに) | 低 | ? | 1.44.1 | 独立レビュー |
| E10 | `by` の群が多い `pairs` が群ごとにグリッド全体を推論し直した | 低 | ? | 1.44.1 | 独立レビュー |
| E9 | `jointTests` が因子の数の指数の時間だった (6 因子で 4 分超) | 低 | ? | 1.44.1 | 独立レビュー |
| E8 | 一対の対比が水準の数の 3 乗の時間だった (400 水準で終わらない) | 低 | ? | 1.44.1 | 独立レビュー |
| E7 | グリッドに対する `emmeans` が `refGrid` の選択肢を黙って無視した | 中 | ? | 1.44.1 | 独立レビュー |
| E6 | `emmConfint` が未知の `adjust` ("Tukey" など) で調整なしの区間に調整ありの注記をつけた | 高 | ? | 1.44.1 | 独立レビュー |
| E5 | `emtrends` の `regrid: "response"` と `maxDegree` 2 以上でエラーなしに NaN を返した | 中 | ? | 1.44.1 | 独立レビュー |
| E4 | `emtrends` が "response" 以外の `regrid` を無視した (リンクの尺度の傾きを返した) | 高 | ? | 1.44.1 | 独立レビュー |
| E3 | 列名で与えた `glmer` の offset でグリッドがエラーになった | 中 | ? | 1.44.1 | 独立レビュー |
| E2 | 配列で与えた `glmer` の offset がグリッドで 0 になった (glm と `offset()` では平均を使う) | 高 | ? | 1.44.1 | 独立レビュー |
| E1 | `emmeans` の参照グリッドが fit の `levels` の順を無視した (poly・consec・trt.vs.ctrl の対比と行の順が誤る) | 高 | ? | 1.44.1 | 独立レビュー |
| I13 | 圧縮の流れが、解く前に宣言の大きさ (最大 512 MiB) を確保した | 低 | 1.36.0 | 1.44.1 | 独立レビュー |
| I12 | 閉じタグで切れた `.dta` (形式 117 以降) がエラーなしで読まれた | 低 | 1.37.0 | 1.44.1 | 独立レビュー |
| I11 | `.sas7bdat` の未知の文字集合で TypeError になった | 低 | 1.36.0 | 1.44.1 | 独立レビュー |
| I10 | Excel の東アジアの組み込みの日付の書式 (27〜36・50〜58) が数として読まれた | 中 | 1.36.0 | 1.44.1 | 独立レビュー |
| I9 | `dates: "iso"` で JavaScript の Date の範囲外の日付が "0NaN-NaN-NaN" になった | 高 | 1.36.0 | 1.44.1 | 独立レビュー |
| I8 | `.sav`・`.por` の値ラベルの併合が 2 乗の時間だった | 中 | 1.36.0 | 1.44.1 | 独立レビュー |
| I7 | 使用範囲の大きな小さい `.xlsx` でメモリを使い切った | 高 | 1.36.0 | 1.44.1 | 独立レビュー |
| I6 | 閉じタグのない `.xlsx` の行・セルで 2 乗の時間がかかり、黙って落とされた | 高 | 1.36.0 | 1.44.1 | 独立レビュー |
| I5 | `.xlsx` の空の `<t/>` で生の XML が値になった | 高 | 1.36.0 | 1.44.1 | 独立レビュー |
| I4 | 日本語の .xlsx のふりがな (`<rPh>`) が文字列に混ざった (山田 が 山田ヤマダ に) | 高 | 1.36.0 | 1.44.1 | 独立レビュー |
| I3 | 1 行 0 バイトの .dta が宣言の行数だけ回った (2^53 - 1 で終わらない) | 高 | 1.37.0 | 1.44.1 | 独立レビュー |
| I2 | レコードの境目で切れた XPORT V8 が、エラーなしで少ない行で読まれた (宣言の行数を使っていなかった) | 高 | 1.36.0 | 1.44.1 | 独立レビュー |
| I1 | 切れた .sav が読み込み器のエラーでなく TypeError で終わった | 中 | 1.36.0 | 1.44.1 | 独立レビュー |
| M9 | 値が `undefined` のキーを data が持つと、重みか offset が欠損の `glm` が TypeError で落ちた | 低 | ? | 1.44.1 | 独立レビュー |
| M8 | 重みの `undefined` がエラーで、データの列の `undefined` は欠損の扱いだった | 低 | ? | 1.44.1 | 独立レビュー |
| M7 | 関係のない列の長さが違うと、"variable lengths differ" のエラーが違う変数を名指した | 低 | ? | 1.44.1 | 独立レビュー |
| M6 | 式の中の `factor(g)` が文字の水準を UTF-16 の単位で、文字の列は符号位置で並べた (BMP の外の文字で基準の水準が違う) | 低 | ? | 1.44.1 | 独立レビュー |
| M5 | 式の `glm` が `intercept: false` を無視した (`lm` は効かせる) | 中 | ? | 1.44.1 | 独立レビュー |
| M4 | `newdata` の新しい水準の判定が数を model frame と違う文字にした (Inf を拒否、水準 "1.0" に対する 1 は通って予測が NaN) | 中 | ? | 1.44.1 | 独立レビュー |
| M3 | `offset()` の項を持つ式の fit に行列の `newdata` を渡すと、`predict` が offset を黙って落とした | 中 | ? | 1.44.1 | 独立レビュー |
| M2 | `predict`・`glmPredict` が `newdata` の行数を、モデルが使わない最初の列から取った (正しい予測が NaN に)。fit の offset の列の長さも確かめていなかった | 高 | ? | 1.44.1 | 独立レビュー |
| M1 | 式の `glm` が、重みか offset が欠損の行を `scale()`・`poly()`・`ns()`・`bs()` の評価の前に除き、`lm` より少ない行から学んでいた | 高 | ? | 1.44.1 | 独立レビュー |
| F3 | `coxme` が、時間・状態・共変量・群の列のどれかが短くても黙って当てはめた (ほかのモデルは "variable lengths differ") | 高 | 1.26.0 | 1.44.1 | 契約の試験 |
| F2 | `regtest` の `model: "lm"` が、推定値か分散が欠損の研究を数えた (自由度が 1 多く統計量が NaN)。`rma` と同じエラーにした | 中 | ? | 1.44.1 | 契約の試験 |
| F1 | `lm` の `anova` と `aovSummary`: 1e12 付近で差の小さいデータ (NIST の SmLs07〜09) で平方和が 0、F が NaN。中心化しない 2 乗の和の 1e-24 倍未満の残差平方和を丸めとみなしていた | 高 | ? | 1.44.1 | NIST StRD |
<!-- /reliability:bugs -->

それより前の版の修正は [CHANGELOG.md](../../CHANGELOG.md) にあります。
<!-- reliability:earlier -->
1.44.0 までの 70 版のうち 33 版の CHANGELOG.md の「Fixed」に、修正の項目が合わせて 202 件あります (1 項目に複数の修正を含むことがあります)。
<!-- /reliability:earlier -->
