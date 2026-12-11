# 1.42.2 survey, probe 4: inputs entirely or almost entirely missing (0, 1 or 2 usable values), and a check of
# bartlett.test with a missing value (experiments/na1422-log.md). One line per call.
pr <- function(label, expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(conditionMessage(e), class = "err")),
    warning = function(m) { w <<- c(w, conditionMessage(m)); invokeRestart("muffleWarning") })
  u <- unlist(v)
  s <- if (inherits(v, "err")) paste("ERROR:", v) else paste(if (is.numeric(u)) format(signif(u, 7)) else u, collapse = " ")
  if (length(w)) s <- paste0(s, "  [warn: ", paste(substr(w, 1, 60), collapse = " | "), "]")
  cat(label, ":", s, "\n")
}
x <- c(1.2, 2.5, 3.1, 4.8, 5.0, 6.3, 7.7, 8.1)
y <- c(2.1, 3.9, 6.2, 8.1, 9.8, 12.5, 13.9, 16.4)
g <- c("a", "a", "b", "b", "c", "c", "a", "b")
xall <- rep(NA_real_, 8)
xtwo <- replace(xall, c(2, 5), c(1, 3))
pr("z1 bartlett no NA", bartlett.test(x, g)$statistic)
pr("z2 bartlett x NA", bartlett.test(replace(x, 3, NA), g)$statistic)
pr("z3 median all NA na.rm", median(xall, na.rm = TRUE))
pr("z4 cor one complete pair", cor(replace(xall, 2, 1), replace(xall, 2, 5), use = "complete.obs"))
pr("z5 wilcox all NA", wilcox.test(xall)$statistic)
pr("z6 kruskal all NA", kruskal.test(xall, factor(g))$statistic)
pr("z7 shapiro two values", shapiro.test(xtwo)$statistic)
pr("z8 table all NA", length(table(xall)))
pr("z9 acf all NA pass", acf(xall, plot = FALSE, na.action = na.pass)$acf[1:2])
pr("z10 var two values", var(xtwo, na.rm = TRUE))
pr("z11 cumsum all NA", cumsum(xall)[1:2])
pr("z12 lm predict factor NA", predict(lm(y ~ g), newdata = data.frame(g = c("a", NA))))
