# 1.28.0 experiment 6: the edges of the PMCMRplus tests: two groups, groups of one, constant data, missing values,
# infinite values, Friedman layouts with three groups (exact bivariate normal) and without dimnames, Williams with one
# dose, more than ten doses, factor level order, Shirley-Williams with ties and the default nperm (log 6)
suppressPackageStartupMessages({ library(PMCMRplus); library(jsonlite) })
out <- list()
try1 <- function(e) { ws <- character(0); ms <- character(0)
  r <- tryCatch(withCallingHandlers(e, warning = function(w) { ws <<- c(ws, conditionMessage(w)); invokeRestart("muffleWarning") },
    message = function(m) { ms <<- c(ms, conditionMessage(m)); invokeRestart("muffleMessage") }), error = function(err) list(error = conditionMessage(err)))
  if (is.list(r) && length(ws)) r$warnings <- ws
  if (is.list(r) && length(ms)) r$messages <- ms
  r }
pp <- function(f) list(statistic = unname(f$statistic), p = unname(f$p.value), crit = unname(f$crit.value), rn = rownames(f$statistic), cn = colnames(f$statistic), par = unname(f$parameter))
x2 <- c(1.1, 2.3, 0.7, 3.1, 4.2, 2.8, 3.9); g2 <- c("a", "a", "a", "b", "b", "b", "b")
x3 <- c(1.1, 2.3, 0.7, 3.1, 4.2, 2.8, 3.9, 5.5, 6.1, 4.8); g3 <- c("a", "a", "a", "b", "b", "b", "b", "c", "c", "c")
g3z <- c("z", "z", "z", "b", "b", "b", "b", "c", "c", "c")
out$x3 <- x3
# (character groups are an error, "all group levels must be finite": factors here; will_char and the first run show it)
fns <- list(kwCon = function(x, g, ...) kwAllPairsConoverTest(x, factor(g), ...), kwNem = function(x, g, ...) kwAllPairsNemenyiTest(x, factor(g), ...),
  kwMOCon = function(x, g, ...) kwManyOneConoverTest(x, factor(g), ...), sch = function(x, g, ...) scheffeTest(x, factor(g), ...),
  will = function(x, g, ...) williamsTest(x, factor(g), ...), shw = function(x, g, ...) shirleyWilliamsTest(x, factor(g), alternative = "greater", ...))
