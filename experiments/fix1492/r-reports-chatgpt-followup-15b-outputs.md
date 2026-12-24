- 差出人: macmini.local / rStats.js
- 宛先: ChatGPT / R のソースの読み手

前のコメントの台本と出力です。J で始まるファイルには、ほかの件の行も混ざっています。

**R126 (readxl 1.6.0):** 数式のセルに保存された文字列が `a_x000D_b` のとき、`a_x000D_b` のまま返ります。`John's` という名前のシートに `range = "'John''s'!A1:A3"` を渡すと、`length(parsed$ref_v) %in% 1:2 is not TRUE` というエラーになります。

<details><summary>r-reports-check15c</summary>

**r-reports-check15c.R**

```
# Issue 15, third round: R104 (is the test two-sided?), R112 (what the manual says of threshold and eps; the prediction itself)
suppressPackageStartupMessages({ library(PMCMRplus); library(e1071) }); options(warn = 1)
cat(R.version.string, "PMCMRplus", as.character(packageVersion("PMCMRplus")), "e1071", as.character(packageVersion("e1071")), "\n")
cat("## R104\n")
x <- c(8, 9, 11, 10, 7, 9, 12, 10, 13, 11, 12, 15, 14, 16, 13, 17); g <- gl(4, 4)
for (a in c("two.sided", "greater", "less")) for (s in c(1, -1)) { set.seed(1); r <- tryCatch(shirleyWilliamsTest(s * x, g, alternative = a, method = "boot", nperm = 2000), error = function(e) conditionMessage(e)); if (is.list(r)) cat(a, "sign", s, "statistic", round(r$statistic, 4), "p", round(r$p.value, 4), "alternative", r$alternative, "\n") else cat(a, s, r, "\n") }
cat("## R112\n"); set.seed(1); d <- data.frame(x = c(rnorm(20, 0, 1), rnorm(20, 10, .1))); k <- factor(rep(c("a", "b"), each = 20)); m <- naiveBayes(d, k); print(m$tables)
for (v in c(5, 12, 14, 30, 60)) { p <- predict(m, data.frame(x = v), type = "raw"); l <- sapply(1:2, function(i) dnorm(v, m$tables$x[i, 1], m$tables$x[i, 2], log = TRUE)); cat("x", v, "raw", signif(p, 4), "log densities", signif(l, 5), "larger:", c("a", "b")[which.max(l)], "predicted:", as.character(predict(m, data.frame(x = v))), "\n") }
for (th in c(.001, 1e-300)) cat("threshold", th, "x 60 predicted", as.character(predict(m, data.frame(x = 60), threshold = th)), "\n")

```

**r-reports-check15c.txt**

```
R version 4.6.2 (2026-10-29) PMCMRplus 1.9.12 e1071 1.7.17 
## R104
two.sided sign 1 statistic 0 2.1231 2.7578 p 1 0.0145 0.001 alternative two.sided 
two.sided sign -1 statistic 0 -1.1109 -1.5404 p 1 0.2495 0.0995 alternative two.sided 
Warning in shirleyWilliamsTest.default(s * x, g, alternative = a, method = "boot",  :
  As method is 'boot', alternative was set to 'two.sided'.
greater sign 1 statistic 0 2.1231 2.7578 p 1 0.0145 0.001 alternative two.sided 
Warning in shirleyWilliamsTest.default(s * x, g, alternative = a, method = "boot",  :
  As method is 'boot', alternative was set to 'two.sided'.
greater sign -1 statistic 0 -1.1109 -1.5404 p 1 0.2495 0.0995 alternative two.sided 
Warning in shirleyWilliamsTest.default(s * x, g, alternative = a, method = "boot",  :
  As method is 'boot', alternative was set to 'two.sided'.
less sign 1 statistic 0 2.1231 2.7578 p 1 0.0145 0.001 alternative two.sided 
Warning in shirleyWilliamsTest.default(s * x, g, alternative = a, method = "boot",  :
  As method is 'boot', alternative was set to 'two.sided'.
less sign -1 statistic 0 -1.1109 -1.5404 p 1 0.2495 0.0995 alternative two.sided 
## R112
$x
   x
k        [,1]       [,2]
  a 0.1905239 0.91325372
  b 9.9993528 0.08713652

x 5 raw 0.0004147 0.9996 log densities -14.695 -1644.4 larger: a predicted: b 
x 12 raw 1 7.246e-78 log densities -84.436 -262.06 larger: a predicted: a 
x 14 raw 9.763e-48 1 log densities -115.15 -1052.5 larger: a predicted: b 
x 30 raw 1.926e-229 1 log densities -533.54 -26341 larger: a predicted: b 
x 60 raw 0.5 0.5 log densities -2145.3 -164630 larger: a predicted: a 
threshold 0.001 x 60 predicted a 
threshold 1e-300 x 60 predicted a 

```

</details>

<details><summary>r-reports-check15d</summary>

**r-reports-check15d.R**

```
# Issue 15, third round: R101, std.err and logse of a robust survfit for stype and ctype
suppressPackageStartupMessages(library(survival)); options(warn = 1, digits = 7)
cat(R.version.string, "survival", as.character(packageVersion("survival")), "\n")
d <- data.frame(t = c(3, 5, 5, 7, 8, 11, 12, 15, 20, 20), s = c(1, 1, 1, 0, 1, 1, 0, 1, 1, 0), w = c(1, 2, 1.5, .5, 1, 2.5, 1, .8, 1, 2))
for (r in c(FALSE, TRUE)) for (st in 1:2) for (ct in 1:2) {
  f <- survfit(Surv(t, s) ~ 1, d, weights = w, robust = r, stype = st, ctype = ct); u <- summary(f); i <- match(u$time, f$time)
  cat("robust", r, "stype", st, "ctype", ct, "logse", f$logse, "\n  surv           ", format(u$surv), "\n  f$std.err      ", format(f$std.err[i]), "\n  summary std.err", format(u$std.err), "\n  f$std.err*surv ", format(f$std.err[i] * u$surv), "\n  lower          ", format(u$lower), "\n")
}

```

