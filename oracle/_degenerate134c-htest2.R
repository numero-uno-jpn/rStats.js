# 1.34.0 X3c (experiments/check134-X3c-log.md): the remaining hypothesis tests on degenerate data. Multiple
# comparisons (PMCMRplus: Dunnett, Dunn, Conover, Nemenyi, Steel-Dwass-Critchlow-Fligner, Games-Howell, Tukey,
# many-one U, Scheffe, Williams; Friedman-type Nemenyi and Conover) on all-equal data, one constant group, groups of
# one, ties within every group, two groups; power and sample size (power.t.test, power.prop.test, power.anova.test,
# epiR, powerSurvEpi, clinfun's ph2simon) at a zero effect or an extreme proportion; ROC (pROC: roc, auc, ci.auc,
# var, cov, roc.test, coords, power.roc.test) for constant predictors, perfect separation, one case and one control;
# timeROC without events or with a constant marker; Boschloo's test (Exact) with a zero row or margin; Fleiss' kappa,
# Kendall's W and the ICC (irr) with all raters agreeing or constant ratings; free1way with a group of one or all
# values tied. Each call records R's value, its warnings, or its error (time limit 60 s; printed output to stderr).
suppressPackageStartupMessages({ library(jsonlite); library(PMCMRplus); library(pROC); library(timeROC); library(survival)
  library(Exact); library(irr); library(epiR); library(powerSurvEpi); library(clinfun) })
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
byrow <- function(m) as.vector(t(as.matrix(m)))
pm <- function(t) list(statistic = byrow(t$statistic), p = byrow(t$p.value))
out <- list(version = R.version.string)

# multiple comparisons: data sets (x, g)
g3 <- factor(rep(c("a", "b", "c"), each = 4))
D <- list(
  all_equal = list(x = rep(5, 12), g = g3),
  one_const = list(x = c(5, 5, 5, 5, 1.2, 2.5, 3.1, 4.4, 6.1, 7.3, 5.2, 8.8), g = g3),
  tied_groups = list(x = rep(c(1, 2, 3), each = 4), g = g3),
  singletons = list(x = c(1, 2, 3), g = factor(c("a", "b", "c"))),
  two_groups = list(x = c(1.2, 2.5, 3.1, 4.4, 6.1, 7.3, 5.2, 8.8), g = factor(rep(c("a", "b"), each = 4))))
mc <- function(f) lapply(D, function(d) run(pm(f(d$x, d$g))))
out$mc <- list(
  dunnett = mc(function(x, g) dunnettTest(x, g)),
  dunn = mc(function(x, g) kwAllPairsDunnTest(x, g)),
  conover = mc(function(x, g) kwAllPairsConoverTest(x, g)),
  nemenyi = mc(function(x, g) kwAllPairsNemenyiTest(x, g)),
  dscf = mc(function(x, g) dscfAllPairsTest(x, g)),
  gameshowell = mc(function(x, g) gamesHowellTest(x, g)),
  tukey = mc(function(x, g) tukeyTest(x, g)),
  manyoneu = mc(function(x, g) manyOneUTest(x, g)),
  scheffe = mc(function(x, g) scheffeTest(x, g)),
  williams = lapply(D, function(d) run({ t <- williamsTest(d$x, d$g); list(statistic = as.vector(t$statistic), crit = as.vector(t$crit.value)) })))
Y <- list(
  all_equal = matrix(3, 5, 3),
  rows_tied = matrix(c(1, 1, 1, 2, 2, 2, 3, 3, 3, 1, 2, 3, 3, 2, 1), 5, 3, byrow = TRUE),
  two_blocks = matrix(c(1, 2, 3, 3, 1, 2), 2, 3, byrow = TRUE))
# (a matrix is refused with "number of levels differs" when its columns have no names: y, groups and blocks given)
fv <- function(y, f) f(as.vector(y), factor(col(y)), factor(row(y)))
out$frd <- list(
  nemenyi = lapply(Y, function(y) run(pm(fv(y, function(v, g, b) frdAllPairsNemenyiTest(v, g, b))))),
  conover = lapply(Y, function(y) run(pm(fv(y, function(v, g, b) frdAllPairsConoverTest(v, g, b))))))

