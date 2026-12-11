# ChatGPT (外部の読み手) の答え 2 (2026-12-11、ユーザーが貼った)

依頼: experiments/ssize144-ezr-chatgpt-request2.md。答えは言葉と数式だけ (コード・ソースの文面なし)。式は R で本の数値例
7 件と照合し、すべて一致した (experiments/ssize144-ezr-check.R → .txt)。以下は答えの本文 (数式の記法を整え、出典の
アイコンの行を除いた以外はそのまま)。

確認した版: RcmdrPlugin.EZR 1.71 (2026年12月版)。CRAN掲載版のソースとマニュアルを照合。

EZR の「2群比較」は、比率・平均ともに基本的に正規近似。2群比率の通常比較だけは連続性補正の有無を選べる。非劣性の比率・平均には
画面上の群比入力欄がない。

## 共通の記号

Φ⁻¹: 標準正規分布の分位点、Φ: その累積分布関数。1−β: 目標検出力。片側 m=1、両側 m=2 として
z_α = Φ⁻¹(1 − α/m)、z_β = Φ⁻¹(1 − β)。

## 3. 1群の割合を既知の割合と比較

入力・既定値: Proportion (control) = 帰無仮説の割合 p1、Proportion (test) = 対立仮説の割合 p2、Alpha error 0.05、
Power 0.80、Method 両側が既定、Continuity correction of chi-square test: Yes (or exact test) が既定。

N = ⌈ [z_α √(p1(1−p1)) + z_β √(p2(1−p2))]² / (p2−p1)² ⌉。連続性補正ありでは N ← ⌈ N + 2/|p2−p1| ⌉ (補正なしの N を切り上げ、
補正項を足して再び切り上げ)。Fisher の正確検定は行わず、正規近似式に補正項を加える。丸め: 1群の人数を切り上げ。
出典: ソースの注記は『実用SAS生物統計ハンドブック』と S-PLUS のマニュアル (版・ページは特定できない)。
数値例: 『EZRによる医学統計入門』第3.0版 p.147。既知 0.3、想定 0.5、α=0.05、検出力 0.8、片側、補正あり → 45 例。

## 4. 2群の割合の比較

