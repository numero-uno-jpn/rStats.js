# 1.34.0 X3 (experiments/check134-X3-log.md): the follow-up functions of fits on degenerate data (the functions the
# check found without such a case: briefs/check-2026-12/2-tests.ja.md, 5): geeglm with clusters of one and with one
# cluster (vcov, predict, anova, QIC), polr with a constant column dropped (vcov, confint, predict), multinom with two
# levels and a constant column (vcov, confint, predict), glmnet with only constant columns (coef, predict), cv.glmnet
# leave-one-out on eight rows, betareg on three observations (predict, residuals), survreg with one event (predict).
# Each call records R's value, its warnings, or its error (time limit 60 s; printed output to stderr). One JSON
# document on stdout.
suppressPackageStartupMessages({ library(jsonlite); library(MASS); library(nnet); library(geepack); library(glmnet)
  library(betareg); library(survival) })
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
x <- c(1, 2, 3, 4, 5, 6, 7, 8)
y <- c(1.2, 1.9, 3.2, 3.8, 5.1, 6.3, 6.8, 8.4)
out <- list(version = R.version.string)
gd <- data.frame(y = y, x = x)
gfu <- function(f) list(vcov = as.vector(vcov(f)), predict = unname(predict(f, data.frame(x = c(2, 9)))),
  anova = unname(anova(f)[, 2]), QIC = unname(QIC(f)[1:2]))
out$gee <- list(
  singletons_ex = run(gfu(geeglm(y ~ x, id = 1:8, data = gd, corstr = "exchangeable"))),
  one_cluster_ind = run(gfu(geeglm(y ~ x, id = rep(1, 8), data = gd, corstr = "independence"))))
yo <- factor(c("a", "b", "a", "c", "b", "c", "a", "c"), levels = c("a", "b", "c"))
pd <- data.frame(y = yo, x = c(1, 2, 3, 4, 5, 6, 2.5, 5.5), k = 3)
out$polr <- run({ f <- polr(y ~ x + k, data = pd, Hess = TRUE)
  list(vcov = as.vector(vcov(f)), confint = as.vector(confint(f)), probs = as.vector(t(predict(f, data.frame(x = c(2, 6), k = 3), type = "probs")))) })
md <- data.frame(y = factor(c("a", "b", "a", "b", "b", "a", "b", "a")), x = c(1, 2, 3, 4, 5, 6, 2.5, 5.5), k = 3)
out$multinom <- run({ f <- multinom(y ~ x, data = md, trace = FALSE)
  list(vcov = as.vector(vcov(f)), confint = as.vector(confint(f)), probs = unname(predict(f, data.frame(x = c(2, 6)), type = "probs"))) })
out$multinom_const <- run({ f <- multinom(y ~ x + k, data = md, trace = FALSE)
  list(probs = unname(predict(f, data.frame(x = c(2, 6), k = 3), type = "probs")), deviance = f$deviance) })
Xc <- cbind(rep(1, 8), rep(2, 8))
out$glmnet_const <- run({ f <- glmnet(Xc, y, lambda = c(0.5, 0.1))
  list(coef = as.vector(as.matrix(coef(f, s = 0.3))), predict = as.vector(predict(f, Xc[1:2, ], s = 0.3))) })
X2 <- cbind(x, c(2, 1, 4, 3, 6, 5, 8, 7))
out$cv_loo <- run({ f <- cv.glmnet(X2, y, foldid = 1:8, lambda = c(1, 0.5, 0.1))
  list(cvm = f$cvm, cvsd = f$cvsd, nzero = unname(f$nzero)) })
yb <- c(0.21, 0.33, 0.29)
out$betareg_n3 <- run({ f <- betareg(y ~ x, data = data.frame(y = yb, x = x[1:3]))
  list(predict = unname(predict(f, data.frame(x = c(1.5, 4)))), pearson = unname(residuals(f, type = "pearson")), sweighted2 = unname(residuals(f))) })
out$survreg_one <- run({ f <- survreg(Surv(t, s) ~ x, data = data.frame(t = c(2, 3, 5, 7, 8, 10, 12, 15), s = c(0, 0, 1, 0, 0, 0, 0, 0), x = c(0.5, 1.2, -0.3, 0.8, 2.1, -1, 0.4, 1.5)))
  p <- predict(f, data.frame(x = c(0, 1)), se.fit = TRUE); list(fit = unname(p$fit), se = unname(p$se.fit)) })
cat(toJSON(out, auto_unbox = TRUE, null = "null", digits = NA), "\n")