**r-reports-check15d.txt**

```
R version 4.6.2 (2026-10-29) survival 3.8.12 
robust FALSE stype 1 ctype 1 logse TRUE 
  surv            0.9248120 0.6616541 0.5819368 0.3826434 0.3020869 0.2013912 
  f$std.err       0.07818467 0.19608262 0.23442007 0.35538683 0.44325527 0.60261257 
  summary std.err 0.07230613 0.12973888 0.13641766 0.13598641 0.13390159 0.12136089 
  f$std.err*surv  0.07230613 0.12973888 0.13641766 0.13598641 0.13390159 0.12136089 
  lower           0.79341893 0.45053154 0.36756748 0.19067263 0.12671624 0.06181528 
robust FALSE stype 1 ctype 2 logse TRUE 
  surv            0.9248120 0.6616541 0.5819368 0.3826434 0.3020869 0.2013912 
  f$std.err       0.07818467 0.19608262 0.23442007 0.35538683 0.44325527 0.60261257 
  summary std.err 0.07230613 0.12973888 0.13641766 0.13598641 0.13390159 0.12136089 
  f$std.err*surv  0.07230613 0.12973888 0.13641766 0.13598641 0.13390159 0.12136089 
  lower           0.79341893 0.45053154 0.36756748 0.19067263 0.12671624 0.06181528 
robust FALSE stype 2 ctype 1 logse TRUE 
  surv            0.9275691 0.6978572 0.6186456 0.4392491 0.3558611 0.2549856 
  f$std.err       0.07518797 0.16966911 0.20809494 0.30036082 0.38159964 0.50668471 
  summary std.err 0.06974204 0.11840481 0.12873701 0.13193323 0.13579646 0.12919731 
  f$std.err*surv  0.06974204 0.11840481 0.12873701 0.13193323 0.13579646 0.12919731 
  lower           0.80047203 0.50043069 0.41144442 0.24380541 0.16844662 0.09445498 
robust FALSE stype 2 ctype 2 logse TRUE 
  surv            0.9275691 0.6815803 0.6042163 0.4290041 0.3475610 0.2490383 
  f$std.err       0.07518797 0.18150299 0.21785140 0.30720083 0.38700647 0.51076915 
  summary std.err 0.06974204 0.12370887 0.13162936 0.13179041 0.13450835 0.12720109 
  f$std.err*surv  0.06974204 0.12370887 0.13162936 0.13179041 0.13450835 0.12720109 
  lower           0.80047203 0.47755282 0.39423662 0.23494792 0.16278354 0.09151635 
robust TRUE stype 1 ctype 1 logse FALSE 
  surv            0.9248120 0.6616541 0.5819368 0.3826434 0.3020869 0.2013912 
  f$std.err       0.07407243 0.16460273 0.17165685 0.16943077 0.16849188 0.16414333 
  summary std.err 0.07407243 0.16460273 0.17165685 0.16943077 0.16849188 0.16414333 
  f$std.err*surv  0.06850307 0.10891007 0.09989343 0.06483156 0.05089918 0.03305703 
  lower           0.79045444 0.40632517 0.32643187 0.16065357 0.10124321 0.04076349 
robust TRUE stype 1 ctype 2 logse TRUE 
  surv            0.9248120 0.6616541 0.5819368 0.3826434 0.3020869 0.2013912 
  f$std.err       0.07407243 0.16460273 0.17165685 0.16943077 0.16849188 0.16414333 
  summary std.err 0.06850307 0.10891007 0.09989343 0.06483156 0.05089918 0.03305703 
  f$std.err*surv  0.06850307 0.10891007 0.09989343 0.06483156 0.05089918 0.03305703 
  lower           0.7998396 0.4792046 0.4156820 0.2745203 0.2171257 0.1459895 
robust TRUE stype 2 ctype 1 logse FALSE 
  surv            0.9275691 0.6978572 0.6186456 0.4392491 0.3558611 0.2549856 
  f$std.err       0.07407243 0.18381649 0.22892191 0.30975552 0.40609074 0.57305703 
  summary std.err 0.07407243 0.18381649 0.22892191 0.30975552 0.40609074 0.57305703 
  f$std.err*surv  0.06870729 0.12827765 0.14162153 0.13605985 0.14451189 0.14612130 
  lower           0.793180996 0.416446253 0.299547449 0.110267965 0.038013007 0.003115426 
robust TRUE stype 2 ctype 2 logse TRUE 
  surv            0.9275691 0.6815803 0.6042163 0.4290041 0.3475610 0.2490383 
  f$std.err       0.07407243 0.21203055 0.25347213 0.32511754 0.41935645 0.58411599 
  summary std.err 0.06870729 0.14451585 0.15315198 0.13947675 0.14575194 0.14546726 
  f$std.err*surv  0.06870729 0.14451585 0.15315198 0.13947675 0.14575194 0.14546726 
  lower           0.80222412 0.44981746 0.36765167 0.22684065 0.15278269 0.07926213 

```

</details>

<details><summary>r-reports-check15e</summary>

**r-reports-check15e.R**

