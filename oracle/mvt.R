# Multivariate normal and t probabilities and equicoordinate quantiles (mvtnorm 1.4.2: pmvnorm, pmvt, qmvnorm, qmvt)
# for test/fixtures/mvt.json (1.34.0).
#
# mvtnorm's default algorithm (GenzBretz) is randomised beyond two dimensions, while rStats.js is deterministic and
# aims at an absolute error of 1e-6. So each case records
#   r:         R's own result with its default algorithm after set.seed(seed) (value and its error estimate), or R's
#              error message where R refuses the input;
#   reference: a value accurate far beyond 1e-6, with the method in referenceMethod:
#     "exact2"     mvtnorm in two dimensions (the bivariate normal, and the bivariate t for an integer df), which mvtnorm
#                  computes deterministically (error 1e-15; experiments/check134-B-mvt1.json);
#     "tvpack"     mvtnorm's TVPACK(abseps = 1e-14) for three dimensions with lower limits -Inf (normal, integer df);
#     "miwa"       mvtnorm's Miwa(steps = 4096) for the normal (deterministic; 2.5e-10 from GenzBretz(abseps = 1e-9)
#                  in experiments/check134-B-mvt1.json);
#     "equicorr"   an equicorrelated matrix (correlation rho >= 0): X_i = sqrt(rho) Z + sqrt(1 - rho) E_i, so that the
#                  probability is a one-dimensional integral over Z (normal) and a two-dimensional one over Z and
#                  s = sqrt(chi2_df / df) (t), by integrate() with rel.tol 1e-13 (inner, abs.tol 1e-17 for the t) and
#                  1e-12 (outer);
#     "singular"   a correlation of 1 in two dimensions: P(max(a) <= X <= min(b)), by pnorm or pt;
#   and for the quantiles the root of the reference probability by uniroot(tol = 1e-13).
source("/oracle/_common.R")
suppressPackageStartupMessages({ library(mvtnorm); library(jsonlite) })

s17 <- function(x) num2str(x)
mat17 <- function(m) lapply(seq_len(nrow(m)), function(i) s17(m[i, ]))
equi <- function(k, rho) { m <- matrix(rho, k, k); diag(m) <- 1; m }

# the references
eq_normal <- function(a, b, rho, abs.tol = 0) {
  if (rho == 0) return(prod(pnorm(b) - pnorm(a)))
  f <- function(z) vapply(z, function(zz) {
    prod(pnorm((b - sqrt(rho) * zz) / sqrt(1 - rho)) - pnorm((a - sqrt(rho) * zz) / sqrt(1 - rho))) * dnorm(zz)
  }, 0)
  integrate(f, -Inf, Inf, rel.tol = 1e-13, abs.tol = abs.tol, subdivisions = 2000L)$value
}
eq_t <- function(a, b, rho, df) {
  # the density of s = sqrt(chi2_df / df): 2 df s dchisq(df s^2, df)
  g <- function(s) vapply(s, function(ss) eq_normal(a * ss, b * ss, rho, abs.tol = 1e-17) * 2 * df * ss * dchisq(df * ss^2, df), 0)
  integrate(g, 0, Inf, rel.tol = 1e-12, abs.tol = 0, subdivisions = 2000L)$value
}
ref_prob <- function(method, lower, upper, corr, df = Inf) {
  switch(method,
    exact2 = if (is.finite(df)) as.numeric(pmvt(lower, upper, df = df, corr = corr)) else as.numeric(pmvnorm(lower, upper, corr = corr)),
    tvpack = if (is.finite(df)) as.numeric(pmvt(lower, upper, df = df, corr = corr, algorithm = TVPACK(abseps = 1e-14)))
             else as.numeric(pmvnorm(lower, upper, corr = corr, algorithm = TVPACK(abseps = 1e-14))),
    miwa = as.numeric(pmvnorm(lower, upper, corr = corr, algorithm = Miwa(steps = 4096))),
    equicorr = if (is.finite(df)) eq_t(lower, upper, corr[1, 2], df) else eq_normal(lower, upper, corr[1, 2]),
    singular = { lo <- max(lower); hi <- min(upper); if (hi <= lo) 0 else if (is.finite(df)) pt(hi, df) - pt(lo, df) else pnorm(hi) - pnorm(lo) })
}

