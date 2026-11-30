# 1.33.0 experiment 6b: free1way's options and edge cases: links, alternative, mu, exact, B (Monte Carlo), strata
# (blocks), table input (2 x 2 x n, UCBAdmissions, an ordered response in a 3-way table), Surv responses and event,
# weights, nbins, missing values, empty levels, one group, ties, MPL_Jeffreys, confint (Permutation for 2 samples,
# Wald, LRT, Rao), what = shift / PI / OVL (and the AUC spelling through the abbreviation "AU"), the summary and print
# texts, logLik, vcov. Public functions only.
suppressPackageStartupMessages(library(jsonlite))
suppressPackageStartupMessages(library(survival))
run <- function(expr) {
  warns <- character()
  val <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))),
                             warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") })
  if (is.list(val) && !is.null(val$error) && length(val) == 1) return(list(error = val$error, warnings = warns))
  list(val = val, warnings = warns)
}
fw <- function(expr, tests = TRUE) {
  r <- run(expr)
  if (!is.null(r$error)) return(r)
  f <- r$val
  o <- list(warnings = r$warnings, coef = as.vector(coef(f)), coefnames = names(coef(f)), logLik = as.vector(logLik(f)), vcov = as.vector(vcov(f)),
            print = capture.output(print(f)), method = f$method, data.name = f$data.name, link_class = class(f$link), mu = f$mu, convergence = f$convergence,
            value = f$value, negscore = as.vector(f$negscore), table_dim = dim(f$table), strata = f$strata, perm_names = names(f$perm), message = f$message)
  if (tests) for (tt in c("Permutation", "Wald", "LRT", "Rao")) {
    s <- run(summary(f, test = tt))
    o[[tt]] <- if (!is.null(s$error)) s$error else list(print = capture.output(print(s$val)), names = names(s$val),
      statistic = s$val$statistic, parameter = s$val$parameter, p.value = s$val$p.value, method = s$val$method, alternative = s$val$alternative,
      estimate = s$val$estimate, null.value = s$val$null.value, warnings = s$warnings)
  }
  o
}
out <- list(version = R.version.string)
x <- c(1.1, 2.3, 2.9, 3.4, 4.8, 5.2, 6.7, 7.1)
y <- c(2.2, 3.8, 5.9, 6.4, 8.0, 8.8, 9.5)
d <- data.frame(v = c(x, y), g = factor(rep(c("a", "b"), c(8, 7))))
out$two <- fw(free1way(v ~ g, data = d))
for (lk in c("logit", "probit", "cloglog", "loglog")) out[[paste0("two_", lk)]] <- fw(free1way(v ~ g, data = d, link = lk))
out$two_link_abbrev <- fw(free1way(v ~ g, data = d, link = "prob"), FALSE)
out$two_link_bad <- fw(free1way(v ~ g, data = d, link = "cauchit"), FALSE)
for (alt in c("two.sided", "less", "greater")) out[[paste0("alt_", alt)]] <- run({ s <- summary(free1way(v ~ g, data = d), test = "Permutation", alternative = alt); list(p = s$p.value, stat = s$statistic, print = capture.output(print(s))) })$val
for (alt in c("less", "greater")) out[[paste0("alt_wald_", alt)]] <- run({ s <- summary(free1way(v ~ g, data = d), test = "Wald", alternative = alt); list(p = s$p.value, stat = s$statistic, print = capture.output(print(s))) })$val
out$mu <- fw(free1way(v ~ g, data = d, mu = 0.5))
out$mu_coef_check <- run({ a <- free1way(v ~ g, data = d); b <- free1way(v ~ g, data = d, mu = 0.5); c(coef(a), coef(b), as.vector(logLik(a)), as.vector(logLik(b))) })$val
out$mu_len <- fw(free1way(v ~ g, data = d, mu = c(1, 2)), FALSE)
out$exact <- fw(free1way(v ~ g, data = d, exact = TRUE))
out$exact_vs_wilcox <- unlist(wilcox.test(v ~ g, data = d)[c("statistic", "p.value")])
out$exact_ties <- fw(free1way(v ~ g, data = data.frame(v = c(1, 2, 2, 3, 3, 3, 4, 5, 5, 6), g = factor(rep(c("a", "b"), 5))), exact = TRUE))
out$exact_three <- fw(free1way(v ~ g, data = data.frame(v = c(1, 2, 2, 3, 3, 3, 4, 5, 5), g = factor(rep(c("a", "b", "c"), 3))), exact = TRUE), FALSE)
set.seed(1)
out$B_seed1 <- fw(free1way(v ~ g, data = d, B = 2000))
set.seed(1)
out$B_seed1_again <- fw(free1way(v ~ g, data = d, B = 2000), FALSE)
set.seed(2)
out$B_seed2 <- fw(free1way(v ~ g, data = d, B = 2000), FALSE)
out$B_perm_names <- run({ set.seed(1); f <- free1way(v ~ g, data = d, B = 50); list(names = names(f$perm), class = class(f$perm), stat = f$perm$statistic) })$val
# ties and discrete outcomes
dt <- data.frame(v = c(1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 1, 2, 2, 3, 3, 3), g = factor(rep(c("a", "b"), c(10, 6))))
out$ties <- fw(free1way(v ~ g, data = dt))
out$ties_wilcox <- unlist(wilcox.test(v ~ g, data = dt, exact = FALSE, correct = FALSE)[c("statistic", "p.value")])
db <- data.frame(y = factor(c(0, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 0, 0, 1, 0, 1)), g = factor(rep(c("a", "b"), each = 8)))
out$binary <- fw(free1way(y ~ g, data = db))
out$binary_prop <- unlist(prop.test(table(db$g, db$y), correct = FALSE)[c("statistic", "p.value")])
out$binary_table <- fw(free1way(table(db$y, db$g)))
out$binary_ordered <- fw(free1way(ordered(c(1, 2, 3, 3, 2, 1, 3, 3, 2, 2, 3, 1, 1, 2, 3, 3)) ~ g, data = data.frame(g = factor(rep(c("a", "b"), each = 8)))))
# three groups, KW against kruskal.test
d3 <- data.frame(v = c(2.1, 3.3, 1.8, 4.4, 5.1, 6.2, 5.9, 7.7, 8.1, 3.9, 4.6, 6.8), g = factor(rep(c("a", "b", "c"), each = 4)))
out$k3 <- fw(free1way(v ~ g, data = d3))
out$k3_kruskal <- unlist(kruskal.test(v ~ g, data = d3)[c("statistic", "parameter", "p.value")])
out$k3_mu <- fw(free1way(v ~ g, data = d3, mu = c(0.1, 0.2)), FALSE)
out$k3_vcov_dim <- run(dim(vcov(free1way(v ~ g, data = d3))))$val
out$k3_confint_perm <- run(confint(free1way(v ~ g, data = d3)))
out$k3_exact <- fw(free1way(v ~ g, data = d3, exact = TRUE), FALSE)
out$k3_level_order <- fw(free1way(v ~ factor(g, levels = c("c", "a", "b")), data = d3), FALSE)
# strata: Friedman
mat <- matrix(c(5.40, 5.50, 5.55, 5.85, 5.70, 5.75, 5.20, 5.60, 5.50, 5.55, 5.50, 5.40, 5.90, 5.85, 5.70, 5.45, 5.55, 5.60, 5.40, 5.40, 5.35, 5.45, 5.50, 5.35, 5.25, 5.15, 5.00, 5.85, 5.80, 5.70, 5.25, 5.20, 5.10, 5.65, 5.55, 5.45, 5.60, 5.35, 5.45, 5.05, 5.00, 4.95, 5.50, 5.50, 5.40, 5.45, 5.55, 5.50, 5.55, 5.55, 5.35, 5.45, 5.50, 5.55, 5.50, 5.45, 5.25, 5.65, 5.60, 5.40, 5.70, 5.65, 5.55, 6.30, 6.30, 6.25), nrow = 22, byrow = TRUE, dimnames = list(1:22, c("Round Out", "Narrow Angle", "Wide Angle")))
dfr <- expand.grid(me = factor(colnames(mat), levels = colnames(mat)), id = factor(seq_len(22)))
dfr$time <- c(t(mat))
out$friedman <- fw(free1way(time ~ me | id, data = dfr))
out$friedman_ref <- unlist(friedman.test(mat)[c("statistic", "parameter", "p.value")])
# McNemar-like: 2 x 2 x n table, only discordant strata informative
Performance <- matrix(c(794, 86, 150, 570), 2, dimnames = list("1st Survey" = c("Approve", "Disapprove"), "2nd Survey" = c("Approve", "Disapprove")))
out$mcnemar_ref <- unlist(mcnemar.test(Performance, correct = FALSE)[c("statistic", "parameter", "p.value")])
s <- gl(2, 1, labels = dimnames(Performance)[[1L]])
survey <- gl(2, 1, labels = c("1st", "2nd"))
nvoters <- c(Performance)
xx <- expand.grid(survey = survey, voter = factor(seq_len(sum(nvoters))))
xx$performance <- c(rep(s[c(1, 1)], nvoters[1]), rep(s[c(2, 1)], nvoters[2]), rep(s[c(1, 2)], nvoters[3]), rep(s[c(2, 2)], nvoters[4]))
tb <- xtabs(~ performance + survey + voter, data = xx)
out$mcnemar <- fw(free1way(tb))
out$mcnemar_table_dim <- dim(tb)
# Mantel-Haenszel with UCBAdmissions
out$mh <- fw(free1way(UCBAdmissions))
out$mh_ref <- unlist(mantelhaen.test(UCBAdmissions, correct = FALSE)[c("statistic", "parameter", "p.value", "estimate")])
out$mh_confint_rao <- run(as.vector(exp(confint(free1way(UCBAdmissions), test = "Rao"))))$val
out$mh_confint_all <- run(lapply(c("Permutation", "Wald", "LRT", "Rao"), function(tt) as.vector(confint(free1way(UCBAdmissions), test = tt))))$val
out$mh_confint_level <- run(as.vector(confint(free1way(UCBAdmissions), test = "Wald", level = 0.9)))$val
out$mh_confint_parm <- run(confint(free1way(UCBAdmissions), parm = 1, test = "Wald"))$val
out$mh_dept <- run(lapply(1:6, function(i) { f <- free1way(as.table(UCBAdmissions[, , i])); list(coef = as.vector(coef(f)), ci = as.vector(confint(f))) }))$val
out$mh_jeffreys <- fw(free1way(UCBAdmissions, MPL_Jeffreys = TRUE))
out$mh_jeffreys_half <- fw(free1way(UCBAdmissions, MPL_Jeffreys = 0.5), FALSE)
out$mh_jeffreys_class <- run(class(free1way(UCBAdmissions, MPL_Jeffreys = TRUE)))$val
out$mh_jeffreys_confint <- run(as.vector(confint(free1way(UCBAdmissions, MPL_Jeffreys = TRUE))))$val
out$mh_jeffreys_confint_lrt <- run(as.vector(confint(free1way(UCBAdmissions, MPL_Jeffreys = TRUE), test = "LRT")))$val
# an ordered response in a stratified table
sat <- as.table(array(c(1, 2, 0, 0, 3, 3, 1, 2, 11, 17, 8, 4, 2, 3, 5, 2, 1, 0, 0, 0, 1, 3, 0, 1, 2, 5, 7, 9, 1, 1, 3, 6), dim = c(4, 4, 2)))
out$satisfaction <- fw(free1way(aperm(sat, c(2, 1, 3))))
out$satisfaction_dim <- dim(aperm(sat, c(2, 1, 3)))
# weights and nbins
w <- rep(c(1, 2, 1, 3), length.out = 15)
out$weights <- fw(free1way(v ~ g, data = d, weights = w))
out$weights_int_rep <- run({ rep_i <- rep(seq_len(15), w); a <- free1way(v ~ g, data = d[rep_i, ]); b <- free1way(v ~ g, data = d, weights = w); c(coef(a), coef(b), as.vector(logLik(a)), as.vector(logLik(b))) })$val
out$weights_frac <- fw(free1way(v ~ g, data = d, weights = rep(0.5, 15)), FALSE)
out$weights_zero <- fw(free1way(v ~ g, data = d, weights = c(0, rep(1, 14))), FALSE)
out$weights_neg <- fw(free1way(v ~ g, data = d, weights = c(-1, rep(1, 14))), FALSE)
out$nbins <- fw(free1way(v ~ g, data = d, nbins = 4), FALSE)
out$nbins_big <- fw(free1way(v ~ g, data = d, nbins = 100), FALSE)
out$nbins_1 <- fw(free1way(v ~ g, data = d, nbins = 1), FALSE)
out$nbins_2 <- fw(free1way(v ~ g, data = d, nbins = 2), FALSE)
out$nbins_table <- run({ f <- free1way(v ~ g, data = d, nbins = 4); as.vector(f$table) })$val
# missing values
dn <- d; dn$v[3] <- NA; dn$g[10] <- NA
out$na_default <- fw(free1way(v ~ g, data = dn), FALSE)
out$na_omit <- fw(free1way(v ~ g, data = dn, na.action = na.omit), FALSE)
out$na_vector <- fw(free1way(c(1, 2, NA, 4, 5, 6), factor(c("a", "a", "a", "b", "b", "b"))), FALSE)
out$na_inf <- fw(free1way(v ~ g, data = transform(d, v = replace(v, 3, Inf))), FALSE)
out$na_nan <- fw(free1way(v ~ g, data = transform(d, v = replace(v, 3, NaN))), FALSE)
# degenerate
out$one_group <- fw(free1way(v ~ g, data = d[d$g == "a", ]), FALSE)
out$empty_level <- fw(free1way(v ~ g, data = transform(d, g = factor(g, levels = c("a", "b", "c")))), FALSE)
out$all_tied <- fw(free1way(v ~ g, data = data.frame(v = rep(1, 10), g = factor(rep(c("a", "b"), 5)))), FALSE)
out$separated <- fw(free1way(v ~ g, data = data.frame(v = c(1, 2, 3, 10, 11, 12), g = factor(rep(c("a", "b"), each = 3)))), FALSE)
out$separated_summary <- run({ f <- free1way(v ~ g, data = data.frame(v = c(1, 2, 3, 10, 11, 12), g = factor(rep(c("a", "b"), each = 3)))); capture.output(print(summary(f))) })$val
out$n1_each <- fw(free1way(v ~ g, data = data.frame(v = c(1, 2), g = factor(c("a", "b")))), FALSE)
out$n2_each <- fw(free1way(v ~ g, data = data.frame(v = c(1, 2, 3, 4), g = factor(c("a", "a", "b", "b")))), FALSE)
out$numeric_groups <- fw(free1way(v ~ factor(g), data = transform(d, g = as.numeric(g))), FALSE)
out$character_groups <- fw(free1way(v ~ g, data = transform(d, g = as.character(g))), FALSE)
out$no_formula_numeric <- fw(free1way(d$v, d$g), FALSE)
out$varnames <- fw(free1way(d$v, d$g, varnames = c("resp", "grp")), FALSE)
out$scale_1e8 <- fw(free1way(v ~ g, data = transform(d, v = v * 1e8)), FALSE)
out$scale_1e_8 <- fw(free1way(v ~ g, data = transform(d, v = v * 1e-8)), FALSE)
out$shift_1e10 <- fw(free1way(v ~ g, data = transform(d, v = v + 1e10)), FALSE)
out$monotone_invariance <- run({ a <- free1way(v ~ g, data = d); b <- free1way(v ~ g, data = transform(d, v = exp(v))); c(coef(a), coef(b), as.vector(logLik(a)), as.vector(logLik(b))) })$val
# large n and many distinct values
set.seed(3)
dl <- data.frame(v = c(rnorm(200), rnorm(200, 0.5)), g = factor(rep(c("a", "b"), each = 200)))
out$large <- fw(free1way(v ~ g, data = dl))
out$large_nbins <- fw(free1way(v ~ g, data = dl, nbins = 20), FALSE)
out$large_wilcox <- unlist(wilcox.test(v ~ g, data = dl, exact = FALSE, correct = FALSE)[c("statistic", "p.value")])
# blocks given by the blocks argument
out$blocks_arg <- fw(free1way(dfr$time, dfr$me, blocks = dfr$id), FALSE)
# censored data
lung2 <- data.frame(time = c(5, 8, 12, 3, 9, 15, 7, 4, 11, 6, 14, 10), status = c(1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1), grp = factor(rep(c("a", "b"), each = 6)))
out$surv_logit <- fw(free1way(Surv(time, status) ~ grp, data = lung2))
out$surv_cloglog <- fw(free1way(Surv(time, status) ~ grp, data = lung2, link = "cloglog"))
out$surv_loglog <- fw(free1way(Surv(time, status) ~ grp, data = lung2, link = "loglog"))
out$surv_probit <- fw(free1way(Surv(time, status) ~ grp, data = lung2, link = "probit"))
out$surv_event_arg <- fw(free1way(lung2$time, lung2$grp, event = lung2$status == 1, link = "cloglog"), FALSE)
sd <- survdiff(Surv(time, status) ~ grp, data = lung2)
out$surv_logrank <- c(sd$chisq, sd$pvalue)
cx <- coxph(Surv(time, status) ~ grp, data = lung2)
out$surv_cox <- c(coef(cx), summary(cx)$sctest["test"], summary(cx)$logtest["test"], summary(cx)$waldtest["test"], as.vector(logLik(cx)))
out$surv_all_events <- fw(free1way(Surv(time, rep(1, 12)) ~ grp, data = lung2, link = "cloglog"), FALSE)
out$surv_all_censored <- fw(free1way(Surv(time, rep(0, 12)) ~ grp, data = lung2, link = "cloglog"), FALSE)
out$surv_nbins <- fw(free1way(Surv(time, status) ~ grp, data = lung2, nbins = 4), FALSE)
out$surv_strata <- fw(free1way(Surv(time, status) ~ grp | factor(rep(1:2, 6)), data = lung2, link = "cloglog"), FALSE)
out$surv_left <- fw(free1way(Surv(time, time + 1, status, type = "interval") ~ grp, data = lung2), FALSE)
out$surv_ties_censor <- fw(free1way(Surv(c(1, 2, 2, 3, 3, 4, 2, 2, 3, 5, 5, 6), c(1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1)) ~ grp, data = lung2, link = "cloglog"))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