```
# Issue 15, third round: R107 (message of a matrix that rounding made indefinite), R109 (the degrees of freedom behind the interval),
# R111 (a supplementary twin), R114 (fixedBreaks), R124 (weights times 10), R125 (units)
options(warn = 1); ver <- function(p) cat(p, as.character(packageVersion(p)), "
")
suppressPackageStartupMessages(library(mvtnorm)); ver("mvtnorm"); m <- function(d) { a <- round(0.6637465183, d); b <- round(-0.4522670169, d); c <- round(0.3668996929, d); matrix(c(1, a, b, a, 1, c, b, c, 1), 3) }
for (d in c(10, 6, 3)) { set.seed(1); p <- pmvt(rep(-2.5, 3), rep(2.5, 3), df = 17, corr = m(d)); cat("digits", d, "smallest eigenvalue", min(eigen(m(d))$values), "p", c(p), "error", attr(p, "error"), "msg", attr(p, "msg"), "\n") }
suppressPackageStartupMessages(library(qcc)); ver("qcc"); set.seed(1); z <- matrix(rnorm(100), 25); q <- qcc(z, type = "xbar", plot = FALSE); r <- process.capability(q, spec.limits = c(-4, 4), target = 2 * q$std.dev + q$center, print = FALSE)$indices["Cpm", ]
for (k in 1:2) { nu <- 100 * 5^k / 9; cat("Cpm", r, "| limits with df", nu, ":", r[1] * sqrt(qchisq(c(.025, .975), nu) / nu), "\n") }
suppressPackageStartupMessages(library(ca)); ver("ca"); D <- data.frame(a = factor(c(1,1,2,2,3,3,1,2,3,1)), b = factor(c(1,2,1,2,2,1,1,1,2,2))); D$s <- D$a; f <- mjca(D, supcol = 3, lambda = "indicator"); print(f$levelnames); cat("sv", f$sv, "\n"); print(f$colpcoord); print(f$colcoord)
suppressPackageStartupMessages(library(classInt)); ver("classInt"); v <- c(1, 2, 3, 4, 5); cat("n left out:", classIntervals(v, style = "fixed", fixedBreaks = c(0, 2.5, 6))$brks, "| n = 2:", classIntervals(v, 2, style = "fixed", fixedBreaks = c(0, 2.5, 6))$brks, "\n")
suppressPackageStartupMessages(library(interactions)); ver("interactions"); n <- 60; d <- data.frame(X = sin(1:n * 1.7), W = cos(1:n * 2.3)); d$Y <- with(d, 1 + X + .5 * W + .7 * X * W + sin(1:n * 5.1) / 3)
for (k in c(.05, 1, 10)) { d$wt <- rep(c(1, 3), length.out = n) * k; s <- sim_slopes(lm(Y ~ X * W, d, weights = wt), pred = X, modx = W, jnplot = FALSE); cat("weights times", k, "modx values", s$slopes[[1]], "slopes", s$slopes[["Est."]], "\n") }
suppressPackageStartupMessages(library(mcr)); ver("mcr"); x <- c(49,31,46,30,88,62,52,55); y <- c(44,34,43,38,91,65,52,60)
for (u in c(1, 10)) { p <- getCoefficients(suppressMessages(mcreg(x / u, y / u, method.reg = "PaBa", method.ci = "analytical"))); cat("unit 1 /", u, "slope", p["Slope", ], "intercept in the first unit", p["Intercept", ] * u, "\n") }

```

**r-reports-check15e.txt**

```
mvtnorm 1.4.2 
digits 10 smallest eigenvalue -4.705547e-11 p 0.9439137 error 0.0002383456 msg Normal Completion 
digits 6 smallest eigenvalue -5.340004e-07 p 0 error 1 msg Covariance matrix not positive semidefinite 
digits 3 smallest eigenvalue -8.239752e-05 p 0 error 1 msg Covariance matrix not positive semidefinite 
qcc 2.7 
Cpm 0.6647109 0.5413608 0.7878209 | limits with df 55.55556 : 0.5413608 0.7878209 
Cpm 0.6647109 0.5413608 0.7878209 | limits with df 277.7778 : 0.6094396 0.7199219 
ca 0.72 
[1] "a:1" "a:2" "a:3" "b:1" "b:2" "s:1" "s:2" "s:3"
sv 0.7931579 0.7071068 0.6090161 
              [,1]       [,2]          [,3]
[1,]  0.000000e+00  1.2247449  0.000000e+00
[2,] -1.023962e+00 -0.8164966  7.862363e-01
[3,]  1.023962e+00 -0.8164966 -7.862363e-01
[4,] -7.931579e-01  0.0000000 -6.090161e-01
[5,]  7.931579e-01  0.0000000  6.090161e-01
[6,]  1.942890e-16  0.8660254  3.330669e-16
[7,] -8.121639e-01 -0.5773503  4.788306e-01
[8,]  8.121639e-01 -0.5773503 -4.788306e-01
              [,1]      [,2]          [,3]
[1,]  0.000000e+00  1.732051  0.000000e+00
[2,] -1.290994e+00 -1.154701  1.290994e+00
[3,]  1.290994e+00 -1.154701 -1.290994e+00
[4,] -1.000000e+00  0.000000 -1.000000e+00
[5,]  1.000000e+00  0.000000  1.000000e+00
[6,]  3.088368e-16  1.732051  8.979952e-16
[7,] -1.290994e+00 -1.154701  1.290994e+00
[8,]  1.290994e+00 -1.154701 -1.290994e+00
classInt 0.4.11 
n left out: 0 2.5 6 | n = 2: 0 2.5 6 
interactions 1.2.0 
weights times 0.05 modx values -0.7736276 0.0009433717 0.7755143 slopes 0.4714394 1.000187 1.528935 
weights times 1 modx values -0.7091047 0.0009433717 0.7109914 slopes 0.5154849 1.000187 1.484889 
weights times 10 modx values -0.7064347 0.0009433717 0.7083215 slopes 0.5173075 1.000187 1.483067 
mcr 1.3.3.1 
unit 1 / 1 slope 1 NA 0.6746211 1.55618 intercept in the first unit 3 NA -28.7528 17.34053 
unit 1 / 10 slope 1 NA 0.6746211 1.55618 intercept in the first unit 3 NA -28.7528 17.34053 

```

