# UNRESOLVED-boottost-1: boot_t_TOST's raw bounds from SMD bounds with glass = "glass1" / "glass2", var.equal TRUE and
# FALSE, with and without a missing value in x; the candidates sd(x), sd(y), the pooled and the average SD printed.
# Public calls only.
suppressPackageStartupMessages(library(TOSTER))
set.seed(1)
x0 <- round(rnorm(20, 5, 2), 3); y0 <- round(rnorm(20, 6, 1), 3)
sds <- function(x, y) { x <- x[!is.na(x)]; y <- y[!is.na(y)]; nx <- length(x); ny <- length(y)
  c(sdx = sd(x), sdy = sd(y), pooled = sqrt(((nx - 1) * var(x) + (ny - 1) * var(y)) / (nx + ny - 2)), avg = sqrt((var(x) + var(y)) / 2)) }
for (na in c(FALSE, TRUE)) for (ve in c(TRUE, FALSE)) for (gl in c("glass1", "glass2", "none")) {
  x <- x0; y <- y0; if (na) x[5] <- NA
  set.seed(2)
  args <- list(x = x, y = y, eqb = 0.5, eqbound_type = "SMD", var.equal = ve, R = 49)
  if (gl != "none") args$glass <- gl
  r <- tryCatch(suppressMessages(suppressWarnings(do.call(function(...) boot_t_TOST(...), args))), error = function(e) e)
  hi <- if (inherits(r, "error")) paste("ERROR", conditionMessage(r)) else sprintf("%.10g", r$eqb$high_eq[1] / 0.5)
  cat(sprintf("na=%s var.equal=%s glass=%s | high raw / 0.5 = %s |", na, ve, gl, hi), sprintf("%s %.10g", names(sds(x, y)), sds(x, y)), "\n")
}