# power and sample size
pw <- function(r) list(n = r$n, delta = r$delta, power = r$power, sig = r$sig.level)
out$power <- list(
  t_delta0 = run(pw(power.t.test(n = 10, delta = 0, sd = 1))),
  t_n_delta0 = run(pw(power.t.test(delta = 0, sd = 1, power = 0.8))),
  t_n2 = run(pw(power.t.test(n = 2, delta = 1, sd = 1))),
  t_power_alpha = run(pw(power.t.test(delta = 1, sd = 1, power = 0.05))),
  t_one_sample_n2 = run(pw(power.t.test(n = 2, delta = 1, type = "one.sample"))),
  prop_equal = run(list(power = power.prop.test(n = 50, p1 = 0.3, p2 = 0.3)$power)),
  prop_n_equal = run(list(n = power.prop.test(p1 = 0.3, p2 = 0.3, power = 0.8)$n)),
  prop_0_1 = run(list(power = power.prop.test(n = 5, p1 = 0, p2 = 1)$power)),
  prop_n_0_1 = run(list(n = power.prop.test(p1 = 0, p2 = 1, power = 0.8)$n)),
  anova_between0 = run(list(power = power.anova.test(groups = 3, n = 5, between.var = 0, within.var = 1)$power)),
  anova_n_between0 = run(list(n = power.anova.test(groups = 3, between.var = 0, within.var = 1, power = 0.8)$n)),
  anova_groups2_n2 = run(list(power = power.anova.test(groups = 2, n = 2, between.var = 1, within.var = 1)$power)))
ep <- function(r) list(n_total = r$n.total, n_treat = r$n.treat, n_control = r$n.control, power = r$power)
out$epi <- list(
  sssupb_equal = run(ep(epi.sssupb(treat = 0.5, control = 0.5, delta = 0, n = NA, power = 0.8, r = 1, sided.test = 2, nfractional = TRUE, alpha = 0.05))),
  sssupb_power_equal = run(ep(epi.sssupb(treat = 0.5, control = 0.5, delta = 0, n = 100, power = NA, r = 1, sided.test = 2, nfractional = TRUE, alpha = 0.05))),
  ssequb_equal = run(ep(epi.ssequb(treat = 0.5, control = 0.5, delta = NA, n = NA, power = 0.8, r = 1, type = "equality", nfractional = TRUE, alpha = 0.05))),
  ssninfb_zero = run(ep(epi.ssninfb(treat = 0, control = 0, delta = 0.1, n = NA, power = 0.8, r = 1, nfractional = TRUE, alpha = 0.05))),
  sssupc_sigma0 = run(ep(epi.sssupc(treat = 5, control = 4, sigma = 0, delta = 0.5, n = NA, power = 0.8, r = 1, sided.test = 2, nfractional = TRUE, alpha = 0.05))),
  ssequc_equal = run(ep(epi.ssequc(treat = 5, control = 5, sigma = 1, delta = NA, n = NA, power = 0.8, r = 1, type = "equality", nfractional = TRUE, alpha = 0.05))),
  ssizeCT_RR1 = run(as.vector(ssizeCT.default(power = 0.8, k = 1, pE = 0.3, pC = 0.4, RR = 1, alpha = 0.05))),
  powerCT_RR1 = run(powerCT.default(nE = 100, nC = 100, pE = 0.3, pC = 0.4, RR = 1, alpha = 0.05)),
  powerEpi_theta1 = run(powerEpi.default(n = 100, theta = 1, p = 0.4, psi = 0.5, rho2 = 0.1, alpha = 0.05)),
  numDEpi_theta1 = run(numDEpi.default(power = 0.8, theta = 1, p = 0.4, rho2 = 0.1, alpha = 0.05)),
  ph2simon_equal = run({ s <- ph2simon(0.3, 0.3, 0.05, 0.1, nmax = 30); as.vector(s$out[1, ]) }),
  ph2simon_pu0 = run({ s <- ph2simon(0, 0.2, 0.05, 0.2, nmax = 30); as.vector(s$out[1, ]) }))

