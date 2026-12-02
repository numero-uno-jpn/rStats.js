# 1.34.0 X3c (experiments/check134-X3c-log.md): the distribution functions at degenerate parameters (a scale of 0 or
# Inf, a shape at the boundary, size 0, prob 0 or 1, df 0 or Inf, empty urns) and the special functions at their
# poles and boundaries. For each case: the density (and its log), the distribution function (both tails), the quantile
# at 0, 0.25, 0.5 and 1, and three random variates after set.seed(42) followed by one runif (which shows how many
# uniforms the variates used). Each call records R's value, its warnings, or its error. One JSON document on stdout.
suppressPackageStartupMessages({ library(jsonlite) })
num <- function(x) I(vapply(as.numeric(x), function(v) {
  if (is.nan(v)) "NaN" else if (is.na(v)) "NA" else if (is.infinite(v)) (if (v > 0) "Inf" else "-Inf") else sprintf("%.17g", v)
}, ""))
enc <- function(v) if (is.null(v)) NULL else if (is.list(v)) lapply(v, enc) else if (is.numeric(v) || is.logical(v)) num(v) else v
run <- function(expr) {
  w <- character(0)
  setTimeLimit(elapsed = 60, transient = TRUE)
  on.exit(setTimeLimit(elapsed = Inf))
  printed <- capture.output(v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "x3err")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") }))
  if (length(printed) > 0) message(paste(printed, collapse = "\n"))
  if (inherits(v, "x3err")) list(error = v[[1]], warnings = I(unique(w))) else list(value = enc(v), warnings = I(unique(w)))
}
P <- c(0, 0.25, 0.5, 1)
cases <- list()
cs <- function(name, fn, args, x, r = TRUE, d = TRUE) cases[[name]] <<- list(fn = fn, args = args, x = x, r = r, d = d)
cs("norm_sd0", "norm", list(mean = 1, sd = 0), c(0, 1, 2))
cs("norm_sdInf", "norm", list(mean = 1, sd = Inf), c(-1, 1, 3))
cs("lnorm_sdlog0", "lnorm", list(meanlog = 0, sdlog = 0), c(0.5, 1, 2))
cs("unif_point", "unif", list(min = 2, max = 2), c(1, 2, 3))
cs("exp_rateInf", "exp", list(rate = Inf), c(0, 1))
cs("exp_rate0", "exp", list(rate = 0), c(0, 1))
cs("logis_scale0", "logis", list(location = 1, scale = 0), c(0, 1, 2))
cs("cauchy_scale0", "cauchy", list(location = 1, scale = 0), c(0, 1, 2))
cs("weibull_scale0", "weibull", list(shape = 2, scale = 0), c(0, 1))
cs("weibull_shapeInf", "weibull", list(shape = Inf, scale = 2), c(1, 2, 3))
cs("gamma_shape0", "gamma", list(shape = 0, rate = 1), c(0, 1))
cs("gamma_scale0", "gamma", list(shape = 2, scale = 0), c(0, 1))
cs("gamma_rateInf", "gamma", list(shape = 2, rate = Inf), c(0, 1))
cs("gamma_shapeInf", "gamma", list(shape = Inf, rate = 1), c(1, 1e300))
cs("chisq_df0", "chisq", list(df = 0), c(0, 1))
cs("chisq_df0_ncp", "chisq", list(df = 0, ncp = 2), c(0, 1, 3))
cs("chisq_dfInf", "chisq", list(df = Inf), c(1, 1e300))
cs("chisq_ncp0", "chisq", list(df = 3, ncp = 0), c(0, 1, 3))
cs("t_dfInf", "t", list(df = Inf), c(-1, 0, 1.5))
cs("t_dfInf_ncp", "t", list(df = Inf, ncp = 1), c(-1, 0, 1.5))
cs("t_ncp0", "t", list(df = 3, ncp = 0), c(-1, 0, 1.5))
cs("f_df1Inf", "f", list(df1 = Inf, df2 = 5), c(0.5, 1, 2))
cs("f_df2Inf", "f", list(df1 = 4, df2 = Inf), c(0.5, 1, 2))
cs("f_bothInf", "f", list(df1 = Inf, df2 = Inf), c(0.5, 1, 2))
cs("beta_a0", "beta", list(shape1 = 0, shape2 = 2), c(0, 0.5, 1))
cs("beta_b0", "beta", list(shape1 = 2, shape2 = 0), c(0, 0.5, 1))
cs("beta_both0", "beta", list(shape1 = 0, shape2 = 0), c(0, 0.5, 1))
cs("beta_aInf", "beta", list(shape1 = Inf, shape2 = 2), c(0, 0.5, 1))
cs("beta_bothInf", "beta", list(shape1 = Inf, shape2 = Inf), c(0.25, 0.5, 0.75))
cs("binom_size0", "binom", list(size = 0, prob = 0.3), c(0, 1))
cs("binom_prob0", "binom", list(size = 5, prob = 0), c(0, 1, 5))
cs("binom_prob1", "binom", list(size = 5, prob = 1), c(0, 4, 5))
cs("pois_lambda0", "pois", list(lambda = 0), c(0, 1))
cs("pois_lambdaInf", "pois", list(lambda = Inf), c(0, 1))
cs("geom_prob1", "geom", list(prob = 1), c(0, 1))
cs("geom_prob0", "geom", list(prob = 0), c(0, 1))
cs("nbinom_size0", "nbinom", list(size = 0, prob = 0.5), c(0, 1))
cs("nbinom_prob1", "nbinom", list(size = 3, prob = 1), c(0, 1))
cs("nbinom_mu0", "nbinom", list(size = 3, mu = 0), c(0, 1))
cs("nbinom_size0_mu", "nbinom", list(size = 0, mu = 2), c(0, 1))
cs("nbinom_sizeInf_mu", "nbinom", list(size = Inf, mu = 2), c(0, 1, 3))
cs("hyper_m0", "hyper", list(m = 0, n = 5, k = 3), c(0, 1))
cs("hyper_n0", "hyper", list(m = 5, n = 0, k = 3), c(2, 3))
cs("hyper_k0", "hyper", list(m = 4, n = 5, k = 0), c(0, 1))
cs("hyper_kall", "hyper", list(m = 4, n = 5, k = 9), c(3, 4, 5))
cs("signrank_n0", "signrank", list(n = 0), c(0, 1))
cs("signrank_n1", "signrank", list(n = 1), c(0, 1, 2))
cs("wilcox_m0", "wilcox", list(m = 0, n = 4), c(0, 1))
cs("wilcox_both1", "wilcox", list(m = 1, n = 1), c(0, 1, 2))
cs("tukey_dfInf", "tukey", list(nmeans = 3, df = Inf), c(0, 1, 3.3), r = FALSE, d = FALSE)
cs("tukey_nmeans2", "tukey", list(nmeans = 2, df = 10), c(0, 1, 3.15), r = FALSE, d = FALSE)
cs("tukey_nmeans1", "tukey", list(nmeans = 1, df = 10), c(0, 1), r = FALSE, d = FALSE)
# the functions of each family, as wrappers (a call, not a reference)
FN <- list(
  norm = list(d = function(...) dnorm(...), p = function(...) pnorm(...), q = function(...) qnorm(...), r = function(...) rnorm(...)),
  lnorm = list(d = function(...) dlnorm(...), p = function(...) plnorm(...), q = function(...) qlnorm(...), r = function(...) rlnorm(...)),
  unif = list(d = function(...) dunif(...), p = function(...) punif(...), q = function(...) qunif(...), r = function(...) runif(...)),
  exp = list(d = function(...) dexp(...), p = function(...) pexp(...), q = function(...) qexp(...), r = function(...) rexp(...)),
  logis = list(d = function(...) dlogis(...), p = function(...) plogis(...), q = function(...) qlogis(...), r = function(...) rlogis(...)),
  cauchy = list(d = function(...) dcauchy(...), p = function(...) pcauchy(...), q = function(...) qcauchy(...), r = function(...) rcauchy(...)),
  weibull = list(d = function(...) dweibull(...), p = function(...) pweibull(...), q = function(...) qweibull(...), r = function(...) rweibull(...)),
  gamma = list(d = function(...) dgamma(...), p = function(...) pgamma(...), q = function(...) qgamma(...), r = function(...) rgamma(...)),
  chisq = list(d = function(...) dchisq(...), p = function(...) pchisq(...), q = function(...) qchisq(...), r = function(...) rchisq(...)),
  t = list(d = function(...) dt(...), p = function(...) pt(...), q = function(...) qt(...), r = function(...) rt(...)),
  f = list(d = function(...) df(...), p = function(...) pf(...), q = function(...) qf(...), r = function(...) rf(...)),
  beta = list(d = function(...) dbeta(...), p = function(...) pbeta(...), q = function(...) qbeta(...), r = function(...) rbeta(...)),
  binom = list(d = function(...) dbinom(...), p = function(...) pbinom(...), q = function(...) qbinom(...), r = function(...) rbinom(...)),
  pois = list(d = function(...) dpois(...), p = function(...) ppois(...), q = function(...) qpois(...), r = function(...) rpois(...)),
  geom = list(d = function(...) dgeom(...), p = function(...) pgeom(...), q = function(...) qgeom(...), r = function(...) rgeom(...)),
  nbinom = list(d = function(...) dnbinom(...), p = function(...) pnbinom(...), q = function(...) qnbinom(...), r = function(...) rnbinom(...)),
  hyper = list(d = function(...) dhyper(...), p = function(...) phyper(...), q = function(...) qhyper(...), r = function(...) rhyper(...)),
  signrank = list(d = function(...) dsignrank(...), p = function(...) psignrank(...), q = function(...) qsignrank(...), r = function(...) rsignrank(...)),
  wilcox = list(d = function(...) dwilcox(...), p = function(...) pwilcox(...), q = function(...) qwilcox(...), r = function(...) rwilcox(...)),
  tukey = list(p = function(...) ptukey(...), q = function(...) qtukey(...)))
