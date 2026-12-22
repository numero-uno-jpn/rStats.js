# ChatGPT への指示書 c: emmeans の報告 3 件の裏取りと、R の規則が分からない差 5 件 (外部の読み手、1.48.0)

あなたには「クリーンルーム開発の外部の読み手」をお願いします。私たちは R の統計の計算を TypeScript で書き直すライブラリ
rStats.js (MIT) を作っています。私たちは R とパッケージのソースを読まない決まりなので、ソースを読めるあなたに、
**言葉と数式だけで**答えてほしいのです。区切りは 2 つあります。A は emmeans への報告の前の裏取り、B は R の出力からは
規則が分からなかった差の説明です。

## 0. 書き込んでよい場所

- リポジトリ `numero-uno-jpn/rStats.js` のブランチ `chatgpt/w148-c` だけです。PR・タグ・Issue・Release は作らないでください。
  ほかのブランチには push しないでください。
- 書き込むのは答えのファイル `experiments/w148/c/answer.md` だけです (ほかのファイルは変えない)。
- 区切りごとに push し、チャットには **`git rev-parse origin/chatgpt/w148-c` で確かめた先端の SHA だけ**を書いてください。

## 1. 守ってほしいこと (必ず)

1. 答えに **R・C・Fortran のコードを書かない** (1 行も、疑似コードも、関数呼び出しの形も不可)。私たちの実験の R のコードを写すのも不可 (項目は番号で指す)。
2. ソースの **文面を引用しない**。ソースの中の **変数名・内部の関数名を出さない** (公開の関数名と、ヘルプに載っている引数の名前だけは使ってよい)。
3. 何が起きているかは「どの段階で、何を、どう扱っているから、こうなる」という日本語の文と数式で書く。
4. ソースから確かめられない所は推測で埋めず「ソースからは分からない」と書く。推測を書くときは「推測」と明記する。
5. 項目ごとに **読んだ版** を書く (R の版と svn のリビジョン、パッケージの版、GitHub のコミット)。私たちの版は R 4.6.2、emmeans 2.0.4、
   ordinal 2026.7.26、lme4 2.0.6、mcr 1.3.3.1。**NEWS と issue は最新を読む** (CRAN の最新版、GitHub の開発版)。
6. バグ番号、svn のリビジョン、NEWS の文 (短く要約で)、GitHub の issue の番号は書いてよい。

## 2. 区切り A: emmeans への報告 3 件の裏取り

私たちの記録 (差異の項目) と実験 (R のスクリプトとその出力) は同じブランチにあります。差異の項目は
`differences/entries/<ファイル>` の中の `"id": "<番号>"` の項目の `text.en` です。

| 項目 | 中身 (短く) | 差異の項目 | 実験 |
|---|---|---|---|
| A1 = D1548 | scale のモデルがある clm の emtrends: latent・linear.predictor・mean.class のモードの傾きが、同じ emmeans の x0 と x0 + h での差分商に合わない。latent と linear.predictor では scale のモデルの因子のどの水準にも最初の水準の傾きが付き、注記は平均した変数の名前を間違える | 26-estimated-marginal-means-1-23-0.json | experiments/w147/w4/13-emtrends-clm-scale.R・.txt、13b-emtrends-clm-scale-365.R・.txt |
| A2 = D1549 | 同じ呼び出しの offset と regrid: offset を足す前に regrid し、新しい尺度で offset を足しているように見える (Poisson で offset 0.5・regrid "response" のとき、rate は offset なしの rate + 0.5)。後で regrid() を当てたときと、モデルの offset() では線形予測子に足される | 27-estimated-marginal-means-continued-1-24-0.json | experiments/w147/w3/38-emm-offset-regrid.R・.txt |
| A3 = D1554 | 推定できない行だけの格子での順序のモード: 共変量が別名 (定数など) で、格子がどの行も推定できない値に置くと、prob・cum.prob・exc.prob・mean.class・linear.predictor のモードで "Argument eta must be a nonempty numeric vector" で止まる | 27-estimated-marginal-means-continued-1-24-0.json | experiments/w147/w3/47-clm-emmip-shrink.R・.txt |

各項目で答えてほしいこと:

