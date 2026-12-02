# check134-meta2-a.R (1.34.0, briefs/check-2026-12.ja.md "追加: 組 B・meta・C2", meta a-e; log
# experiments/check134-meta2-log.md). Only the output of exported functions is looked at.
# a. metacum / metainf on metabin fits with method MH or Peto (and metainc MH): are the steps the fits of the same
#    method on the subsets (metabin on the first j studies, or without study i)?
# b. metagen with a seTE of 0: the warning, seTE, weights, k.
# c. metamean with an sd of 0: seTE (and MLN with a negative mean).
# d. metacont ROM with a negative ratio of means (and both means negative): seTE.
# e. one study with weight: seTE.predict, df.predict and the prediction interval.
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
cf <- c("TE", "seTE", "lower", "upper", "pval", "tau2", "I2", "k")
pc <- function(x) { r <- lapply(cf, function(f) unname(x[[f]])); names(r) <- cf; r }
step <- function(m, p) list(TE = unname(m[[paste0("TE.", p)]]), seTE = unname(m[[paste0("seTE.", p)]]),
                            lower = unname(m[[paste0("lower.", p)]]), upper = unname(m[[paste0("upper.", p)]]),
                            tau2 = unname(m$tau2), I2 = unname(m$I2), k = m$k)
# a. binary data: 6 studies without zeros, and the data of oracle/meta134.R (study 2 double zero)
A <- list(e1 = c(12, 8, 20, 5, 30, 9), n1 = c(100, 80, 150, 60, 200, 90), e2 = c(18, 10, 28, 9, 41, 8), n2 = c(100, 85, 150, 55, 210, 95))
B <- list(e1 = c(5, 0, 3, 10, 2), n1 = c(50, 40, 30, 60, 20), e2 = c(8, 0, 1, 15, 4), n2 = c(50, 40, 30, 60, 20))
seqs <- list()
for (dn in c("A", "B")) {
  D <- list(A = A, B = B)[[dn]]
  K <- length(D$e1)
  for (cfg in list(list(method = "MH", sm = "OR"), list(method = "MH", sm = "RR"), list(method = "MH", sm = "RD"), list(method = "Peto", sm = "OR"))) {
    for (tm in c("REML", "DL")) {
      fit <- function(rows) suppressWarnings(metabin(D$e1[rows], D$n1[rows], D$e2[rows], D$n2[rows], method = cfg$method, sm = cfg$sm, method.tau = tm))
      m <- fit(seq_len(K))
      key <- paste(dn, cfg$method, cfg$sm, tm)
      seqs[[key]] <- list(
        metacum = grab(pc(metacum(m))), metacum_random = grab(pc(metacum(m, pooled = "random"))),
        metainf = grab(pc(metainf(m))), metainf_random = grab(pc(metainf(m, pooled = "random"))),
        sub_cum = lapply(seq_len(K), function(j) step(fit(seq_len(j)), "common")),
        sub_cum_random = lapply(seq_len(K), function(j) step(fit(seq_len(j)), "random")),
        sub_inf = lapply(seq_len(K), function(i) step(fit(setdiff(seq_len(K), i)), "common")),
        sub_inf_random = lapply(seq_len(K), function(i) step(fit(setdiff(seq_len(K), i)), "random")))
    }
  }
}
# metainc MH (IRR) on 5 studies
I <- list(e1 = c(10, 4, 15, 7, 22), t1 = c(1000, 500, 1200, 900, 2000), e2 = c(14, 9, 13, 12, 30), t2 = c(1100, 480, 1000, 950, 2100))
fiti <- function(rows) metainc(I$e1[rows], I$t1[rows], I$e2[rows], I$t2[rows], method = "MH", method.tau = "DL")
mi <- fiti(1:5)
seqs[["inc MH IRR DL"]] <- list(
  metacum = grab(pc(metacum(mi))), metacum_random = grab(pc(metacum(mi, pooled = "random"))),
  metainf = grab(pc(metainf(mi))), metainf_random = grab(pc(metainf(mi, pooled = "random"))),
  sub_cum = lapply(1:5, function(j) step(fiti(seq_len(j)), "common")),
  sub_inf = lapply(1:5, function(i) step(fiti(setdiff(1:5, i)), "common")))
