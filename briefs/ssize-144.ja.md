# 1.44.0 = サンプルサイズ・検出力の充実 (EZR と ReactiveStat の範囲をすべて覆う)

## 決定 (ユーザー、2026-12-11)

EZR (RcmdrPlugin.EZR 1.71 の 12 項目) と ReactiveStat (サンプルサイズ・検出力の 23 本、ID A〜X) の範囲をすべて覆う。
範囲は次の 5 つ。

1. TrialSize の比較試験 4 族 (割合・平均・ハザード率・Cox。それぞれ差・同等性・非劣性 (優越性はマージンの符号) の 3 つの関数)
   と McNemar 検定の近似の式 (Connor 1987、TrialSize の `McNemar.Test`)。
2. WebPower の `wp.rmanova` (反復測定分散分析、群内・群間の主効果) と `wp.correlation`。
3. ランダム化第 II 相の選択デザイン (Simon, Wittes & Ellenberg 1985、二項分布で厳密に)。
4. ~~EZR の自前の式の 4 種~~ → **取りやめ** (ユーザーの決定 2026-12-11、段階 1): EZR は覆う範囲の参考だけで、EZR と同じ数を
   出す必要はない (作者は医師で統計学者ではない)。EZR の各項目は既存の関数と範囲 1・2・3 の関数で覆う (対応表は
   `oracle/ssize144-behaviour.md` の 3 節)。外部の読み手の答えは記録として experiments/ に残す。
5. 照合のイメージに TrialSize と WebPower を足す (`oracle/Dockerfile.r46` の最後の層。1.43.0 の公開までは別のタグ
   `rstats-oracle-amd64:4.6.2-ssize`、公開の後に本来のタグへ。既存の fixture が変わらないことを確かめる)。

ReactiveStat が今後の目標にしている「G*Power の全範囲」は、その次の版以降の候補。

## 突き合わせ (rStats.js の 1.42.1 の時点)

| ReactiveStat | EZR | 中身 (R の元) | rStats.js | 1.44.0 |
| --- | --- | --- | --- | --- |
| A 単群の第 II 相 | 1 | clinfun `ph2single`・`ph2simon` | ○ | 文書で対応を示す |
| B 割合の信頼区間の幅 | 2 | 正規近似の式 | ○ `epiSssimpleestb` (同じ式かを確かめる) | 確認 |
| CD 1 群の割合 | 3 | pwr `pwr.p.test`・`ES.h` | ○ `pwrPTest`・`esH` | EZR の方法 (正規近似か) を確かめる |
| EF 2 群の割合 | 4 | pwr `pwr.2p2n.test` | ○ `pwr2p2nTest`・`powerPropTest` | 確認 |
| G 2 群の割合の非劣性 | 5 | EZR の式 | △ `epiSsninfb` | 範囲 4 |
| P 2 群の割合の比較試験 | − | TrialSize `TwoSampleProportion.*` | × | 範囲 1 |
| U McNemar | − | Connor (1987) | × (正確な方法 `powerPaired2x2` だけ) | 範囲 1 |
| X 選択デザイン | 6 | 二項分布で厳密 (Simon 1985) | × | 範囲 3 |
| H 平均の信頼区間の幅 | 7 | z 近似 | ○ `epiSssimpleestc` | 確認 |
| IJ 2 群の平均 | 8 | pwr `pwr.t2n.test` | ○ `pwrT2nTest`・`powerTTest` | 確認 |
| KL 対応のある 2 群 | 10 | `power.t.test(type = "paired")` | ○ `powerTTest` | 確認 |
| Q 2 群の平均の比較試験 | 9 (非劣性) | TrialSize `TwoSampleMean.*` | × (`epiSs*c` は別の式) | 範囲 1 |
| V 相関係数 | − | WebPower `wp.correlation` | △ `pwrRTest` (pwr の方法) | 範囲 2 |
| W 重回帰 | − | pwr `pwr.f2.test` | ○ `pwrF2Test` | 確認 |
| T 反復測定分散分析 | − | WebPower `wp.rmanova` | × | 範囲 2 |
| M・N 2 群の生存曲線 | 11 | 指数分布の式 (登録期間・試験期間) | × | 範囲 4 |
| O 生存曲線の非劣性 | 12 | 同上 | × | 範囲 4 |
| R ハザード率の比較試験 | − | TrialSize `TwoSampleSurvival.*` | × | 範囲 1 |
| S Cox の比較試験 | − | TrialSize `Cox.*` | × (`powerEpi`・`ssizeEpi` は近いが別の式) | 範囲 1 |

ReactiveStat のコードは見ない (emuStats に GPL 由来の関数があるため)。方法は ReactiveStat の対応表 (使っている R の関数と
出典) と、R の公開の関数の出力・文書、論文、EZR についての外部の読み手の答えから決める。同じ入力での ReactiveStat の画面の
出力は、照合の一つに使ってよい。

## 段階 (1.43.0 と同じ形。長い段階は要点だけを渡した新しいエージェント、依頼文に「エージェントを起動しない」「区切りごとにコミット」)

1. **仕様**: TrialSize・WebPower のヘルプの文 (ソースではない) と R の出力で、各関数の引数・既定値・式・丸めを調べる。
   EZR の答えが来たら範囲 4 の式を確定。選択デザインは論文から。名前と API の案を「Choices」に (下の案)。
2. **実装**: 関数と、R の参照値 (`oracle/ssize144.R`) との照合の試験。
3. **網羅**: 網羅の配列 (新しい分野、または tests 分野の新しい part) で R と照合。
4. **文書と公開**: 差異の DB、日本語版 API、手引き (サンプルサイズの章: EZR・ReactiveStat の画面との対応表を含む)、デモの例、
   CHANGELOG、公開の前の独立コードレビュー。

## Choices の案 (段階 1 で確定させる)

1. **名前**: R の関数名を camelCase にする慣例に従う (`TrialSize::TwoSampleProportion.Equality` → `twoSampleProportionEquality`、
   `WebPower::wp.rmanova` → `wpRmanova`)。McNemar の近似は stats の `mcnemarTest` と紛れないよう `mcNemarTestSampleSize` などに
   する (TrialSize の名前は `McNemar.Test`)。
2. **TrialSize の関数の形**: TrialSize はサンプルサイズだけを返す関数が多い。検出力も求められるよう、rStats.js では
   「サンプルサイズか検出力のどちらかを求める」形 (power.t.test と同じ) にするか、R と同じくサンプルサイズだけにするか。
3. **選択デザインと EZR の式の関数**: R に対応する公開の関数がないので「Not an R function」として rStats.js の名前を付ける
   (例: `selectionDesign`、`survivalSampleSizeExponential`)。EZR の画面の項目との対応を TSDoc と手引きに書く。
4. **丸め**: 各群の人数を切り上げるか、R の関数と同じく丸めない値を返し、切り上げた値を別の欄にするか。

## 次にやること

- イメージ (`rstats-oracle-amd64:4.6.2-ssize`) ができたら、TrialSize・WebPower の版を記録し、ヘルプの文から対象の関数の引数を
  拾う。既存の fixture が変わらないことの確認は、1.43.0 の公開の後に本来のタグへ移すときに行う。
- ユーザー: EZR の依頼を ChatGPT に送る (`experiments/ssize144-ezr-chatgpt-request.md`)。
- 1.43.0 の公開の後に、この作業ブランチ (`dev/ssize-1.44`、origin/main 4c0b0961 から) を新しい main の上に載せ直す。
