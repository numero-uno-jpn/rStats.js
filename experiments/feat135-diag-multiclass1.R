# 1.35.0 pROC multiclass.roc (experiments/feat135-diag-log.md): the multi-class AUC (Hand and Till 2001) of a single
# predictor and of a matrix of class scores, against the pairwise curves it keeps; levels, directions, NA, warnings.
suppressPackageStartupMessages(library(pROC))
options(digits = 15)
show <- function(m) {
  cat("auc:", format(as.numeric(m$auc), digits = 17), " class:", class(m)[1], "\n")
  cat("names(m):", names(m), "\n")
  rs <- m$rocs
  cat("rocs:", length(rs), "names:", names(rs), "\n")
  for (k in seq_along(rs)) {
    r <- rs[[k]]
    if (inherits(r, "roc")) cat(" ", names(rs)[k], "levels", r$levels, "dir", r$direction, "auc", format(as.numeric(r$auc), digits = 17), "n", length(r$controls), length(r$cases), "\n")
    else for (q in seq_along(r)) cat("  ", names(rs)[k], q, "levels", r[[q]]$levels, "dir", r[[q]]$direction, "auc", format(as.numeric(r[[q]]$auc), digits = 17), "\n")
  }
}
set.seed(1)
y <- sample(c("a", "b", "c"), 60, TRUE); x <- round(rnorm(60) + (y == "b") + 2 * (y == "c"), 1)
show(multiclass.roc(y, x))
show(multiclass.roc(y, -x))
show(multiclass.roc(y, x, levels = c("c", "a")))
show(multiclass.roc(y, x, direction = "<"))
show(multiclass.roc(factor(y, levels = c("c", "b", "a")), x))
yna <- y; yna[3] <- NA; xna <- x; xna[7] <- NA
show(multiclass.roc(yna, xna))
print(tryCatch(multiclass.roc(y, x, levels = c("a", "z")), error = function(e) conditionMessage(e), warning = function(w) conditionMessage(w)))
print(tryCatch(multiclass.roc(rep("a", 10), 1:10), error = function(e) conditionMessage(e), warning = function(w) conditionMessage(w)))
print(tryCatch(multiclass.roc(c(y, "d"), c(x, 1)), error = function(e) conditionMessage(e), warning = function(w) conditionMessage(w)))
# multivariate
p <- cbind(a = runif(60), b = runif(60), c = runif(60)); p[y == "b", "b"] <- p[y == "b", "b"] + 0.5; p[y == "c", "c"] <- p[y == "c", "c"] + 0.7
p <- round(p, 2)
show(multiclass.roc(y, p))
show(multiclass.roc(y, p, direction = "<"))
show(multiclass.roc(y, p[, c("c", "a", "b")]))
show(multiclass.roc(y, p, levels = c("a", "c")))
print(tryCatch(multiclass.roc(y, p, direction = "auto"), error = function(e) conditionMessage(e)))
print(tryCatch(multiclass.roc(y, p[, 1:2]), error = function(e) conditionMessage(e), warning = function(w) conditionMessage(w)))
pp <- p; colnames(pp) <- c("x", "y", "z"); print(tryCatch(multiclass.roc(y, pp), error = function(e) conditionMessage(e)))
# partial auc passed to roc
show(multiclass.roc(y, x, partial.auc = c(1, 0.8)))
