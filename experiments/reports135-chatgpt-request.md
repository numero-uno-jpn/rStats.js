# 外部の読み手への依頼 1: R への報告の文案 5 件の裏づけ (R036・R063・R064・R065・R066)

このファイルは、ユーザーが外部の LLM (ChatGPT) に送る依頼文です。下の「---」から下を、そのまま貼って送ります。
答えは `experiments/reports135-chatgpt-answer.md` にそのまま保存します (受け取ったとき、コードや引用が混ざっていないかを
点検し、混ざっていれば使わず書き直しを頼む)。答えは差異 DB の bug.verdict の根拠と、報告の文面の「Why this is wrong」
(言葉と式だけ) に使い、rStats.js の実装には使わない。報告に書くのは R の出力から確かめられる事実と、答えの説明を
言葉で言い換えたものだけ。

---

あなたには「クリーンルーム開発の外部の読み手」をお願いします。

私たちは R の統計の計算を JavaScript で書き直すライブラリ (MIT ライセンス) を作っていて、その過程で R とパッケージの誤りと思われる挙動を 5 つ見つけました。作者に報告する前に、それが本当に誤りか、どこで何が起きているかを、ソースを読んだあなたに確かめてほしいのです。私たちはソースを読まない決まりなので、**答えは言葉と数式だけで**お願いします。

## 守ってほしいこと (必ず)

1. 答えに **R や C のコードを書かない** (1 行も、疑似コードも、関数呼び出しの形も不可)。
2. ソースの **文面を引用しない**。ソースの中の **変数名・内部の関数名を出さない** (下に出てくる公開の関数名と、ヘルプに載っている引数の名前だけは使ってよい)。
3. 何が起きているかを「どの段階で、何を、どう扱っているから、こうなる」という日本語の文と数式で書く。
4. ソースから確かめられない所は推測で埋めず「ソースからは分からない」と書く。推測を書くときは「推測」と明記する。
5. 項目ごとに、読んだ版 (R の版、パッケージの版) を書く。私たちの版は R 4.6.2 (と R-devel r91005)、PMCMRplus 1.9.12、meta 8.5.0、forecast 9.0.2 です。

## 各項目で答えてほしいこと

(a) これは誤りか (誤り / 仕様どおり / どちらとも言えない)、その理由。
(b) 誤りなら、どの段階で何がおかしいか (言葉と式で)。
(c) 直し方の考え (言葉で)。
(d) 最新の版 (R-devel、CRAN や GitHub の最新) で直っているか。

## 項目 1: R の pbeta と qbeta (形状母数が 0 か無限大)

```r
pbeta(-1, 0, 2)                              # 1
pbeta(-1, 0, 0)                              # 0.5
pbeta(-1, 2, 2)                              # 0
qbeta(0.25, 0, 0, lower.tail = FALSE)        # 0
qbeta(0.75, 0, 0)                            # 1
qbeta(0.25, 0, 0)                            # 0
qbeta(0.25, 1e-8, 1e-8, lower.tail = FALSE)  # 1
```

私たちの考え: q < 0 では形状によらず分布関数は 0 のはず。Beta(0, 0) は 0 と 1 に 1/2 ずつの点の質量なので、qbeta(0.25, 0, 0, lower.tail = FALSE) は qbeta(0.75, 0, 0) = 1 と同じはず。pbeta の方は、別の外部の読み手から「点の質量の場合の判定が q ≤ 0 の判定より先にある」と聞いています。qbeta の方の理由を特に知りたい。

## 項目 2: PMCMRplus の dunnettTest と williamsTest (群が 2 つ)

```r
library(PMCMRplus)
x <- c(1.2, 2.5, 3.1, 4.4, 6.1, 7.3, 5.2, 8.8)
g <- factor(rep(c("a", "b"), each = 4))
dunnettTest(x, g)    # Error: subscript out of bounds
williamsTest(x, g)   # Error: subscript out of bounds
x3 <- c(x, 2.0, 3.3, 4.1, 5.0)
g3 <- factor(rep(c("a", "b", "c"), each = 4))
dunnettTest(x3, g3)  # 動く
```

私たちの考え: 比較が 1 つ (対照と処理 1 つ) でも、Dunnett の検定はプールした t (6 自由度、t = 3.954、p = 0.0075) として定義でき、Williams の検定も同じ統計量の片側として定義できる。2 群で失敗するのはどの段階か、2 群を想定していない (仕様) のか、誤りなのか。

## 項目 3: meta の metacont(sm = "ROM") と metamean(sm = "MLN") で平均が 0 の研究

