# 分析の手引き

[English](../../guide/README.md) | 日本語

> この文書は [英語版](../../guide/README.md) の訳です。内容が食い違うときは英語版が正です。

よくある分析を、R の例のデータで、R と rStats.js を並べて示します。示す数はすべて R (R 4.6.2 と oracle のイメージの
パッケージ) の値で、rStats.js が同じ値を返すことをテスト (`test/guide01.test.ts`〜`test/guide16.test.ts`) が確かめています。
R の分析の書き方に慣れていない場合は、[JavaScript の開発者のための手引き](../guide-for-js-developers.md) から読んでください。

1. [群の比較](01-comparing-groups.md): t 検定、分散分析、共変量による調整。
2. [モデルと推定周辺平均](02-models-and-means.md): 調整した平均、対比とその調整、率とオッズ比、混合モデルの Kenward-Roger。
3. [順序のある応答](03-ordinal-responses.md): 比例オッズモデル、その仮定、カテゴリの確率、変量効果としての審査員。
4. [生存時間解析](04-survival.md): リスク表、ハザード比、時間とともに変わる効果 (`cox.zph`・`tt()`・`survSplit`)、
   frailty 項と coxme、`tmerge`。
5. [メタ分析](05-meta-analysis.md): 効果量とランダム効果モデル、Mantel-Haenszel と Peto、二項-正規モデル、調整変数、
   3 水準と多変量のモデル、出版バイアス。
6. [順位検定の後の事後検定、一致度と診断精度](06-posthoc-agreement-diagnosis.md): Conover・Nemenyi・Dunn、Williams の
   用量反応の検定、Scheffé の対比、Kendall の W、Bland-Altman、ROC 曲線の比較と計画、管理図。
7. [影響の診断、分割表、主成分と 2 つの分布](07-influence-tables-components.md): lm と glm の影響の指標、`xtabs` と割合、
   回転つきの主成分、マハラノビス距離、同順位のある 2 標本 Smirnov 分布、誕生日問題。
8. [平滑化](08-smoothing.md): loess、平滑化スプライン、移動中央値と Tukey の平滑化、カーネル回帰、super smoother、
   単調回帰。
9. [最適化と尤度](09-optimisation.md): `nlm`・`nlminb`・`constrOptim`、`mle` とプロファイルによる区間、自己開始の
   非線形モデル、`polyroot`。
10. [スペクトルと状態空間モデル](10-spectra-state-space.md): ピリオドグラムと AR のスペクトル、累積ピリオドグラム、
    ARMA の道具、構造時系列モデルと Kalman フィルタ。
11. [スプライン、分散分析の表、free1way、抵抗性のある方法](11-splines-anova-free1way.md): モデルの中の自然スプラインと
    補間スプライン、誤差層のある `model.tables` と `se.contrast`、`free1way` とそのデータと検出力、`medpolish` と Tukey の
    直線、射影追跡回帰。
12. [結果の表示](12-printing-results.md): どの結果も `format`・`print`・`toBlocks` で読みやすく。R の print と違う点 (R から
    来た方は先に読んでください): どの関数を使うか、R の書き方との対応、R と同じにしなかった理由、選択肢、英語・日本語・
    ほかの言語、Markdown、独自の描画のためのブロック、警告をほかの言語で、`report` の論文の書式の 1 文 (出力は `test/guide12.test.ts` が確かめています)。
13. [計数データ: 過分散と負の二項回帰](13-counts-negative-binomial.md): Poisson モデルの過分散、準ポアソン、theta を推定する
    MASS の `glm.nb`、率比とその区間、項の尤度比検定、emmeans による率、theta の推定。
14. [欠測値と naAction](14-missing-values.md): R の NA に当たる NaN、`naRm`、欠測値のある検定と群ラベル、`naAction` の
    "omit"・"exclude" (`naResid` で埋めた残差)・"fail" でのモデル。
15. [標本サイズと検出力](15-sample-size.md): power.t.test・pwr・TrialSize による 2 群の平均と割合、非劣性と同等性、McNemar、
    登録期間のある生存時間と Cox モデル、相関と反復測定 (WebPower)、Simon の 2 段階と選択デザイン、EZR と ReactiveStat の
    メニューとの対応。
16. [どの値をイベントにするか、群の並び](16-levels.md): `levels` という選択肢 (R の factor の水準): 生存時間データの
    イベントや二項の応答の症例をラベルで与える、多対一の検定の対照群、規則、それより前からある選択肢 (`roc` の `levels`、
    `mediate` の `treatValue`)。

**データの尺度.** データは極端でない単位の値で扱ってください。値が約 1e±300 に達すると 2 乗和や高次の冪が倍精度の
範囲を出て、約 50 の関数 (`princomp`、`glmnet`、`loess`、`arima`、`lmInfluence` など) がエラーなしに NaN、0 または
Infinity を返すことがあります。R もおおむね同じです。ほかの関数はエラーで止まります。約 1e±75 までのデータなら問題
ありません。そのようなデータは分析の前に尺度を変えてください (1 に近い単位など。[D1405](../differences-from-r.md#note-linear-models-and-anova))。

[モデル式](../formulas.md)、[結果の描画](../plotting.md)、[R との違い](../differences-from-r.md) も見てください。