# metabin MH with metacum options that differ from the fit (method.tau given to metacum)
mB <- suppressWarnings(metabin(A$e1, A$n1, A$e2, A$n2, method = "MH", sm = "OR"))
seqs[["A MH OR metacum DL"]] <- list(metacum_random = grab(pc(metacum(mB, pooled = "random", method.tau = "DL"))))
out$a <- seqs
# fields of the fits
FIELDS <- c("k", "TE", "seTE", "w.common", "w.random", "TE.common", "seTE.common", "TE.random", "seTE.random",
            "Q", "df.Q", "tau2", "I2", "seTE.predict", "lower.predict", "upper.predict", "df.predict")
pick <- function(m) { r <- lapply(FIELDS, function(f) unname(m[[f]])); names(r) <- FIELDS; r }
te <- c(0.3, 0.5, 0.1, 0.4, 0.25); se <- c(0.1, 0.2, 0.15, 0.12, 0.3)
out$b <- list(
  one = grab(pick(metagen(te, replace(se, 2, 0), prediction = TRUE))),
  two = grab(pick(metagen(te, replace(se, c(1, 4), 0), prediction = TRUE))),
  na = grab(pick(metagen(te, replace(se, 2, NA), prediction = TRUE))),
  without = grab(pick(metagen(te[-2], se[-2], prediction = TRUE))),
  all = grab(pick(metagen(te, rep(0, 5)))),
  hk = grab(pick(metagen(te, replace(se, 2, 0), method.random.ci = "HK", method.tau = "DL"))))
n <- c(20, 30, 25, 12, 40); mn <- c(5, 6, 5.5, 7, 6.2); sd <- c(1, 1.5, 1.2, 0.8, 1.3)
out$c <- list(
  mraw = grab(pick(metamean(n, mn, replace(sd, 2, 0)))),
  mln = grab(pick(metamean(n, mn, replace(sd, 2, 0), sm = "MLN"))),
  mln_negative = grab(pick(metamean(n, replace(mn, 3, -5.5), sd, sm = "MLN"))))
n1 <- c(20, 30, 25, 3, 40); m1 <- c(5, 6, 5.5, 7, 6.2); s1 <- c(1, 1.5, 1.2, 0.8, 1.3)
n2 <- c(20, 30, 25, 3, 40); m2 <- c(4.5, 5, 5.4, 6, 5.1); s2 <- c(1.1, 1.4, 1, 0.9, 1.2)
out$d <- list(
  negative1 = grab(pick(metacont(n1, replace(m1, 2, -6), s1, n2, m2, s2, sm = "ROM"))),
  negative2 = grab(pick(metacont(n1, m1, s1, n2, replace(m2, 4, -6), s2, sm = "ROM"))),
  both_negative = grab(pick(metacont(n1, replace(m1, 2, -6), s1, n2, replace(m2, 2, -5), s2, sm = "ROM"))))
out$e <- list(
  metagen1 = grab(pick(metagen(0.3, 0.1, prediction = TRUE))),
  metagen1_hk = grab(pick(metagen(0.3, 0.1, prediction = TRUE, method.random.ci = "HK"))),
  metagen_se0 = grab(pick(metagen(c(0.3, 0.5), c(0.1, 0), prediction = TRUE))),
  metacont1 = grab(pick(metacont(n1, m1, c(0, 0, 0, 0, 1.3), n2, m2, s2, prediction = TRUE))),
  metabin1 = grab(pick(metabin(c(5, 0, 0), c(50, 40, 30), c(8, 0, 0), c(50, 40, 30), prediction = TRUE))),
  metagen2 = grab(pick(metagen(c(0.3, 0.5), c(0.1, 0.2), prediction = TRUE))))
writeLines(toJSON(out, digits = I(17), auto_unbox = TRUE, null = "null", na = "null", pretty = TRUE), "experiments/check134-meta2-a.json")