入力・既定値: Proportion in group 1 = p1、in group 2 = p2、Alpha 0.05、Power 0.80、Sample size ratio (1:X) = 1、両側が既定、
連続性補正 Yes (or Fisher's exact test) が既定。r = N2/N1。

p̄ = (p1 + r p2)/(1+r)、d = |p1−p2|。
N1* = [z_α √((1+r) p̄(1−p̄)) + z_β √(r p1(1−p1) + p2(1−p2))]² / (r d²)。
補正なし N1 = ⌈N1*⌉、補正あり N1 = ⌈N1* + (1+r)/(r d)⌉、N2 = r N1 (群2は独立に切り上げない。比が整数でないと N2 が整数で
ないことがある)。出典: 『実用SAS生物統計ハンドブック』(補正は S-PLUS のマニュアル由来との注記)。
数値例: 同書 p.149。p1=0.5、p2=0.6、α=0.05、検出力 0.8、片側、比 1、補正あり → 各群 325 例。

## 5. 2群の割合の非劣性

入力・既定値: Proportion in control group = p1、in test group = p2、Meaningful difference in proportion = δ、Alpha 0.05、
Power 0.80、Method 片側が既定。群比の入力なし (各群同数)。

p̄ = (p1+p2)/2。N = ⌈ [z_α √(2 p̄(1−p̄)) + z_β √(p1(1−p1) + p2(1−p2))]² / (p1 − p2 − δ)² ⌉、N1 = N2 = N。連続性補正なし。
分母が p1−p2−δ なので、正の δ は「被験群の割合が対照群より最大 δ 低くても許容する」向き (低いほうが望ましい指標では向きに注意)。
出典: ソースの注記は『無作為割付比較臨床試験』p.66 (書誌は特定できない。書籍の例では「ハンディキャップ検定」)。
数値例: 『EZRによる医学統計入門』第3.0版 p.150。対照 0.07、被験 0.07、差 0.05、α=0.025、検出力 0.8、片側 → 各群 409 例。

## 6. Randomized phase II Selection Design

入力・既定値: Smallest response rate = p、Difference in response rate = D (既定 0.15)、Number of treatment arms = k、
Desired Probability (正しく選ぶ確率、既定 0.90)。各群同数。α・検出力の入力はない。

k−1 群の奏効率は p、最良群は p+D。各群の奏効数は独立な二項分布。最良群の奏効数が他の全群を上回れば成功。同点のときは同点の群の
数に応じて等確率で選ぶ (最良群を含む同点が j+1 群なら 1/(j+1))。ただし実装では奏効数 0 の同点が計算に含まれない (全群 0 奏効の
同点は成功確率に加算されず、失敗と同じ扱い)。
X* ~ Bin(n, p+D)、他の群 Xi ~ Bin(n, p) として、概念的には
P(X* > max Xi) + Σ_{x=1}^{n} P(X*=x) Σ_{j=1}^{k−1} C(k−1, j) P(Xi=x)^j P(Xi<x)^{k−1−j} / (j+1)。
実際には最大奏効数ごとに分けた厳密な二項確率の和。人数の探索: n=1 から始め、目標確率を下回る間は 1 ずつ増やす (初めて満たす
最小の n)。確率の表示は有効数字 3 桁。
出典: Simon R, Wittes RE, Ellenberg SS. Randomized phase II clinical trials. Cancer Treatment Reports 1985;69(12):1375–1381
(答えでは著者名が "Wines" と書かれていた)。実装が参照する解説ページには Liu et al. (1999) も。
数値例: EZR の書籍・マニュアルでは確認できない (作者が参照する解説ページ https://www.nshi.jp/contents/js/selection/ はある)。

## 8. 2群の平均の比較

入力・既定値: Difference in means、Standard deviation in each group (共通)、Alpha 0.05、Power 0.80、Sample size ratio (1:X) = 1、
両側が既定。r = N2/N1。
N1 = ⌈ (1 + 1/r)(z_α + z_β)² (σ/|Δ|)² ⌉、N2 = r N1 (群2は独立に切り上げない)。共通の σ、正規近似 (非心 t ではない)、
連続性補正なし。出典: 『実用SAS生物統計ハンドブック』。
数値例: 同書 p.153。差 15、SD 40、α=0.05、検出力 0.8、両側、比 1 → 各群 112 例 (同ページの操作説明の SD「0.07」・α「0.025」は
誤記、出力表と本文は SD 40・α 0.05)。

## 9. 2群の平均の非劣性

入力・既定値: Difference in means (test − control) = Δ、Meaningful difference in mean = δ、Standard deviation in each group、
Alpha 0.05、Power 0.80、Method 片側が既定。群比なし (各群同数)。
N1 = N2 = ⌈ 2 [(z_α + z_β) σ / (Δ + δ)]² ⌉。共通の SD、正規近似、補正なし。正の δ を入力 (被験群が δ 低くても許容する向き)。
出典: 『実用SAS生物統計ハンドブック』。数値例: 同書 p.154。差 0、マージン 3、SD 10、α=0.05、検出力 0.8、片側 → 各群 138 例。

## 11. 2群の生存曲線の比較

入力・既定値: Accrual duration = a、Total (accrual + follow-up) duration = T、Survival ratio at n year in each group = 評価時点 t、
Survival rate in group 1 = S1(t)、in group 2 = S2(t)、Alpha 0.05、Power 0.80、Sample size ratio (1:X) = 1、両側が既定。r = N2/N1。

λi = −log Si(t)/t、λ̄ = (λ1+λ2)/2。
イベントの確率: a=0 で E(λ;0,T) = 1 − e^{−λT}、a>0 (一様登録) で E(λ;a,T) = 1 − (e^{−λ(T−a)} − e^{−λT})/(λa)。
Q1 = 1/(1+r)、Q2 = r/(1+r)、E0 = E(λ̄)、E1 = E(λ1)、E2 = E(λ2)、P0 = λ̄²/E0、P1 = λ1²/E1、P2 = λ2²/E2。
N1* = [z_α √(P0 (1/Q1 + 1/Q2)) + z_β √(P1/Q1 + P2/Q2)]² / ((1+r)(λ1−λ2)²)、N1 = ⌈N1*⌉、N2 = ⌈r N1*⌉ (それぞれ独立に切り上げ)。
連続性補正なし。Schoenfeld の単純な式ではなく、登録・追跡期間によるイベント確率を組み込んだログランク検定の正規近似型の式。
脱落の入力はない。出典: 『実用SAS生物統計ハンドブック』を参照した旨。
数値例: 『EZRによる医学統計入門』第3.0版 pp.157–158。登録 3 年、全期間 5 年、1 年生存率 0.435 と 0.527、α=0.05、検出力 0.8、
両側、比 1 → 各群 256 例。

## 12. 2群の生存曲線の非劣性

入力・既定値: a、T、t は 11 と同じ。Survival rate in control group = S1(t)、in test group = S2(t)、Non-inferiority lower limit =
SL(t)、Alpha 0.05、Power 0.80、Sample size ratio (1:X) = 1、Method 片側が既定。

非劣性の下限は評価時点の生存率。λ1 = −log S1/t、λ2 = −log S2/t、λ3 = −log SL/t。HR_NI = λ3/λ1、
Δ = log((λ2/λ1)/(λ3/λ1)) = log(λ2/λ3)。イベントの確率 Ei は 11 と同じ式 (i = 1, 2)。
N = (z_α + z_β)²/Δ² (1/(Q1 E1) + 1/(Q2 E2))、N1 = ⌈N Q1⌉、N2 = ⌈N Q2⌉。帰無・対立の分散を分けない。補正なし。脱落の入力なし。
出典: SWOG の Survival Noninferiority Program (stattools.crab.org) の式と一致。
数値例: 同書 pp.158–160。登録 3 年、全期間 5 年、1 年生存率 対照 0.3・被験 0.3、下限 0.236、α=0.05、検出力 0.8、片側、比 1 →
出力表は各群 384 例 (本文の最後は 386 例で不一致。出力表を採る)。

## 2・7. epiR で同じ計算

2 (割合の信頼区間の幅): epi.sssimpleestb (N=NA, Py=p, epsilon=幅/2, error="absolute", se=1, sp=1, nfractional=FALSE,
conf.level=信頼水準)。7 (平均の信頼区間の幅): epi.sssimpleestc (N=NA, xbar は任意, sigma=SD, epsilon=幅/2,
error="absolute", nfractional=FALSE, conf.level)。EZR の「幅」は上限−下限の全幅なので epsilon はその半分。

## 実装時の注意 (答えのまとめ)

1. 3・4 の連続性補正は Fisher の正確検定ではなく、正規近似の人数に補正項を足す方式。
2. 5・9 の非劣性マージンは符号の向きが固定。
3. 6 は同点の等確率選択を部分的に実装し、全群 0 奏効の同点が抜けている。
4. 8 は非心 t ではなく正規近似。
5. 11・12 は Schoenfeld のイベント数の式ではなく、指数分布と登録期間・全期間からイベント確率を求める専用の式。
