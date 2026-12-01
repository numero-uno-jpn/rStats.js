# 1.30.0 experiment 2: Tukey's smooth() on designed and random inputs, with the attributes, edge cases and errors
suppressPackageStartupMessages(library(jsonlite))
num <- function(x) unname(as.vector(x))
try_run <- function(expr) {
  w <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) paste0("ERROR: ", conditionMessage(e))),
    warning = function(cond) { w <<- c(w, conditionMessage(cond)); invokeRestart("muffleWarning") })
  list(value = r, warnings = w)
}
sm <- function(x, ...) {
  r <- try_run(smooth(x, ...))
  v <- r$value
  if (is.character(v)) return(r)
  at <- attributes(v)
  at$class <- NULL; at$call <- NULL
  list(value = num(v), attrs = at, warnings = r$warnings)
}
out <- list()
kinds <- c("3RS3R", "3RSS", "3RSR", "3R", "3", "S")
vecs <- list(
  help1 = c(4, 1, 3, 6, 6, 4, 1, 6, 2, 4, 2),
  help2 = c(1, 1, 19:1),
  help3 = c(8:10, 10, 0, 0, 9, 9),
  ties = c(1, 3, 3, 2, 2, 2, 5, 5, 1, 1, 4, 4, 4),
  steps = c(1, 1, 5, 5, 5, 2, 2, 8, 8, 8, 8, 3),
  mono = c(1, 2, 3, 4, 5, 6, 7),
  alt = c(1, 9, 1, 9, 1, 9, 1, 9, 1),
  frac = c(1.5, 2.25, 0.5, 3.75, 3.75, 1.25, 8.5, 2, 2, 7.5, 0.25)
)
set.seed(11)
for (i in 1:6) vecs[[paste0("rnd", i)]] <- round(rnorm(8 + 3 * i) * 4)
for (nm in names(vecs)) for (kd in kinds) for (tw in c(FALSE, TRUE)) for (er in c("Tukey", "copy")) {
  out[[sprintf("%s|%s|%s|%s", nm, kd, tw, er)]] <- sm(vecs[[nm]], kind = kd, twiceit = tw, endrule = er)
}
# do.ends for S
for (nm in names(vecs)) for (de in c(FALSE, TRUE)) for (er in c("Tukey", "copy")) {
  out[[sprintf("%s|S_doends|%s|%s", nm, de, er)]] <- sm(vecs[[nm]], kind = "S", endrule = er, do.ends = de)
  out[[sprintf("%s|3RS3R_doends|%s|%s", nm, de, er)]] <- sm(vecs[[nm]], kind = "3RS3R", endrule = er, do.ends = de)
}
# edge cases
for (n in 0:5) {
  x <- c(4, 1, 3, 6, 2)[seq_len(n)]
  for (kd in kinds) out[[sprintf("n%d|%s", n, kd)]] <- sm(x, kind = kd)
}
out$n3_copy <- sm(c(4, 1, 3), kind = "3", endrule = "copy")
out$constant <- sm(rep(3, 8))
out$na <- sm(c(1, 3, NA, 5, 2, 8, 1))
out$nan <- sm(c(1, 3, NaN, 5, 2, 8, 1))
out$inf <- sm(c(1, 3, Inf, 5, 2, 8, 1))
out$inf2 <- sm(c(1, -Inf, 4, 5, 2, 8, 1), kind = "3")
out$integer <- sm(c(4L, 1L, 3L, 6L, 6L, 4L, 1L))
out$integer_class <- class(smooth(c(4L, 1L, 3L, 6L, 6L, 4L, 1L)))
out$logical <- sm(c(TRUE, FALSE, TRUE, TRUE, FALSE))
out$bad_kind <- sm(c(1, 2, 3), kind = "4")
out$abbrev <- sm(c(4, 1, 3, 6, 6, 4, 1, 6, 2, 4, 2), kind = "3RS")
out$abbrev2 <- sm(c(4, 1, 3, 6, 6, 4, 1, 6, 2, 4, 2), kind = "3R")
out$bad_endrule <- sm(c(1, 2, 3), endrule = "foo")
out$endrule_abbrev <- sm(c(4, 1, 3, 6, 6, 4, 1, 6, 2, 4, 2), endrule = "c")
out$scale_tiny <- sm(vecs$help1 * 1e-300)
out$scale_huge <- sm(vecs$help1 * 1e300)
out$matrix <- sm(matrix(c(4, 1, 3, 6, 6, 4), 3))
out$ts <- { r <- smooth(ts(c(4, 1, 3, 6, 6, 4, 1, 6, 2, 4, 2), start = 2000)); list(value = num(r), tsp = tsp(r), cls = class(r)) }
# long random, the number of iterations of 3R and of 3RSR (3RSR can iterate a long time)
set.seed(5)
big <- round(rnorm(300) * 5)
for (kd in kinds) out[[paste0("big|", kd)]] <- sm(big, kind = kd)
# 3RSR on the misbehaving example and sizes of the loop
out$horror <- sm(c(1, 1, 19:1), kind = "3RSR")
out$inputs <- c(vecs, list(big = big))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
