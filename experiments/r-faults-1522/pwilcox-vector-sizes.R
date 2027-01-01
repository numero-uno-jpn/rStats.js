# pwilcox, dwilcox and qwilcox with sizes that change within one call, against one call for each element and against
# the count of all the subsets.
count <- function(q, m, n) mean(colSums(combn(m + n, m)) - m * (m + 1) / 2 <= q)
cat(R.version.string, "\n")
cat("one call :", format(pwilcox(c(3, 14, 29), 6, c(5, 9, 7)), digits = 10), "\n")
cat("each     :", format(mapply(pwilcox, c(3, 14, 29), 6, c(5, 9, 7)), digits = 10), "\n")
cat("counted  :", format(mapply(count, c(3, 14, 29), 6, c(5, 9, 7)), digits = 10), "\n\n")
cat("pwilcox(29, 6, c(9, 7)):", format(pwilcox(29, 6, c(9, 7)), digits = 10), " pwilcox(29, 6, c(7, 9)):", format(pwilcox(29, 6, c(7, 9)), digits = 10), "\n")
# all pairs of sizes from 2 to 8, n changing: how many second values differ from the value of a call of its own
fs <- list(dwilcox = dwilcox, pwilcox = pwilcox, qwilcox = qwilcox)
for (f in names(fs)) { g <- fs[[f]]; k <- 0; wrong <- 0; worst <- 0; w <- NULL
  for (m in 2:8) for (n1 in 2:8) for (n2 in 2:8) {
    x <- if (f == "qwilcox") (1:9) / 10 else 0:(m * n2)
    a <- vapply(x, function(v) g(c(if (f == "qwilcox") 0.5 else m * n1 %/% 2, v), m, c(n1, n2))[2], 0); b <- vapply(x, function(v) g(v, m, n2), 0)
    d <- abs(a - b); k <- k + length(d); wrong <- wrong + sum(d > 1e-9); if (max(d) > worst) { worst <- max(d); w <- c(x[which.max(d)], m, n1, n2, a[which.max(d)], b[which.max(d)]) } }
  cat(f, ":", wrong, "of", k, "wrong; the worst", format(w, digits = 7), "\n") }
