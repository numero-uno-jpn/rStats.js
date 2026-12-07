# 1.35.1 P3 (tests group C, rma.mv post-fit): the structure of confint() of an rma.mv fit without a component (the
# experiment's recording failed with "subscript out of bounds"), and the errors of a component number 1, 0, -1, 0.5
# and beyond the count (experiments/check1351-cmvpost-log.md). Black-box probes.
# Run: Rscript --vanilla - < experiments/check1351-cmvpost-probe1.R
suppressPackageStartupMessages({ library(jsonlite); library(metafor) })
rec <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(e) { w <<- c(w, conditionMessage(e)); invokeRestart("muffleWarning") })
  list(value = v, warnings = I(w))
}
d <- data.frame(study = rep(1:6, each = 3), esid = 1:18, inner = rep(c("a", "b", "c"), 6),
  yi = c(0.31, 0.12, 0.45, -0.05, 0.22, 0.18, 0.61, 0.40, 0.52, 0.08, -0.11, 0.15, 0.33, 0.29, 0.47, 0.02, 0.19, 0.25),
  vi = c(0.02, 0.03, 0.025, 0.04, 0.03, 0.02, 0.05, 0.03, 0.04, 0.02, 0.03, 0.025, 0.03, 0.04, 0.02, 0.03, 0.02, 0.04))
f1 <- rma.mv(yi, vi, random = list(~ 1 | study, ~ 1 | esid), data = d)
f2 <- rma.mv(yi, vi, random = ~ inner | study, struct = "CS", data = d)
out <- list()
out$ci_default_class <- rec(class(confint(f1)))
out$ci_default_names <- rec(names(confint(f1)))
out$ci_default_elt_class <- rec(lapply(confint(f1), class))
out$ci_inner_names <- rec(names(confint(f2)))
out$ci_inner_elt_class <- rec(lapply(confint(f2), class))
for (k in c(1, 2, 3, 0, -1, 0.5)) {
  out[[sprintf("ci_sigma2_%g", k)]] <- rec(confint(f1, sigma2 = k)$random[1, ])
  out[[sprintf("ci_rho_%g", k)]] <- rec(confint(f2, rho = k)$random[1, ])
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA, null = "null"), "\n")
