# cluster138 probe 4: e1071's naiveBayes and predict on edge cases: sd 0 in a class, threshold and eps, a level of
# newdata unseen in training, missing values in training (na.action) and in newdata, ties in the posterior, the x, y
# interface with a matrix, laplace on numeric columns, a logical and a character column, a class without data. Black
# box: public calls on data built here. Written for rStats.js (no ported code).
suppressMessages(library(e1071))
raw <- function(tag, m, nd, ...) {
  r <- tryCatch(predict(m, nd, type = "raw", ...), error = function(e) conditionMessage(e))
  if (is.character(r)) { cat(tag, "ERROR", r, "\n"); return(invisible()) }
  cat(tag, "\n"); for (i in seq_len(nrow(r))) cat("  ", sprintf("%.17g", r[i, ]), "\n")
  cl <- predict(m, nd, ...)
  cat("   class:", as.character(cl), "\n")
}
tab <- function(tag, m) {
  cat(tag, " apriori:", m$apriori, "\n")
  for (n in names(m$tables)) {
    t <- m$tables[[n]]
    cat("   ", n, ":", sprintf("%.17g", t), " dim:", dim(t), "\n")
  }
}
d <- data.frame(y = factor(c("a", "a", "b", "b", "b", "a", "c", "c")), x1 = c(1, 2, 3, 4, 5.5, 1.5, 7, 7),
  x2 = factor(c("u", "v", "u", "u", "v", "v", "w", "w")))
m <- naiveBayes(y ~ ., data = d)
tab("base", m)
nd <- data.frame(x1 = c(7, 1.2, 100, NA, 3), x2 = factor(c("w", "u", "v", "u", NA), levels = c("u", "v", "w")))
raw("base", m, nd)
raw("threshold 0.1", m, nd, threshold = 0.1)
raw("eps 0.01 threshold 0.05", m, nd, eps = 0.01, threshold = 0.05)
raw("threshold 0", m, nd, threshold = 0)
m1 <- naiveBayes(y ~ ., data = d, laplace = 1)
tab("laplace 1", m1)
raw("laplace 1", m1, nd)
nd2 <- data.frame(x1 = 2, x2 = factor("z", levels = c("u", "v", "w", "z")))
raw("unseen level", m, nd2)
dna <- d; dna$x1[2] <- NA; dna$x2[3] <- NA
tab("NA in training", naiveBayes(y ~ ., data = dna))
tab("NA in training, na.omit", naiveBayes(y ~ ., data = dna, na.action = na.omit))
raw("tie", naiveBayes(y ~ x2, data = data.frame(y = factor(c("a", "b")), x2 = factor(c("u", "u")))), data.frame(x2 = factor("u")))
X <- cbind(p = c(1, 2, 3, 4, 5, 6), q = c(0.5, 0.1, 0.9, 0.3, 0.2, 0.4))
mx <- naiveBayes(X, factor(c("k", "k", "k", "l", "l", "l")))
tab("matrix", mx)
raw("matrix", mx, cbind(p = c(2, 5), q = c(0.4, 0.2)))
ml <- naiveBayes(y ~ ., data = data.frame(y = factor(c("a", "a", "b", "b")), lg = c(TRUE, FALSE, TRUE, TRUE), ch = c("s", "t", "s", "s")))
tab("logical and character", ml)
raw("logical and character", ml, data.frame(lg = c(TRUE, FALSE), ch = c("s", "t")))
de <- d; de$y <- factor(as.character(d$y), levels = c("a", "b", "c", "e"))
tab("empty class", naiveBayes(y ~ ., data = de))
raw("empty class", naiveBayes(y ~ ., data = de), nd[1:2, ])
raw("newdata as numbers for a factor", m, data.frame(x1 = 2, x2 = 1))