- (a) **重複:** emmeans の GitHub の issue (閉じたものも) やメーリングリストに、同じ報告があるか (あれば番号と状態)
- (b) **修正済みか:** emmeans の開発版・CRAN の最新版・NEWS で直っているか
- (c) **作者の態度:** 過去に「仕様」「直さない」とされた例があるか。ヘルプやビネットにその挙動が書かれているか
- (d) **私たちの説明は正しいか:** 差異の項目の説明 (どの段階で何が起きるか) がソースと合っているか。違えば、正しい説明を言葉と式で
- (e) **推奨:** 送る / 送らない (重複・修正済み・仕様) / 直してから送る (何を直すか)。1 つの issue にまとめるか、分けるかも
- A1 だけ追加: linear.predictor のモードで scale のモデルの因子について平均するとき、emmeans の平均そのもの (傾きでなく) が
  私たちのものと違う (差異の項目の「unresolved」の部分)。emmeans はそのときの平均をどう作るか (重み・尺度・どの段階で平均するか) を言葉と式で

## 3. 区切り B: R の出力からは規則が分からなかった差 5 件

どれも、私たちは R の出力を設計した入力で何度も調べましたが、規則が決まりませんでした。正しい規則を言葉と式で教えてください。

| 項目 | 関数 | 分からないこと | 私たちの記録 |
|---|---|---|---|
| B1 = D1046 | emmeans の `ref_grid` の `counterfactuals` (事前の重みのある glm) | 平均は合うが標準誤差が違う (例で 1 %)。以前の答え (重みつきの勾配の平均) は最初の反事実の水準の行にしか合わなかった。重みは標準誤差のどの段階でどう入るか | 差異の項目 D1046 (26-estimated-marginal-means-1-23-0.json)、experiments/emmixed135-chatgpt-answer.md、experiments/feat135-emmfix-log.md |
| B2 = D0909 | stats の `supsmu` (既定の span "cv"、x に同順位) | 交差検証の残差 (tweeter、span 0.05) が同順位のある所で違う。同順位の点は交差検証で 1 点ずつ外すのか、まとめて外すのか。外したときの平滑の窓と平均はどう作るか | 差異の項目 D0909 (33-smoothing-1-30-0.json)、experiments/smooth130-log.md |
| B3 | lme4 の `lmer` (推定できない固定効果の方向が 2 つ以上) | 落とす列の選び方 (以前の答えでは零空間の基底を SVD で作るとあった)。2 つ以上の方向があるとき、どの列を落とすかの規則と、そのときの分母の自由度 (lmerTest の df) への影響 | briefs/handoff/HANDOFF-until-1.42.1.md の「未解明で残したもの」、experiments/emmixed135-chatgpt-answer.md |
| B4 | mcr の `mcreg` (method.reg "TS"、x に同順位) | x が同じ点の組の傾き (無限大または未定義) を Theil-Sen の中央値と区間でどう扱うか。多くの場合は一致の組として数えるが、そうでない場合がある。その境目の規則 | 差異の項目 D1086・D0504 (03-deliberate-differences.json) |
| B5 = D0942 | stats の `free1way` (mu が 0 でない) | 並べ替えの統計量 (と free1way の confint の並べ替えの区間) が私たちと違う。mu はどの段階で入るか (帰無モデルの offset か、データのずらしか、ほかか)。6 つの候補を試したが合わなかった | 差異の項目 D0942 (36-splines-anova-helpers-free1way-1-33-0.json)、experiments/rest133-log.md |

各項目で答えてほしいこと:

- (a) R (やパッケージ) が実際に計算している規則を、段階ごとに言葉と式で
- (b) それが私たちの記録のどの候補と違うか (候補が記録にあれば)
- (c) 私たちが R の出力で確かめるための入力の案 (どんな小さなデータで、どの値を見れば規則が確かめられるか。R のコードではなく言葉で)

## 4. 答えのファイルの形

`experiments/w148/c/answer.md` に、区切り A・B の項目ごとに見出しを立ててください。各項目の最初の行に読んだ版を書いてください。
区切り A を終えたら push して SHA をチャットに書き、続けて区切り B を書いて push してください。