```r
library(meta)
n1 <- c(20, 30, 25, 3, 40); m1 <- c(0, 6, 5.5, 7, 6.2); s1 <- c(1, 1.5, 1.2, 0.8, 1.3)
n2 <- c(20, 30, 25, 3, 40); m2 <- c(4.5, 5, 5.4, 6, 5.1); s2 <- c(1.1, 1.4, 1, 0.9, 1.2)
m  <- metacont(n1, m1, s1, n2, m2, s2, sm = "ROM", method.random.ci = "HK", prediction = TRUE)
m0 <- metacont(n1[-1], m1[-1], s1[-1], n2[-1], m2[-1], s2[-1], sm = "ROM", method.random.ci = "HK", prediction = TRUE)
# m:  研究 1 の TE は -Inf、重み 0。k = 5、df.Q = 3、df.random = 4、df.predict = 4
# m0: k = 4、df.Q = 3、df.random = 3、df.predict = 3。tau2 は m と同じ
# seTE.random: m 0.03787、m0 0.04373。予測区間の下限: m -0.0956、m0 -0.1293
trimfill(m)   # Error: NA/NaN/Inf in foreign function call (arg 1)
```

私たちの考え: 平均 0 の研究は TE が -Inf で重み 0 になり、Q と tau2 からは外れているのに、k には数えられ、予測区間の自由度 (k - 1) と Hartung-Knapp の自由度と尺度 (k - 1 で割る) がそれを数えるので、情報のない研究のために区間が狭くなる。どちらかに統一すべきでは。metamean(sm = "MLN") の平均 0 も同じ。どの段階でそうなるか。

## 項目 4: R の stats4 の profile で which を名前で与える

```r
library(stats4)
ec50 <- data.frame(x = 0:10, y = c(26, 17, 13, 12, 20, 5, 9, 8, 5, 4, 8))
nll <- function(ymax = 15, xhalf = 6) if (ymax > 0 && xhalf > 0) -sum(dpois(ec50$y, lambda = ymax / (1 + ec50$x / xhalf), log = TRUE)) else NA
fit <- mle(nll)
profile(fit, which = 2)          # 動く (xhalf のプロファイル)
profile(fit, which = "xhalf")    # Error: subscript out of bounds
confint(fit, parm = "xhalf")     # 動く
```

私たちの考え: ヘルプは which を「Optionally select subset of parameters to profile」とだけ書く。confint は名前を受けるのに profile は名前で失敗する。名前を受けるつもりがないなら、そう分かるエラーにすべきでは。どの段階で失敗するか。

## 項目 5: forecast の tsoutliers (季節のある系列、隣り合う外れ値)

```r
library(forecast)
mk <- function(f) { v <- as.numeric(USAccDeaths); v[c(10, 40, 41)] <- v[c(10, 40, 41)] * c(1.6, 0.5, f); ts(v, frequency = 12) }
sapply(c(0.5, 0.55, 0.6, 0.65, 0.7), function(f) paste(tsoutliers(mk(f), iterate = 1)$index, collapse = " "))
# "10 40 41" "10 40" "10" "10" "10 40"
mk2 <- function(f) { v <- as.numeric(USAccDeaths); v[c(40, 41)] <- v[c(40, 41)] * c(0.5, f); ts(v, frequency = 12) }
sapply(c(0.5, 0.55, 0.6, 0.65, 0.7), function(f) paste(tsoutliers(mk2(f), iterate = 1)$index, collapse = " "))
# "40 41" "40 41" "40 41" "40 41" "40 41"
```

月 40 はどの系列でも同じ値 (元の 0.5 倍) で、頑健な mstl・seasadj・supsmu から私たちが計算した残差は約 -3800、3 IQR の下の柵は約 -1180 なのに、月 41 の倍率が 0.6〜0.675 のときだけ月 40 が外れ値と判定されない。月 10 を変えない系列 (下の行) では、どの倍率でも月 40 は判定される。

私たちの考え: 1 回目の手順 (iterate = 1) の判定が、隣の点の値や、離れた別の外れ値 (月 10) の有無で、変わらない点について単調でなくなるのは誤りでは。1 回目の手順で、残差と柵をどう作り、どの点を外れ値とするか (ヘルプにない段階があるか、例えば候補を絞る・置き換えてから判定し直すなど) を言葉で説明してほしい。

## 答えの形

項目 1〜5 ごとに (a)〜(d) を、箇条書きの文と数式で。コードと引用は含めないでください。
