# 1.35.0 metafor, the rest, experiment 7 (probe): sandwich's HC2 as the reference of CR2 (experiment 6 differed by
# (n - 1)/n in clusters of one estimate and otherwise): vcovHC(type = "HC2") (no clusters) and vcovCL(type = "HC2")
# with its default cadjust, for the clusters of one estimate (bangertdrowns) and the equal-variance clusters (log 3).
suppressPackageStartupMessages({ library(metafor); library(sandwich); library(jsonlite) })
out <- list()
b <- dat.bangertdrowns2004
b <- b[!is.na(b$yi), ]
f1 <- rma(yi, vi, data = b)
m1 <- lm(b$yi ~ 1, weights = 1 / (b$vi + f1$tau2))
out$hc2 <- unname(vcovHC(m1, type = "HC2"))
out$clDefault <- unname(vcovCL(m1, cluster = b$id, type = "HC2"))
set.seed(7)
cl <- rep(1:6, times = c(2, 3, 1, 4, 2, 3)); v <- rep(c(0.02, 0.05, 0.03, 0.04, 0.06, 0.01), times = c(2, 3, 1, 4, 2, 3))
y <- round(rnorm(15, 0.3, 0.2), 3); x <- round(runif(15, 0, 10), 2)
m2 <- lm(y ~ x, weights = 1 / v)
out$eqDefault <- unname(vcovCL(m2, cluster = cl, type = "HC2"))
out$eqHC0 <- unname(vcovCL(m2, cluster = cl, type = "HC0", cadjust = FALSE))
m3 <- lm(y ~ x)
out$olsDefault <- unname(vcovCL(m3, cluster = cl, type = "HC2"))
out$olsNoAdj <- unname(vcovCL(m3, cluster = cl, type = "HC2", cadjust = FALSE))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "null"))
