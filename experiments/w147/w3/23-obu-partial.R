# W3 finding (ii), UNRESOLVED-Croc-3: pROC's Obuchowski variance and covariance of partial AUCs on well-scaled data,
# with and without McClish's correction (designed: two predictors of 30 controls and 30 cases, the specificity ranges
# (0.8, 1) and (0.6, 0.9)). Public calls only.
suppressPackageStartupMessages(library(pROC))
g <- function(x) sprintf("%.15g", x)
ctl <- qnorm((1:30 - 0.5) / 30); cas <- qnorm((1:30 - 0.5) / 30) * 1.3 + 1
y <- c(rep(0, 30), rep(1, 30))
p1 <- c(ctl, cas)
p2 <- c(ctl * 0.8 + 0.3 * rev(ctl), cas * 0.9 + 0.4 * c(cas[16:30], cas[1:15]))
cat("p2:", g(p2), "\n")
r1 <- roc(y, p1, quiet = TRUE, direction = "<"); r2 <- roc(y, p2, quiet = TRUE, direction = "<")
for (pa in list(c(0.8, 1), c(0.6, 0.9))) {
  cat("== partial.auc", pa, "\n")
  for (cr in c(FALSE, TRUE)) {
    a1 <- auc(r1, partial.auc = pa, partial.auc.focus = "specificity", partial.auc.correct = cr)
    v1 <- var(r1, method = "obuchowski", partial.auc = pa, partial.auc.focus = "specificity", partial.auc.correct = cr)
    v2 <- var(r2, method = "obuchowski", partial.auc = pa, partial.auc.focus = "specificity", partial.auc.correct = cr)
    c12 <- cov(r1, r2, method = "obuchowski", partial.auc = pa, partial.auc.focus = "specificity", partial.auc.correct = cr)
    c11 <- cov(r1, r1, method = "obuchowski", partial.auc = pa, partial.auc.focus = "specificity", partial.auc.correct = cr)
    cat("correct", cr, ": auc1", g(a1), "var1", g(v1), "var2", g(v2), "cov12", g(c12), "cov11", g(c11), "\n")
  }
}
cat("== full\n")
cat("var1", g(var(r1, method = "obuchowski")), "cov12", g(cov(r1, r2, method = "obuchowski")), "\n")
cat("== the curves with the partial AUC in the roc object (auc field) and reuse\n")
r1p <- roc(y, p1, quiet = TRUE, direction = "<", partial.auc = c(0.8, 1), partial.auc.correct = TRUE)
cat("auc", g(r1p$auc), "var", g(var(r1p, method = "obuchowski")), "\n")
r1q <- roc(y, p1, quiet = TRUE, direction = "<", partial.auc = c(0.8, 1), partial.auc.correct = FALSE)
cat("auc", g(r1q$auc), "var", g(var(r1q, method = "obuchowski")), "\n")
