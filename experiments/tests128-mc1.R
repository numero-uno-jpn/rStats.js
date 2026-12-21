# 1.28.0 experiment 1: PMCMRplus's Conover, Nemenyi, Scheffe, Williams and Shirley-Williams tests: the parts of the
# results on small data sets (with and without ties, balanced and not), and candidate formulas (log 1)
suppressPackageStartupMessages({ library(PMCMRplus); library(jsonlite) })
out <- list()
try1 <- function(e) { ws <- character(0)
  r <- tryCatch(withCallingHandlers(e, warning = function(w) { ws <<- c(ws, conditionMessage(w)); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err)))
  if (length(ws)) r$warnings <- ws
  r }
parts <- function(f) {
  keep <- setdiff(names(f), c("model", "data.name"))
  r <- lapply(f[keep], function(x) if (is.matrix(x)) list(v = unname(x), rn = rownames(x), cn = colnames(x)) else if (is.atomic(x)) list(v = unname(x), nm = names(x)) else NULL)
  r$names <- names(f); r$class <- class(f)
  r$print <- capture.output(print(f))
  r
}
# data
ins <- InsectSprays; pg <- PlantGrowth
x1 <- c(2.9, 3.0, 2.5, 2.6, 3.2, 3.8, 2.7, 4.0, 2.4, 2.8, 3.4, 3.7, 2.2, 2.0, 1.1, 0.5, 4.4)
g1 <- factor(rep(c("a", "b", "c", "d"), c(5, 4, 5, 3)))
out$x1 <- x1; out$g1 <- as.character(g1)
out$ins <- list(x = ins$count, g = as.character(ins$spray))
out$pg <- list(x = pg$weight, g = as.character(pg$group))
for (nm in c("x1", "ins", "pg")) {
  d <- switch(nm, x1 = list(x = x1, g = g1), ins = list(x = ins$count, g = ins$spray), pg = list(x = pg$weight, g = pg$group))
  for (adj in c("single-step", "none", "holm", "bonferroni", "BH")) {
    out[[paste0("kwCon_", nm, "_", adj)]] <- try1(parts(kwAllPairsConoverTest(d$x, d$g, p.adjust.method = adj)))
    for (alt in c("two.sided", "greater", "less"))
      out[[paste0("kwMOCon_", nm, "_", adj, "_", alt)]] <- try1(parts(kwManyOneConoverTest(d$x, d$g, p.adjust.method = adj, alternative = alt)))
  }
  for (di in c("Tukey", "Chisquare")) out[[paste0("kwNem_", nm, "_", di)]] <- try1(parts(kwAllPairsNemenyiTest(d$x, d$g, dist = di)))
  out[[paste0("scheffe_", nm)]] <- try1(parts(scheffeTest(d$x, d$g)))
}
# candidates (one-way): mean ranks, Kruskal's H, Conover-Iman's S2
cand <- function(x, g) { g <- factor(g); r <- rank(x); N <- length(x); k <- nlevels(g); n <- as.vector(table(g)); R <- as.vector(tapply(r, g, mean))
  S2 <- (sum(r^2) - N * (N + 1)^2 / 4) / (N - 1)
  H <- (sum(n * R^2) - N * (N + 1)^2 / 4) / S2
  tt <- table(x); C <- 1 - sum(tt^3 - tt) / (N^3 - N)
  list(R = R, n = n, N = N, k = k, S2 = S2, H = H, C = C, means = as.vector(tapply(x, g, mean)), sw = sum(tapply(x, g, function(v) sum((v - mean(v))^2))) / (N - k)) }
out$cand_x1 <- cand(x1, g1); out$cand_ins <- cand(ins$count, ins$spray); out$cand_pg <- cand(pg$weight, pg$group)
# Friedman type: Sachs's diuretics, a matrix with ties within blocks, and long data in another order
y <- matrix(c(3.88, 5.64, 5.76, 4.25, 5.91, 4.33, 30.58, 30.14, 16.92, 23.19, 26.74, 10.91, 25.24, 33.52, 25.45, 18.85, 20.45,
  26.67, 4.44, 7.94, 4.04, 4.4, 4.23, 4.36, 29.41, 30.72, 32.92, 28.23, 23.35, 12, 38.87, 33.12, 39.15, 28.06, 38.23, 26.65),
  nrow = 6, ncol = 6, dimnames = list(1:6, LETTERS[1:6]))
yt <- matrix(c(1, 2, 2, 3, 1, 1, 3, 2, 2, 4, 3, 3, 2, 1, 1, 2, 5, 4, 4, 4, 3, 2, 1, 5, 5, 3, 2, 4), nrow = 7, ncol = 4)
out$y <- unname(y); out$yt <- unname(yt)
for (nm in c("y", "yt")) {
  m <- if (nm == "y") y else yt
  for (adj in c("single-step", "none", "holm", "bonferroni")) out[[paste0("frdCon_", nm, "_", adj)]] <- try1(parts(frdAllPairsConoverTest(m, p.adjust.method = adj)))
  out[[paste0("frdNem_", nm)]] <- try1(parts(frdAllPairsNemenyiTest(m)))
  for (alt in c("two.sided", "greater", "less")) { set.seed(1); out[[paste0("frdMONem_", nm, "_", alt)]] <- try1(parts(frdManyOneNemenyiTest(m, alternative = alt))) }
  rk <- t(apply(m, 1, rank)); out[[paste0("frdRanks_", nm)]] <- unname(rk)
}
# long form in a shuffled order: the same?
xl <- as.vector(y); gl1 <- rep(colnames(y), each = 6); bl <- rep(rownames(y), times = 6); o <- order(xl)
out$frdNemLong <- try1(parts(frdAllPairsNemenyiTest(xl[o], groups = gl1[o], blocks = bl[o])))
out$frdConLong <- try1(parts(frdAllPairsConoverTest(xl[o], groups = gl1[o], blocks = bl[o])))
# Williams and Shirley-Williams
xw <- c(106, 114, 116, 127, 145, 110, 125, 143, 148, 151, 136, 139, 149, 160, 174)
gw <- factor(rep(c("0", "I", "II"), each = 5))
out$xw <- xw
out$will_sachs <- try1(parts(williamsTest(xw, gw)))
out$will_sachsL <- try1(parts(williamsTest(xw, gw, alternative = "less")))
out$will_x1 <- try1(parts(williamsTest(x1, g1)))
out$will_x1L <- try1(parts(williamsTest(x1, g1, alternative = "less")))
out$will_pg <- try1(parts(williamsTest(pg$weight, pg$group)))
for (alt in c("two.sided", "greater", "less")) {
  out[[paste0("shw_sachs_", alt)]] <- try1(parts(shirleyWilliamsTest(xw, gw, alternative = alt)))
  out[[paste0("shw_x1_", alt)]] <- try1(parts(shirleyWilliamsTest(x1, g1, alternative = alt)))
  set.seed(7); out[[paste0("shwBoot_x1_", alt)]] <- try1(parts(shirleyWilliamsTest(x1, g1, alternative = alt, method = "boot", nperm = 200)))
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string", null = "null"))