# ROC
rc <- function(r) list(auc = as.numeric(r$auc), direction = r$direction, thresholds = r$thresholds,
  sens = r$sensitivities, spec = r$specificities)
resp6 <- c(0, 0, 0, 1, 1, 1)
R <- list(
  const = list(resp = resp6, pred = rep(2, 6)),
  separated = list(resp = resp6, pred = c(1, 2, 3, 4, 5, 6)),
  reversed = list(resp = resp6, pred = c(6, 5, 4, 3, 2, 1)),
  one_each = list(resp = c(0, 1), pred = c(1, 2)),
  tied_across = list(resp = resp6, pred = c(1, 2, 3, 3, 4, 5)))
out$roc <- lapply(R, function(d) {
  r <- roc(d$resp, d$pred, quiet = TRUE)
  rl <- roc(d$resp, d$pred, quiet = TRUE, direction = "<")
  list(
    roc = run(rc(r)),
    roc_lt = run(rc(rl)),
    ci_delong = run(list(ci = as.vector(ci.auc(rl, method = "delong")))),
    var = run(var(rl)),
    coords_best = run({ cb <- coords(rl, "best", ret = c("threshold", "sensitivity", "specificity"), transpose = FALSE); list(threshold = cb$threshold, sens = cb$sensitivity, spec = cb$specificity) }),
    test_self = run({ t <- roc.test(rl, roc(d$resp, d$pred + 0, quiet = TRUE, direction = "<"), method = "delong", paired = TRUE); list(statistic = unname(t$statistic), p = t$p.value) }),
    cov_self = run(cov(rl, roc(d$resp, d$pred + 0, quiet = TRUE, direction = "<"), method = "delong")))
})
out$roc_extra <- list(
  test_const_vs_sep = run({ t <- roc.test(roc(resp6, rep(2, 6), quiet = TRUE, direction = "<"), roc(resp6, 1:6, quiet = TRUE, direction = "<"), method = "delong", paired = TRUE); list(statistic = unname(t$statistic), p = t$p.value) }),
  cov_one_perfect = run(cov(roc(resp6, 1:6, quiet = TRUE, direction = "<"), roc(resp6, c(1, 2, 3, 3, 4, 5), quiet = TRUE, direction = "<"), method = "delong")),
  test_one_perfect = run({ t <- roc.test(roc(resp6, 1:6, quiet = TRUE, direction = "<"), roc(resp6, c(1, 2, 3, 3, 4, 5), quiet = TRUE, direction = "<"), method = "delong", paired = TRUE); list(statistic = unname(t$statistic), p = t$p.value) }),
  # the Games-Howell p-value of one_const's first pair from ptukey of its statistic with the Welch df (3: one group without spread)
  gameshowell_ptukey = run(ptukey(4.6815575540705963, 3, 3, lower.tail = FALSE)),
  power_auc_half = run(power.roc.test(auc = 0.5, ncases = 20, ncontrols = 20)$power),
  power_auc_one = run(power.roc.test(auc = 1, ncases = 20, ncontrols = 20)$power),
  power_n_auc_half = run(power.roc.test(auc = 0.5, power = 0.8)$ncases),
  power_roc_separated = run(power.roc.test(roc(resp6, 1:6, quiet = TRUE, direction = "<"), power = 0.8)$ncases))
tt <- c(1, 2, 3, 4, 5, 6, 7, 8)
out$timeroc <- list(
  no_events = run(timeROC(T = tt, delta = rep(0, 8), marker = c(3, 1, 4, 1, 5, 9, 2, 6), cause = 1, times = 4, iid = FALSE)$AUC[-1]),
  const_marker = run(timeROC(T = tt, delta = c(1, 0, 1, 1, 0, 1, 1, 0), marker = rep(2, 8), cause = 1, times = 4, iid = FALSE)$AUC[-1]),
  all_events_before = run(timeROC(T = tt, delta = rep(1, 8), marker = c(3, 1, 4, 1, 5, 9, 2, 6), cause = 1, times = 8.5, iid = FALSE)$AUC[-1]),
  separated = run(timeROC(T = tt, delta = rep(1, 8), marker = c(8, 7, 6, 5, 4, 3, 2, 1), cause = 1, times = 4.5, iid = FALSE)$AUC[-1]))

