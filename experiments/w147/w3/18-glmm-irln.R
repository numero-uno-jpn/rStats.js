# W3 batch 2, UNRESOLVED-meta-2 and -3: rma.glmm's IRLN equal-effects fits (designed): the Wald test of heterogeneity
# with zero counts as add/to vary, the saturated glm by hand, AICc with few studies, and the note "Some yi/vi values
# are NA.". Public calls only.
suppressPackageStartupMessages(library(metafor))
g <- function(x) formatC(x, digits = 10, format = "g")
fit <- function(...) withCallingHandlers(rma.glmm(...), warning = function(w) { cat("  warning:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") })
# case 395 of fuzz1351-tests-meta (IRLN, EE, one moderator)
xi <- c(24, 23, 13, 5, 0, 14, 0, 31); ti <- c(941, 767, 704, 134, 688, 399, 737, 734)
m <- c(-0.16, -2.36, -2.25, -0.45, -0.77, -0.31, 0.72, -3.02)
cat("== A: QE.Wld of case 395 as add/to vary\n")
for (a in list(list(1, "only0"), list(0.5, "only0"), list(0, "only0"), list(0.5, "all"), list(0, "none"))) {
  r <- fit(measure = "IRLN", xi = xi, ti = ti, mods = ~ m, method = "EE", add = a[[1]], to = a[[2]])
  cat("add", a[[1]], "to", a[[2]], ": QE.Wld", g(r$QE.Wld), "QE.LRT", g(r$QE.LRT), "beta", g(coef(r)), "\n")
}
cat("== B: the saturated glm by hand (X then the study dummies; aliased ones dropped)\n")
D <- diag(8); colnames(D) <- paste0("s", 1:8)
X <- cbind(1, m)
for (ctl in list(glm.control(), glm.control(epsilon = 1e-12, maxit = 200))) {
  f <- glm(xi ~ 0 + X + D, offset = log(ti), family = poisson, control = ctl)
  b <- coef(f); ok <- !is.na(b); bb <- b[ok]; V <- vcov(f)
  j <- grep("^D", names(bb))
  W <- c(t(bb[j]) %*% solve(V[j, j], bb[j]))
  cat("epsilon", ctl$epsilon, "iter", f$iter, ": Wald of the dummies", g(W), " the zero studies' eta", g(f$linear.predictors[c(5, 7)]), "\n")
}
cat("== C: intercept only, counts 10, 20, 0 (times 100, 100, t0)\n")
for (t0 in c(100, 1000, 1e4)) {
  r <- fit(measure = "IRLN", xi = c(10, 20, 0), ti = c(100, 100, t0), method = "EE")
  cat("t0", t0, ": QE.Wld", g(r$QE.Wld), "QE.LRT", g(r$QE.LRT), "\n")
}
r <- fit(measure = "IRLN", xi = c(10, 20), ti = c(100, 100), method = "EE")
cat("without the zero study: QE.Wld", g(r$QE.Wld), "QE.LRT", g(r$QE.LRT), "\n")
r <- fit(measure = "IRLN", xi = c(10, 20, 0), ti = c(100, 100, 100), method = "EE", add = 0, to = "all")
cat("add 0 to all: QE.Wld", g(r$QE.Wld), "QE.LRT", g(r$QE.LRT), "\n")
r <- fit(measure = "IRLN", xi = c(10, 20, 0), ti = c(100, 100, 100), method = "EE", add = 0, to = "only0")
cat("add 0 to only0: QE.Wld", g(r$QE.Wld), "QE.LRT", g(r$QE.LRT), "\n")
cat("== D: AICc with few studies (fit.stats: ll dev AIC BIC AICc)\n")
for (s in list(list(c(10, 20), c(100, 100), NULL, "EE"), list(c(10, 20, 30), c(100, 100, 100), c(1, 2, 4), "EE"),
               list(c(10, 20, 30, 15), c(100, 100, 100, 100), c(1, 2, 4, 3), "EE"), list(c(10, 20, 30), c(100, 100, 100), NULL, "ML"),
               list(c(10, 20, 30, 15), c(100, 100, 100, 100), c(1, 2, 4, 3), "ML"))) {
  r <- if (is.null(s[[3]])) fit(measure = "IRLN", xi = s[[1]], ti = s[[2]], method = s[[4]]) else { mm <- s[[3]]; fit(measure = "IRLN", xi = s[[1]], ti = s[[2]], mods = ~ mm, method = s[[4]]) }
  cat("k", length(s[[1]]), "p", length(coef(r)), s[[4]], ":", g(unlist(r$fit.stats[, 1])), "\n")
}
cat("rma.mv, 3 studies, one moderator, ~ 1 | study:\n")
dd <- data.frame(yi = c(0.1, 0.5, 0.3), vi = c(0.01, 0.02, 0.015), x = c(1, 2, 4), study = 1:3)
r <- rma.mv(yi, vi, mods = ~ x, random = ~ 1 | study, data = dd)
cat("  ML/REML fit.stats:", g(unlist(r$fit.stats[, 1])), g(unlist(r$fit.stats[, 2])), "\n")
r <- rma.mv(yi, vi, mods = ~ x, random = ~ 1 | study, data = dd, method = "ML")
cat("  ML fit.stats (ML column):", g(unlist(r$fit.stats[, 1])), "\n")
cat("== E: the note on NA estimates\n")
cat("IRLN zero, add 0, to all:\n"); r <- fit(measure = "IRLN", xi = c(10, 20, 0, 5), ti = c(100, 100, 100, 100), method = "EE", add = 0, to = "all")
cat("IRLN zero, add 0, to only0:\n"); r <- fit(measure = "IRLN", xi = c(10, 20, 0, 5), ti = c(100, 100, 100, 100), method = "EE", add = 0, to = "only0")
cat("PLO zero, add 0:\n"); r <- fit(measure = "PLO", xi = c(10, 20, 0, 5), ni = c(100, 100, 100, 100), method = "EE", add = 0)
cat("OR one zero cell, add 0:\n"); r <- fit(measure = "OR", ai = c(10, 0, 5, 8), bi = c(90, 100, 95, 92), ci = c(12, 4, 7, 9), di = c(88, 96, 93, 91), method = "EE", add = 0)
cat("OR double zero, drop00 TRUE:\n"); r <- fit(measure = "OR", ai = c(10, 0, 5, 8), bi = c(90, 100, 95, 92), ci = c(12, 0, 7, 9), di = c(88, 100, 93, 91), method = "EE")
cat("OR double zero, drop00 FALSE, add 0:\n"); r <- fit(measure = "OR", ai = c(10, 0, 5, 8), bi = c(90, 100, 95, 92), ci = c(12, 0, 7, 9), di = c(88, 100, 93, 91), method = "EE", drop00 = FALSE, add = 0)
cat("OR double zero, drop00 TRUE, add 0:\n"); r <- fit(measure = "OR", ai = c(10, 0, 5, 8), bi = c(90, 100, 95, 92), ci = c(12, 0, 7, 9), di = c(88, 100, 93, 91), method = "EE", add = 0)
cat("IRR one zero, add 0:\n"); r <- fit(measure = "IRR", x1i = c(10, 0, 5, 8), t1i = c(100, 100, 100, 100), x2i = c(12, 4, 7, 9), t2i = c(100, 100, 100, 100), method = "EE", add = 0)
