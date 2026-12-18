# UNRESOLVED-boottost-1: t_TOST's raw bounds from SMD bounds with glass (beside boot_t_TOST's, probe 12), and the help
# of boot_t_TOST on glass and eqbound_type. Public calls only.
suppressPackageStartupMessages(library(TOSTER))
set.seed(1)
x0 <- round(rnorm(20, 5, 2), 3); y0 <- round(rnorm(20, 6, 1), 3)
for (ve in c(TRUE, FALSE)) for (gl in c("glass1", "glass2", "none")) {
  args <- list(x = x0, y = y0, eqb = 0.5, eqbound_type = "SMD", var.equal = ve)
  if (gl != "none") args$glass <- gl
  r <- suppressMessages(suppressWarnings(do.call(function(...) t_TOST(...), args)))
  cat(sprintf("t_TOST var.equal=%s glass=%s | high raw / 0.5 = %.10g\n", ve, gl, r$eqb$high_eq[1] / 0.5))
}
options(help_type = "text", pager = "cat")
print(help("boot_t_TOST", package = "TOSTER"))