call <- function(pre, fn, first, args, extra = list()) do.call(FN[[fn]][[pre]], c(list(first), args, extra))
out <- list(version = R.version.string)
for (nm in names(cases)) {
  cc <- cases[[nm]]
  res <- list(
    p = run(call("p", cc$fn, cc$x, cc$args)),
    pu = run(call("p", cc$fn, cc$x, cc$args, list(lower.tail = FALSE))),
    plog = run(call("p", cc$fn, cc$x, cc$args, list(log.p = TRUE))),
    q = run(call("q", cc$fn, P, cc$args)),
    qu = run(call("q", cc$fn, P, cc$args, list(lower.tail = FALSE))))
  if (cc$d) {
    res$d <- run(call("d", cc$fn, cc$x, cc$args))
    res$dlog <- run(call("d", cc$fn, cc$x, cc$args, list(log = TRUE)))
  }
  if (cc$r) res$r <- run({ set.seed(42); v <- call("r", cc$fn, 3, cc$args); c(v, runif(1)) })
  out$dist[[nm]] <- res
}
out$special <- list(
  gamma_0 = run(gamma(c(0, -0))),
  gamma_negint = run(gamma(c(-1, -2))),
  lgamma_0 = run(lgamma(0)),
  lgamma_negint = run(lgamma(-3)),
  beta_0 = run(beta(0, 2)),
  beta_00 = run(beta(0, 0)),
  lbeta_0 = run(lbeta(0, 2)),
  lbeta_Inf = run(lbeta(Inf, 2)),
  choose_00 = run(choose(0, 0)),
  choose_neg_k = run(choose(5, -1)),
  choose_neg_n = run(choose(-1, 3)),
  choose_k_gt_n = run(choose(3, 5)),
  lchoose_00 = run(lchoose(0, 0)),
  lchoose_k_gt_n = run(lchoose(3, 5)),
  factorial_0 = run(factorial(0)),
  factorial_neg = run(factorial(-1)),
  lfactorial_0 = run(lfactorial(0)),
  digamma_0 = run(digamma(0)),
  digamma_negint = run(digamma(-2)),
  trigamma_0 = run(trigamma(0)),
  psigamma_0_d2 = run(psigamma(0, 2)),
  besselI_0 = run(c(besselI(0, 0), besselI(0, 1), besselI(0, 0.5))),
  besselK_0 = run(c(besselK(0, 0), besselK(0, 1))),
  besselJ_0 = run(c(besselJ(0, 0), besselJ(0, 1), besselJ(0, 2.5))),
  besselY_0 = run(c(besselY(0, 0), besselY(0, 1))),
  besselI_Inf = run(c(besselI(Inf, 0), besselI(Inf, 0, expon.scaled = TRUE))),
  besselK_Inf = run(besselK(Inf, 1)),
  besselJ_Inf = run(besselJ(Inf, 0)))
cat(toJSON(out, auto_unbox = TRUE, digits = NA), "\n")
