# 1.35.0 metafor, the rest, experiment 6: robust(clubSandwich = TRUE) needs the clubSandwich package, which is not in
# the image (its error recorded); as a partial reference the CR2 matrix of sandwich::vcovCL(type = "HC2",
# cadjust = FALSE) on the weighted lm with the weights 1/(vi + tau2), which is Bell and McCaffrey's adjustment of the
# whitened model: equal to Pustejovsky and Tipton's (2018) CR2 where the variances are equal within each cluster
# (and for clusters of one estimate) (log 3).
suppressPackageStartupMessages({ library(metafor); library(sandwich); library(jsonlite) })
out <- list()
try1 <- function(e) { w <- character(0); r <- tryCatch(withCallingHandlers(e, warning = function(x) { w <<- c(w, conditionMessage(x)); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err))); list(value = r, warnings = w) }
cr2 <- function(f, cl, X) { w <- 1 / (f$vi + f$tau2); m <- lm(f$yi ~ X - 1, weights = w); unname(vcovCL(m, cluster = cl, type = "HC2", cadjust = FALSE)) }
b <- dat.bangertdrowns2004
b <- b[!is.na(b$yi), ]
out$bangert <- list(yi = b$yi, vi = b$vi, id = b$id, length = b$length)
f1 <- rma(yi, vi, data = b)
out$bangertCS <- try1(robust(f1, cluster = id, clubSandwich = TRUE)$se)
out$bangertCR1 <- try1(list(se = robust(f1, cluster = id)$se, tau2 = f1$tau2))
out$bangertHC2 <- try1(cr2(f1, b$id, cbind(rep(1, nrow(b)))))
f2 <- rma(yi, vi, mods = ~ length, data = b)
bl <- b[!is.na(b$length), ]
out$bangertLenHC2 <- try1(cr2(f2, bl$id, cbind(1, bl$length)))
out$bangertLenTau2 <- f2$tau2
# equal variances within clusters: EE with vi equal in each cluster
set.seed(7)
cl <- rep(1:6, times = c(2, 3, 1, 4, 2, 3)); v <- rep(c(0.02, 0.05, 0.03, 0.04, 0.06, 0.01), times = c(2, 3, 1, 4, 2, 3))
y <- round(rnorm(15, 0.3, 0.2), 3); x <- round(runif(15, 0, 10), 2)
out$eq <- list(yi = y, vi = v, cl = cl, x = x)
for (m in c("EE", "REML")) {
  f <- rma(y, v, mods = ~ x, method = m)
  out[[paste0("eq", m)]] <- try1(list(tau2 = f$tau2, hc2 = cr2(f, cl, cbind(1, x)), cr1 = unname(robust(f, cluster = cl)$vb)))
}
# unequal variances within clusters (where the two conventions differ)
v2 <- round(runif(15, 0.01, 0.08), 3)
out$uneq <- list(vi = v2)
f <- rma(y, v2, mods = ~ x, method = "EE")
out$uneqEE <- try1(list(hc2 = cr2(f, cl, cbind(1, x))))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "null"))
