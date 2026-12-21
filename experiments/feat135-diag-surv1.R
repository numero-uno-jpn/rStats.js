# 1.35.0 survival (experiments/feat135-diag-log.md): what summary(survfit, scale) changes, and how residuals.coxph's
# score, dfbeta and dfbetas relate to each other (weights, strata, counting process, cluster, collapse), from the
# public functions' output only.
suppressPackageStartupMessages(library(survival))
options(digits = 15)
small <- data.frame(time = c(1, 2, 2, 2, 3, 4, 4, 5, 6, 6, 7, 8), status = c(1, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1),
                    g = rep(c("a", "b"), 6))
f <- survfit(Surv(time, status) ~ g, data = small)
s1 <- summary(f, censored = TRUE); s2 <- summary(f, censored = TRUE, scale = 2)
for (nm in names(s1)) {
  a <- s1[[nm]]; b <- s2[[nm]]
  if (is.numeric(a) && length(a) == length(b)) cat(nm, ": ratio", paste(signif(unique(round(a / b, 12)), 6), collapse = " "), "\n")
  else if (!identical(a, b)) { cat(nm, "differs\n"); print(a); print(b) }
}
print(s2$table); print(summary(f, rmean = 5, scale = 2)$table); print(summary(f, rmean = 5)$table)
print(summary(f, times = c(2, 4), scale = 2)$time)
# print with scale
print(f, scale = 2, rmean = "common")
# survfit.coxph summary scale
cf <- coxph(Surv(time, status) ~ g, data = small)
sc1 <- summary(survfit(cf), censored = TRUE); sc2 <- summary(survfit(cf), censored = TRUE, scale = 2)
for (nm in names(sc1)) { a <- sc1[[nm]]; b <- sc2[[nm]]; if (is.numeric(a) && length(a) == length(b) && !identical(a, b)) cat("coxph", nm, ": ratio", paste(signif(unique(round(a / b, 12)), 6), collapse = " "), "\n") }
print(sc2$table)
# scale 0, negative, NA
for (sc in list(0, -1, NA, Inf, c(1, 2))) print(tryCatch(summary(f, scale = sc)$table, error = function(e) conditionMessage(e)))

# coxph residuals
set.seed(1)
n <- 30
d <- data.frame(time = rexp(n), status = rbinom(n, 1, 0.7), x1 = rnorm(n), x2 = rbinom(n, 1, 0.5),
                w = runif(n, 0.5, 2), st = rep(1:2, 15), cl = rep(1:10, each = 3))