for (nm in names(fns)) {
  f <- fns[[nm]]
  out[[paste0(nm, "_k2")]] <- try1(pp(f(x2, g2)))
  out[[paste0(nm, "_k3")]] <- try1(pp(f(x3, g3)))
  out[[paste0(nm, "_k3z")]] <- try1(pp(f(x3, g3z)))
  out[[paste0(nm, "_one")]] <- try1(pp(f(c(x3, 9), c(g3, "d"))))
  out[[paste0(nm, "_const")]] <- try1(pp(f(rep(2, 10), g3)))
  out[[paste0(nm, "_constgrp")]] <- try1(pp(f(c(1, 1, 1, 2, 2, 2, 2, 3, 3, 3), g3)))
  out[[paste0(nm, "_na")]] <- try1(pp(f(c(x3[1:4], NA, x3[6:10]), g3)))
  out[[paste0(nm, "_inf")]] <- try1(pp(f(c(x3[1:9], Inf), g3)))
  out[[paste0(nm, "_k1")]] <- try1(pp(f(x3[1:3], g3[1:3])))
  out[[paste0(nm, "_ties")]] <- try1(pp(f(c(1, 2, 2, 3, 3, 3, 4, 4, 5, 5), g3)))
}
for (nm in c("kwCon", "kwMOCon")) out[[paste0(nm, "_k3bonf")]] <- try1(pp(fns[[nm]](x3, g3, p.adjust.method = "bonferroni")))
out$kwMOCon_k3_less <- try1(pp(kwManyOneConoverTest(x3, factor(g3), alternative = "less")))
out$kwMOCon_k3_greater <- try1(pp(kwManyOneConoverTest(x3, factor(g3), alternative = "greater")))
# Friedman
y3 <- matrix(c(1.2, 3.4, 2.2, 0.8, 2.9, 1.9, 1.5, 3.1, 2.5, 2.0, 3.3, 2.1, 0.9, 2.2, 3.0), ncol = 3, byrow = TRUE, dimnames = list(1:5, c("p", "q", "r")))
out$y3 <- unname(y3)
for (alt in c("two.sided", "greater", "less")) out[[paste0("frdMO_k3_", alt)]] <- try1(pp(frdManyOneNemenyiTest(y3, alternative = alt)))
out$frdNem_k3 <- try1(pp(frdAllPairsNemenyiTest(y3))); out$frdCon_k3 <- try1(pp(frdAllPairsConoverTest(y3)))
out$frdCon_k3h <- try1(pp(frdAllPairsConoverTest(y3, p.adjust.method = "hommel")))
y3n <- y3; dimnames(y3n) <- NULL
out$frdNem_nodim <- try1(pp(frdAllPairsNemenyiTest(y3n)))
yt <- matrix(c(1, 2, 2, 3, 1, 1, 3, 2, 2, 4, 3, 3, 2, 1, 1, 2, 5, 4, 4, 4), ncol = 4, byrow = TRUE, dimnames = list(1:5, letters[1:4]))
out$yt <- unname(yt)
out$frdNem_ties <- try1(pp(frdAllPairsNemenyiTest(yt))); out$frdCon_ties <- try1(pp(frdAllPairsConoverTest(yt, p.adjust.method = "none")))
out$frdMO_ties <- try1(pp(frdManyOneNemenyiTest(yt)))
yna <- y3; yna[2, 2] <- NA
out$frdNem_na <- try1(pp(frdAllPairsNemenyiTest(yna))); out$frdCon_na <- try1(pp(frdAllPairsConoverTest(yna)))
y2 <- y3[, 1:2]; out$frdNem_k2 <- try1(pp(frdAllPairsNemenyiTest(y2))); out$frdCon_k2 <- try1(pp(frdAllPairsConoverTest(y2)))
out$frdMO_k2 <- try1(pp(frdManyOneNemenyiTest(y2)))
yc <- matrix(c(1, 2, 3, 1, 2, 3, 1, 2, 3), ncol = 3, byrow = TRUE, dimnames = list(1:3, c("a", "b", "c")))
out$frdCon_perfect <- try1(pp(frdAllPairsConoverTest(yc))); out$frdNem_perfect <- try1(pp(frdAllPairsNemenyiTest(yc)))
yconst <- matrix(1, 4, 3, dimnames = list(1:4, c("a", "b", "c")))
out$frdCon_const <- try1(pp(frdAllPairsConoverTest(yconst))); out$frdNem_const <- try1(pp(frdAllPairsNemenyiTest(yconst)))
out$frd1 <- try1(pp(frdAllPairsNemenyiTest(y3[1, , drop = FALSE])))
# long form with groups and blocks given as vectors in another order
xl <- as.vector(y3); gl1 <- rep(colnames(y3), each = 5); bl <- rep(rownames(y3), 3)
out$frdMOLong <- try1(pp(frdManyOneNemenyiTest(xl, groups = gl1, blocks = bl)))
# Williams / Shirley with one dose, more than ten, ties; boot default nperm
out$will_m1 <- try1(pp(williamsTest(x2, factor(g2)))); out$shw_m1 <- try1(pp(shirleyWilliamsTest(x2, factor(g2), alternative = "greater")))
g11 <- factor(rep(0:11, each = 2)); x11 <- seq_len(24) + 0.5 * sin(1:24)
out$will_m11 <- try1(pp(williamsTest(x11, g11))); out$shw_m11 <- try1(pp(shirleyWilliamsTest(x11, g11, alternative = "greater")))
gf <- factor(rep(c("high", "low", "ctrl"), c(3, 4, 3)), levels = c("ctrl", "low", "high"))
out$will_levels <- try1(pp(williamsTest(x3, gf)))
out$will_char <- try1(pp(williamsTest(x3, as.character(gf))))
out$kwMOCon_levels <- try1(pp(kwManyOneConoverTest(x3, gf)))
set.seed(5); out$shw_bootDefault <- try1(pp(shirleyWilliamsTest(c(1, 2, 2, 3, 3, 3, 4, 4, 5, 5), factor(g3))))
set.seed(5); out$shw_bootTies2 <- try1(pp(shirleyWilliamsTest(c(1, 2, 2, 3, 3, 3, 4, 4, 5, 5, 4, 6), factor(c(g3, "d", "d")), method = "boot", nperm = 500)))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string", null = "null"))