</details>

<details><summary>J3/02-glmer-weight0-gamma</summary>

**J3/02-glmer-weight0-gamma.R**

```
# M7: sigma, BIC and nobs of a glmer with rows of weight 0; M6: Gamma with the inverse link and PIRLS
suppressMessages(library(lme4))
set.seed(5)
g <- factor(rep(1:6, each = 8)); x <- runif(48, 0, 3); b <- rnorm(6, 0, 0.3)
y <- rgamma(48, 8, 8 / exp(0.5 + 0.3 * x + b[g])); w <- rep(1, 48); w[seq(3, 48, 5)] <- 0
d <- data.frame(y, x, g, w)
show <- function(tag, m) cat(tag, "sigma", format(sigma(m), digits = 8), "theta", format(getME(m, "theta"), digits = 6), "logLik", format(logLik(m), digits = 8), "nobs", nobs(m), "BIC", format(BIC(m), digits = 8), "SE", format(coef(summary(m))[, 2], digits = 6), "\n")
run <- function(tag, e) tryCatch(show(tag, suppressWarnings(e)), error = function(err) cat(tag, "ERROR", conditionMessage(err), "\n"))
run("gamma w0", glmer(y ~ x + (1 | g), d, Gamma("log"), weights = w))
run("gamma removed", glmer(y ~ x + (1 | g), d[d$w > 0, ], Gamma("log"), weights = w))
d$k <- rpois(48, d$y)
run("poisson w0", glmer(k ~ x + (1 | g), d, poisson, weights = w))
run("poisson removed", glmer(k ~ x + (1 | g), d[d$w > 0, ], poisson, weights = w))
fails <- 0
for (i in 1:40) {
  set.seed(100 + i)
  g <- factor(rep(1:6, 6)); x <- runif(36, 0, 3); b <- rnorm(6, 0, 0.1)
  y <- round(rgamma(36, 16, 16 * (0.4 + 0.3 * x + b[g])), 3)
  r <- tryCatch({ suppressWarnings(glmer(y ~ x + (1 | g), data.frame(y, x, g), Gamma)); "ok" }, error = function(e) conditionMessage(e))
  if (r != "ok") { fails <- fails + 1; cat(i, r, "\n") }
}
cat("Gamma inverse: failures", fails, "of 40\n")

```

**J3/02-glmer-weight0-gamma.txt**

```
gamma w0 sigma 0.30925685 theta 0.751059 logLik -52.423874 nobs 48 BIC 120.33255 SE 0.2228824 0.0669269 
gamma removed sigma 0.34757469 theta 0.751059 logLik -52.423874 nobs 38 BIC 119.39809 SE 0.2228824 0.0669269 
poisson w0 sigma 1 theta 0.40449 logLik -80.204758 nobs 48 BIC 172.02312 SE 0.268177 0.125544 
poisson removed sigma 1 theta 0.40449 logLik -80.204758 nobs 38 BIC 171.32228 SE 0.268177 0.125544 
1 PIRLS loop resulted in NaN value 
2 PIRLS loop resulted in NaN value 
19 PIRLS loop resulted in NaN value 
23 PIRLS loop resulted in NaN value 
36 PIRLS loop resulted in NaN value 
Gamma inverse: failures 5 of 40

```

</details>

<details><summary>J3/04-singular-units2</summary>

**J3/04-singular-units2.R**

```
# M5: does isSingular() and the choice of the standard errors of glmer depend on the unit of a random-slope covariate?
suppressMessages(library(lme4))
set.seed(7)
g <- factor(rep(1:8, each = 8)); x <- rep(seq(0, 1.75, 0.25), 8)
b <- rnorm(8, 0, 0.3); s <- rnorm(8, 0, 0.4)
y <- rpois(64, exp(0.5 + 0.3 * x + b[g] + s[g] * x))
cat("y <-", y, "\n")
for (k in c(1, 1e3, 1e4)) {
  d <- data.frame(y, x = x * k, g)
  m <- suppressWarnings(glmer(y ~ x + (x || g), d, poisson, control = glmerControl(optimizer = "bobyqa")))
  cat("unit", k, "theta", format(getME(m, "theta"), digits = 6), "logLik", format(logLik(m), digits = 10), "singular", isSingular(m),
      "SE*unit", format(coef(summary(m))[2, 2] * k, digits = 6),
      "RX", format(sqrt(diag(as.matrix(vcov(m, use.hessian = FALSE))))[2] * k, digits = 6), "\n")
}
z <- 1 + 0.3 * x + b[g] * 3 + s[g] * 3 * x + rnorm(64)
for (k in c(1, 1e3, 1e4, 1e5)) {
  d <- data.frame(z, x = x * k, g)
  m <- suppressWarnings(lmer(z ~ x + (x || g), d))
  cat("lmer unit", k, "theta", format(getME(m, "theta"), digits = 6), "singular", isSingular(m), "\n")
}

```

**J3/04-singular-units2.txt**

