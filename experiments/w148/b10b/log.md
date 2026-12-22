# B10b 層と計数過程の Cox からの survfit (ブランチ dev/w148-b10b、土台 0ba33f014)

## 結果 (項目ごと)
1. 層のある coxph からの survfitCoxph: **完了**。`survfitCoxph(fit, { newdata })` (式の当てはめ) と配列の形 (`strata` オプション) が層ごとの基準ハザードと分散で曲線を返す。行は層を順に並べる (R と同じ)。結果に `strata` (行ごとの層名)・`strataNames`・`strataSummary` (records・nMax・nStart・events)・`at.strata` を足し、`median` は曲線ごと・層ごとの行 (行 = curve * 層数 + 層、R の表と同じ並び)。層のない当てはめの出力は変えていない (strata などの欄は未定義、median は 1 曲線 1 行)。層名は R と同じ: strata() の変数がすべて因子か文字なら水準だけ ("a"、"a, b")、数値などが混ざれば "g=u, h=1" (R の strata() の shortlabel。coxph の strataShort を新設)。
2. 計数過程 (start, stop]: **完了**。危険集合は start < t <= stop (打ち切りだけの時刻の n.risk も)、start と stop をいっしょに timefix (coxph と同じ)。`start` オプション。
3. 1+2 の組み合わせと summary の times: **完了**。層ごとに times を読む (その層の最後の時刻より後は落とす)。R の summary の std.err は S × (累積ハザードの se) で、`at.stdErr` は従来どおり累積ハザードの se のまま (試験で S を掛けて比べた)。**未対応**: summary の censored=TRUE/FALSE の選択 (結果は常に全時刻の行)。
- **id つきの個人の曲線 (`survfit(fit, newdata, id=)`)**: 未着手 (残り)。

## R との照合
oracle/survfitcoxstrata.R → fixture survfitCoxStrata (22 件: 層・2 曲線・breslow・重み・times・conf.type・層 2 変数・イベントなしの層・計数過程・計数 + 層・survSplit の時間依存共変量・heart)。test/survfitCoxStrata.test.ts で全部一致 (許容は既定の 1e-12)。探索の実験は experiments/w148/b10b/01-explore.R/.txt (結果の形・newdata に層の列があるときの R の挙動)。

## 判断待ち
- newdata に層の変数の列があるとき R はその行の層だけの曲線を返すが、ここではエラー (「全層の曲線」と取り違えを避けるため)。実装する案もある (行ごとに 1 層、curve が 1 本の vector になる)。
- 結果の形: R の matrix に合わせず、`strata` は行ごとの名前 (KM の survfit と同じ形)。

## 差異
D0834 の文を直した (層・計数過程は対応、クラスターは未対応、newdata の層の列と id つきの曲線は未対応)。新しい差異 ID なし。D1017 (offset)・D1493 (id のクラスター) はそのまま。

## 残り
- id つきの個人の曲線 (R の出力の確認が 3 回ほど要る、実装は 0.5〜1 日)。
- summary の censored の選択。
- 契約 (spec/rstats-cs/functions/hypothesis-tests/survfit-coxph.json) の引数 start・strata の記述は P9 で作り直し (結果の欄は直した)。
- 日本語: docs/ja/differences の D0834 と demo の title.ja は [ja-todo]。api 訳 (api-ja-extract の合計): 未訳 377・stale 101 (docs/ja/api は戻した)。

## 試験
test/survfitCoxStrata.test.ts (5 件)、fuzz135-survival・debug144-survival・fix135-survival・formula122・coxphId146・coxphExact・levels1451・iptwEdge・fuzz1351-gaps-surv・demo は通る。全体の試験は最後に 1 回 (下)。

## 全体の試験 (最後のコミットの前の状態)
2 失敗 (1206 ファイル・14311 件中): fuzz1351-regression-tobit と tdroc119Edge の「small adjusted p-values」。どちらも負荷 (load average 約 36) による時間切れで、単独で再実行すると両方通った (47 件)。コードの直しは不要。