# R's own call (default algorithm) after set.seed(seed); a refusal is recorded as its message
r_prob <- function(lower, upper, df, corr = NULL, sigma = NULL, seed = 1) {
  set.seed(seed)
  v <- tryCatch(
    if (is.finite(df)) pmvt(lower, upper, df = df, corr = corr, sigma = sigma) else pmvnorm(lower, upper, corr = corr, sigma = sigma),
    error = function(e) conditionMessage(e))
  if (is.character(v)) list(message = v) else list(value = s17(as.numeric(v)), error = s17(attr(v, "error")), seed = seed)
}

prob_case <- function(name, lower, upper, method, df = Inf, corr = NULL, sigma = NULL, options = NULL) {
  m <- if (is.null(corr)) cov2cor(sigma) else corr
  sd <- if (is.null(sigma)) rep(1, length(lower)) else sqrt(diag(sigma))
  ref <- ref_prob(method, lower / sd, upper / sd, m, df)
  out <- list(name = name, lower = s17(lower), upper = s17(upper))
  if (is.finite(df)) out$df <- s17(df)
  if (is.null(corr)) out$sigma <- mat17(sigma) else out$corr <- mat17(corr)
  if (!is.null(options)) out$options <- lapply(options, s17)
  out$r <- r_prob(lower, upper, df, corr, sigma)
  out$reference <- s17(ref)
  out$referenceMethod <- method
  out
}

R2 <- function(rho) matrix(c(1, rho, rho, 1), 2)
R3 <- matrix(c(1, 0.5, 0.3, 0.5, 1, -0.2, 0.3, -0.2, 1), 3)
R5 <- matrix(c(1, 0.6, 0.3, 0.1, -0.2,
               0.6, 1, 0.4, 0.2, 0,
               0.3, 0.4, 1, 0.5, 0.1,
               0.1, 0.2, 0.5, 1, 0.3,
               -0.2, 0, 0.1, 0.3, 1), 5)
stopifnot(min(eigen(R5)$values) > 0)
S3 <- diag(c(2, 1, 3)) %*% R3 %*% diag(c(2, 1, 3))
I <- Inf

pmvnorm_cases <- list(
  prob_case("2d rho 0.5", c(-1, -2), c(1.5, 0.5), "exact2", corr = R2(0.5)),
  prob_case("2d rho -0.7", c(-1, -2), c(1.5, 0.5), "exact2", corr = R2(-0.7)),
  prob_case("2d rho 0", c(-1.96, -1.96), c(1.96, 1.96), "exact2", corr = R2(0)),
  prob_case("2d rho 0.99 lower tail", c(-I, -I), c(0.3, 0.1), "exact2", corr = R2(0.99)),
  prob_case("2d rho -0.999", c(-I, -I), c(0.5, 0.5), "exact2", corr = R2(-0.999)),
  prob_case("2d upper tail", c(3, 3), c(I, I), "exact2", corr = R2(0.5)),
  prob_case("2d far tail", c(5, 5), c(I, I), "exact2", corr = R2(0.3)),
  prob_case("2d whole plane", c(-I, -I), c(I, I), "exact2", corr = R2(0.5)),
  prob_case("2d one infinite side", c(-I, 0), c(I, I), "exact2", corr = R2(0.8)),
  prob_case("3d lower tail", c(-I, -I, -I), c(1.5, 0.5, 2), "tvpack", corr = R3),
  prob_case("3d lower tail 2", c(-I, -I, -I), c(-1, 0, 0.5), "tvpack", corr = R3),
  prob_case("3d box", c(-1, -2, -1), c(1.5, 0.5, 2), "miwa", corr = R3),
  prob_case("5d box", c(-1, -1.5, -2, -0.5, -1), c(1, 2, 0.5, 1.5, 2.5), "miwa", corr = R5),
  prob_case("5d lower tail", rep(-I, 5), c(0.5, 1, 0, 1.5, 0.8), "miwa", corr = R5),
  prob_case("4d equicorrelated 0.5", rep(-2, 4), rep(2, 4), "equicorr", corr = equi(4, 0.5)),
  prob_case("10d equicorrelated 0.3", rep(-2.5, 10), rep(2.5, 10), "equicorr", corr = equi(10, 0.3)),
  prob_case("6d equicorrelated 0.9 lower", rep(-I, 6), rep(1, 6), "equicorr", corr = equi(6, 0.9)),
  prob_case("3d sigma", c(-2, -2, -4), c(3, 0.5, 6), "miwa", sigma = S3),
  prob_case("2d singular", c(-1, -0.5), c(1, 2), "singular", corr = R2(1)),
  prob_case("abseps 1e-3", c(-1, -1.5, -2, -0.5, -1), c(1, 2, 0.5, 1.5, 2.5), "miwa", corr = R5,
            options = list(abseps = 1e-3)),
  prob_case("maxpts 2000", c(-1, -1.5, -2, -0.5, -1), c(1, 2, 0.5, 1.5, 2.5), "miwa", corr = R5,
            options = list(maxpts = 2000)),
  prob_case("abseps 2e-7", c(-1, -2), c(1.5, 0.5), "exact2", corr = R2(0.5), options = list(abseps = 2e-7, maxpts = 1e6))
)

