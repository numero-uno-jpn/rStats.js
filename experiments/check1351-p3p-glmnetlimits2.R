# 1.35.1 P3 (p3p): follow-up of check1351-p3p-glmnetlimits1. (1) The path without the control argument against
# control = list() (binomial alpha 1 stopped at 5 lambdas in probe 1). (2) Which limits keep the path from ending at
# fdev: a limit of exactly 0 on one column, on all, a small negative one. The data as in probe 1, written out (JSON)
# for rStats.js. Public calls only; run as cat <this> | Rscript --vanilla -.
suppressPackageStartupMessages({ library(glmnet); library(jsonlite) })
set.seed(1)
n <- 30
x <- matrix(round(rnorm(n * 3), 3), n, 3)
eta <- 0.3 + x %*% c(0.8, -0.5, 0)
ys <- list(gaussian = round(1 + 2 * eta[, 1] + rnorm(n), 3), binomial = as.numeric(runif(n) < plogis(eta[, 1])), poisson = rpois(n, exp(eta[, 1])))
cat(toJSON(list(x = x, y = ys), digits = NA), "\n")
show <- function(label, f) cat(sprintf("%-40s %d lambdas, dev.ratio %s\n", label, length(f$lambda), paste(signif(f$dev.ratio, 6), collapse = " ")))
for (fam in names(ys)) {
  show(paste(fam, "no control"), glmnet(x, ys[[fam]], family = fam))
  show(paste(fam, "control list()"), glmnet(x, ys[[fam]], family = fam, control = list()))
  show(paste(fam, "control thresh 1e-14"), glmnet(x, ys[[fam]], family = fam, control = list(thresh = 1e-14)))
}
lims <- list(lower_0_col1 = list(lower.limits = c(0, -Inf, -Inf)), lower_0_col3 = list(lower.limits = c(-Inf, -Inf, 0)),
  upper_0_col2 = list(upper.limits = c(Inf, 0, Inf)), upper_0_col3 = list(upper.limits = c(Inf, Inf, 0)),
  lower_small = list(lower.limits = -1e-10), lower_0 = list(lower.limits = 0), both_finite = list(lower.limits = -1, upper.limits = 1))
for (ln in names(lims)) for (fam in c("gaussian", "binomial")) {
  show(paste(fam, ln), do.call(glmnet, c(list(x, ys[[fam]], family = fam), lims[[ln]])))
  show(paste(fam, ln, "fdev 0.5"), do.call(glmnet, c(list(x, ys[[fam]], family = fam, control = list(fdev = 0.5)), lims[[ln]])))
}
