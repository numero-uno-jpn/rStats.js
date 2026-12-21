# cluster138 probe 1: the outputs of the references of 1.38.0 (cluster's silhouette, classInt's classIntervals with
# every style, e1071's naiveBayes and predict, Ckmeans.1d.dp's Ckmeans.1d.dp): the classes and components of their
# results, on small inputs (the arguments from the packages' documentation). Black box: public calls on data built
# here. Written for rStats.js (no ported code).
suppressMessages({ library(cluster); library(classInt); library(e1071); library(Ckmeans.1d.dp) })
show <- function(tag, x) { cat("--", tag, "\n"); str(x, give.attr = TRUE, vec.len = 6, digits.d = 15) }
cat("\n== silhouette\n")
x <- c(1, 2, 3, 10, 11, 12, 30, 31, 40)
cl <- c(1, 1, 1, 2, 2, 2, 3, 3, 3)
s <- silhouette(cl, dist(x))
show("silhouette", s[, 1:3])
show("silhouette attributes", attributes(s)[c("Ordered")])
show("summary", summary(s))
show("singleton cluster", silhouette(c(1, 1, 2, 3, 3), dist(c(1, 2, 5, 9, 10)))[, 1:3])
show("one cluster", tryCatch(silhouette(rep(1, 4), dist(1:4)), error = function(e) conditionMessage(e)))

cat("\n== classIntervals\n")
v <- c(1, 2, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144)
for (st in c("fixed", "sd", "equal", "pretty", "quantile", "kmeans", "hclust", "bclust", "fisher", "jenks", "dpih",
  "headtails", "maximum", "box")) {
  set.seed(1)
  r <- tryCatch(if (st == "fixed") classIntervals(v, style = st, fixedBreaks = c(0, 10, 50, 150))
    else classIntervals(v, n = 4, style = st), error = function(e) conditionMessage(e))
  if (is.character(r)) { cat(st, "ERROR", r, "\n"); next }
  cat(sprintf("%-9s brks=%s  attrs=%s\n", st, paste(format(r$brks, digits = 15), collapse = ","),
    paste(setdiff(names(attributes(r)), c("names", "class")), collapse = ",")))
}
q <- classIntervals(v, n = 4, style = "quantile")
show("classIntervals object (quantile)", list(var = q$var, brks = q$brks, style = attr(q, "style"), nobs = attr(q, "nobs"), closure = attr(q, "intervalClosure")))

cat("\n== naiveBayes\n")
d <- data.frame(y = factor(c("a", "a", "b", "b", "b", "a")), x1 = c(1.0, 2.0, 3.0, 4.0, 5.5, 1.5),
  x2 = factor(c("u", "v", "u", "u", "v", "v")))
m <- naiveBayes(y ~ ., data = d)
show("model", list(apriori = m$apriori, tables = m$tables, levels = m$levels, isnumeric = m$isnumeric))
nd <- data.frame(x1 = c(1.2, 4.8, NA), x2 = factor(c("u", "v", "u"), levels = c("u", "v")))
show("predict class", predict(m, nd))
show("predict raw", predict(m, nd, type = "raw"))
m2 <- naiveBayes(y ~ ., data = d, laplace = 1)
show("laplace 1 tables$x2", m2$tables$x2)

cat("\n== Ckmeans.1d.dp\n")
r <- Ckmeans.1d.dp(c(-1, 2, -1, 2, 4, 5, 6, -1, 2, -1), k = 3)
show("Ckmeans k=3", list(cluster = r$cluster, centers = r$centers, withinss = r$withinss, size = r$size, totss = r$totss, tot.withinss = r$tot.withinss, betweenss = r$betweenss, BIC = r$BIC))
r2 <- Ckmeans.1d.dp(c(-1, 2, -1, 2, 4, 5, 6, -1, 2, -1), k = c(1, 9))
show("Ckmeans k=1..9 (BIC)", list(cluster = r2$cluster, centers = r2$centers, size = r2$size, withinss = r2$withinss, BIC = r2$BIC))