pmvt_cases <- list(
  prob_case("2d df 5 rho 0.5", c(-1, -2), c(1.5, 0.5), "exact2", df = 5, corr = R2(0.5)),
  prob_case("2d df 1 rho -0.4", c(-1, -2), c(1.5, 0.5), "exact2", df = 1, corr = R2(-0.4)),
  prob_case("2d df 3 upper tail", c(2, 2), c(I, I), "exact2", df = 3, corr = R2(0.6)),
  prob_case("2d df 30 box", c(-2, -2), c(2, 2), "exact2", df = 30, corr = R2(0.5)),
  prob_case("2d df 2 far tail", c(10, 10), c(I, I), "exact2", df = 2, corr = R2(0.2)),
  prob_case("2d df 10 example", c(-2, -2), c(2, 2), "exact2", df = 10, corr = R2(0.5)),
  prob_case("3d df 5 lower tail", c(-I, -I, -I), c(1.5, 0.5, 2), "tvpack", df = 5, corr = R3),
  prob_case("3d df 4 lower tail 2", c(-I, -I, -I), c(-1, 0, 0.5), "tvpack", df = 4, corr = R3),
  prob_case("4d df 6 equicorrelated", rep(-2, 4), rep(2, 4), "equicorr", df = 6, corr = equi(4, 0.5)),
  prob_case("8d df 12 equicorrelated", rep(-2.8, 8), rep(2.8, 8), "equicorr", df = 12, corr = equi(8, 0.5)),
  prob_case("5d df 3 equicorrelated lower", rep(-I, 5), rep(1.2, 5), "equicorr", df = 3, corr = equi(5, 0.25)),
  prob_case("2d df 5.5 (fractional)", c(-1, -2), c(1.5, 0.5), "equicorr", df = 5.5, corr = R2(0.5)),
  prob_case("4d df 7.3 (fractional)", rep(-2, 4), rep(2, 4), "equicorr", df = 7.3, corr = equi(4, 0.4)),
  prob_case("2d df 4 singular", c(-1, -0.5), c(1, 2), "singular", df = 4, corr = R2(1)),
  prob_case("3d df 5 sigma", c(-I, -I, -I), c(3, 0.5, 6), "tvpack", df = 5, sigma = S3)
)

# The quantiles: R's qmvnorm/qmvt (default algorithm and ptol, set.seed(seed)) and the root of the reference
quant_case <- function(name, p, tail, method, df = Inf, corr = NULL, sigma = NULL, seed = 1) {
  m <- if (is.null(corr)) cov2cor(sigma) else corr
  k <- nrow(m)
  sd <- if (is.null(sigma)) rep(1, k) else sqrt(diag(sigma))
  P <- function(c) {
    lo <- switch(tail, both.tails = rep(-c, k), lower.tail = rep(-Inf, k), upper.tail = rep(c, k))
    hi <- switch(tail, both.tails = rep(c, k), lower.tail = rep(c, k), upper.tail = rep(Inf, k))
    ref_prob(method, lo / sd, hi / sd, m, df)
  }
  sgn <- if (tail == "upper.tail") -1 else 1
  lo <- if (tail == "both.tails") 1e-3 else -20
  root <- uniroot(function(c) sgn * (P(c) - p), c(lo, 20), tol = 1e-13, maxiter = 1000)
  set.seed(seed)
  r <- tryCatch(
    if (is.finite(df)) qmvt(p, tail = tail, df = df, corr = corr, sigma = sigma) else qmvnorm(p, tail = tail, corr = corr, sigma = sigma),
    error = function(e) conditionMessage(e))
  out <- list(name = name, p = s17(p), tail = tail)
  if (is.finite(df)) out$df <- s17(df)
  if (is.null(corr)) out$sigma <- mat17(sigma) else out$corr <- mat17(corr)
  out$r <- if (is.character(r)) list(message = r) else list(quantile = s17(r$quantile), fQuantile = s17(r$f.quantile), seed = seed)
  out$reference <- s17(root$root)
  out$referenceProbability <- s17(P(root$root))
  out$referenceMethod <- method
  out
}

