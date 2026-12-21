# 1.35.1 P3 (tests group B, robust covariances): vcovCL's multi0 with one-way clustering and with the default clusters
# (each observation its own), and coefci with an empty selection (experiments/check1351-bsw-log.md). Black-box probes.
# Run: Rscript --vanilla - < experiments/check1351-bsw-probe1.R
suppressPackageStartupMessages({ library(jsonlite); library(sandwich); library(lmtest) })
rec <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(e) { w <<- c(w, conditionMessage(e)); invokeRestart("muffleWarning") })
  if (is.matrix(v)) v <- as.vector(t(v))
  list(value = v, warnings = I(w))
}
d <- data.frame(
  y = c(2.1, 5.3, 1.2, 7.4, 4.1, 3.3, 6.2, 9.1, 2.4, 5.5, 8.3, 6.1),
  x1 = c(0.3, 1.2, -0.5, 2.1, 0.8, -0.2, 1.5, 2.4, -1.1, 0.9, 1.7, 1.1),
  x2 = c(1.4, -0.3, 0.6, 0.2, -1.2, 0.9, 0.4, -0.8, 1.1, -0.1, 0.7, -0.6),
  cl = c("a", "b", "c", "a", "b", "c", "a", "b", "c", "a", "b", "c"),
  cl2 = c("u", "v", "u", "v", "u", "v", "w", "w", "u", "v", "w", "u"))
f <- lm(y ~ x1 + x2, d)
fp <- glm(round(y) ~ x1 + x2, poisson, d)
out <- list()
for (m0 in c(FALSE, TRUE)) for (ca in c(TRUE, FALSE)) {
  tag <- sprintf("m%d_c%d", m0, ca)
  out[[paste0("lm_default_", tag)]] <- rec(vcovCL(f, multi0 = m0, cadjust = ca))
  out[[paste0("lm_oneway_", tag)]] <- rec(vcovCL(f, cluster = d$cl, multi0 = m0, cadjust = ca))
  out[[paste0("lm_twoway_", tag)]] <- rec(vcovCL(f, cluster = d[, c("cl", "cl2")], multi0 = m0, cadjust = ca))
  out[[paste0("p_default_", tag)]] <- rec(vcovCL(fp, multi0 = m0, cadjust = ca))
  out[[paste0("p_oneway_", tag)]] <- rec(vcovCL(fp, cluster = d$cl, multi0 = m0, cadjust = ca))
}
out$lm_default_HC0 <- rec(vcovHC(f, type = "HC0"))
out$lm_default_HC1 <- rec(vcovHC(f, type = "HC1"))
out$ci_0 <- rec(coefci(f, parm = 0))
out$ci_empty_name <- rec(coefci(f, parm = "zz"))
out$ci_int0 <- rec(coefci(f, parm = integer(0)))
out$ci_neg <- rec(coefci(f, parm = -1))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
