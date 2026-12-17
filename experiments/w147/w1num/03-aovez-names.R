# W1 numerics item 3: aov_ez with factor columns whose names are not syntactic (afex). Public calls and output only.
suppressPackageStartupMessages(library(afex))
ys <- c(5.1, 6.2, 4.8, 7.0, 6.1, 7.4, 5.5, 6.0, 6.9, 7.7, 8.1, 9.0, 4.2, 5.0, 5.9, 6.6, 7.1, 8.3, 5.8, 6.4, 7.2, 6.3, 7.9, 8.8)
d <- data.frame(id = rep(paste0("s", 0:7), each = 3), g = rep(c("a", "b"), each = 12), t = rep(c("t1", "t2", "t3"), 8), y = ys)
show <- function(label, e) {
  cat("==", label, "\n")
  r <- tryCatch(withCallingHandlers(e, warning = function(w) { cat("WARNING:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }),
    error = function(err) { cat("ERROR:", conditionMessage(err), "\n"); NULL })
  if (!is.null(r)) print(r)
}
show("syntactic", nice(aov_ez("id", "y", d, between = "g", within = "t"))[, c("Effect", "F", "p.value")])
for (nm in c("__proto__", "my grp", "_g", "1g", "g-h")) {
  dd <- d
  names(dd)[names(dd) == "g"] <- nm
  show(paste("between named", nm), { a <- aov_ez("id", "y", dd, between = nm, within = "t"); print(rownames(a$anova_table)); a$anova_table[, c("F", "Pr(>F)")] })
  show(paste("between only named", nm), { a <- aov_ez("id", "y", dd, between = nm, fun_aggregate = mean); print(rownames(a$anova_table)); a$anova_table[, c("F", "Pr(>F)")] })
}
