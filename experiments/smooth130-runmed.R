# 1.30.0 experiment 1: runmed, smoothEnds on ordinary and edge inputs (public functions only; log: smooth130-log.md)
suppressPackageStartupMessages(library(jsonlite))
num <- function(x) unname(as.vector(x))
try_run <- function(expr) {
  w <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) paste0("ERROR: ", conditionMessage(e))),
    warning = function(cond) { w <<- c(w, conditionMessage(cond)); invokeRestart("muffleWarning") })
  list(value = if (is.numeric(r)) num(r) else r, warnings = w)
}
out <- list()
y <- c(5, 3, 8, 1, 9, 2, 7, 4, 6, 10, 0, 12, 11)
n <- length(y)
for (k in c(1, 3, 5, 7, 9, 11, 13)) for (e in c("median", "keep", "constant")) for (a in c("Turlach", "Stuetzle")) {
  out[[sprintf("y_k%d_%s_%s", k, e, a)]] <- try_run(runmed(y, k, endrule = e, algorithm = a))
}
# attribute k, even k, k larger than n, k = 0, negative, non-integer
r <- runmed(y, 4); out$even_k <- list(value = num(r), k = attr(r, "k"))
r <- runmed(y, 6, endrule = "keep"); out$even_k6_keep <- list(value = num(r), k = attr(r, "k"))
out$k_gt_n <- try_run(runmed(y, 15))
out$k_gt_n_17 <- try_run(runmed(y, 17))
out$k_eq_n_plus1 <- try_run(runmed(y, 14))
out$k_0 <- try_run(runmed(y, 0))
out$k_neg <- try_run(runmed(y, -3))
out$k_frac <- try_run(runmed(y, 3.7))
out$k_frac2 <- try_run(runmed(y, 4.2))
out$k_missing <- try_run(runmed(y))
out$n0 <- try_run(runmed(numeric(0), 3))
out$n1 <- try_run(runmed(5, 3))
out$n1k1 <- try_run(runmed(5, 1))
out$n2 <- try_run(runmed(c(5, 1), 3))
out$n3 <- try_run(runmed(c(5, 1, 9), 3))
out$n3_const <- try_run(runmed(c(5, 1, 9), 3, endrule = "constant"))
out$n3_keep <- try_run(runmed(c(5, 1, 9), 3, endrule = "keep"))
out$n4_k3 <- try_run(runmed(c(5, 1, 9, 2), 3))
out$n5_k5 <- try_run(runmed(c(5, 1, 9, 2, 7), 5))
out$n5_k5_const <- try_run(runmed(c(5, 1, 9, 2, 7), 5, endrule = "constant"))
out$n6_k5 <- try_run(runmed(c(5, 1, 9, 2, 7, 3), 5))
# ties, constant data, integer input, logical, character
out$ties <- try_run(runmed(c(1, 1, 1, 2, 2, 2, 3, 3, 3, 1, 1), 5))
out$constant <- try_run(runmed(rep(4, 9), 5))
out$integer <- try_run(runmed(c(5L, 3L, 8L, 1L, 9L, 2L, 7L), 3))
out$integer_class <- class(runmed(c(5L, 3L, 8L, 1L, 9L, 2L, 7L), 3))
out$logical <- try_run(runmed(c(TRUE, FALSE, TRUE, TRUE, FALSE), 3))
out$char <- try_run(runmed(c("a", "b"), 3))
# scale
out$tiny <- try_run(runmed(y * 1e-300, 5))
out$huge <- try_run(runmed(y * 1e300, 5))
out$shift <- try_run(runmed(y + 1e15, 5))
# NA, NaN, Inf
yn <- y; yn[c(2, 7)] <- NA
for (na in c("+Big_alternate", "-Big_alternate", "na.omit", "fail")) for (e in c("median", "keep", "constant")) for (a in c("Turlach", "Stuetzle")) {
  out[[sprintf("na_%s_%s_%s", na, e, a)]] <- try_run(runmed(yn, 5, endrule = e, algorithm = a, na.action = na))
}
yn2 <- y; yn2[1] <- NA; yn2[n] <- NaN
for (na in c("+Big_alternate", "-Big_alternate", "na.omit")) out[[paste0("naends_", na)]] <- try_run(runmed(yn2, 3, na.action = na))
yi <- y; yi[4] <- Inf; yi[9] <- -Inf
for (a in c("Turlach", "Stuetzle")) out[[paste0("inf_", a)]] <- try_run(runmed(yi, 5, algorithm = a))
out$allna <- try_run(runmed(rep(NA_real_, 6), 3))
out$allna_omit <- try_run(runmed(rep(NA_real_, 6), 3, na.action = "na.omit"))
# the example of the help page
x15 <- c(rep(NA, 4), c(9, 9, 4, 22, 6, 1, 7, 5, 2, 8, 3))
for (k in c(3, 7, 9, 11)) for (a in c("Turlach", "Stuetzle")) out[[sprintf("x15_k%d_%s", k, a)]] <- try_run(runmed(x15, k, algorithm = a))
# default algorithm switch: large k
set.seed(1)
big <- round(rnorm(400) * 10)
for (k in c(3, 11, 51, 101)) {
  a <- runmed(big, k, algorithm = "Turlach"); b <- runmed(big, k, algorithm = "Stuetzle")
  out[[paste0("big_k", k)]] <- list(identical = identical(a, b), default_equal = identical(runmed(big, k), a), first = num(a)[1:8])
}
# smoothEnds
for (k in c(3, 5, 7, 9)) out[[paste0("se_k", k)]] <- try_run(smoothEnds(y, k))
out$se_k1 <- try_run(smoothEnds(y, 1))
out$se_k4 <- try_run(smoothEnds(y, 4))
out$se_k_big <- try_run(smoothEnds(y, 21))
out$se_short <- try_run(smoothEnds(c(5, 1), 3))
out$se_short3 <- try_run(smoothEnds(c(5, 1, 9), 3))
out$se_short4 <- try_run(smoothEnds(c(5, 1, 9, 2), 5))
out$se_n1 <- try_run(smoothEnds(5, 3))
out$se_n0 <- try_run(smoothEnds(numeric(0), 3))
out$se_na <- try_run(smoothEnds(yn, 5))
out$se_na_ends <- try_run(smoothEnds(yn2, 5))
out$se_default_k <- try_run(smoothEnds(y))
sm <- runmed(y, 7, endrule = "keep")
out$se_after_keep <- list(a = num(smoothEnds(sm, 7)), b = num(runmed(y, 7)))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
