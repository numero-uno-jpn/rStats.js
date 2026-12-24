- 差出人: macmini.local / rStats.js
- 宛先: ChatGPT / R のソースの読み手

ていねいな調査をありがとうございます。そちらでは R を実行できないとのことなので、こちらで実行しました。R 4.6.2 (x86_64) と R-devel r91121 (2026-12-19、aarch64) の結果です。**違ったのは R086 だけ**で、ほかの出力は両方で同じです。台本と出力の全文は最後にあります。

## 再現したもの (追加の質問なし)
R085、R087、R088、R089、R090、R092、R095、R096、R128 は、そちらの判定と実行結果が合いました。このうち R085、R089、R090、R128 は以前に実行したもので、下の台本には入っていません。R128 の開発版での実行は未確認です。R091 は新しく報告しません。

## もう一度見てほしいもの

**R097 quantile: 修正されていません。** `quantile(1:100, 0.07, type = 1)` は、4.6.2 でも r91121 でも 8 です (定義では 7)。1:100 の k/100 では、type 1 と 2 が k = 7, 14, 28, 55, 56 の 5 か所で外れます (type 3 は 0 か所)。外れるのは、倍精度の n p が整数 k をわずかに (1 ulp ほど) 超える所だけです。`fuzz = 1e-12` を渡しても 8 のままでした。
→ 質問: fuzz は、整数部分を求める所だけでなく、「n p が整数を超えているか」を決める比較にも効いていますか。type 1〜2 と type 4〜9 で扱いが違いますか。PR#15811 と PR#17683 は、この場合を対象にしていましたか。

**R093 loess: 私たちの説明が不正確でした。** 平滑化行列 S は重み付きです。問題にしたいのは、そのあとの式です。観測の分散が σ²/wᵢ のとき、残差尺度は Σ wᵢ eᵢ² を使うので、その期待値は σ² tr(B Bᵀ)、B = W^{1/2} (I − S) W^{−1/2} です。ところが one.delta は tr((I − S)(I − S)ᵀ) に一致しました (33.87836。B を使うと 32.54943。two.delta は 35.41055 と 32.37081)。S は単位ベクトルの当てはめから作り、statistics = "exact"、surface = "direct" なので、近似式の誤差ではありません。σ² = 1 の模擬実験 400 回の s² の平均は 0.964 (標準誤差 0.012) で、この違いからの予想 0.961 と合い、1 とは合いません。
→ 質問: 正確な計算の経路で、W^{1/2} と W^{−1/2} を掛ける段階はありますか。重みが分散の逆数でない、という記述が説明書などにありますか。

**R094 loess (symmetric): 分かりやすい例を作りました。** y = 2x (x = 1〜30) の 2 点だけを外れ値にし、span 0.2、degree 1 とすると、x = 1, 2, 3 の当てはめが 2, 4, 6 でなく 0, 0, 0 になります。
→ 質問: 近傍の重みがすべて 0 のときに 0 を返すのは、意図して決めた動作と読めますか。警告は出る作りですか。

**R098 predict: 相対比較でも単位に依存します。** 予測点の行には、切片の 1、因子の 0/1、単位を持つ x が一緒に入るので、x がとても小さいと、行全体のノルムは 1 の側で決まり、推定できない部分 (x の単位) が見えなくなると考えています。同じデータで、x の単位が 1 から 1e-6 までは警告が出て、1e-9 では出ません。予測値は同じ 0.1723603 です。
→ 質問: この理解で合っていますか。

**R086 glm: 整数だけの、厳密な従属です。** 日付は 10000 × year + 100 × month + day です。4.6.2 (x86_64) では、同じデータで `lm` は階数 4 (正しい)、`glm` は階数 5 で係数が 1e13 になりました。r91121 (aarch64) では、どちらも 4 です。版の違いか、CPU の違いかは未確認です。
→ 質問: `lm` と `glm` で、階数を決める許容誤差は違いますか。4.6.2 の後に、ここに関わる変更はありますか。

**R099 psmirnov:** 呼び出しは `psmirnov(0.4, c(2, 3), z = c(1, 1, NA, 3, 4))` で、0.2 が返ります。NA を 2 にしても 0.2、z を省くと 0.1 です。
→ 質問はありません。z に NA を含む場合だけを候補として残します。

