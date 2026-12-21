# 1.35.0 diag3: TOSTER's boot_t_TOST with 19 replicates (R = 1 and 3 fail in R: "partial index 0 outside bounds") over many seeds, so that each p-value (a count of 19) labels the
# replicates whose resamples are rebuilt outside R (designed probe for the p-value rule); two samples, paired, one
suppressPackageStartupMessages({ library(TOSTER); library(jsonlite) })
x <- c(1.2, 2.9, 4.1, 3.3, 0.7)
y <- c(0.4, 3.1, 5.6, 2.2, 1.9, 2.8)
one <- function(seed, ...) {
  set.seed(seed)
  r <- tryCatch(suppressWarnings(suppressMessages(boot_t_TOST(..., R = 19))), error = function(e) NULL)
  if (is.null(r)) return(NULL)  # a replicate with constant data: t.test stops ("data are essentially constant")
  list(seed = seed, p = unname(r$TOST$p.value), t = unname(r$TOST$t), SE = unname(r$TOST$SE), raw = r$boot$raw)
}
out <- list(x = x, y = y)
out$two <- Filter(Negate(is.null), lapply(1:60, function(s) one(s, x, y, eqb = 1)))
out$twoNarrow <- Filter(Negate(is.null), lapply(1:60, function(s) one(s, x, y, eqb = 0.3)))
out$twoMu <- Filter(Negate(is.null), lapply(1:60, function(s) one(s, x, y, eqb = 1, mu = 0.5)))
out$paired <- Filter(Negate(is.null), lapply(1:60, function(s) one(s, x, y[1:5], paired = TRUE, eqb = 1)))
out$one <- Filter(Negate(is.null), lapply(1:60, function(s) one(s, x, eqb = c(2, 3))))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null"))
