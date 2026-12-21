# 1.34.0 X3 (experiments/check134-X3-log.md): hypothesis tests on degenerate data: constant samples, all values tied,
# all differences 0, one or two observations, a table with a zero row or margin, 0 or n successes, a group of one or
# without spread. Each call records R's statistic, parameter, p-value, estimate and confidence interval (those R gives),
# its warnings, or its error (time limit 60 s; printed output to stderr). One JSON document on stdout.
suppressPackageStartupMessages({ library(jsonlite); library(DescTools) })
num <- function(x) I(vapply(as.numeric(x), function(v) {
  if (is.nan(v)) "NaN" else if (is.na(v)) "NA" else if (is.infinite(v)) (if (v > 0) "Inf" else "-Inf") else sprintf("%.17g", v)
}, ""))
enc <- function(v) if (is.null(v)) NULL else if (is.list(v)) lapply(v, enc) else if (is.numeric(v)) num(v) else v
run <- function(expr) {
  w <- character(0)
  setTimeLimit(elapsed = 60, transient = TRUE)
  on.exit(setTimeLimit(elapsed = Inf))
  printed <- capture.output(v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "x3err")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") }))
  if (length(printed) > 0) message(paste(printed, collapse = "\n"))
  if (inherits(v, "x3err")) list(error = v[[1]], warnings = I(unique(w))) else list(value = enc(v), warnings = I(unique(w)))
}
ht <- function(t) Filter(Negate(is.null), list(statistic = unname(t$statistic), parameter = unname(t$parameter), p = unname(t$p.value),
  estimate = unname(t$estimate), conf = as.vector(t$conf.int)))
x <- c(1.2, 2.5, 3.1, 4.4, 5.0)
cst <- rep(3, 5)
out <- list(version = R.version.string)
out$t <- list(
  one_const = run(ht(t.test(cst))),
  two_const_equal = run(ht(t.test(cst, rep(3, 4)))),
  welch_one_const = run(ht(t.test(cst, c(1, 2, 3, 4)))),
  pooled_const = run(ht(t.test(rep(3, 4), rep(5, 4), var.equal = TRUE))),
  paired_identical = run(ht(t.test(x, x, paired = TRUE))),
  paired_shift = run(ht(t.test(x, x + 1, paired = TRUE))),
  one_obs = run(ht(t.test(5))),
  two_one_each = run(ht(t.test(1, 2))))
out$wilcox <- list(
  paired_zero = run(ht(wilcox.test(x, x, paired = TRUE))),
  one_at_mu = run(ht(wilcox.test(cst, mu = 3))),
  two_tied = run(ht(wilcox.test(rep(3, 4), cst))),
  two_tied_ci = run(ht(wilcox.test(rep(3, 4), cst, conf.int = TRUE))),
  one_obs = run(ht(wilcox.test(5))),
  one_obs_ci = run(ht(wilcox.test(5, conf.int = TRUE))))
out$chisq <- list(
  zero_row = run(ht(chisq.test(matrix(c(5, 0, 3, 0), 2)))),
  zero_col = run(ht(chisq.test(matrix(c(5, 3, 0, 0), 2), correct = FALSE))),
  one_cell = run(ht(chisq.test(matrix(c(5, 0, 0, 0), 2)))),
  gof_zero = run(ht(chisq.test(c(0, 0, 0)))),
  gof_one = run(ht(chisq.test(c(4, 0, 0)))))
out$fisher <- list(
  zero_row = run(ht(fisher.test(matrix(c(5, 0, 3, 0), 2)))),
  zero_cell = run(ht(fisher.test(matrix(c(5, 0, 3, 4), 2)))),
  zero_diag = run(ht(fisher.test(matrix(c(0, 5, 3, 0), 2)))),
  r_by_c_zero_row = run(ht(fisher.test(matrix(c(5, 0, 3, 0, 2, 0), 2)))))
