# The two reports left after the outside reader's answer (experiments/na143-chatgpt-answer.md):
# 1. DescTools' JonckheereTerpstraTest: is the negative p-value of D1431 caused by the missing value? The same data
#    with the incomplete observation removed, and data with no missing value at all, against an exact permutation
#    p-value counted here (all assignments of the values to groups of the same sizes).
# 2. MASS's lda on a matrix with na.omit (D1449): the minimal reproduction for the report.
suppressPackageStartupMessages({ library(DescTools); library(MASS) })
jt <- function(x, g) { s <- 0; L <- levels(droplevels(g))
  for (i in 1:(length(L) - 1)) for (j in (i + 1):length(L)) { a <- x[g == L[i]]; b <- x[g == L[j]]
    s <- s + sum(outer(a, b, "<")) + 0.5 * sum(outer(a, b, "==")) }
  s }
perm <- function(x, g) {
  g <- droplevels(g); obs <- jt(x, g); n <- length(x); sz <- table(g); lv <- names(sz); out <- c()
  i1 <- combn(n, sz[1])
  for (a in seq_len(ncol(i1))) { rest <- setdiff(1:n, i1[, a]); i2 <- combn(rest, sz[2])
    for (b in seq_len(ncol(i2))) { gg <- rep(lv[3], n); gg[i1[, a]] <- lv[1]; gg[i2[, b]] <- lv[2]
      out <- c(out, jt(x, factor(gg, levels = lv))) } }
  m <- mean(out); c(JT = obs, two.sided = mean(abs(out - m) >= abs(obs - m) - 1e-9)) }
x <- c(1.2, 2.5, 1.9, 3.1, 4.0, 2.2, 5.1, 6.3, 4.8)
g <- ordered(rep(1:3, each = 3))
gn <- g; gn[5] <- NA
cat("JT no NA        p:", JonckheereTerpstraTest(x, g)$p.value, " exact by enumeration:", perm(x, g), "\n")
cat("JT NA in g      p:", JonckheereTerpstraTest(x, gn)$p.value, "\n")
cat("JT row removed  p:", JonckheereTerpstraTest(x[-5], g[-5])$p.value, " exact by enumeration:", perm(x[-5], g[-5]), "\n")
xn <- x; xn[5] <- NA
cat("JT NA in x      p:", JonckheereTerpstraTest(xn, g)$p.value, "\n")
X <- cbind(a = c(1.2, 2.3, 3.1, 4.1, 5.0, 6.2, 7.1, 8.3, 9.0, 10.4), b = c(2.0, 1.9, 4.2, 3.1, 6.4, 5.3, 7.9, 6.4, 10.1, 8.8))
grp <- factor(rep(c("p", "q"), 5))
Xn <- X; Xn[3, 1] <- NA
show <- function(label, expr) cat(label, ":", tryCatch(paste(format(expr, digits = 8), collapse = " "),
  error = function(e) paste("ERROR:", conditionMessage(e))), "\n")
show("lda complete rows", coef(lda(X[-3, ], grp[-3])))
show("lda na.omit", withCallingHandlers(coef(lda(Xn, grp, na.action = na.omit)), warning = function(w) { cat("warning:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }))
show("lda formula na.omit", coef(lda(grp ~ a + b, data = data.frame(Xn, grp = grp), na.action = na.omit)))
