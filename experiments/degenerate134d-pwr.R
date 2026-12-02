# 1.34.0 final (experiments/check134-final-log.md): the power calculations of pwr on degenerate inputs, as X3c did for
# the other power functions (experiments/degenerate134c-htest2.R): an effect size of 0 (the power is the level; the
# size or the effect cannot be solved), a power equal to the level or below it, the smallest sizes (n = 2, one
# observation per group), effect sizes at their limits (r = 1, h = pi, a very large d), and the effect-size helpers
# with equal probabilities, an independent table, a zero probability and a deterministic table. Each call records
# R's value, its warnings, or its error (time limit 60 s; printed output to stderr).
suppressPackageStartupMessages({ library(jsonlite); library(pwr) })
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
out <- list(version = R.version.string)

tt <- function(r) list(n = r$n, d = r$d, sig = r$sig.level, power = r$power)
out$t <- list(
  d0_power = run(tt(pwr.t.test(n = 10, d = 0))),
  d0_n = run(tt(pwr.t.test(d = 0, power = 0.8))),
  d0_sig = run(tt(pwr.t.test(n = 10, d = 0, sig.level = NULL, power = 0.8))),
  n2 = run(tt(pwr.t.test(n = 2, d = 1))),
  n2_one = run(tt(pwr.t.test(n = 2, d = 1, type = "one.sample"))),
  n1_one = run(tt(pwr.t.test(n = 1, d = 1, type = "one.sample"))),
  power_eq_sig_n = run(tt(pwr.t.test(d = 0.5, power = 0.05))),
  power_below_sig_n = run(tt(pwr.t.test(d = 0.5, power = 0.03))),
  power_eq_sig_d = run(tt(pwr.t.test(n = 20, power = 0.05))),
  d_huge = run(tt(pwr.t.test(n = 5, d = 50))),
  d_huge_n = run(tt(pwr.t.test(d = 50, power = 0.8))),
  greater_neg_d = run(tt(pwr.t.test(n = 10, d = -0.5, alternative = "greater"))),
  less_d0 = run(tt(pwr.t.test(n = 10, d = 0, alternative = "less"))),
  power1_n = run(tt(pwr.t.test(d = 0.5, power = 1))))
t2 <- function(r) list(n1 = r$n1, n2 = r$n2, d = r$d, sig = r$sig.level, power = r$power)
out$t2n <- list(
  d0 = run(t2(pwr.t2n.test(n1 = 10, n2 = 15, d = 0))),
  d0_n2 = run(t2(pwr.t2n.test(n1 = 10, d = 0, power = 0.8))),
  n2_2 = run(t2(pwr.t2n.test(n1 = 2, n2 = 2, d = 1))),
  n1_1 = run(t2(pwr.t2n.test(n1 = 1, n2 = 2, d = 1))),
  power_eq_sig_n2 = run(t2(pwr.t2n.test(n1 = 10, d = 0.5, power = 0.05))),
  n2_unreachable = run(t2(pwr.t2n.test(n1 = 3, d = 0.2, power = 0.99))))
hp <- function(r) list(h = r$h, n = r$n, sig = r$sig.level, power = r$power)
out$p2 <- list(
  h0 = run(hp(pwr.2p.test(h = 0, n = 30))),
  h0_n = run(hp(pwr.2p.test(h = 0, power = 0.8))),
  h_pi = run(hp(pwr.2p.test(h = pi, n = 5))),
  h_pi_n = run(hp(pwr.2p.test(h = pi, power = 0.8))),
  n1 = run(hp(pwr.2p.test(h = 0.5, n = 1))),
  power_eq_sig = run(hp(pwr.2p.test(h = 0.3, power = 0.05))),
  d_solve_power_eq_sig = run(hp(pwr.2p.test(n = 30, power = 0.05))))
out$p1 <- list(
  h0 = run(hp(pwr.p.test(h = 0, n = 30))),
  h0_n = run(hp(pwr.p.test(h = 0, power = 0.8))),
  h_pi = run(hp(pwr.p.test(h = pi, n = 2))),
  n1 = run(hp(pwr.p.test(h = 0.5, n = 1))),
  greater_neg = run(hp(pwr.p.test(h = -0.5, n = 30, alternative = "greater"))))
dn <- function(r) list(d = r$d, n = r$n, sig = r$sig.level, power = r$power)
out$norm <- list(
  d0 = run(dn(pwr.norm.test(d = 0, n = 20))),
  d0_n = run(dn(pwr.norm.test(d = 0, power = 0.8))),
  n1 = run(dn(pwr.norm.test(d = 0.5, n = 1))),
  power_eq_sig_n = run(dn(pwr.norm.test(d = 0.5, power = 0.05))),
  d0_sig = run(dn(pwr.norm.test(d = 0, n = 20, sig.level = NULL, power = 0.8))))
h2 <- function(r) list(h = r$h, n1 = r$n1, n2 = r$n2, sig = r$sig.level, power = r$power)
out$p2n <- list(
  h0 = run(h2(pwr.2p2n.test(h = 0, n1 = 20, n2 = 30))),
  h0_n2 = run(h2(pwr.2p2n.test(h = 0, n1 = 20, power = 0.8))),
  n1_1 = run(h2(pwr.2p2n.test(h = 0.5, n1 = 1, n2 = 1))),
  n2_unreachable = run(h2(pwr.2p2n.test(h = 0.2, n1 = 5, power = 0.99))))
