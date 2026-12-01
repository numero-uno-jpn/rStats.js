# check134-C-meta.R: which warnings R's meta package gives (1.34.0, group C: warnings in every result). Designed
# inputs that could trigger a warning: one or two studies, homogeneous and very heterogeneous studies, zero cells,
# double zeros, all events, small n, a correlation of 1, standard deviations of 0, each tau2 estimator and interval,
# Hartung-Knapp with k = 2, and the functions on a fit (metabias with few studies, trimfill, metainf, metacum,
# subgroups). Output: JSON on stdout (each call's warnings, or its error). Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
suppressPackageStartupMessages({ library(meta); library(metafor) })
out <- list(R = R.version.string, meta = as.character(packageVersion("meta")), metafor = as.character(packageVersion("metafor")))
grab <- function(expr) {
  w <- character(0)
  r <- tryCatch(withCallingHandlers({ expr; list(ok = TRUE) },
                                    warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") }),
                error = function(e) list(error = conditionMessage(e)))
  r$warnings <- unique(w)
  r
}
TE <- c(0.1, 0.4, -0.2, 0.5, 0.3, 0.25); sev <- c(0.1, 0.2, 0.15, 0.3, 0.22, 0.12)
het <- c(-2, 3, 0.1, 5, -4, 1)
same <- rep(0.3, 6)
res <- list()
for (tm in c("REML", "DL", "PM", "ML", "SJ", "HE", "EB", "HS")) {
  ys <- list(TE = TE, het = het, same = same)
  for (nm in names(ys)) {
    y <- ys[[nm]]
    res[[paste("gen", tm, nm, sep = "_")]] <- grab(metagen(y, sev, method.tau = tm))
    res[[paste("gen", tm, nm, "HK", sep = "_")]] <- grab(metagen(y, sev, method.tau = tm, method.random.ci = "HK"))
    res[[paste("gen", tm, nm, "BJ", sep = "_")]] <- grab(metagen(y, sev, method.tau = tm, method.tau.ci = "BJ"))
    res[[paste("gen", tm, nm, "J", sep = "_")]] <- grab(metagen(y, sev, method.tau = tm, method.tau.ci = "J"))
  }
}
res$metagen_k1 <- grab(metagen(0.3, 0.1))
res$metagen_k2 <- grab(metagen(c(0.3, 0.5), c(0.1, 0.2)))
res$metagen_k2_HK <- grab(metagen(c(0.3, 0.5), c(0.1, 0.2), method.random.ci = "HK"))
res$metagen_k2_same_HK <- grab(metagen(c(0.3, 0.3), c(0.1, 0.2), method.random.ci = "HK"))
res$metagen_tinyse <- grab(metagen(TE, sev * 1e-6))
res$metagen_hugese <- grab(metagen(TE, sev * 1e6))
res$metagen_level <- grab(metagen(TE, sev, level = 0.9, level.ma = 0.99))
# metabin
e1 <- c(5, 0, 3, 10, 0); n1 <- c(50, 40, 30, 60, 20); e2 <- c(8, 2, 0, 15, 0); n2 <- c(50, 40, 30, 60, 20)
for (sm in c("RR", "OR", "RD")) for (me in c("MH", "Inverse", "Peto")) {
  if (me == "Peto" && sm != "OR") next
  res[[paste("bin", sm, me, sep = "_")]] <- grab(metabin(e1, n1, e2, n2, sm = sm, method = me))
  res[[paste("bin", sm, me, "DL", sep = "_")]] <- grab(metabin(e1, n1, e2, n2, sm = sm, method = me, method.tau = "DL"))
  res[[paste("bin", sm, me, "allst", sep = "_")]] <- grab(metabin(e1, n1, e2, n2, sm = sm, method = me, allstudies = TRUE))
}
res$metabin_alldz <- grab(metabin(c(0, 0), c(10, 10), c(0, 0), c(10, 10)))
res$metabin_allevents <- grab(metabin(c(10, 5), c(10, 5), c(10, 5), c(10, 5)))
res$metabin_one <- grab(metabin(c(0, 3), c(10, 10), c(0, 5), c(10, 10)))
res$metabin_MHexact <- grab(metabin(e1, n1, e2, n2, MH.exact = TRUE))
res$metabin_if0all <- grab(metabin(e1, n1, e2, n2, method.incr = "if0all"))
res$metabin_all <- grab(metabin(e1, n1, e2, n2, method.incr = "all"))
# metacont
n1c <- c(20, 30, 25, 3); m1 <- c(5, 6, 5.5, 7); s1 <- c(1, 1.5, 1.2, 0.8); n2c <- c(20, 30, 25, 3); m2 <- c(4.5, 5, 5.4, 6); s2 <- c(1.1, 1.4, 1, 0.9)
for (sm in c("MD", "SMD", "ROM")) res[[paste("cont", sm, sep = "_")]] <- grab(metacont(n1c, m1, s1, n2c, m2, s2, sm = sm))
res$metacont_sd0 <- grab(metacont(n1c, m1, c(0, 1.5, 1.2, 0.8), n2c, m2, s2))
res$metacont_n1 <- grab(metacont(c(1, 30, 25, 3), m1, s1, n2c, m2, s2, sm = "SMD"))
res$metacont_negmean_ROM <- grab(metacont(n1c, c(-5, 6, 5.5, 7), s1, n2c, m2, s2, sm = "ROM"))
# metainc
ei1 <- c(5, 0, 3, 10); t1 <- c(100, 80, 90, 120); ei2 <- c(8, 2, 0, 15); t2 <- c(100, 80, 90, 120)
for (me in c("MH", "Inverse")) {
  res[[paste("inc_default", me, sep = "_")]] <- grab(metainc(ei1, t1, ei2, t2, method = me))
  res[[paste("inc_IRD", me, sep = "_")]] <- grab(metainc(ei1, t1, ei2, t2, sm = "IRD", method = me))
}
res$metainc_dz <- grab(metainc(c(0, 0, 3), c(10, 10, 10), c(0, 0, 4), c(10, 10, 10)))
# metacor
res$metacor <- grab(metacor(c(0.3, 0.5, 0.1, 0.7), c(20, 30, 15, 40)))
res$metacor_COR <- grab(metacor(c(0.3, 0.5, 0.1, 0.7), c(20, 30, 15, 40), sm = "COR"))
res$metacor_n3 <- grab(metacor(c(0.3, 0.5, 0.1, 0.7), c(3, 30, 15, 40)))
res$metacor_one <- grab(metacor(c(1, 0.5, 0.1, 0.7), c(20, 30, 15, 40)))
res$metacor_n4 <- grab(metacor(c(0.3, 0.5, 0.1, 0.7), c(4, 30, 15, 40)))
# metamean
res$metamean <- grab(metamean(c(20, 30, 25), c(5, 6, 5.5), c(1, 1.5, 1.2)))
res$metamean_MLN <- grab(metamean(c(20, 30, 25), c(5, 6, 5.5), c(1, 1.5, 1.2), sm = "MLN"))
res$metamean_MLN_neg <- grab(metamean(c(20, 30, 25), c(-5, 6, 5.5), c(1, 1.5, 1.2), sm = "MLN"))
res$metamean_sd0 <- grab(metamean(c(20, 30, 25), c(5, 6, 5.5), c(0, 1.5, 1.2)))
# metarate
ev <- c(5, 0, 3, 10); ti <- c(100, 80, 90, 120)
for (sm in c("IRLN", "IR", "IRS", "IRFT")) res[[paste("rate", sm, sep = "_")]] <- grab(metarate(ev, ti, sm = sm))
# metaprop
ep <- c(5, 0, 3, 10, 20); np <- c(50, 40, 30, 60, 20)
for (sm in c("PLOGIT", "PFT", "PAS", "PRAW", "PLN")) {
  res[[paste("prop", sm, sep = "_")]] <- grab(metaprop(ep, np, sm = sm, method = "Inverse"))
}
res$metaprop_GLMM <- grab(metaprop(ep, np))
res$metaprop_GLMM_plain <- grab(metaprop(c(5, 8, 3, 10, 12), c(50, 40, 30, 60, 20)))
res$metaprop_GLMM_same <- grab(metaprop(c(5, 5, 5), c(50, 50, 50)))
res$metaprop_GLMM_allzero <- grab(metaprop(c(0, 0, 0), c(50, 50, 50)))
res$metaprop_GLMM_k2 <- grab(metaprop(c(5, 8), c(50, 40)))
# functions on a fit
m6 <- metagen(TE, sev)
m12 <- metagen(c(TE, TE + 0.1), c(sev, sev * 1.1))
res$metabias_k6 <- grab(metabias(m6))
res$metabias_k6_kmin <- grab(metabias(m6, k.min = 3))
res$metabias_k12 <- grab(metabias(m12))
for (me in c("Egger", "Begg", "Thompson")) res[[paste("metabias_k12", me, sep = "_")]] <- grab(metabias(m12, method.bias = me))
mb12 <- metabin(rep(e1 + 1, 3), rep(n1, 3), rep(e2 + 2, 3), rep(n2, 3), sm = "OR")
for (me in c("Harbord", "Peters")) res[[paste("metabias_bin", me, sep = "_")]] <- grab(metabias(mb12, method.bias = me))
res$trimfill_k6 <- grab(trimfill(m6))
res$trimfill_k2 <- grab(trimfill(metagen(c(0.3, 0.5), c(0.1, 0.2))))
res$trimfill_left <- grab(trimfill(m12, left = TRUE))
res$trimfill_same <- grab(trimfill(metagen(same, sev)))
res$metainf <- grab(metainf(m6))
res$metainf_k2 <- grab(metainf(metagen(c(0.3, 0.5), c(0.1, 0.2))))
res$metacum <- grab(metacum(m6))
res$subgroup <- grab(update(m6, subgroup = c("a", "a", "b", "b", "c", "c")))
res$subgroup_single <- grab(update(m6, subgroup = c("a", "a", "a", "a", "a", "b")))
res$subgroup_tau_common <- grab(update(m6, subgroup = c("a", "a", "b", "b", "c", "c"), tau.common = TRUE))
out$res <- res
cat(toJSON(out, auto_unbox = TRUE, digits = NA, pretty = TRUE))