qmvnorm_cases <- list(
  quant_case("2d rho 0.5 both", 0.95, "both.tails", "exact2", corr = R2(0.5)),
  quant_case("2d rho 0.5 lower", 0.95, "lower.tail", "exact2", corr = R2(0.5)),
  quant_case("2d rho 0.5 upper", 0.95, "upper.tail", "exact2", corr = R2(0.5)),
  quant_case("2d rho 0 both", 0.95, "both.tails", "exact2", corr = R2(0)),
  quant_case("2d rho -0.6 lower 0.99", 0.99, "lower.tail", "exact2", corr = R2(-0.6)),
  quant_case("2d rho 0.5 lower 0.1", 0.1, "lower.tail", "exact2", corr = R2(0.5)),
  quant_case("2d sigma lower", 0.95, "lower.tail", "exact2", sigma = matrix(c(4, 0, 0, 1), 2)),
  quant_case("2d sigma both", 0.9, "both.tails", "exact2", sigma = matrix(c(4, 1, 1, 1), 2)),
  # (1.34.0: every tail with sigma, and three dimensions; experiments/check134-fix-log.md)
  quant_case("2d sigma upper", 0.9, "upper.tail", "exact2", sigma = matrix(c(4, 1, 1, 1), 2)),
  quant_case("2d sigma lower 0.2", 0.2, "lower.tail", "exact2", sigma = matrix(c(0.25, -0.3, -0.3, 9), 2)),
  quant_case("3d sigma lower", 0.95, "lower.tail", "tvpack", sigma = S3),
  quant_case("4d equicorrelated both", 0.95, "both.tails", "equicorr", corr = equi(4, 0.5)),
  quant_case("6d equicorrelated lower 0.99", 0.99, "lower.tail", "equicorr", corr = equi(6, 0.3)),
  quant_case("3d equicorrelated upper 0.8", 0.8, "upper.tail", "equicorr", corr = equi(3, 0.7))
)

qmvt_cases <- list(
  quant_case("2d df 20 both", 0.95, "both.tails", "exact2", df = 20, corr = R2(0.5)),
  quant_case("2d df 5 lower", 0.95, "lower.tail", "exact2", df = 5, corr = R2(0.5)),
  quant_case("2d df 5 upper", 0.95, "upper.tail", "exact2", df = 5, corr = R2(0.5)),
  quant_case("2d df 3 rho -0.5 both 0.99", 0.99, "both.tails", "exact2", df = 3, corr = R2(-0.5)),
  quant_case("2d df 8 sigma lower", 0.9, "lower.tail", "exact2", df = 8, sigma = matrix(c(4, 0, 0, 1), 2)),
  quant_case("2d df 8 sigma both", 0.9, "both.tails", "exact2", df = 8, sigma = matrix(c(4, 1, 1, 1), 2)),
  quant_case("2d df 5 sigma upper", 0.95, "upper.tail", "exact2", df = 5, sigma = matrix(c(4, 1, 1, 1), 2)),
  quant_case("3d df 5 sigma lower", 0.9, "lower.tail", "tvpack", df = 5, sigma = S3),
  quant_case("4d df 10 equicorrelated both", 0.95, "both.tails", "equicorr", df = 10, corr = equi(4, 0.5)),
  quant_case("3d df 6 equicorrelated lower", 0.9, "lower.tail", "equicorr", df = 6, corr = equi(3, 0.5)),
  quant_case("2d df 12.5 both (fractional)", 0.95, "both.tails", "equicorr", df = 12.5, corr = R2(0.5))
)

fixture <- list(
  "function" = "mvt", r_version = R.version.string, arch = R.version$arch,
  generated = format(Sys.time(), "%Y-%m-%dT%H:%M:%S%z"), mvtnorm = as.character(packageVersion("mvtnorm")),
  pmvnorm = pmvnorm_cases, pmvt = pmvt_cases, qmvnorm = qmvnorm_cases, qmvt = qmvt_cases)
writeLines(toJSON(fixture, auto_unbox = TRUE, null = "null", pretty = 1), "/out/mvt.json")
cat(sprintf("mvt: %d + %d + %d + %d cases -> /out/mvt.json (%s)\n", length(pmvnorm_cases), length(pmvt_cases),
  length(qmvnorm_cases), length(qmvt_cases), R.version.string))
