# 1.35.1 P3 (tests group B, robust covariances): vcovCL's multi0 with one-way clustering for the types HC0 to HC3 of an
# unweighted lm (experiments/check1351-bsw-log.md). Black-box probe. Run: Rscript --vanilla - < experiments/check1351-bsw-probe2.R
suppressPackageStartupMessages({ library(jsonlite); library(sandwich) })
d <- data.frame(
  y = c(2.1, 5.3, 1.2, 7.4, 4.1, 3.3, 6.2, 9.1, 2.4, 5.5, 8.3, 6.1),
  x1 = c(0.3, 1.2, -0.5, 2.1, 0.8, -0.2, 1.5, 2.4, -1.1, 0.9, 1.7, 1.1),
  x2 = c(1.4, -0.3, 0.6, 0.2, -1.2, 0.9, 0.4, -0.8, 1.1, -0.1, 0.7, -0.6),
  cl = c("a", "b", "c", "d", "a", "b", "c", "d", "a", "b", "c", "d"))
f <- lm(y ~ x1 + x2, d)
out <- list()
for (ty in c("HC0", "HC1", "HC2", "HC3")) for (m0 in c(FALSE, TRUE)) for (ca in c(TRUE, FALSE))
  out[[sprintf("%s_m%d_c%d", ty, m0, ca)]] <- as.vector(t(vcovCL(f, cluster = d$cl, type = ty, multi0 = m0, cadjust = ca)))
cat(toJSON(out, digits = NA))