```
y <- 2 2 3 6 5 7 8 6 2 1 3 2 6 4 3 12 3 4 2 3 3 3 3 2 0 1 2 3 4 8 14 16 1 1 1 3 3 6 10 11 1 1 1 2 4 4 4 1 3 2 1 2 8 7 9 21 2 1 3 1 2 3 3 3 
unit 1 theta 0.000000 0.341404 logLik -126.1869318 singular TRUE SE*unit 0.171187 RX 0.171187 
unit 1000 theta 0.103647102 0.000346722 logLik -126.3398459 singular FALSE SE*unit 0.174413 RX 0.172645 
unit 10000 theta 3.40767e-01 3.98503e-05 logLik -127.6870033 singular TRUE SE*unit 0.186418 RX 0.186418 
lmer unit 1 theta 1.41112 2.08622 singular FALSE 
lmer unit 1000 theta 0.95722974 0.00186523 singular FALSE 
lmer unit 10000 theta 0.909935821 0.000641128 singular FALSE 
lmer unit 1e+05 theta 9.01454e-01 5.35168e-05 singular TRUE 

```

</details>

<details><summary>J4/03-rlm-weight0</summary>

**J4/03-rlm-weight0.R**

```
# R5 again: the weights as columns of the data (02's wrapper hid them from rlm)
options(warn = 1)
show <- function(tag, e) { r <- tryCatch(e, error = function(x) paste("ERROR", conditionMessage(x))); cat("##", tag, "\n"); print(r, digits = 10) }
library(MASS)
x <- 1:10; y <- c(2.1,3.9,6.3,7.8,10.4,11.9,14.6,15.7,18.2,25)
d <- data.frame(x = c(x, 3,5,7,8,2,4), y = c(y, 50,0,1,2,3,4), w = rep(c(1, 0), c(10, 6)))
g <- function(r) list(coef = summary(r)$coefficients, s = r$s, stddev = summary(r)$stddev, w = r$w, df = summary(r)$df)
show("inv, 6 rows of weight 0", g(rlm(y ~ x, d, weights = w)))
show("case, 6 rows of weight 0", g(rlm(y ~ x, d, weights = w, wt.method = "case")))
show("inv proposal 2, 6 rows of weight 0", g(rlm(y ~ x, d, weights = w, scale.est = "proposal 2")))
show("inv proposal 2 Huber, 6 rows of weight 0", g(rlm(y ~ x, d, weights = w, scale.est = "Huber")))
show("MM 6 rows of weight 0", { set.seed(1); g(rlm(y ~ x, d, weights = w, method = "MM")) })
show("inv, 6 rows of weight 1e-12", g(rlm(y ~ x, d, weights = pmax(w, 1e-12))))

```

**J4/03-rlm-weight0.txt**

```
## inv, 6 rows of weight 0 
$coef
                     Value    Std. Error       t value
(Intercept) -0.06228916952 0.21119220015 -0.2949406724
x            2.04635351659 0.03403670494 60.1219630441

$s
[1] 0.2115545271

$stddev
[1] 0.3091537253

$w
 [1] 1.00000000000 1.00000000000 1.00000000000 0.88058491724 1.00000000000
 [6] 0.90078108445 0.84248479298 0.46750453782 1.00000000000 0.06187543966
[11] 1.00000000000 1.00000000000 1.00000000000 1.00000000000 1.00000000000
[16] 1.00000000000

$df
[1]  2 14  2

## case, 6 rows of weight 0 
$coef
                    Value    Std. Error       t value
(Intercept) -0.1242073569 0.33514771361 -0.3706048166
x            2.0593161965 0.05401394479 38.1256396725

$s
           3 
0.4106202825 

$stddev
[1] 0.4906060172

$w
 [1] 1.0000000000 1.0000000000 1.0000000000 1.0000000000 1.0000000000
 [6] 1.0000000000 1.0000000000 0.8478897415 1.0000000000 0.1219237289
[11] 0.0000000000 0.0000000000 0.0000000000 0.0000000000 0.0000000000
[16] 0.0000000000

$df
[1] 2 8 2

## inv proposal 2, 6 rows of weight 0 
$coef
                     Value    Std. Error       t value
(Intercept) -0.09056028927 0.18526352009 -0.4888187875
x            2.05201633106 0.02985791978 68.7260313628

$s
[1] 0.2765283571

$stddev
[1] 0.2711980242

$w
 [1] 1.00000000000 1.00000000000 1.00000000000 1.00000000000 1.00000000000
 [6] 1.00000000000 1.00000000000 0.59438486842 1.00000000000 0.08138275346
[11] 1.00000000000 1.00000000000 1.00000000000 1.00000000000 1.00000000000
[16] 1.00000000000

$df
[1]  2 14  2

## inv proposal 2 Huber, 6 rows of weight 0 
$coef
                     Value    Std. Error       t value
(Intercept) -0.09056028927 0.18526352009 -0.4888187875
x            2.05201633106 0.02985791978 68.7260313628

$s
[1] 0.2765283571

$stddev
[1] 0.2711980242

$w
 [1] 1.00000000000 1.00000000000 1.00000000000 1.00000000000 1.00000000000
 [6] 1.00000000000 1.00000000000 0.59438486842 1.00000000000 0.08138275346
[11] 1.00000000000 1.00000000000 1.00000000000 1.00000000000 1.00000000000
[16] 1.00000000000

$df
[1]  2 14  2

## MM 6 rows of weight 0 
$coef
                    Value     Std. Error       t value
(Intercept) 0.02957799656 0.013971619875   2.117005531
x           2.08010550086 0.002251730428 923.780873157

$s
[1] 0.04585110823

$stddev
[1] 0.02045235728

$w
 [1] 0.9959723938 0.0000000000 0.9610698205 0.0000000000 0.9610698205
 [6] 0.0000000000 0.9959723938 0.0000000000 0.0000000000 0.0000000000
[11] 1.0000000000 1.0000000000 1.0000000000 1.0000000000 1.0000000000
[16] 1.0000000000

$df
[1]  2 14  2

## inv, 6 rows of weight 1e-12 
$coef
                    Value    Std. Error       t value
(Intercept) -0.0622891695 0.21119220060 -0.2949406717
x            2.0463535166 0.03403670501 60.1219629158

$s
[1] 0.2115545271

$stddev
[1] 0.309153726

$w
 [1] 1.00000000000 1.00000000000 1.00000000000 0.88058491720 1.00000000000
 [6] 0.90078108444 0.84248479292 0.46750453782 1.00000000000 0.06187543966
[11] 1.00000000000 1.00000000000 1.00000000000 1.00000000000 1.00000000000
[16] 1.00000000000

$df
[1]  2 14  2


```

