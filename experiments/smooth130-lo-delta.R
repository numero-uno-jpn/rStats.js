# 1.30.0 experiment 21: the approximation of one.delta and two.delta (statistics = "approximate"): is it a function of (n, trace of L,
# degree, number of predictors) alone?  Different designs (uniform, clustered, equally spaced), spans and degrees, 1 and 2 predictors;
# the exact values (statistics = "exact") next to them
suppressPackageStartupMessages(library(jsonlite))
num <- function(x) unname(as.vector(x))
out <- list(rows = list())
set.seed(101)
add <- function(design, n, span, deg, d, x, surface) {
  dat <- if (d == 1) data.frame(a = x, y = rnorm(n)) else data.frame(a = x[, 1], b = x[, 2], y = rnorm(n))
  fo <- if (d == 1) y ~ a else y ~ a + b
  ctl <- function(st) loess.control(surface = surface, statistics = st, trace.hat = "exact")
  fa <- suppressWarnings(loess(fo, dat, span = span, degree = deg, control = ctl("approximate")))
  fe <- suppressWarnings(loess(fo, dat, span = span, degree = deg, control = ctl("exact")))
  out$rows[[length(out$rows) + 1]] <<- list(design = design, n = n, span = span, degree = deg, d = d, surface = surface,
    trace = fa$trace.hat, d1_apx = fa$one.delta, d2_apx = fa$two.delta, enp_apx = fa$enp, s_apx = fa$s,
    d1_ex = fe$one.delta, d2_ex = fe$two.delta, enp_ex = fe$enp, s_ex = fe$s, trace_ex = fe$trace.hat)
}
for (n in c(30, 60, 120, 250)) {
  for (design in c("unif", "clust", "equal")) {
    x <- switch(design, unif = sort(runif(n)), clust = sort(c(rnorm(n %/% 2, 0.2, 0.05), rnorm(n - n %/% 2, 0.8, 0.1))), equal = (1:n) / n)
    for (deg in c(1, 2)) for (span in c(0.2, 0.35, 0.5, 0.75, 1, 2)) {
      if (floor(n * span) < deg + 2 && span <= 1) next
      add(design, n, span, deg, 1, x, "direct")
    }
  }
}
for (n in c(60, 150)) for (deg in c(1, 2)) for (span in c(0.3, 0.5, 0.75, 1)) {
  xx <- cbind(runif(n), runif(n))
  add("unif2", n, span, deg, 2, xx, "direct")
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
