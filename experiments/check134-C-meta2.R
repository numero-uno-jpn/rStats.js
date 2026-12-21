# check134-C-meta2.R: follow-up of check134-C-meta (1.34.0, group C). When metabin gives its note on Peto's method
# (allstudies, incr, method.incr), what metacont and metamean do with a standard deviation of 0 (the study's weight and
# k), what trimfill returns with two studies, and the warning of a negative mean with ROM and MLN.
library(jsonlite)
suppressPackageStartupMessages({ library(meta) })
out <- list(R = R.version.string, meta = as.character(packageVersion("meta")))
grab <- function(expr) {
  w <- character(0)
  r <- tryCatch(withCallingHandlers(expr, warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") }),
                error = function(e) list(error = conditionMessage(e)))
  if (!is.list(r)) r <- list(value = r)
  r$warnings <- I(unique(w))
  r
}
e1 <- c(5, 0, 3, 10, 0); n1 <- c(50, 40, 30, 60, 20); e2 <- c(8, 2, 0, 15, 0); n2 <- c(50, 40, 30, 60, 20)
pk <- function(m) list(k = m$k, TE.common = m$TE.common, w.common = m$w.common, TE = m$TE, seTE = m$seTE)
res <- list()
res$peto <- grab(pk(metabin(e1, n1, e2, n2, sm = "OR", method = "Peto")))
res$peto_allst <- grab(pk(metabin(e1, n1, e2, n2, sm = "OR", method = "Peto", allstudies = TRUE)))
res$peto_allst_nodz <- grab(pk(metabin(e1[1:4], n1[1:4], e2[1:4], n2[1:4], sm = "OR", method = "Peto", allstudies = TRUE)))
res$peto_allst_nozero <- grab(pk(metabin(c(5, 3), c(50, 30), c(8, 4), c(50, 30), sm = "OR", method = "Peto", allstudies = TRUE)))
res$peto_incr1 <- grab(pk(metabin(e1, n1, e2, n2, sm = "OR", method = "Peto", incr = 1)))
res$peto_incr05 <- grab(pk(metabin(e1, n1, e2, n2, sm = "OR", method = "Peto", incr = 0.5)))
res$peto_all <- grab(pk(metabin(e1, n1, e2, n2, sm = "OR", method = "Peto", method.incr = "all")))
res$peto_if0all <- grab(pk(metabin(e1, n1, e2, n2, sm = "OR", method = "Peto", method.incr = "if0all")))
res$peto_nozero_all <- grab(pk(metabin(c(5, 3), c(50, 30), c(8, 4), c(50, 30), sm = "OR", method = "Peto", method.incr = "all")))
n1c <- c(20, 30, 25, 3); m1 <- c(5, 6, 5.5, 7); s1 <- c(1, 1.5, 1.2, 0.8); n2c <- c(20, 30, 25, 3); m2 <- c(4.5, 5, 5.4, 6); s2 <- c(1.1, 1.4, 1, 0.9)
res$cont_sd0_MD <- grab(pk(metacont(n1c, m1, c(0, 1.5, 1.2, 0.8), n2c, m2, s2)))
res$cont_sd0_SMD <- grab(pk(metacont(n1c, m1, c(0, 1.5, 1.2, 0.8), n2c, m2, s2, sm = "SMD")))
res$cont_sd0_ROM <- grab(pk(metacont(n1c, m1, c(0, 1.5, 1.2, 0.8), n2c, m2, s2, sm = "ROM")))
res$cont_sd0both_MD <- grab(pk(metacont(n1c, m1, c(0, 1.5, 1.2, 0.8), n2c, m2, c(0, 1.4, 1, 0.9))))
res$cont_ROM_neg <- grab(pk(metacont(n1c, c(-5, 6, 5.5, 7), s1, n2c, m2, s2, sm = "ROM")))
res$cont_ROM_negboth <- grab(pk(metacont(n1c, c(-5, 6, 5.5, 7), s1, n2c, c(-4.5, 5, 5.4, 6), s2, sm = "ROM")))
res$cont_ROM_zero <- grab(pk(metacont(n1c, c(0, 6, 5.5, 7), s1, n2c, m2, s2, sm = "ROM")))
res$mean_sd0 <- grab(pk(metamean(c(20, 30, 25), c(5, 6, 5.5), c(0, 1.5, 1.2))))
res$mean_sd0_MLN <- grab(pk(metamean(c(20, 30, 25), c(5, 6, 5.5), c(0, 1.5, 1.2), sm = "MLN")))
res$mean_MLN_neg <- grab(pk(metamean(c(20, 30, 25), c(-5, 6, 5.5), c(1, 1.5, 1.2), sm = "MLN")))
res$mean_MLN_zero <- grab(pk(metamean(c(20, 30, 25), c(0, 6, 5.5), c(1, 1.5, 1.2), sm = "MLN")))
res$mean_MRAW_neg <- grab(pk(metamean(c(20, 30, 25), c(-5, 6, 5.5), c(1, 1.5, 1.2))))
tf <- function(m) { t <- trimfill(m); if (is.null(t)) list(null = TRUE) else list(k0 = t$k0, k = t$k, TE.random = t$TE.random, cls = class(t)) }
res$trimfill_k2 <- grab(tf(metagen(c(0.3, 0.5), c(0.1, 0.2))))
res$trimfill_k3 <- grab(tf(metagen(c(0.3, 0.5, 0.1), c(0.1, 0.2, 0.15))))
res$trimfill_k1 <- grab(tf(metagen(c(0.3), c(0.1))))
out$res <- res
cat(toJSON(out, auto_unbox = TRUE, digits = NA, pretty = TRUE))
