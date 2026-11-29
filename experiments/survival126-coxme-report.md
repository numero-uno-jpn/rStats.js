# A report to coxme's maintainer (draft, revised)

To: Terry M. Therneau <therneau.terry@mayo.edu> (coxme's DESCRIPTION has no BugReports or URL field; the maintainer's
address is the channel). The user sends it. Revised after an outside review (2026-11-29): the cause is not asserted,
the same convergence settings are used for every fit, and the maintainer is asked whether a different approximation
is intended. The reproduction is `experiments/survival126-coxme-report2.R` and its output
`experiments/survival126-coxme-report2.txt` (the first version, with default convergence settings, is
`survival126-coxme-report.R` / `.txt`).

---

**Subject:** coxme 2.2.22: penalized df of correlated random intercepts and slopes with the sparse approximation

Dear Dr. Therneau,

While validating an independent implementation against coxme, I found a discrepancy in the penalized degrees of
freedom (`fit$df[2]`) for a model with correlated random intercepts and slopes when the sparse approximation is used
(the default `sparse = c(50, .02)`, on a grouping with 80 levels).

Specifically, `fit$df[2]` does not agree with the effective degrees of freedom computed from the fit's own variance
matrix and the random-effects penalty,

    df = (p + q) - tr(V_bb Sigma^{-1}),

where V_bb is the random-effects block of `fit$variance` and Sigma^{-1} is the inverse covariance matrix of the random
effects. The same calculation agrees with `fit$df[2]` to all displayed digits when the sparse approximation is
disabled, and also for a sparse fit with random intercepts only. This makes me suspect a problem specific to sparse
terms with several correlated random coefficients per grouping level.

The following example reproduces it (R 4.6.2, coxme 2.2.22, bdsmatrix 1.3.7). The variances are fixed with `vfixed`
(variances 0.2 and 0.3, correlation 0.1), and every fit uses the same tight convergence settings (`eps = 1e-13`,
`iter.max = 200`; coxme.control then warns "For numerical accuracy, tolerance should be < eps", which does not change
the comparison: the default settings give the same picture, sparse df 60.08515 against a trace of 60.29974):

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
tracedf <- function(f) {
  V <- as.matrix(f$variance)
  (p + q) - sum(V[1:q, 1:q] * P)
}
fs <- coxme(Surv(time, status) ~ x + (1 + x | g1), data = d, vfixed = list(c(v1, r, v2)), eps = 1e-13, iter.max = 200)
fd <- coxme(Surv(time, status) ~ x + (1 + x | g1), data = d, vfixed = list(c(v1, r, v2)), sparse = c(1000, 0.02),
  eps = 1e-13, iter.max = 200)
fi <- coxme(Surv(time, status) ~ x + (1 | g1), data = d, vfixed = 0.2, eps = 1e-13, iter.max = 200)
rbind(
  sparse = c(df = fs$df[2], trace = tracedf(fs)),
  dense = c(df = fd$df[2], trace = tracedf(fd)),
  intercept = c(df = fi$df[2], trace = 81 - sum(diag(as.matrix(fi$variance))[1:80]) / 0.2)
)
```

Output:

```
                     df         trace
sparse    60.0851738826 60.2997603116
dense     60.1439653271 60.1439653271
intercept 31.6167248779 31.6167248779
```

Some additional observations:

- Rebuilding the information matrix from `fit$hmat` (its L D L' factorization) and inverting it gives the same trace as
  `fit$variance`, so the discrepancy does not seem to come from an inconsistency between the reported variance matrix
  and the information matrix.
- Using only the diagonal elements of the random-effects variance and penalty matrices gives about 59.846, which does
  not explain the reported `df[2]` either.
- The discrepancy reaches the penalized row of the printed summary, whose p-value, AIC and BIC depend on `df[2]`: for
  the example above the printout shows 60.09 penalized degrees of freedom, whereas the trace gives about 60.30. The
  log-likelihoods, the coefficient estimates and the integrated row are not affected.
- The assumed ordering of the penalty matrix (all intercepts, then all slopes) is supported by the dense fit, for which
  the trace agrees with `df[2]` to all displayed digits.

Could you please check whether the computation of `df[2]` for sparse terms with several correlated random coefficients
per grouping level is working as intended? In particular, I would like to know whether the sparse calculation is meant
to evaluate the same quantity, (p + q) - tr(V_bb Sigma^{-1}), or whether a different approximation is deliberately used
in this case.

Thank you for coxme and survival.

Best regards,
(name)

---

日本語の要旨 (送るときは不要): 相関のある変量切片と傾きで、80 水準のグループに疎な近似がかかるとき、`df[2]` が当てはめ自身の
`fit$variance` と罰則から計算した (p + q) − tr(V_bb Σ⁻¹) と合わない (60.0852 と 60.2998)。密な当てはめと切片だけの疎な当てはめでは
全桁一致。印字の罰則付きの行の p 値・AIC・BIC に及ぶ。原因は断定せず、意図的な近似かどうかを尋ねる。外部 LLM のソースの調査
(ログ 8.5) と独立実装のライセンスの事情は書かない。修正版の出力は R 4.6.2 で流して確かめた (外部 LLM の示した密の値 60.1439653317
は収束条件を揃える前の値で、揃えると 60.1439653271)。
