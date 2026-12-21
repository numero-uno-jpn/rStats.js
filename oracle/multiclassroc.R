source("/oracle/_anova.R")
suppressPackageStartupMessages(library(pROC))

# multiclass.roc (fixture multiclassRoc; 1.35.0, oracle/roc-behaviour.md section "1.35.0"): Hand and Till's
# multi-class AUC from one predictor or from a score per class.
#   Arguments: response (labels; numbers as strings with responseType "numeric"), predictor (numbers) or scores
#   (an object of columns named by the classes), levels, direction.
#   Expected: auc, levels (the classes compared), pairAuc (each pair's AUC, in R's order of the pairs; univariate:
#   auc() of each kept curve, multivariate: the mean of its two curves' auc()), pairLevels, warnings. Errors as
#   {"error": message}.

set.seed(20261203)
cases <- list()
add <- function(...) cases[[length(cases) + 1]] <<- list(...)
y <- sample(c("a", "b", "c"), 60, TRUE); x <- round(rnorm(60) + (y == "b") + 2 * (y == "c"), 1)
y2 <- rep(c("a", "b", "c"), c(5, 5, 5)); x2 <- c(1, 2, 3, 10, 11, 4, 5, 6, 0, 0.5, 7, 8, 9, 12, 13)
y4 <- sample(c("p", "q", "r", "s"), 80, TRUE); x4 <- round(rnorm(80) + match(y4, c("q", "p", "s", "r")) / 2, 1)
add(response = y, predictor = x)
add(response = y, predictor = -x)
add(response = y2, predictor = x2)                                     # a pair whose median rule gives AUC < 0.5
add(response = y, predictor = x, levels = c("c", "a"))
add(response = y, predictor = x, levels = c("c", "b", "a"))
add(response = y, predictor = x, direction = "<")
add(response = y, predictor = x, direction = ">")
yna <- y; yna[3] <- NA; xna <- x; xna[7] <- NA
add(response = yna, predictor = xna)
add(response = y4, predictor = x4)
add(response = as.character(match(y, c("c", "a", "b")) * 10), responseType = "numeric", predictor = x)  # numeric classes
add(response = c(y, "d"), predictor = c(x, 1))                          # a class of one observation
add(response = y, predictor = x, levels = c("a", "z"))                  # error: no case
add(response = rep("a", 10), predictor = as.numeric(1:10))              # error: one level
p <- cbind(a = runif(60), b = runif(60), c = runif(60)); p[y == "b", "b"] <- p[y == "b", "b"] + 0.5; p[y == "c", "c"] <- p[y == "c", "c"] + 0.7
p <- round(p, 2)
sc <- function(m) lapply(as.data.frame(m), function(v) I(v))
add(response = y, scores = sc(p))
add(response = y, scores = sc(p), direction = "<")
add(response = y, scores = sc(p[, c("c", "a", "b")]))
add(response = y, scores = sc(round(p, 1)))                             # ties
add(response = y, scores = sc(p), levels = c("a", "c"))
add(response = y, scores = sc(p), levels = c("a", "c", "z"))           # a class absent from the response: warning
add(response = y, scores = sc(cbind(p, d = runif(60))))                 # a column for a class that is not there
add(response = y, scores = sc(p), direction = "auto")                   # error
add(response = y, scores = sc(p[, 1:2]))                                # error: no scores for c
pp <- p; colnames(pp) <- c("x", "y", "z"); add(response = y, scores = sc(pp))  # error: names

write_htest_fixture("multiclassRoc", cases, function(a) {
  resp <- unclass(a$response); if (identical(a$responseType, "numeric")) resp <- as.numeric(resp)
  pred <- if (!is.null(a$scores)) as.matrix(as.data.frame(lapply(a$scores, unclass))) else unclass(a$predictor)
  m <- call_with(multiclass.roc, list(response = resp, predictor = pred, levels = a$levels, direction = a$direction, quiet = TRUE))
  if (!is.null(a$scores)) {
    pa <- sapply(m$rocs, function(r) mean(c(as.numeric(auc(r[[1]])), as.numeric(auc(r[[2]])))))
    pl <- lapply(strsplit(names(m$rocs), "/"), I)
  } else {
    pa <- sapply(m$rocs, function(r) as.numeric(auc(r)))
    pl <- lapply(m$rocs, function(r) I(r$levels))
  }
  list(auc = num2str(as.numeric(m$auc)), levels = I(as.character(m$levels)), pairAuc = I(num2str(unname(pa))), pairLevels = pl)
}, warnings = TRUE)
