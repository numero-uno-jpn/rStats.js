# W1 numerics item 6d: R's exact Wilcoxon rank sum distribution and test with m = n = 600 (and 510). Public calls only.
show <- function(label, e) {
  cat("==", label, "\n")
  t0 <- proc.time()[["elapsed"]]
  r <- tryCatch(withCallingHandlers(e, warning = function(w) { cat("WARNING:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }),
    error = function(err) { cat("ERROR:", conditionMessage(err), "\n"); NULL })
  if (!is.null(r)) print(r, digits = 17)
  cat("elapsed", round(proc.time()[["elapsed"]] - t0, 2), "\n")
}
show("pwilcox(170000, 600, 600)", pwilcox(170000, 600, 600))
show("pwilcox(179999, 600, 600)", pwilcox(179999, 600, 600))
show("dwilcox(180000, 600, 600)", dwilcox(180000, 600, 600))
show("pwilcox(130000, 510, 510)", pwilcox(130000, 510, 510))
set.seed(1); x <- rnorm(600); y <- rnorm(600) + 0.1
show("wilcox.test 600 600 default", wilcox.test(x, y)[c("statistic", "p.value", "method")])
show("wilcox.test 600 600 exact TRUE", wilcox.test(x, y, exact = TRUE)[c("statistic", "p.value", "method")])
