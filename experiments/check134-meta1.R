# check134-meta1.R: metacont with a standard deviation of 0 in one group (1.34.0, fix after group C). What meta does
# with such a study in every output (TE, seTE, k, Q and its df, tau2, the random effect, the prediction interval, the
# weights) for MD, SMD and ROM, compared with the same meta-analysis without the study; the order of its note among
# the other warnings; subgroups, metacum, metainf and trimfill on such a fit; metagen with a standard error of 0;
# trimfill with fewer than three studies; and ROM / MLN with a mean of 0 (whether Q's df and tau2 count the study).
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
fields <- c("k", "k.all", "k.study", "TE", "seTE", "w.common", "w.random", "TE.common", "seTE.common", "TE.random",
            "seTE.random", "lower.random", "upper.random", "df.random", "Q", "df.Q", "pval.Q", "tau2", "lower.tau2",
            "upper.tau2", "I2", "lower.I2", "upper.I2", "H", "seTE.predict", "lower.predict", "upper.predict", "df.predict")
pk <- function(m) { r <- lapply(fields, function(f) m[[f]]); names(r) <- fields; r }
n1 <- c(20, 30, 25, 3, 40); m1 <- c(5, 6, 5.5, 7, 6.2); s1 <- c(1, 1.5, 1.2, 0.8, 1.3)
n2 <- c(20, 30, 25, 3, 40); m2 <- c(4.5, 5, 5.4, 6, 5.1); s2 <- c(1.1, 1.4, 1, 0.9, 1.2)
s1z <- replace(s1, 1, 0); s2z <- replace(s2, 1, 0)
res <- list()
# 1. one study with sd 0, each sm and tau2 setting, and the same without the study
for (smv in c("MD", "SMD", "ROM")) {
  for (tm in c("REML", "DL")) {
    for (ci in c("classic", "HK")) {
      key <- paste(smv, tm, ci, sep = "_")
      res[[paste0("sd1zero_", key)]] <- grab(pk(metacont(n1, m1, s1z, n2, m2, s2, sm = smv, method.tau = tm, method.random.ci = ci, prediction = TRUE)))
      res[[paste0("without_", key)]] <- grab(pk(metacont(n1[-1], m1[-1], s1[-1], n2[-1], m2[-1], s2[-1], sm = smv, method.tau = tm, method.random.ci = ci, prediction = TRUE)))
    }
  }
  res[[paste0("sd2zero_", smv)]] <- grab(pk(metacont(n1, m1, s1, n2, m2, s2z, sm = smv)))
  res[[paste0("bothzero_", smv)]] <- grab(pk(metacont(n1, m1, s1z, n2, m2, s2z, sm = smv)))
}
# 2. the order of the note among other warnings (ROM: a negative mean in another study, and in the same study)
res$order_neg_other <- grab(pk(metacont(n1, replace(m1, 2, -6), s1z, n2, m2, s2, sm = "ROM")))
res$order_neg_same <- grab(pk(metacont(n1, replace(m1, 1, -5), s1z, n2, m2, s2, sm = "ROM")))
res$order_neg_first <- grab(pk(metacont(n1, replace(m1, 1, -5), replace(s1, 2, 0), n2, m2, s2, sm = "ROM")))
res$two_zero <- grab(pk(metacont(n1, m1, replace(s1z, 3, 0), n2, m2, s2)))
res$all_zero <- grab(pk(metacont(n1, m1, rep(0, 5), n2, m2, s2)))
res$one_left <- grab(pk(metacont(n1, m1, c(0, 0, 0, 0, 1.3), n2, m2, s2)))
# 3. subgroups: the study in a group with others, and alone in a group
sgfields <- c("subgroup.levels", "k.w", "k.all.w", "TE.common.w", "seTE.common.w", "TE.random.w", "seTE.random.w", "tau2.w",
              "Q.w", "Q.w.common", "Q.w.random", "df.Q.w", "Q.b.common", "Q.b.random", "df.Q.b", "pval.Q.b.common", "pval.Q.b.random")
