# 1.35.1 P3 (tests group C, rma.mv post-fit): the elements of profile() of an rma.mv fit for one component (the
# experiment's recording failed with "attempt to select less than one element in get1index") (check1351-cmvpost-log.md)
# Run: Rscript --vanilla - < experiments/check1351-cmvpost-probe2.R
suppressPackageStartupMessages({ library(jsonlite); library(metafor) })
d <- data.frame(study = rep(1:6, each = 3), esid = 1:18, inner = rep(c("a", "b", "c"), 6),
  yi = c(0.31, 0.12, 0.45, -0.05, 0.22, 0.18, 0.61, 0.40, 0.52, 0.08, -0.11, 0.15, 0.33, 0.29, 0.47, 0.02, 0.19, 0.25),
  vi = c(0.02, 0.03, 0.025, 0.04, 0.03, 0.02, 0.05, 0.03, 0.04, 0.02, 0.03, 0.025, 0.03, 0.04, 0.02, 0.03, 0.02, 0.04))
f1 <- rma.mv(yi, vi, random = list(~ 1 | study, ~ 1 | esid), data = d)
f2 <- rma.mv(yi, vi, random = ~ inner | study, struct = "CS", data = d)
p1 <- profile(f1, sigma2 = 2, steps = 3, plot = FALSE, progbar = FALSE)
p2 <- profile(f2, rho = 1, steps = 3, plot = FALSE, progbar = FALSE)
p0 <- profile(f1, steps = 3, plot = FALSE, progbar = FALSE)
out <- list(p1_class = class(p1), p1_names = names(p1), p2_names = names(p2), p0_class = class(p0), p0_names = names(p0),
  p0_first_names = names(p0[[1]]))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, null = "null"), "\n")