out$cor <- list(
  const_pearson = run(ht(cor.test(cst, 1:5))),
  const_spearman = run(ht(cor.test(cst, 1:5, method = "spearman"))),
  const_kendall = run(ht(cor.test(cst, 1:5, method = "kendall"))),
  n3_pearson = run(ht(cor.test(c(1, 2, 3), c(2, 1, 3)))),
  n2_pearson = run(ht(cor.test(c(1, 2), c(2, 1)))),
  perfect = run(ht(cor.test(1:5, 2 * (1:5)))),
  perfect_spearman = run(ht(cor.test(1:5, 2 * (1:5), method = "spearman"))))
out$k <- list(
  kruskal_equal = run(ht(kruskal.test(list(cst, rep(3, 4))))),
  kruskal_singletons = run(ht(kruskal.test(list(1, 2, 3)))),
  friedman_ties = run(ht(friedman.test(matrix(3, 4, 3)))),
  quade_ties = run(ht(quade.test(matrix(3, 4, 3)))),
  cochran_same = run(ht(CochranQTest(matrix(c(1, 1, 1, 0, 0, 0, 1, 1, 1), 3, byrow = TRUE)))),
  fligner_equal = run(ht(fligner.test(list(cst, rep(3, 4))))),
  bartlett_zero_var = run(ht(bartlett.test(list(cst, c(1, 2, 3, 4))))),
  oneway_single = run(ht(oneway.test(v ~ g, data.frame(v = c(1, 2, 3, 4, 5, 9), g = c("a", "a", "a", "b", "b", "c"))))),
  oneway_zero_var = run(ht(oneway.test(v ~ g, data.frame(v = c(3, 3, 3, 4, 5, 6), g = c("a", "a", "a", "b", "b", "b"))))),
  oneway_zero_var_pooled = run(ht(oneway.test(v ~ g, data.frame(v = c(3, 3, 3, 5, 5, 5), g = c("a", "a", "a", "b", "b", "b")), var.equal = TRUE))))
out$misc <- list(
  shapiro_equal = run(ht(shapiro.test(cst))),
  shapiro_n3 = run(ht(shapiro.test(c(1, 2, 4)))),
  shapiro_n3_eq = run(ht(shapiro.test(c(1, 2, 3)))),
  ks_ties = run(ht(ks.test(c(0.1, 0.1, 0.5), "pnorm"))),
  var_one_const = run(ht(var.test(cst, x))),
  var_both_const = run(ht(var.test(cst, rep(4, 4)))),
  mcnemar_zero_off = run(ht(mcnemar.test(matrix(c(5, 0, 0, 7), 2)))),
  binom_zero = run(ht(binom.test(0, 10))),
  binom_all = run(ht(binom.test(10, 10))),
  prop_zero = run(ht(prop.test(0, 10))),
  prop_two_zero = run(ht(prop.test(c(0, 0), c(10, 10)))),
  prop_two_all = run(ht(prop.test(c(10, 10), c(10, 10)))),
  poisson_zero = run(ht(poisson.test(0, 2))),
  poisson_two_zero = run(ht(poisson.test(c(0, 0), c(1, 2)))),
  ansari_tied = run(ht(ansari.test(cst, rep(3, 4)))),
  mood_tied = run(ht(mood.test(cst, rep(3, 4)))),
  mantelhaen_small_stratum = run(ht(mantelhaen.test(array(c(2, 0, 0, 3, 1, 0, 0, 0), c(2, 2, 2))))),
  mantelhaen_zero_var = run(ht(mantelhaen.test(array(c(2, 0, 3, 0, 1, 0, 4, 0), c(2, 2, 2))))),
  jt_ties = run(ht(JonckheereTerpstraTest(c(3, 3, 3, 3, 3, 3), ordered(c(1, 1, 2, 2, 3, 3))))),
  pairwise_t_const = run(as.vector(pairwise.t.test(c(3, 3, 3, 5, 5, 5, 7, 7, 7), rep(c("a", "b", "c"), each = 3))$p.value)))
cat(toJSON(out, auto_unbox = TRUE, null = "null", digits = NA), "\n")