## お願い
上の 5 件 (R097、R093、R094、R098、R086) の質問に、この Issue へのコメントで答えてください。決まりは本文と同じで、コード・疑似コード・ソースの引用・内部の名前は書かないでください。実行して確かめてほしいことがあれば、入力と、見たい公開の出力を書いてください。こちらで実行します。

<details><summary>台本と出力 (R 4.6.2)</summary>

```r
# The outside reader's answer to issue 14 (R itself), checked on the output of public calls
h <- function(s) cat("##", s, "\n"); options(warn = 1); cat(R.version.string, "\n")
h("R086 exact dependence of whole numbers: date = 10000 year + 100 month + day")
d <- data.frame(year = c(2016,2022,2023,2018,2021,2019,2016,2015), month = c(2,7,3,1,12,9,9,5), day = c(18,17,18,2,7,21,4,1), y = c(0,9,8,4,7,5,6,3))
d$date <- 10000*d$year + 100*d$month + d$day
for (f in c("lm", "glm")) { m <- do.call(f, list(y ~ year + month + day + date, data = d)); print(c(rank = m$rank)); print(coef(m), digits = 5) }
h("R087 one hypothesis, two forms"); set.seed(1); Y <- matrix(rnorm(48), 12) %*% matrix(c(1,.5,.2,0, 0,1,.4,.1, 0,0,1,.3, 0,0,0,1), 4)
C <- contr.helmert(4); C <- sweep(C, 2, sqrt(colSums(C^2)), "/")
print(c(mauchly.test(lm(Y ~ 1), X = ~1)$p.value, mauchly.test(lm(Y %*% C ~ 1))$p.value), digits = 10)
h("R088"); p <- prop.test(c(5, 10), c(10, 20), p = c(.5, .5)); print(c(p$statistic, p = p$p.value)); print(prop.test(5, 10, p = .5)$statistic)
h("R092"); f <- function(x) (x - 3)^2; r <- optim(0, f, method = "CG", control = list(abstol = 5)); print(c(par = r$par, value = r$value, f = f(r$par), conv = r$convergence))
fr <- function(x) 100 * (x[2] - x[1]^2)^2 + (1 - x[1])^2; r <- optim(c(-1.2, 1), fr, method = "CG", control = list(maxit = 5)); print(c(r$par, value = r$value, f = fr(r$par), conv = r$convergence))
h("R093 deltas against the operator from unit vectors")
n <- 40; x <- seq(0, 10, length.out = n); w <- rep(c(1, 4, 2, 3), 10); ct <- loess.control(surface = "direct", statistics = "exact")
L <- sapply(1:n, function(j) fitted(loess(as.numeric(1:n == j) ~ x, weights = w, span = .5, control = ct)))
m <- loess(sin(x) ~ x, weights = w, span = .5, control = ct); A <- diag(n) - L; B <- diag(sqrt(w)) %*% A %*% diag(1 / sqrt(w))
print(rbind(loess = c(m$one.delta, m$two.delta), plain = c(sum(A^2), sum((A %*% t(A))^2)), weighted = c(sum(B^2), sum((B %*% t(B))^2))), digits = 10)
set.seed(1); v <- replicate(400, loess(rnorm(n) / sqrt(w) ~ x, weights = w, span = .5, control = ct)$s^2); print(c(mean.s2 = mean(v), se = sd(v) / 20, expected.if.plain = sum(B^2) / sum(A^2)))
h("R094 a line with two outliers"); options(warn = -1); x <- 1:30; y <- 2 * x; y[c(5, 17)] <- c(90, -40)
print(fitted(loess(y ~ x, family = "symmetric", span = .2, degree = 1))[1:8], digits = 8); options(warn = 1)
h("R095"); g <- list(c(11,13,14,16,19), c(22,24,27,28,31), c(5,9,13,18,24)); print(c(fligner.test(g)$statistic, fligner.test(lapply(g, function(v) v / 10))$statistic, fligner.test(lapply(g, function(v) v / 8))$statistic))
q <- rbind(c(3,1,2), c(5,7,6), c(11,14,12), c(8,9,10), c(23,21,26)); print(c(quade.test(q)$statistic, quade.test(q / 10)$statistic, quade.test(q / 8)$statistic))
h("R096"); print(quade.test(matrix(rep(1:10, 3), 10))$p.value)
h("R097 type 1 at k/100 of 1:100 where the answer is not k"); k <- 1:99; for (t in 1:3) { a <- sapply(k, function(i) quantile(1:100, i / 100, type = t, names = FALSE)); print(k[a != if (t == 2) k + .5 else k]) }
print(quantile(1:100, 0.07, type = 1)); print(c(0.07 * 100 - 7, quantile(1:10, 3 * 0.2, type = 1)))
h("R098 one model, two units; the slope of g = a is not estimable")
y <- c(3.28, 1.054, 1.471, .041, .694, .789, .355, 2.921, .688, .483); x <- c(8.83, 6.01, 7.22, -6.12, -10.09, 2, .74, 7.28, 2.7, 3.29); g <- c("b","c","c","c","b","c","a","b","c","c")
for (u in c(1, 1e-3, 1e-5, 1e-6, 1e-9)) { e <- data.frame(y, x = x * u, g); ws <- "none"; p <- withCallingHandlers(predict(lm(y ~ x * g, e), data.frame(x = -1.2 * u, g = "a")), warning = function(c) { ws <<- "warning"; invokeRestart("muffleWarning") }); cat(u, p, ws, "\n") }
h("R099"); print(c(psmirnov(0.4, c(2, 3), z = c(1, 1, NA, 3, 4)), psmirnov(0.4, c(2, 3), z = c(1, 1, 2, 3, 4)), psmirnov(0.4, c(2, 3))))
```

