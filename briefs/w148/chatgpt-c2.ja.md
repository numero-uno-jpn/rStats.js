# ChatGPT への指示書 c2: R-devel の wilcox.test の同順位のある正確な区間 (R018 = PR#19404 の直しの後、外部の読み手、1.48.0)

あなたには「クリーンルーム開発の外部の読み手」をお願いします。私たちは R の統計の計算を TypeScript で書き直すライブラリ
rStats.js (MIT) を作っています。私たちは R のソースを読まない決まりなので、ソースを読めるあなたに、**言葉と数式だけで**
答えてほしいのです。

## 0. 書き込んでよい場所

- リポジトリ `numero-uno-jpn/rStats.js` のブランチ `chatgpt/w148-c2` だけです。PR・タグ・Issue・Release は作らないでください。
  ほかのブランチには push しないでください。
- 書き込むのは答えのファイル `experiments/w148/c2/answer.md` だけです (ほかのファイルは変えない)。
- push の後、チャットには **`git rev-parse origin/chatgpt/w148-c2` で確かめた先端の SHA だけ**を書いてください。

## 1. 守ってほしいこと (必ず)

1. 答えに **R・C・Fortran のコードを書かない** (1 行も、疑似コードも、関数呼び出しの形も不可)。私たちの実験の R のコードを写すのも不可 (例は番号で指す)。
2. ソースの **文面を引用しない**。ソースの中の **変数名・内部の関数名を出さない** (公開の関数名と、ヘルプに載っている引数の名前だけは使ってよい)。
3. 何が起きているかは「どの段階で、何を、どう扱っているから、こうなる」という日本語の文と数式で書く。
4. ソースから確かめられない所は推測で埋めず「ソースからは分からない」と書く。推測を書くときは「推測」と明記する。
5. **読んだ版** (R-devel の svn のリビジョン) を書く。直しは r91087 (PR#19404)、私たちが確かめた R-devel は r91121。NEWS は最新を読む。
6. 答えの最後に、ソースのファイルへのリンクを付けないでください (私たちはそれを開かないので不要です)。

## 2. 背景

R 4.6.2 の `wilcox.test(..., conf.int = TRUE)` は、同順位のある標本で正確な条件つきの区間を作るとき、区間の端が最小・最大の差 (1 標本では
Walsh 平均) にあると信頼水準を 1 と報告していました。私たちが報告し (PR#19404)、R-devel の r91087 で直りました。

R-devel r91121 で、私たちの 126 例 (2 標本 8 組・1 標本 6 組 × alternative 3 種 × 水準 0.8・0.9・0.95) を流すと、R 4.6.2 と比べて
**区間が 24 例、報告する水準 (`conf.int` の属性の conf.level) が 99 例で違いました**。端の規則だけでなく、1 標本の水準や内側の端も
変わっています (0 のない系列でも)。私たちが前に考えた候補の規則 (two.shift・two.orig・two.shift0) は、どれもまとめては合いません。

私たちの記録 (ディレクトリの一覧は 1,000 件で切れるので、次の URL で直接開いてください):
- https://raw.githubusercontent.com/numero-uno-jpn/rStats.js/chatgpt/w148-c2/experiments/w148/c2/12-r018-rdevel.R (例の作り方)
- https://raw.githubusercontent.com/numero-uno-jpn/rStats.js/chatgpt/w148-c2/experiments/w148/c2/12-r018-rdevel.txt (R-devel r91121 の出力: 例ごとの区間・水準・p 値)
- https://raw.githubusercontent.com/numero-uno-jpn/rStats.js/chatgpt/w148-c2/experiments/w148/c2/c19-r018-compare-out.txt (R-devel の値と候補の規則・rStats.js の比較。R= が R-devel、js= が rStats.js (R 4.6.2 の規則を直したもの))
- https://raw.githubusercontent.com/numero-uno-jpn/rStats.js/chatgpt/w148-c2/experiments/r018-144/chatgpt-answer.md (1.44 のときの外部の読み手の答え: R 4.6.2 の規則)
- https://raw.githubusercontent.com/numero-uno-jpn/rStats.js/chatgpt/w148-c2/experiments/r018-144/cases.json (R 4.6.2 の値)

## 3. 答えてほしいこと

- (a) r91087 の直しで、同順位のある正確な条件つきの区間の作り方の **どの段階が、どう変わったか**。2 標本と 1 標本、alternative ごとに
  - 端の選び方 (差・Walsh 平均の並びの何番目か)
  - 報告する水準 (達成した被覆の確率) の計算 (端が最小・最大のときを含む)
- (b) r91087 より後 (r91121 まで、と最新) に、同じ部分に別の変更があるか。digits.rank の既定の変更 (Inf → 7)・digits.zap の追加
  (PR#18035・PR#19071) が、この区間や水準に影響するか
- (c) 私たちの比較の出力で、R 4.6.2 と違う例 (たとえば c19 の two2 の水準 0.9、two1 の水準 0.95) が、(a)(b) の規則でどう説明されるか
- (d) 私たちが R-devel の出力で規則を確かめるための入力の案 (どんな小さなデータで、どの値を見れば確かめられるか。R のコードではなく言葉で)

## 4. 答えのファイルの形

`experiments/w148/c2/answer.md` に (a)〜(d) の見出しを立ててください。最初の行に読んだ版を書いてください。
