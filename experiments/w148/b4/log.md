# b4 生存時間解析 (ブランチ dev/w148-b4、土台 4cde9fdbb)

## 結果 (項目ごと)
1. coxph の残差: **完了**。`coxphResiduals` に martingale・deviance・schoenfeld・scaledsch・partial を追加 (src/models/coxphResidualsMore.ts、coxZphData から O(n × 事象時刻))。R と 80 件照合 (test/coxphResid2.test.ts、fixture coxphResid2)、全部一致 (deviance の 1 件は R の丸め雑音の NaN で、R の NaN を許す。理由は試験のコメント)。strata・重み (weighted)・breslow/efron・計数過程・offset・factor 項・別名の列・事象なし。**frailty・tt の当てはめは未対応** (理由つきのエラー、「残り」)。R の探索: 01-explore (partial = martingale + terms、weighted の deviance は重みを martingale に掛けてから、scaled は naive.var)、02-scaled。
2. ties "exact": **完了**。evaluateExact (初等対称関数の再帰、O(m d p²))。R と 12 件照合 (coefficients・var・loglik・score・martingale・survfit、fixture coxphExact)。重みとロバスト分散は R と同じエラー。score/dfbeta/schoenfeld/scaledsch 残差・coxZph・frailty はエラー (R も score・schoenfeld 等は使えない)。リスク集合が大きく部分集合の和が溢れるときは RangeError と TSDoc。
3. concordance: **完了**。`concordance(time, status, x, {reverse, weights, strata})` と `concordance(fit)`。件数・値・分散 (infinitesimal jackknife) が R と全部一致 (fixture concordance、11 件)。timewt・ymin・ymax・cvar は未対応。
4. Cox の曲線の scale: **完了**。survfitCoxph の `scale` (time・median・at.time を割る。R の summary.survfit と同じ: times は元の単位)。R の実験 05-scale。
5. survfit の残り: **一部**。n.id (D1007) は完了 (R の fuzz135 の比較がそのまま通る)。strata・集落・計数過程の Cox からの survfit、offset のある Cox からの survfitCoxph、frailty・tt の id と id で集落化した survfitCoxph (D0834・D1017・D1493) は**未着手**。survfitCoxphArrays の中心 (基準ハザード・分散) を層ごと・(start, stop] の危険集合・offset つきに書き直す必要があり、出力の形も変わる (層 × プロファイル)。見込み: 1〜2 日。
6. survreg の cluster: **完了**。`cluster` (式の `cluster()`) と `robust`、var・naiveVar・usedRobust・nCluster、表の se・z・p。R と 8 件照合 (fixture survregCluster: 重み・層・固定 scale・各分布)。dfbeta (weighted) の群ごとの和の外積が R と差 0。D0834 の残り (offset のない当てはめの offset、aggregate の呼び出し、逆引用符の名前) は**未着手**。

## 判断待ち
- concordance を `coxph` の結果の欄に入れず別の関数にした (R は fit$concordance を持つ): 欄に入れると coxph の全試験の形が変わるため。
- 照合は専用の fixture (coxphResid2・coxphExact・concordance・survregCluster) で行い、網羅の配列 (fuzz1351) には入れていない。fuzz-coverage の functions・options・values には新しい選択肢が 0 として出るかもしれない (未確認)。

## 差異
D0621・D0834 を書き直し、D1007 を削除 (解決)、D1581 を追加 (exact で遠い init のときの iter が R と 1 違う。係数・分散・loglik は一致)。

## 残り (見込み)
- 項目 5 の残り (上)、項目 6 の D0834 の残り。
- frailty・tt の当てはめの残差 (martingale 等): frailty は penalized の別の経路で、coxZphData がない。
- exact で iterMax が足りない場合の係数 (R は最後の一歩を採る: iterMax=1 の例で係数が違った)。
- 日本語: docs/ja/r-functions.json の concordance・coxphResiduals と差異の D0621・D0834・D1581 は [ja-todo] の英語。api 訳は未訳 143・stale 57 (api-ja-extract の合計、docs/ja/api は戻した)。

## 試験
関係するファイルは全部通る (coxphResid2・coxphExact・concordance・survregCluster・coxphResid・coxZph・survreg*・fuzz135-survival・survival*)。全体は最後に後ろで実行 (tmp/b4/full.txt)。

## 全体の試験の後の直し (2026-12-22)
全体の試験は 21 失敗 (8 ファイル) だった。直したもの: realdata・fuzz135-survival の既知の差異 (exact は対応したので D0621 の行を外し、重み・robust・cluster つきと R が `$ operator` で失敗する場合は新しい D1582)、diag135SurvivalEdge・formula122 (新しい挙動)、comparisons.json、差異の review (D1581・D1582)、fuzz-coverage の todo と factors を `--write-todo`・`--write-factors` で更新、CHANGELOG に Unreleased 節 (concordance) と demo の NOT_IN_DEMO_YET。
**未解決の失敗 (全体の再実行はしていない)**: test/demo.test.ts (concordance の例を demo に足すか、CHANGELOG の Unreleased の書き方を Claude が合わせる: 「すでに公開」の判定が 1.47.0 節の語 concordance に当たる)、test/formatDictionaries.test.ts (8 件: 新しいラベル `nId` (survTableData) の 8 言語の辞書、Claude が P9 でまとめて作る)。残りの試験は上の確認のとおり通る。
