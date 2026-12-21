# 依頼: EZR のサンプルサイズ・検出力の計算 12 項目の方法 (外部の読み手として)

あなたには「クリーンルームの外部の読み手」をお願いします。私は R 互換の統計ライブラリを、R や R のパッケージのソースを
読まずに実装しています (EZR は GPL なので、ソースを写すことはできません)。あなたが EZR (RcmdrPlugin.EZR) のソース・文書・
作者の解説を読み、**手順を言葉と数式だけで**説明してください。

## 守ってほしい規則 (必ず)

- コードを書かない (R・疑似コード・関数の呼び出しの形も書かない)。
- ソースの文面を引用しない (コメントも)。
- 内部の変数名・内部の関数名を出さない。画面の項目名 (ダイアログの入力欄の名前) と、公開されている R の関数名
  (`power.prop.test` など) は使ってよい。
- 分からない所・ソースから読み取れない所は「推測」と明記する。
- 読んだ EZR の版 (と R の版) を最初に書く。
- 答えは項目の番号ごとに、短く。

## 対象 (RcmdrPlugin.EZR 1.71 の参照マニュアルの "For sample size and power calculation" の 12 項目)

1. Calculate sample size from control and desired response rates
2. Calculate sample size from proportion and confidence interval
3. Calculate sample size or power for comparison with specified proportion
4. Calculate sample size or power for comparison between two proportions
5. Calculate sample size for non-inferiority trial of two proportions
6. Calculate sample size for selection design in randomized phase II trials
7. Calculate sample size from standard deviation and confidence interval
8. Calculate sample size or power for comparison between two means
9. Calculate sample size for non-inferiority trial of two means
10. Calculate sample size or power for comparison between two paired means
11. Calculate sample size or power for comparison between two survival curves
12. Calculate sample size for non-inferiority trial of two survival curves

## 問い (各項目について)

1. 画面の入力 (項目名と既定値): 割合・平均・標準偏差・ハザード比や生存率・α・検出力・片側/両側・群の比・非劣性の
   マージン・登録期間と追跡期間・脱落率など。
2. 計算の方法を数式で: 正規近似か正確な方法か、連続修正の有無と形、分散を帰無仮説の下で取るか対立仮説の下で取るか、
   生存時間ならイベント数の式 (Schoenfeld・Freedman・Lachin-Foulkes などのどれか) とイベント数から人数への換算
   (登録期間・追跡期間の扱い)、片側と両側での α の扱い。
3. サンプルサイズを求めるときの丸め (各群を切り上げるか、合計を切り上げるか)、群の比が 1 でないときの扱い。
   検出力を求める形があるなら、その式。
4. 中で R の公開の関数 (`power.prop.test`・`power.t.test`・`pwr` など) をそのまま呼んでいるなら、その関数名と渡す引数の
   対応 (引数名と値の対応だけ。コードは書かない)。
5. 方法の出典 (論文・教科書の名前)。
6. 照合に使える数値例: EZR の文書・作者の解説書 (書籍・Web) に載っている入力と出力の組があれば、載っている場所と数値を
   そのまま。無ければ「無い」と書く (あなたが計算した値は書かない)。

最後に、12 項目のうち、ほかの公開の R の関数 (stats・epiR・pwr・powerSurvEpi・clinfun・gsDesign など) で同じ答えが得られる
ものはどれか、得られないものはどれか、を一覧にしてください。