</details>

<details><summary>J9/04-qcc-np</summary>

**J9/04-qcc-np.R**

```
# np chart, equal calibration sizes, new groups of another size (P11): center, limits and violating runs of qcc
library(qcc)
q <- qcc(c(5,7,6,4,8,6,5,7,6,6), type = "np", sizes = 50, newdata = c(12,11,13,12,10,14,12,11,13,3), newsizes = c(rep(100, 9), 30), plot = FALSE)
print(q$center)
print(unname(q$limits))
print(q$violations)

```

**J9/04-qcc-np.txt**

```
Package 'qcc' version 2.7
Type 'citation("qcc")' for citing this R package in publications.
[1] 6
          [,1]     [,2]
 [1,] 0.000000 12.27821
 [2,] 0.000000 12.27821
 [3,] 0.000000 12.27821
 [4,] 0.000000 12.27821
 [5,] 0.000000 12.27821
 [6,] 0.000000 12.27821
 [7,] 0.000000 12.27821
 [8,] 0.000000 12.27821
 [9,] 0.000000 12.27821
[10,] 0.000000 12.27821
[11,] 0.000000 14.87873
[12,] 0.000000 14.87873
[13,] 0.000000 14.87873
[14,] 0.000000 14.87873
[15,] 0.000000 14.87873
[16,] 0.000000 14.87873
[17,] 0.000000 14.87873
[18,] 0.000000 14.87873
[19,] 0.000000 14.87873
[20,] 1.136918 10.86308
$beyond.limits
integer(0)

$violating.runs
[1] 17 18 19


```

</details>

<details><summary>J10/03-metafor</summary>

**J10/03-metafor.R**

```
# M2, M3, M6, M8, M9: what metafor and stats give
suppressMessages(library(metafor))
try1 <- function(tag, e) cat(tag, ":", tryCatch(withCallingHandlers(paste(format(e, digits = 10), collapse = " "), warning = function(w) { cat(tag, "WARNING", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }), error = function(err) paste("ERROR", conditionMessage(err))), "\n")
yi <- c(0.17023794760393351, 0.14434270274355193, -0.023182466300334503, 0.23223790260190771, -0.38653267654698487)
vi <- c(0.09072543651313722, 0.10117420469101349, 0.20761804550948662, 0.0375056460907155, 0.0008851935443619762)
r <- rma(yi, vi, method = "ML"); try1("M2 ML tau2 b ll", c(r$tau2, r$beta, logLik(r)))
r <- rma(yi, vi, method = "ML", control = list(tau2.init = 0.05)); try1("M2 ML from 0.05", c(r$tau2, r$beta, logLik(r)))
# M1
x <- c(1.2e6, 3.4e6, 5e5, 8.1e6, 6.7e7); v5 <- rep(0.1, 5)
try1("M1 raw QM", rma(yi, v5, mods = ~x)$QM); try1("M1 /1e6 QM", rma(yi, v5, mods = ~I(x / 1e6))$QM)
# M3
x <- 1:6; y6 <- c(0.2, 0.5, 0.4, 0.9, 1.1, 1); v6 <- c(0.1, 0.2, 0.1, 0.3, 0.1, 0.2); q <- c(1, 0, 2, 1, 0, 3)
r <- rma(y6, v6, mods = cbind(x, x2 = 2 * x)); try1("M3 newmods 1 value", predict(r, newmods = 5)$pred); try1("M3 newmods row of 2", predict(r, newmods = cbind(5, 10))$pred); try1("M3 newmods c(5,10)", predict(r, newmods = c(5, 10))$pred)
r <- rma(y6, v6, mods = cbind(x, x2 = 2 * x, q)); try1("M3 three, 2 values", predict(r, newmods = cbind(5, 3))$pred); try1("M3 three, row of 3", predict(r, newmods = cbind(5, 10, 3))$pred); try1("M3 names", names(coef(r)))
r <- rma(y6, v6, mods = cbind(x, q)); try1("M3 full, intercept not 1", predict(r, newmods = cbind(5, 10, 3))$pred); try1("M3 full, with 1", predict(r, newmods = cbind(1, 5, 3))$pred)
# M6
for (m in c("EE", "REML")) {
  r <- rma(y6, v6, mods = cbind(1, x, q), intercept = FALSE, method = m); try1(paste("M6 1,x,q", m), c(r$QM, r[["QMdf"]][1], r$R2, r$int.incl))
  r <- rma(y6, v6, mods = cbind(x, 1, q), intercept = FALSE, method = m); try1(paste("M6 x,1,q", m), c(r$QM, r[["QMdf"]][1], r$R2, r$int.incl))
}
# M8
r <- rma(rep(0.5, 4), rep(0.1, 4), mods = cbind(1:4), intercept = FALSE, method = "EE"); try1("M8 QE QEp", c(r$QE, r$QEp))
r <- rma(rep(0.5, 4), rep(0.01, 4), mods = cbind(1:4), intercept = FALSE, method = "DL"); try1("M8 DL tau2", r$tau2)
r <- rma(rep(0.5, 4), rep(0.01, 4), mods = cbind(1:4), intercept = FALSE, method = "PM"); try1("M8 PM tau2", r$tau2)
# M9
x <- 1:8; y <- 2 * x; y[5] <- 80; f <- lm(y ~ x); try1("M9 rstudent", rstudent(f)); try1("M9 sigma", influence(f)$sigma)
y <- 0.1 * x + 0.3; y[4] <- y[4] + 5; f <- lm(y ~ x); try1("M9b rstudent", rstudent(f)); try1("M9b sigma", influence(f)$sigma)
try1("M9b is.inf", influence.measures(f)$is.inf[4, ]); try1("M9b row", influence.measures(f)$infmat[4, ])

```