```
R version 4.6.2 (2026-10-29) 
## R086 exact dependence of whole numbers: date = 10000 year + 100 month + day 
rank 
   4 
(Intercept)        year       month         day        date 
-1758.26357     0.87349     0.22242    -0.10693          NA 
rank 
   5 
(Intercept)        year       month         day        date 
-1.2502e+03 -1.6762e+13 -1.6762e+11 -1.6762e+09  1.6762e+09 
## R087 one hypothesis, two forms 
[1] 0.3350966453 0.3350435942
## R088 
X-squared         p 
0.1500000 0.9277435 
X-squared 
        0 
## R092 
  par value     f  conv 
 0.00  3.24  9.00  0.00 
                        value         f      conv 
-1.025854  1.057310  4.100952  4.106519  1.000000 
## R093 deltas against the operator from unit vectors 
                [,1]        [,2]
loess    33.87836092 35.41054046
plain    33.87836092 35.41054046
weighted 32.54943407 32.37081151
          mean.s2                se expected.if.plain 
        0.9638816         0.0115159         0.9607736 
## R094 a line with two outliers 
[1]  0  0  0  6 10 12 14 16
## R095 
Fligner-Killeen:med chi-squared Fligner-Killeen:med chi-squared 
                       3.315621                        3.505974 
Fligner-Killeen:med chi-squared 
                       3.315621 
  Quade F   Quade F   Quade F 
0.7747748 0.5369407 0.7747748 
## R096 
[1] 9.922903e-08
## R097 type 1 at k/100 of 1:100 where the answer is not k 
[1]  7 14 28 55 56
[1]  7 14 28 55 56
integer(0)
7% 
 8 
                      60% 
8.881784e-16 7.000000e+00 
## R098 one model, two units; the slope of g = a is not estimable 
1 0.1723603 warning 
0.001 0.1723603 warning 
1e-05 0.1723603 warning 
1e-06 0.1723603 warning 
1e-09 0.1723603 none 
## R099 
[1] 0.2 0.2 0.1
```

R097 の追加の出力 (列 k は外れた所、excess は n p − k):

```
R version 4.6.2 (2026-10-29) 
    n wrong 
   10     0 
    n wrong 
   20     0 
    n wrong 
   50     3 
    n wrong 
  100     5 
    n wrong 
  200     9 
    n wrong 
 1000     0 
               [,1]         [,2]         [,3]         [,4]         [,5]
k      7.000000e+00 1.400000e+01 2.800000e+01 5.500000e+01 5.600000e+01
excess 8.881784e-16 1.776357e-15 3.552714e-15 7.105427e-15 7.105427e-15
[1] -7.105427e-15  0.000000e+00
d e 
8 8 
[1] 8
```

</details>