psg <- function(m) { r <- lapply(sgfields, function(f) m[[f]]); names(r) <- sgfields; r }
res$sub_with_others <- grab(psg(metacont(n1, m1, s1z, n2, m2, s2, subgroup = c("a", "a", "b", "b", "b"))))
res$sub_with_others_without <- grab(psg(metacont(n1[-1], m1[-1], s1[-1], n2[-1], m2[-1], s2[-1], subgroup = c("a", "b", "b", "b"))))
res$sub_alone <- grab(psg(metacont(n1, m1, s1z, n2, m2, s2, subgroup = c("x", "y", "y", "z", "z"))))
res$sub_alone_without <- grab(psg(metacont(n1[-1], m1[-1], s1[-1], n2[-1], m2[-1], s2[-1], subgroup = c("y", "y", "z", "z"))))
# 4. metacum, metainf on the fit with the study (and the names they return)
cfields <- c("studlab", "TE", "seTE", "lower", "upper", "pval", "tau2", "I2", "k", "k.study")
pc <- function(m) { r <- lapply(cfields, function(f) m[[f]]); names(r) <- cfields; r$names <- names(m); r }
mz <- metacont(n1, m1, s1z, n2, m2, s2)
res$metacum_common <- grab(pc(metacum(mz, pooled = "common")))
res$metacum_random <- grab(pc(metacum(mz, pooled = "random")))
res$metainf_common <- grab(pc(metainf(mz, pooled = "common")))
res$metainf_random <- grab(pc(metainf(mz, pooled = "random")))
mw <- metacont(n1[-1], m1[-1], s1[-1], n2[-1], m2[-1], s2[-1])
res$metacum_without <- grab(pc(metacum(mw, pooled = "common")))
res$metainf_without <- grab(pc(metainf(mw, pooled = "common")))
# 5. trimfill: on the fit with the study, and on fits with fewer than three usable studies
tf <- function(m) { t <- trimfill(m); if (is.null(t)) list(null = TRUE) else list(k0 = t$k0, k = t$k, TE = t$TE, seTE = t$seTE, TE.random = t$TE.random, TE.common = t$TE.common, tau2 = t$tau2) }
res$trimfill_sd0 <- grab(tf(mz))
res$trimfill_without <- grab(tf(mw))
res$trimfill_sd0_k2 <- grab(tf(metacont(n1[1:3], m1[1:3], s1z[1:3], n2[1:3], m2[1:3], s2[1:3])))
res$trimfill_bin_dz <- grab(tf(metabin(c(5, 0, 3), c(50, 40, 30), c(8, 0, 1), c(50, 40, 30))))
res$trimfill_gen_k2 <- grab(tf(metagen(c(0.3, 0.5), c(0.1, 0.2))))
res$trimfill_gen_k1 <- grab(tf(metagen(0.3, 0.1)))
res$trimfill_gen_k2_random <- grab({ t <- trimfill(metagen(c(0.3, 0.5), c(0.1, 0.2)), common = FALSE); list(null = is.null(t)) })
# 6. metagen with a standard error of 0 (and NA), metamean with an sd of 0
res$metagen_se0 <- grab(pk(metagen(c(0.3, 0.5, 0.1, 0.25), c(0, 0.2, 0.15, 0.12))))
res$metagen_seNA <- grab(pk(metagen(c(0.3, 0.5, 0.1, 0.25), c(NA, 0.2, 0.15, 0.12))))
res$metamean_sd0 <- grab(pk(metamean(c(20, 30, 25, 40), c(5, 6, 5.5, 5.8), c(0, 1.5, 1.2, 1.1))))
# 7. a mean of 0 with ROM and MLN: k, Q's df, tau2 (REML, DL), I2, H, the prediction interval, HK's df
for (tm in c("REML", "DL")) {
  for (ci in c("classic", "HK")) {
    key <- paste(tm, ci, sep = "_")
    res[[paste0("rom0_", key)]] <- grab(pk(metacont(n1, replace(m1, 1, 0), s1, n2, m2, s2, sm = "ROM", method.tau = tm, method.random.ci = ci, prediction = TRUE)))
    res[[paste0("mln0_", key)]] <- grab(pk(metamean(n1, replace(m1, 1, 0), s1, sm = "MLN", method.tau = tm, method.random.ci = ci, prediction = TRUE)))
    res[[paste0("mln_without_", key)]] <- grab(pk(metamean(n1[-1], m1[-1], s1[-1], sm = "MLN", method.tau = tm, method.random.ci = ci, prediction = TRUE)))
  }
}
res$rom0_sub <- grab(psg(metacont(n1, replace(m1, 1, 0), s1, n2, m2, s2, sm = "ROM", subgroup = c("a", "a", "b", "b", "b"))))
res$rom0_trimfill <- grab(tf(metacont(n1, replace(m1, 1, 0), s1, n2, m2, s2, sm = "ROM")))
res$rom0_metacum <- grab(pc(metacum(metacont(n1, replace(m1, 1, 0), s1, n2, m2, s2, sm = "ROM"))))
out$res <- res
cat(toJSON(out, auto_unbox = TRUE, digits = NA, pretty = TRUE, null = "null", na = "string"))
