# 1.35.1 P3w: cmprsk's cuminc with a missing time and strata (case 105 of experiments/fuzz1351-tests-Csurv.json), one
# factor at a time: rho, the missing time, the strata, the group. Public calls only.
# Run: cat <this file> | Rscript --vanilla -
suppressPackageStartupMessages(library(cmprsk))
ft <- c(10.5, NA, 7.4, 5.7, 3.2, 8.8, 12.1, 6.6)
fs <- c("cens", "distant", "distant", "local", "local", "distant", "cens", "local")
g <- c("c", "c", "a", "b", "a", "b", "c", "a")
st <- c(1, 2, 1, 1, 2, 2, 1, 2)
run1 <- function(lbl, ...) {
  out <- character(0)
  r <- tryCatch({ out <- utils::capture.output(v <- cuminc(...)); v }, error = function(e) paste("ERROR", conditionMessage(e)))
  cat(sprintf("%-32s %s\n", lbl, if (is.character(r)) r else paste("stat", paste(signif(r$Tests[, "stat"], 6), collapse = " "))))
}
ok <- !is.na(ft)
for (rho in c(0, -1, 1)) {
  run1(sprintf("rho %g NA strata", rho), ft, fs, g, strata = st, rho = rho, cencode = "cens")
  run1(sprintf("rho %g NA", rho), ft, fs, g, rho = rho, cencode = "cens")
  run1(sprintf("rho %g strata", rho), ft[ok], fs[ok], g[ok], strata = st[ok], rho = rho, cencode = "cens")
}
ft2 <- ft; ft2[2] <- 9.9
run1("rho 0 NA status, strata", ft2, replace(fs, 2, NA), g, strata = st, cencode = "cens")
run1("rho 0 NA group, strata", ft2, fs, replace(g, 2, NA), strata = st, cencode = "cens")
run1("rho 0 NA strata value", ft2, fs, g, strata = replace(st, 2, NA), cencode = "cens")