rr <- function(r) list(n = r$n, r = r$r, sig = r$sig.level, power = r$power)
out$r <- list(
  r0 = run(rr(pwr.r.test(n = 20, r = 0))),
  r0_n = run(rr(pwr.r.test(r = 0, power = 0.8))),
  r1 = run(rr(pwr.r.test(n = 20, r = 1))),
  r1_n = run(rr(pwr.r.test(r = 1, power = 0.8))),
  r_minus1 = run(rr(pwr.r.test(n = 20, r = -1))),
  n4 = run(rr(pwr.r.test(n = 4, r = 0.5))),
  n3 = run(rr(pwr.r.test(n = 3, r = 0.5))),
  power_eq_sig_n = run(rr(pwr.r.test(r = 0.3, power = 0.05))),
  less_r0 = run(rr(pwr.r.test(n = 20, r = 0, alternative = "less"))))
cs <- function(r) list(w = r$w, N = r$N, df = r$df, sig = r$sig.level, power = r$power)
out$chisq <- list(
  w0 = run(cs(pwr.chisq.test(w = 0, N = 50, df = 2))),
  w0_N = run(cs(pwr.chisq.test(w = 0, df = 2, power = 0.8))),
  N1 = run(cs(pwr.chisq.test(w = 0.3, N = 1, df = 1))),
  power_eq_sig_N = run(cs(pwr.chisq.test(w = 0.3, df = 1, power = 0.05))),
  w_huge = run(cs(pwr.chisq.test(w = 10, N = 5, df = 3))))
an <- function(r) list(k = r$k, n = r$n, f = r$f, sig = r$sig.level, power = r$power)
out$anova <- list(
  f0 = run(an(pwr.anova.test(k = 3, n = 10, f = 0))),
  f0_n = run(an(pwr.anova.test(k = 3, f = 0, power = 0.8))),
  n2 = run(an(pwr.anova.test(k = 3, n = 2, f = 0.5))),
  k2 = run(an(pwr.anova.test(k = 2, n = 10, f = 0.5))),
  k2_n = run(an(pwr.anova.test(k = 2, f = 0.5, power = 0.8))),
  power_eq_sig_n = run(an(pwr.anova.test(k = 3, f = 0.25, power = 0.05))),
  f0_sig = run(an(pwr.anova.test(k = 3, n = 10, f = 0, sig.level = NULL, power = 0.8))))
f2 <- function(r) list(u = r$u, v = r$v, f2 = r$f2, sig = r$sig.level, power = r$power)
out$f2 <- list(
  f2_0 = run(f2(pwr.f2.test(u = 2, v = 20, f2 = 0))),
  f2_0_v = run(f2(pwr.f2.test(u = 2, f2 = 0, power = 0.8))),
  v1 = run(f2(pwr.f2.test(u = 2, v = 1, f2 = 0.35))),
  u1_v1 = run(f2(pwr.f2.test(u = 1, v = 1, f2 = 0.35))),
  power_eq_sig_v = run(f2(pwr.f2.test(u = 2, f2 = 0.15, power = 0.05))),
  f2_0_u = run(f2(pwr.f2.test(v = 20, f2 = 0, power = 0.8))))
out$es <- list(
  h_equal = run(ES.h(0.3, 0.3)),
  h_0_1 = run(ES.h(0, 1)),
  h_1_0 = run(ES.h(1, 0)),
  w1_equal = run(ES.w1(c(0.2, 0.3, 0.5), c(0.2, 0.3, 0.5))),
  w1_zero_p0 = run(ES.w1(c(0, 0.5, 0.5), c(0.2, 0.3, 0.5))),
  w1_zero_both = run(ES.w1(c(0, 0.5, 0.5), c(0, 0.3, 0.7))),
  w2_indep = run(ES.w2(outer(c(0.4, 0.6), c(0.3, 0.7)))),
  w2_diag = run(ES.w2(matrix(c(0.5, 0, 0, 0.5), 2))),
  w2_zero_row = run(ES.w2(matrix(c(0, 0, 0.3, 0.7), 2, byrow = TRUE))),
  w2_one_cell = run(ES.w2(matrix(c(1, 0, 0, 0), 2))))
# added after the first run: the effect solved for a power equal to the level, in every function (two-sided: the root
# is an effect of 0, at the end of the search interval), and n = 1 in the two-sample and paired t tests
out$eq_sig <- list(
  t_d = run(tt(pwr.t.test(n = 30, d = NULL, power = 0.05))),
  t2n_d = run(t2(pwr.t2n.test(n1 = 10, n2 = 15, d = NULL, power = 0.05))),
  p2_h_greater = run(hp(pwr.2p.test(n = 30, h = NULL, power = 0.05, alternative = "greater"))),
  p1_h = run(hp(pwr.p.test(n = 30, h = NULL, power = 0.05))),
  norm_d = run(dn(pwr.norm.test(n = 30, d = NULL, power = 0.05))),
  p2n_h = run(h2(pwr.2p2n.test(n1 = 20, n2 = 30, h = NULL, power = 0.05))),
  r_r = run(rr(pwr.r.test(n = 20, r = NULL, power = 0.05))),
  chisq_w = run(cs(pwr.chisq.test(N = 50, df = 2, w = NULL, power = 0.05))),
  anova_f = run(an(pwr.anova.test(k = 3, n = 10, f = NULL, power = 0.05))),
  f2_f2 = run(f2(pwr.f2.test(u = 2, v = 20, f2 = NULL, power = 0.05))))
out$t$n1_two <- run(tt(pwr.t.test(n = 1, d = 1)))
out$t$n1_paired <- run(tt(pwr.t.test(n = 1, d = 1, type = "paired")))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, null = "null", force = TRUE))