d$time[5] <- d$time[6]  # a tie
fit <- coxph(Surv(time, status) ~ x1 + x2, data = d)
sc <- residuals(fit, type = "score"); db <- residuals(fit, type = "dfbeta"); dbs <- residuals(fit, type = "dfbetas")
cat("dfbeta = score %*% var:", max(abs(db - sc %*% fit$var)), "\n")
cat("dfbetas = dfbeta / se:", max(abs(dbs - sweep(db, 2, sqrt(diag(fit$var)), "/"))), "\n")
print(dimnames(sc)); print(class(sc)); print(dim(sc))
# weights
fw <- coxph(Surv(time, status) ~ x1 + x2, data = d, weights = w)
scw <- residuals(fw, type = "score"); scw2 <- residuals(fw, type = "score", weighted = TRUE)
cat("score weighted = w * score:", max(abs(scw2 - d$w * scw)), "\n")
dbw <- residuals(fw, type = "dfbeta"); dbw0 <- residuals(fw, type = "dfbeta", weighted = FALSE)
cat("var used for dfbeta (naive):", max(abs(dbw - d$w * scw %*% fw$naive.var)), " (robust var):", max(abs(dbw - d$w * scw %*% fw$var)), "\n")
cat("dfbeta weighted=FALSE = score %*% naive.var:", max(abs(dbw0 - scw %*% fw$naive.var)), "\n")
dbsw <- residuals(fw, type = "dfbetas")
cat("dfbetas w: / sqrt(diag naive):", max(abs(dbsw - sweep(dbw, 2, sqrt(diag(fw$naive.var)), "/"))), " / sqrt(diag var):", max(abs(dbsw - sweep(dbw, 2, sqrt(diag(fw$var)), "/"))), "\n")
cat("is fw robust:", !is.null(fw$naive.var), "\n")
# cluster
fc <- coxph(Surv(time, status) ~ x1 + x2, data = d, cluster = cl)
scc <- residuals(fc, type = "score"); dbc <- residuals(fc, type = "dfbeta")
print(dim(scc)); print(dim(dbc))
dbcc <- residuals(fc, type = "dfbeta", collapse = TRUE); print(dim(dbcc))
cat("collapse=TRUE = rowsum:", max(abs(dbcc - rowsum(dbc, d$cl))), "\n")
cat("var = crossprod(collapsed dfbeta):", max(abs(fc$var - crossprod(dbcc))), "\n")
cat("dfbeta cluster uses naive var:", max(abs(dbc - scc %*% fc$naive.var)), "\n")
dbsc <- residuals(fc, type = "dfbetas")
cat("dfbetas cluster / sqrt(diag naive):", max(abs(dbsc - sweep(dbc, 2, sqrt(diag(fc$naive.var)), "/"))), "\n")
print(tryCatch(dim(residuals(fit, type = "score", collapse = d$cl)), error = function(e) conditionMessage(e)))
print(tryCatch(rownames(residuals(fit, type = "score", collapse = rev(d$cl))), error = function(e) conditionMessage(e)))
print(tryCatch(residuals(fit, type = "score", collapse = d$cl[1:5]), error = function(e) conditionMessage(e)))
print(tryCatch(rownames(residuals(fit, type = "score", collapse = factor(d$cl, levels = 10:1))), error = function(e) conditionMessage(e)))
# strata, counting process, one covariate
fs <- coxph(Surv(time, status) ~ x1 + strata(st), data = d)
print(class(residuals(fs, type = "score"))); print(head(residuals(fs, type = "score")))
d2 <- data.frame(start = c(0, 1, 0, 2, 0, 0, 3, 0), stop = c(1, 4, 2, 5, 3, 3, 6, 7), event = c(0, 1, 0, 1, 1, 0, 1, 0),
                 x = c(1, 1, 0, 0, 2, 1, 1, 0), id = c(1, 1, 2, 2, 3, 4, 4, 5))
fcp <- coxph(Surv(start, stop, event) ~ x, data = d2, id = id)
print(fcp$naive.var); print(residuals(fcp, type = "dfbeta")); print(residuals(fcp, type = "dfbeta", collapse = TRUE))
print(residuals(fcp, type = "score")); print(residuals(fcp, type = "dfbetas"))
# missing rows: na.omit vs na.exclude
dm <- d; dm$x1[3] <- NA
fm <- coxph(Surv(time, status) ~ x1 + x2, data = dm); print(dim(residuals(fm, type = "score")))
fe <- coxph(Surv(time, status) ~ x1 + x2, data = dm, na.action = na.exclude); print(dim(residuals(fe, type = "score"))); print(residuals(fe, type = "score")[1:4, ])
# aliased column
d$x3 <- d$x1 * 2
fa <- coxph(Surv(time, status) ~ x1 + x3 + x2, data = d); print(coef(fa)); print(head(residuals(fa, type = "dfbeta"), 3)); print(head(residuals(fa, type = "dfbetas"), 3)); print(head(residuals(fa, type = "score"), 3))
# breslow
fb <- coxph(Surv(time, status) ~ x1 + x2, data = d, ties = "breslow"); print(head(residuals(fb, type = "score"), 3))
# no events
d0 <- d; d0$status <- 0
print(tryCatch(residuals(coxph(Surv(time, status) ~ x1, data = d0), type = "score"), error = function(e) conditionMessage(e), warning = function(w) conditionMessage(w)))
# frailty and tt
ff <- coxph(Surv(time, status) ~ x1 + frailty(cl), data = d); print(tryCatch(head(residuals(ff, type = "score"), 3), error = function(e) conditionMessage(e)))
print(tryCatch(head(residuals(ff, type = "dfbeta"), 3), error = function(e) conditionMessage(e)))
ft <- coxph(Surv(time, status) ~ x1 + tt(x2), data = d, tt = function(x, t, ...) x * log(t + 2)); print(tryCatch(dim(residuals(ft, type = "score")), error = function(e) conditionMessage(e)))
# init / iter.max = 0
f0 <- coxph(Surv(time, status) ~ x1 + x2, data = d, init = c(0.3, -0.2), control = coxph.control(iter.max = 0)); print(head(residuals(f0, type = "score"), 3))