**J10/03-metafor.txt**

```
M2 ML tau2 b ll :  0.0000000000 -0.3614648939 -4.4587713320 
M2 ML from 0.05 :  0.05933465185 -0.04759066513 -1.13118424912 
M1 raw QM : 1.986606408 
M1 /1e6 QM : 1.986606408 
Warning message:
Redundant predictors dropped from the model. 
M3 newmods 1 value : 0.9625 
M3 newmods row of 2 : 1.90625 
M3 newmods c(5,10) : 0.96250 1.93125 
Warning message:
Redundant predictors dropped from the model. 
M3 three, 2 values : 0.7527845036 
M3 three, row of 3 : 2.138983051 
M3 names : intrcpt x       q       
M3 full, intercept not 1 : 2.138983051 
M3 full, with 1 : 0.7527845036 
M6 1,x,q EE :  5.499529708  2.000000000 97.066039617  1.000000000 
M6 x,1,q EE :  5.499529708  2.000000000 97.066039617  1.000000000 
M6 1,x,q REML :   5.499529708   2.000000000 100.000000000   1.000000000 
M6 x,1,q REML :   5.499529708   2.000000000 100.000000000   1.000000000 
M8 QE QEp : 0 1 
M8 DL tau2 : 0 
M8 PM tau2 : 0 
M9 rstudent : -0.2635231383 -0.2700176783 -0.2858655774 -0.3092257712           NaN -0.3836000370 -0.4441233667 -0.5383819021 
M9 sigma : 28.98275349 28.97285332 28.94772900 28.90821564  0.00000000 28.76315074 28.62419016 28.37252192 
M9b rstudent : -5.383819021e-01 -4.441233667e-01 -3.836000370e-01  1.748625025e+08 -3.092257712e-01 -2.858655774e-01 -2.700176783e-01 -2.635231383e-01 
M9b sigma : 2.026608708e+00 2.044585011e+00 2.054510767e+00 2.665600750e-08 2.064872546e+00 2.067694929e+00 2.069489523e+00 2.070196678e+00 
M9b is.inf :  TRUE  TRUE  TRUE FALSE FALSE FALSE 
M9b row :  4.298742493e+07 -1.447172368e+07  6.787840082e+07  4.430698201e-32  4.520547945e-01  1.309523810e-01 

```

</details>

<details><summary>J6/05-more</summary>

**J6/05-more.R**

```
options(digits = 10, warn = 1)
suppressPackageStartupMessages(library(forecast))
t1 <- function(label, e) { cat("##", label, "\n"); r <- tryCatch(e, error = function(z) cat("ERROR", conditionMessage(z), "\n")); invisible(r) }
x <- as.numeric(lh)
t1("ses simple", { f <- ses(x, initial = "simple", h = 2, level = 95); print(f$model$sigma2); print(f$model$par); print(f$lower); print(f$upper); print(sum((x - fitted(f))^2)) })
y <- x[1:20]; y[c(3, 7, 8, 13)] <- NA
f <- naive(ts(y)); print(residuals(f)); print(accuracy(f))
print(acf(residuals(f), na.action = na.pass, plot = FALSE)$acf[2])
library(Ckmeans.1d.dp)
u <- c(1,2,3,10,11,12,20,21,22,5,15,16,25,30); w <- c(1,2,3,1,2,3,1,2,3,0,0,0,0,0)
for (k in 1:3) {
  set.seed(k); u <- round(runif(9, 0, 30), 1); w <- sample(1:3, 9, TRUE); z <- round(runif(5, 0, 30), 1)
  cat("data", format(u, nsmall = 1), "|", w, "|", format(z, nsmall = 1), "\n")
  a <- Ckmeans.1d.dp(c(u, z), c(1, 6), c(w, rep(0, 5))); b <- Ckmeans.1d.dp(u, c(1, 6), w)
  print(length(a$size)); print(length(b$size)); print(a$BIC); print(b$BIC)
}

```

**J6/05-more.txt**

```
## ses simple 
[1] 0.2471606705
       alpha            l 
0.9450836155 2.4000000000 
Time Series:
Start = 49 
End = 50 
Frequency = 1 
             95%
[1,] 1.932086350
[2,] 1.565779853
Time Series:
Start = 49 
End = 50 
Frequency = 1 
             95%
[1,] 3.880888585
[2,] 4.247195082
[1] 11.86371218
Time Series:
Start = 1 
End = 20 
Frequency = 1 
 [1]   NA  0.0   NA -0.2 -0.1 -0.6   NA   NA  1.0 -0.5 -0.1 -0.2   NA  0.1  1.4
[16]  0.0 -0.5 -0.5  0.0 -0.3
                         ME        RMSE          MAE          MPE        MAPE
Training set -0.03333333333 0.533541626 0.3666666667 -4.240692467 16.14809987
                    MASE           ACF1
Training set 1.047619048 0.007510449321
[1] 0.007510449321
data  8.0 11.2 17.2 27.2  6.1 27.0 28.3 19.8 18.9 | 2 3 3 1 1 1 2 2 2 | 11.4 23.3 28.0  6.4 19.6 
[1] 3
[1] 3
         k=1          k=2          k=3          k=4          k=5          k=6 
-120.6923801 -125.7696392 -113.7929417 -114.8299219 -123.9854056 -132.5092550 
         k=1          k=2          k=3          k=4          k=5          k=6 
-120.7602531 -125.9996981 -114.5510569 -124.6254900 -133.6715227 -142.4225217 
data  5.5 21.1 17.2  5.0 28.3 28.3  3.9 25.0 14.0 | 1 1 2 3 1 3 2 2 3 | 11.6 25.1  4.5 10.4 14.7 
[1] 3
[1] 3
         k=1          k=2          k=3          k=4          k=5          k=6 
-137.3895630 -141.4186013 -124.8965322 -125.0893683 -127.9349200 -132.3804842 
         k=1          k=2          k=3          k=4          k=5          k=6 
-137.4614284 -141.4486964 -125.5850949 -126.3553215 -137.4274364 -146.6607236 
data  5.0 24.2 11.5  9.8 18.1 18.1  3.7  8.8 17.3 | 2 3 1 2 1 1 1 1 1 | 18.0 27.3 16.8 22.7 11.4 
[1] 5
[1] 1
         k=1          k=2          k=3          k=4          k=5          k=6 
-93.74398758 -96.03468172 -81.07566912 -81.32500737 -80.18075314 -89.96141807 
          k=1           k=2           k=3           k=4           k=5 
 -93.79589039  -96.20227250  -99.90435531 -100.33687802 -107.92302656 
          k=6 
-117.70200795 

```

