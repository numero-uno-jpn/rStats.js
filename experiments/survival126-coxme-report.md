# A report to coxme's maintainer (draft)

To: Terry M. Therneau <therneau.terry@mayo.edu> (coxme's DESCRIPTION has no BugReports or URL field; the maintainer's
address is the channel). The user sends it; the reproduction is `experiments/survival126-coxme-report.R` and its
output `experiments/survival126-coxme-report.txt`.

---

**Subject:** coxme 2.2.22: penalized df of a correlated random intercept and slope with the sparse approximation

Dear Dr. Therneau,

While checking an independent implementation against coxme, I found that the penalized degrees of freedom
(`fit$df[2]`) of a fit with a correlated random intercept and slope on a grouping with 50 or more levels, where the
default sparse approximation (`sparse = c(50, .02)`) applies, do not agree with the trace formula
(p + q) − tr(V_bb Σ⁻¹) computed from the fit's own variance matrix `fit$variance` and the penalty Σ⁻¹ of the random
effects. The same formula reproduces `df[2]` to all digits for the dense fit (`sparse = c(1000, .02)`) and for an
intercept-only fit with the sparse approximation, so I believe the difference is not intended.

The script below (R 4.6.2, coxme 2.2.22, bdsmatrix 1.3.7) fixes the variances with `vfixed` (variances 0.2 and 0.3,
correlation 0.1) and compares `df[2]` with the trace:

```r
library(coxme)
set.seed(11)
n <- 400
d <- data.frame(g1 = sample(1:80, n, replace = TRUE), g2 = sample(1:60, n, replace = TRUE), s = rep(1:2, n / 2),
  x = rnorm(n))
d$time <- rexp(n, exp(0.4 * d$x + rnorm(80, sd = 0.4)[d$g1] + rnorm(60, sd = 0.3)[d$g2] + d$x * rnorm(80, sd = 0.3)[d$g1]))
d$status <- rbinom(n, 1, 0.75)
v1 <- 0.2; v2 <- 0.3; r <- 0.1
S <- matrix(c(v1, r * sqrt(v1 * v2), r * sqrt(v1 * v2), v2), 2)
Si <- solve(S)
q <- 160; p <- 1
P <- matrix(0, q, q)
for (l in 1:80) { i <- c(l, 80 + l); P[i, i] <- Si }   # intercepts 1..80, slopes 81..160
tracedf <- function(f) { V <- as.matrix(f$variance); (p + q) - sum(V[1:q, 1:q] * P) }
fs <- coxme(Surv(time, status) ~ x + (1 + x | g1), data = d, vfixed = list(c(v1, r, v2)))
fd <- coxme(Surv(time, status) ~ x + (1 + x | g1), data = d, vfixed = list(c(v1, r, v2)), sparse = c(1000, 0.02))
fi <- coxme(Surv(time, status) ~ x + (1 | g1), data = d, vfixed = 0.2)
rbind(sparse = c(df = fs$df[2], trace = tracedf(fs)),
      dense = c(df = fd$df[2], trace = tracedf(fd)),
      intercept = c(df = fi$df[2], trace = 81 - sum(diag(as.matrix(fi$variance))[1:80]) / 0.2))
```

Output:

```
                     df         trace
sparse    60.0851502823 60.2997365843
dense     60.1439653317 60.1439653317
intercept 31.6167079508 31.6167079508
```

Some further observations:

- The inverse of the information rebuilt from `fit$hmat` (L D L') gives the same trace as `fit$variance` (60.29974;
  60.29976 with `eps = 1e-13`), so the variance and the factor are consistent with each other; only `df[2]` differs.
- Using only the diagonals of V_bb and Σ⁻¹ gives 59.846, which is not `df[2]` either.
- The difference reaches the printout: the penalized row's p-value, AIC and BIC use `df[2]` (the fit above prints
  60.09 df and AIC 43.73; with the trace they would be 60.30 df and AIC 43.30). The log-likelihoods, the coefficients
  and the integrated row are not affected.
- The ordering I assumed for Σ⁻¹ (all intercepts, then all slopes) is the one under which the dense fit's `df[2]`
  equals the trace to all digits.

Could you check whether the computation of `df[2]` for sparse terms with more than one random coefficient per level is
what you intended? Thank you for coxme and survival.

Best regards,
(name)

---

日本語の要旨 (送るときは不要): 相関のある変量切片と傾きで、50 水準以上のグループに疎な近似がかかるとき、`df[2]` が当てはめ自身の
`fit$variance` と罰則から計算した (p + q) − tr(V_bb Σ⁻¹) と合わない (60.0852 と 60.2997)。密な当てはめと切片だけの疎な当てはめでは
全桁一致。印字の罰則付きの行の p 値・AIC・BIC に及ぶ。外部 LLM のソースの調査 (ログ 8.5) は送らない (相手の内部の推測を書かず、
観測できる不整合だけを報告する)。