# Boschloo, agreement, free1way
bo <- function(t) list(p = t$p.value)
out$boschloo <- list(
  zero_col = run(bo(exact.test(matrix(c(0, 0, 5, 5), 2), method = "boschloo", to.plot = FALSE))),
  all_success = run(bo(exact.test(matrix(c(5, 5, 0, 0), 2), method = "boschloo", to.plot = FALSE))),
  extreme = run(bo(exact.test(matrix(c(5, 0, 0, 5), 2), method = "boschloo", to.plot = FALSE))),
  one_each = run(bo(exact.test(matrix(c(1, 0, 0, 1), 2), method = "boschloo", to.plot = FALSE))))
kp <- function(k) list(value = k$value, statistic = unname(k$statistic), p = k$p.value)
# irr's kendall reports ties in its field `error` (not a warning)
kw <- function(k) c(kp(k), list(error = if (is.null(k$error)) "" else k$error))
agree <- matrix(c(1, 1, 1, 2, 2, 2, 3, 3, 3, 1, 1, 1), 4, 3, byrow = TRUE)
one_cat <- matrix(1, 4, 3)
const_rater <- matrix(c(1, 1, 2, 1, 3, 1, 2, 1), 4, 2, byrow = TRUE)
out$agreement <- list(
  fleiss_agree = run(kp(kappam.fleiss(agree))),
  fleiss_one_cat = run(kp(kappam.fleiss(one_cat))),
  fleiss_exact_agree = run(kp(kappam.fleiss(agree, exact = TRUE))),
  fleiss_detail_agree = run(kappam.fleiss(agree, detail = TRUE)$detail[, "Kappa"]),
  kendall_tied = run(kw(kendall(one_cat))),
  kendall_tied_correct = run(kw(kendall(one_cat, correct = TRUE))),
  kendall_perfect = run(kw(kendall(matrix(c(1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4), 4, 3, byrow = TRUE)))),
  kendall_one_tie = run(kw(kendall(matrix(c(1, 1, 2, 1, 2, 2, 3, 3, 3, 4, 4, 4), 4, 3, byrow = TRUE)))),
  kendall_one_rater_tied = run(kw(kendall(matrix(c(1, 1, 1, 2, 2, 1, 3, 3, 1, 4, 4, 1), 4, 3, byrow = TRUE)))),
  icc_const = run({ i <- icc(one_cat); list(value = i$value, F = i$Fvalue, p = i$p.value, lbound = i$lbound, ubound = i$ubound) }),
  icc_agree = run({ i <- icc(agree); list(value = i$value, F = i$Fvalue, p = i$p.value, lbound = i$lbound, ubound = i$ubound) }),
  icc_const_rater = run({ i <- icc(const_rater, model = "twoway", type = "agreement"); list(value = i$value, F = i$Fvalue, p = i$p.value, lbound = i$lbound, ubound = i$ubound) }))
fw <- function(f) list(coef = unname(coef(f)), logLik = as.numeric(logLik(f)))
out$free1way <- list(
  tied_all = run(fw(free1way(y ~ g, data = data.frame(y = rep(3, 8), g = rep(c("a", "b"), each = 4))))),
  group_of_one = run(fw(free1way(y ~ g, data = data.frame(y = c(1.2, 2.5, 3.1, 4.4, 6.1), g = c("a", "a", "a", "a", "b"))))),
  separated = run(fw(free1way(y ~ g, data = data.frame(y = c(1, 2, 3, 4, 5, 6, 7, 8), g = rep(c("a", "b"), each = 4))))),
  two_obs = run(fw(free1way(y ~ g, data = data.frame(y = c(1, 2), g = c("a", "b"))))))
cat(toJSON(out, auto_unbox = TRUE, digits = NA), "\n")
