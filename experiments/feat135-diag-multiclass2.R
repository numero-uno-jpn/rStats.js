# 1.35.0 pROC multiclass.roc, second probe (experiments/feat135-diag-log.md): the multi-class AUC against candidates
# written here from Hand and Till (2001): the mean over pairs of levels of the pairwise AUC (univariate: one curve per
# pair with its own automatic direction; multivariate: (A(i|j) + A(j|i))/2 with A(i|j) = P(score_i of an i > score_i
# of a j) + P(tie)/2); the curves it keeps (their auc() and their controls/cases).
suppressPackageStartupMessages(library(pROC))
U <- function(a, b) mean(outer(a, b, ">") + 0.5 * outer(a, b, "=="))
set.seed(1)
y <- sample(c("a", "b", "c"), 60, TRUE); x <- round(rnorm(60) + (y == "b") + 2 * (y == "c"), 1)
m <- multiclass.roc(y, x, quiet = TRUE)
pa <- combn(c("a", "b", "c"), 2)
cand <- mean(apply(pa, 2, function(l) { a <- U(x[y == l[2]], x[y == l[1]]); max(a, 1 - a) }))
cat("univariate:", format(as.numeric(m$auc), digits = 17), "candidate", format(cand, digits = 17), "\n")
for (r in m$rocs) cat("  pair auc", format(as.numeric(auc(r)), digits = 17), "\n")
# a pair where the median rule and the AUC disagree on the direction
y2 <- rep(c("a", "b", "c"), c(5, 5, 5)); x2 <- c(1, 2, 3, 10, 11, 4, 5, 6, 0, 0.5, 7, 8, 9, 12, 13)
m2 <- multiclass.roc(y2, x2, quiet = TRUE); for (r in m2$rocs) cat("  dir", r$direction, "auc", format(as.numeric(auc(r)), digits = 17), "\n")
cat("univariate 2:", format(as.numeric(m2$auc), digits = 17), "\n")
p <- cbind(a = runif(60), b = runif(60), c = runif(60)); p[y == "b", "b"] <- p[y == "b", "b"] + 0.5; p[y == "c", "c"] <- p[y == "c", "c"] + 0.7
p <- round(p, 2)
mv <- multiclass.roc(y, p)
cand2 <- mean(apply(pa, 2, function(l) (U(p[y == l[1], l[1]], p[y == l[2], l[1]]) + U(p[y == l[2], l[2]], p[y == l[1], l[2]])) / 2))
cat("multivariate:", format(as.numeric(mv$auc), digits = 17), "candidate", format(cand2, digits = 17), "\n")
for (nm in names(mv$rocs)) for (r in mv$rocs[[nm]]) cat("  ", nm, format(as.numeric(auc(r)), digits = 17), length(r$controls), length(r$cases), "\n")
mv2 <- multiclass.roc(y, p, direction = "<"); cat("multivariate <:", format(as.numeric(mv2$auc), digits = 17), "\n")
# ties in the scores
pt <- round(p, 1); mt <- multiclass.roc(y, pt)
cand3 <- mean(apply(pa, 2, function(l) (U(pt[y == l[1], l[1]], pt[y == l[2], l[1]]) + U(pt[y == l[2], l[2]], pt[y == l[1], l[2]])) / 2))
cat("multivariate ties:", format(as.numeric(mt$auc), digits = 17), "candidate", format(cand3, digits = 17), "\n")
# percent and the printed object
print(multiclass.roc(y, x, percent = TRUE, quiet = TRUE)$auc)
