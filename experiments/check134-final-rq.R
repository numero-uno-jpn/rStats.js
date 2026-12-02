# check134-final-rq.R: summary.rq (se = "nid") and anova.rq on small data where some sparsities are not positive
# but the covariance is not singular: the warning "n non-positive fis" with a result (to replace the cases of
# check134-C2-misc2.R, where R itself stops with "singular matrix in 'backsolve'").
# Output: JSON on stdout. Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
suppressPackageStartupMessages(library(quantreg))
grab <- function(expr) {
  w <- character(0)
  r <- tryCatch(withCallingHandlers({ v <- expr; list(ok = TRUE, value = v) },
                                    warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") }),
                error = function(e) list(error = conditionMessage(e)))
  r$warnings <- I(w)
  r
}
yr <- c(1.2, 1.9, 3.2, 3.8, 5.1, 6.3, 6.8, 8.4, 9.1, 9.7)
dat <- function(n) data.frame(y = yr[1:n], x = 1:n, z = (1:n * 7) %% 5)
res <- list(R = R.version.string)
cases <- list(n6_t20_50 = list(6, c(0.2, 0.5)), n10_t25_75 = list(10, c(0.25, 0.75)), n10_t40_60 = list(10, c(0.4, 0.6)),
              n8_t20_50 = list(8, c(0.2, 0.5)), n8_t20_80 = list(8, c(0.2, 0.8)))
for (nm in names(cases)) {
  d <- dat(cases[[nm]][[1]]); taus <- cases[[nm]][[2]]
  fit <- grab(rq(y ~ x, tau = taus, data = d))
  f <- suppressWarnings(rq(y ~ x, tau = taus, data = d))
  res[[nm]] <- list(
    fit = list(coef = unname(as.vector(coef(f))), warnings = fit$warnings),
    summary = grab(lapply(summary(f, se = "nid"), function(s) unname(s$coefficients[, 2]))),
    anova = grab({ a <- anova(f); unname(unlist(a$table[1, ])) }),
    anova_sep = grab({ a <- anova(f, joint = FALSE); unname(as.matrix(a$table)) }))
}
nested <- list(n10_t30 = list(10, 0.3), n6_t50 = list(6, 0.5), n7_t50 = list(7, 0.5))
for (nm in names(nested)) {
  d <- dat(nested[[nm]][[1]]); tau <- nested[[nm]][[2]]
  w2 <- grab(rq(y ~ x + z, tau = tau, data = d))$warnings
  w1 <- grab(rq(y ~ x, tau = tau, data = d))$warnings
  f2 <- suppressWarnings(rq(y ~ x + z, tau = tau, data = d)); f1 <- suppressWarnings(rq(y ~ x, tau = tau, data = d))
  res[[paste0("nested_", nm)]] <- list(fit_warnings = list(big = w2, small = w1),
    anova = grab({ a <- anova(f2, f1); unname(unlist(a$table[1, ])) }))
}
# the 12-point data of check134-C2-misc2.R: the fits' own warnings (that script suppressed them)
dq <- data.frame(x = c(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12), z = c(2, 1, 4, 3, 6, 5, 8, 7, 10, 9, 12, 11),
                 y = c(1.2, 2.1, 2.9, 4.3, 5.1, 5.8, 7.4, 8.0, 8.8, 10.4, 11.1, 11.8))
res$dq_fits <- list(big = grab(coef(rq(y ~ x + z, data = dq))), small = grab(coef(rq(y ~ x, data = dq))))
cat(toJSON(res, auto_unbox = TRUE, digits = NA, null = "null", force = TRUE))
