# check134-meta2.R: follow-up of check134-meta1 (1.34.0). metacum and metainf when the study without weight is in the
# middle or last, and for metabin's double-zero study and metamean's sd of 0 (the same rows?); trimfill's note on
# dropped studies (its count, with metamean, metabin and a NaN estimate, its order); whether metabias and metareg give
# a warning of their own on such a fit; and a subgroup whose only study has no weight with metabin.
library(jsonlite)
suppressPackageStartupMessages({ library(meta) })
out <- list(R = R.version.string, meta = as.character(packageVersion("meta")))
grab <- function(expr) {
  w <- character(0)
  r <- tryCatch(withCallingHandlers(expr, warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") },
                                    message = function(c) { w <<- c(w, paste0("MESSAGE: ", conditionMessage(c))); invokeRestart("muffleMessage") }),
                error = function(e) list(error = conditionMessage(e)))
  if (!is.list(r)) r <- list(value = r)
  r$warnings <- I(w)
  r
}
cfields <- c("studlab", "TE", "seTE", "lower", "upper", "pval", "tau2", "I2", "k")
pc <- function(m) { r <- lapply(cfields, function(f) m[[f]]); names(r) <- cfields; r }
n1 <- c(20, 30, 25, 3, 40); m1 <- c(5, 6, 5.5, 7, 6.2); s1 <- c(1, 1.5, 1.2, 0.8, 1.3)
n2 <- c(20, 30, 25, 3, 40); m2 <- c(4.5, 5, 5.4, 6, 5.1); s2 <- c(1.1, 1.4, 1, 0.9, 1.2)
res <- list()
mid <- suppressWarnings(metacont(n1, m1, replace(s1, 3, 0), n2, m2, s2))
last <- suppressWarnings(metacont(n1, m1, replace(s1, 5, 0), n2, m2, s2))
two <- suppressWarnings(metacont(n1, m1, replace(replace(s1, 2, 0), 4, 0), n2, m2, s2))
res$metacum_mid <- grab(pc(metacum(mid)))
res$metainf_mid <- grab(pc(metainf(mid)))
res$metacum_last <- grab(pc(metacum(last)))
res$metainf_last <- grab(pc(metainf(last)))
res$metacum_two <- grab(pc(metacum(two, pooled = "random")))
res$metainf_two <- grab(pc(metainf(two, pooled = "random")))
e1 <- c(5, 0, 3, 10, 2); en1 <- c(50, 40, 30, 60, 20); e2 <- c(8, 0, 1, 15, 4); en2 <- c(50, 40, 30, 60, 20)
bz <- metabin(e1, en1, e2, en2)
res$bin_k <- grab(list(k = bz$k, TE = bz$TE, seTE = bz$seTE))
res$metacum_bin <- grab(pc(metacum(bz)))
res$metainf_bin <- grab(pc(metainf(bz)))
mm <- suppressWarnings(metamean(c(20, 30, 25, 40), c(5, 6, 5.5, 5.8), c(1, 0, 1.2, 1.1)))
res$metacum_mean <- grab(pc(metacum(mm)))
res$metainf_mean <- grab(pc(metainf(mm)))
tf <- function(m) { t <- trimfill(m); if (is.null(t)) list(null = TRUE) else list(k0 = t$k0, k = t$k, TE.random = t$TE.random) }
res$trimfill_two <- grab(tf(two))
res$trimfill_mean <- grab(tf(mm))
res$trimfill_bin <- grab(tf(bz))
res$trimfill_rom_neg <- grab(tf(suppressWarnings(metacont(n1, replace(m1, 2, -6), s1, n2, m2, s2, sm = "ROM"))))
res$trimfill_rom_zero <- grab(tf(metacont(n1, replace(m1, 2, 0), s1, n2, m2, s2, sm = "ROM")))
res$trimfill_in_call <- grab(tf(metacont(n1, m1, replace(s1, 3, 0), n2, m2, s2)))
res$trimfill_no_drop <- grab(tf(metacont(n1, m1, s1, n2, m2, s2)))
res$metabias_two <- grab({ b <- metabias(two, k.min = 3); list(stat = unname(b$statistic), df = unname(b$df)) })
res$metabias_mid <- grab({ b <- metabias(mid, k.min = 3); list(stat = unname(b$statistic), df = unname(b$df)) })
res$metabias_mid_begg <- grab({ b <- metabias(mid, k.min = 3, method.bias = "Begg"); list(stat = unname(b$statistic)) })
res$metareg_mid <- grab({ r <- metareg(mid, ~ c(1, 2, 3, 4, 5)); list(k = r$k, beta = as.vector(r$beta), tau2 = r$tau2) })
res$sub_bin <- grab({ s <- metabin(e1, en1, e2, en2, subgroup = c("a", "b", "c", "c", "a")); list(levels = s$subgroup.levels, k.w = s$k.w, TE.common.w = s$TE.common.w, df.Q.b = s$df.Q.b, df.Q.w = s$df.Q.w) })
out$res <- res
cat(toJSON(out, auto_unbox = TRUE, digits = NA, pretty = TRUE, null = "null", na = "string"))
