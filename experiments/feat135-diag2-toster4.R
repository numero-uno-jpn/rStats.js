# 1.35.0 diagnosis, agreement and power, part 2 (experiments/feat135-diag2-log.md): boot_t_TOST's results with their
# bootstrap replicates in full, for the candidates of the p-values and intervals (computed outside R).
suppressPackageStartupMessages(library(TOSTER))
p <- function(...) cat(..., "\n")
f <- function(v) paste(sprintf("%.17g", v), collapse = " ")
x <- c(5.1, 4.9, 5.6, 5.8, 6.0, 5.4, 5.2, 6.1)
y <- c(5.3, 5.0, 5.5, 5.7, 5.9, 5.2, 4.8, 5.6, 5.0)
show <- function(lab, r) {
  p("==", lab)
  T <- r$TOST; for (nm in rownames(T)) p("TOST", nm, f(unlist(T[nm, ])))
  E <- r$effsize; for (nm in rownames(E)) p("eff", nm, f(unlist(E[nm, ])))
  S <- r$smd; for (k in names(S)) p("smd", k, if (is.numeric(S[[k]])) f(S[[k]]) else paste(S[[k]], collapse = " "))
  p("eqb", f(r$eqb$low_eq), f(r$eqb$high_eq))
  p("raw", f(r$boot$raw)); p("SMD", f(r$boot$SMD))
  p("next", f(runif(1)))
}
for (bci in c("stud", "basic", "perc")) for (B in c(19, 50)) {
  set.seed(11); show(paste("two", bci, B), suppressWarnings(suppressMessages(boot_t_TOST(x, y, eqb = 0.5, R = B, boot_ci = bci))))
  set.seed(11); show(paste("paired", bci, B), suppressWarnings(suppressMessages(boot_t_TOST(x, y[1:8], paired = TRUE, eqb = 0.5, R = B, boot_ci = bci))))
  set.seed(11); show(paste("one", bci, B), suppressWarnings(suppressMessages(boot_t_TOST(x, eqb = c(5, 6), R = B, boot_ci = bci))))
}
set.seed(11); show("two var.equal", suppressWarnings(suppressMessages(boot_t_TOST(x, y, eqb = 0.5, R = 19, var.equal = TRUE))))
set.seed(11); show("two MET", suppressWarnings(suppressMessages(boot_t_TOST(x, y, eqb = 0.2, R = 19, hypothesis = "MET"))))
set.seed(11); show("two mu", suppressWarnings(suppressMessages(boot_t_TOST(x, y, eqb = 0.5, R = 19, mu = 0.1))))