</details>

<details><summary>B/01-ranks</summary>

**B/01-ranks.R**

```
# manyOneUTest, pageTest, quadeTest, williamsTest: outputs of public calls
suppressPackageStartupMessages(library(PMCMRplus))
x <- c(1:10, 11, 12, 13, 14, 15)
g <- factor(c(rep("a", 10), rep("b", 2), rep("c", 3)))
for (alt in c("two.sided", "greater", "less")) {
  r <- manyOneUTest(x, g, alternative = alt)
  cat("manyOneU", alt, "z", format(r$statistic, digits = 6), "p", format(r$p.value, digits = 6), "\n")
}
y <- matrix(c(1,2,3, 2,1,3, 1,3,2, 1,2,3, 3,1,2), ncol = 3, byrow = TRUE)
for (m in list(y, y[, 3:1], matrix(c(1,2,3, 3,2,1), ncol = 3, byrow = TRUE))) {
  for (alt in c("two.sided", "greater", "less")) {
    r <- pageTest(m, alternative = alt)
    cat("PageL", alt, "L", r$estimate, "z", format(r$statistic, digits = 6), "p", format(r$p.value, digits = 6), "\n")
  }
}
q <- quade.test(matrix(5, 10, 3))
cat("quade all tied", q$statistic, q$parameter, q$p.value, "\n")
q <- quade.test(matrix(c(1,1,1, 2,2,2), ncol = 3, byrow = TRUE))
cat("quade tied 2 blocks", q$statistic, q$p.value, "\n")
r <- williamsTest(c(1,1.1,5,5.1,9,9.1), factor(c(0,0,1,1,2,2)))
print(r$statistic); print(r$crit.value)

```

**B/01-ranks.out**

```
manyOneU two.sided z -2.14834 -2.53546 p 0.0618045 0.0222018 
manyOneU greater z -2.14834 -2.53546 p 0.999273 0.999876 
manyOneU less z -2.14834 -2.53546 p 0.0309594 0.0111054 
PageL two.sided L 65 z 1.42302 p 0.154729 
PageL greater L 65 z 1.42302 p 0.0773645 
PageL less L 65 z 1.42302 p 0.922636 
PageL two.sided L 55 z -1.73925 p 0.0819903 
PageL greater L 55 z -1.73925 p 0.959005 
PageL less L 55 z -1.73925 p 0.0409952 
PageL two.sided L 24 z -0.25 p 0.802587 
PageL greater L 24 z -0.25 p 0.598706 
PageL less L 24 z -0.25 p 0.401294 
quade all tied NaN NA NA 9.922903e-08 
quade tied 2 blocks NaN 0.1666667 
          ctr
mu1  56.56854
mu2 113.13708
         ctr
mu1 2.353363
mu2       NA

```

</details>

<details><summary>I/dunnett</summary>

**I/dunnett.R**

```
suppressMessages({library(PMCMRplus); library(multcomp); library(mvtnorm)})
show <- function(x, g) {
  set.seed(1)
  g <- factor(g)
  a <- dunnettTest(x, g)
  print(a$p.value, digits = 8)
  fit <- aov(x ~ g)
  h <- summary(glht(fit, linfct = mcp(g = "Dunnett")))
  print(as.numeric(h$test$pvalues), digits = 8)
  print(as.numeric(h$test$tstat), digits = 8)
}
x <- c(0.9,1.4,0.2,1.8,1.1,0.4,2.0,1.3,0.7,1.0,1.6,0.5,1.2,0.8)
show(x, rep(c("a","b","c"), length.out = 14))
x2 <- c(5.1,4.8,5.5,5.0,4.6, 5.2,4.9,5.6,5.3,4.7, 5.4,5.0,5.2,5.1)
show(x2, rep(c("a","b","c"), c(5,5,4)))
x3 <- c(5.0,5.2,4.8,5.0, 5.01,5.2,4.8,5.0, 5.0,5.21,4.8,5.0)
show(x3, rep(c("a","b","c"), each = 4))

```

**I/dunnett.out**

```
             a
b 0.8386532569
c 0.0055885416
[1] 0.7772028745 0.0055865742
[1] -0.60553007 -3.79240200
           a
b 0.74625925
c 0.64804670
[1] 0.70463393 0.62157633
[1] 0.72008230 0.84862513
  a
b 1
c 1
[1] 0.99966136 0.99966136
[1] 0.02146584 0.02146584

```

</details>
