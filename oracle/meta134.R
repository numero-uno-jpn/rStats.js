# oracle-platform: amd64
# meta 8.5.0 on studies without weight, for test/fixtures/meta134.json (1.34.0; experiments/check134-meta-log.md):
# metacont with a standard deviation of 0 (MD, SMD, ROM; one group or both; tau2 REML and DL, classic and HK, the
# prediction interval), the order of its note after "NaNs produced", subgroups with such a study (also alone in its
# subgroup, and metabin's double-zero study), metacum and metainf (one row per study), trimfill, metabias and metareg
# on such fits with their notes, trimfill's warning for fewer than three studies, and ROM / MLN with a mean of 0
# (which R counts in k). From experiments/check134-meta2-log.md: metacum and metainf on metabin fits by MH and Peto and
# a metainc fit by MH, metagen with a seTE of 0, the seTE of metamean's sd of 0 and of ROM's negative ratio, and the
# prediction interval of one study.
library(jsonlite)
suppressPackageStartupMessages({ library(meta) })
# REML to the maximum, as rStats.js (oracle/meta.R): metafor's threshold through meta's documented `control`
ctl <- list(threshold = 1e-14, maxiter = 1000)
grab <- function(expr) {
  w <- character(0)
  r <- withCallingHandlers(expr, warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") })
  if (is.null(r)) r <- list(null = TRUE)
  r$warnings <- I(unique(w))
  r
}
FIELDS <- c("k", "TE", "seTE", "w.common", "w.random", "TE.common", "seTE.common", "TE.random", "seTE.random",
            "lower.random", "upper.random", "df.random", "Q", "df.Q", "pval.Q", "tau2", "lower.tau2", "upper.tau2", "I2",
            "H", "seTE.predict", "lower.predict", "upper.predict", "df.predict")
pick <- function(m) { r <- lapply(FIELDS, function(f) unname(m[[f]])); names(r) <- FIELDS; r }
SG <- c("subgroup.levels", "k.w", "TE.common.w", "seTE.common.w", "TE.random.w", "seTE.random.w", "tau2.w", "Q.w",
        "Q.w.common", "df.Q.w", "Q.b.common", "Q.b.random", "df.Q.b")
psg <- function(m) { r <- lapply(SG, function(f) unname(m[[f]])); names(r) <- SG; r }
pc <- function(x) list(TE = unname(x$TE), seTE = unname(x$seTE), lower = unname(x$lower), upper = unname(x$upper),
                       tau2 = unname(x$tau2), I2 = unname(x$I2))
n1 <- c(20, 30, 25, 3, 40); m1 <- c(5, 6, 5.5, 7, 6.2); s1 <- c(1, 1.5, 1.2, 0.8, 1.3)
n2 <- c(20, 30, 25, 3, 40); m2 <- c(4.5, 5, 5.4, 6, 5.1); s2 <- c(1.1, 1.4, 1, 0.9, 1.2)
e1 <- c(5, 0, 3, 10, 2); en1 <- c(50, 40, 30, 60, 20); e2 <- c(8, 0, 1, 15, 4); en2 <- c(50, 40, 30, 60, 20)
out <- list(data = list(n1 = n1, m1 = m1, s1 = s1, n2 = n2, m2 = m2, s2 = s2, e1 = e1, en1 = en1, e2 = e2, en2 = en2))
# 1. metacont with an sd of 0
sd0 <- list()
for (smv in c("MD", "SMD", "ROM")) {
  for (tm in c("REML", "DL")) for (ci in c("classic", "HK"))
    sd0[[paste(smv, tm, ci)]] <- grab(pick(metacont(n1, m1, replace(s1, 1, 0), n2, m2, s2, sm = smv, method.tau = tm, method.random.ci = ci, prediction = TRUE, control = ctl)))
  sd0[[paste(smv, "sd2")]] <- grab(pick(metacont(n1, m1, s1, n2, m2, replace(s2, 3, 0), sm = smv, control = ctl)))
  sd0[[paste(smv, "both")]] <- grab(pick(metacont(n1, m1, replace(s1, 5, 0), n2, m2, replace(s2, 5, 0), sm = smv, control = ctl)))
}
sd0[["ROM negative"]] <- grab(pick(metacont(n1, replace(m1, 2, -6), replace(s1, 1, 0), n2, m2, s2, sm = "ROM", control = ctl)))
sd0[["MD one left"]] <- grab(pick(metacont(n1, m1, c(0, 0, 0, 0, 1.3), n2, m2, s2, control = ctl)))
out$sd0 <- sd0
# 2. subgroups (DL)
mz <- function(...) suppressWarnings(metacont(n1, m1, replace(s1, 1, 0), n2, m2, s2, method.tau = "DL", ...))
out$subgroup <- list(
  with_others = psg(mz(subgroup = c("a", "a", "b", "b", "b"))),
  alone = psg(mz(subgroup = c("x", "y", "y", "z", "z"))),
  bin = psg(metabin(e1, en1, e2, en2, method.tau = "DL", subgroup = c("a", "b", "c", "c", "a"))))
# 3. metacum and metainf (DL), the study without weight first, in the middle, last, two of them; metabin's double zero
# (inverse variance: rStats.js's metacum and metainf pool by inverse variance whatever the method)
at <- function(j) suppressWarnings(metacont(n1, m1, replace(s1, j, 0), n2, m2, s2, method.tau = "DL"))
two <- suppressWarnings(metacont(n1, m1, replace(replace(s1, 2, 0), 4, 0), n2, m2, s2, method.tau = "DL"))
bz <- metabin(e1, en1, e2, en2, method.tau = "DL")
seqs <- list(first = at(1), mid = at(3), last = at(5), two = two, bin = metabin(e1, en1, e2, en2, method.tau = "DL", method = "Inverse"))
out$sequence <- lapply(seqs, function(m) list(metacum = pc(metacum(m)), metacum_random = pc(metacum(m, pooled = "random")),
                                               metainf = pc(metainf(m)), metainf_random = pc(metainf(m, pooled = "random"))))
# 4. trimfill, metabias, metareg on such fits (their own warnings only: the fits are made outside grab)
tf <- function(t) if (is.null(t)) NULL else list(k0 = t$k0, TE = unname(t$TE), seTE = unname(t$seTE), TE.common = t$TE.common)
m1z <- at(1)
out$others <- list(
  trimfill = grab(tf(trimfill(m1z))),
  trimfill_two = grab(tf(trimfill(two))),
  trimfill_bin = grab(tf(trimfill(bz))),
  trimfill_k2 = grab(tf(trimfill(metagen(c(0.3, 0.5), c(0.1, 0.2))))),
  trimfill_k1 = grab(tf(trimfill(metagen(0.3, 0.1)))),
  trimfill_sd0_k2 = grab(tf(trimfill(suppressWarnings(metacont(n1[1:3], m1[1:3], c(0, 1.5, 1.2), n2[1:3], m2[1:3], s2[1:3]))))),
  metabias = grab({ b <- metabias(at(3), k.min = 3); list(statistic = unname(b$statistic), df = unname(b$df)) }),
  metabias_two = grab({ b <- metabias(two, k.min = 3); list(statistic = unname(b$statistic), df = unname(b$df)) }),
  metareg = grab({ r <- metareg(at(3), ~ c(1, 2, 3, 4, 5)); list(beta = as.vector(r$beta), tau2 = r$tau2) }),
  metareg_two = grab({ r <- metareg(two, ~ c(1, 2, 3, 4, 5)); list(beta = as.vector(r$beta), tau2 = r$tau2) }))
# 5. ROM and MLN with a mean of 0, and without that study
zero <- list()
for (tm in c("REML", "DL")) for (ci in c("classic", "HK")) {
  zero[[paste("ROM", tm, ci)]] <- grab(pick(metacont(n1, replace(m1, 1, 0), s1, n2, m2, s2, sm = "ROM", method.tau = tm, method.random.ci = ci, prediction = TRUE, control = ctl)))
  zero[[paste("ROM without", tm, ci)]] <- grab(pick(metacont(n1[-1], m1[-1], s1[-1], n2[-1], m2[-1], s2[-1], sm = "ROM", method.tau = tm, method.random.ci = ci, prediction = TRUE, control = ctl)))
  zero[[paste("MLN", tm, ci)]] <- grab(pick(metamean(n1, replace(m1, 1, 0), s1, sm = "MLN", method.tau = tm, method.random.ci = ci, prediction = TRUE, control = ctl)))
  zero[[paste("MLN without", tm, ci)]] <- grab(pick(metamean(n1[-1], m1[-1], s1[-1], sm = "MLN", method.tau = tm, method.random.ci = ci, prediction = TRUE, control = ctl)))
}
out$zero <- zero
# 6. (experiments/check134-meta2-log.md) metacum and metainf on metabin fits by MH and Peto and a metainc fit by MH:
# each step is the fit of the same method to the studies of the step (data A without zeros, B the data above with
# its double-zero study); metacum's own method.tau over the fit's
A <- list(e1 = c(12, 8, 20, 5, 30, 9), n1 = c(100, 80, 150, 60, 200, 90), e2 = c(18, 10, 28, 9, 41, 8), n2 = c(100, 85, 150, 55, 210, 95))
B <- list(e1 = e1, n1 = en1, e2 = e2, n2 = en2)
seqm <- function(m) list(metacum = pc(metacum(m)), metacum_random = pc(metacum(m, pooled = "random")),
                         metainf = pc(metainf(m)), metainf_random = pc(metainf(m, pooled = "random")))
mh <- list()
for (dn in c("A", "B")) {
  D <- list(A = A, B = B)[[dn]]
  for (cfg in list(c("MH", "OR"), c("MH", "RR"), c("MH", "RD"), c("Peto", "OR"))) for (tm in c("REML", "DL"))
    mh[[paste(dn, cfg[1], cfg[2], tm)]] <- seqm(suppressWarnings(metabin(D$e1, D$n1, D$e2, D$n2, method = cfg[1], sm = cfg[2], method.tau = tm, control = ctl)))
}
mh[["inc MH IRR DL"]] <- seqm(metainc(c(10, 4, 15, 7, 22), c(1000, 500, 1200, 900, 2000), c(14, 9, 13, 12, 30), c(1100, 480, 1000, 950, 2100), method = "MH", method.tau = "DL"))
mh[["A MH OR REML, metacum DL"]] <- list(metacum_random = pc(metacum(metabin(A$e1, A$n1, A$e2, A$n2, method = "MH", sm = "OR", control = ctl), pooled = "random", method.tau = "DL")))
out$mh <- mh
# 7. metagen with a seTE of 0, metamean with an sd of 0 (its seTE), ROM with a negative ratio of means (its seTE), and
# one study with weight (the prediction interval NA)
te <- c(0.3, 0.5, 0.1, 0.4, 0.25)
nm <- c(20, 30, 25, 12, 40); mm <- c(5, 6, 5.5, 7, 6.2); sm0 <- c(1, 0, 1.2, 0.8, 1.3)
out$na <- list(
  metagen_se0 = grab(pick(metagen(te, c(0.1, 0, 0.15, 0.12, 0.3), prediction = TRUE, control = ctl))),
  metagen_se0_two = grab(pick(metagen(te, c(0, 0.2, 0.15, 0, 0.3), prediction = TRUE, control = ctl))),
  metagen_se0_hk = grab(pick(metagen(te, c(0.1, 0, 0.15, 0.12, 0.3), method.tau = "DL", method.random.ci = "HK", prediction = TRUE))),
  metamean_sd0 = grab(pick(metamean(nm, mm, sm0, prediction = TRUE, control = ctl))),
  metamean_sd0_mln = grab(pick(metamean(nm, mm, sm0, sm = "MLN", prediction = TRUE, control = ctl))),
  rom_negative2 = grab(pick(metacont(n1, m1, s1, n2, replace(m2, 4, -6), s2, sm = "ROM", prediction = TRUE, control = ctl))),
  rom_both_negative = grab(pick(metacont(n1, replace(m1, 2, -6), s1, n2, replace(m2, 2, -5), s2, sm = "ROM", prediction = TRUE, control = ctl))),
  one = grab(pick(metagen(0.3, 0.1, prediction = TRUE))),
  one_hk = grab(pick(metagen(0.3, 0.1, prediction = TRUE, method.random.ci = "HK"))),
  one_se0 = grab(pick(metagen(c(0.3, 0.5), c(0.1, 0), prediction = TRUE))),
  one_bin = grab(pick(metabin(c(5, 0, 0), c(50, 40, 30), c(8, 0, 0), c(50, 40, 30), prediction = TRUE))),
  one_bin_dl = grab(pick(metabin(c(5, 0, 0), c(50, 40, 30), c(8, 0, 0), c(50, 40, 30), method.tau = "DL", prediction = TRUE))))
writeLines(toJSON(out, digits = I(17), auto_unbox = TRUE, null = "null", na = "null", pretty = FALSE), file.path("/out", "meta134.json"))
