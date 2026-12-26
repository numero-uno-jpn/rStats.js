x <- c(1000036.7,1000036.5,1000037.3,1000036.4,1000036.8)
for (y in list(c(999999.7999999999,1000000.1,1000000.1000000001,1000000.1,1000000.1000000001), c(999999.8,1000000.1,1000000.1,1000000.1,1000000.1))) { f <- suppressWarnings(cor.test(x, y, method = "kendall")); cat("kendall", f$estimate, f$p.value, "distinct", length(unique(y)), "ranks", rank(y), "\n") }
X <- c(37.4,36.3,37.1,37,36.5,36.4,36.2,35.5,37.8,36.9,36.8,36.8); Y <- c(1.7,2.8,1.9,1.8,3.1,1.8,2,1.3,2.5,1.5,1.7,1.1)
for (k in c(TRUE, FALSE)) { f <- suppressWarnings(cor.test(X, Y, method = "spearman", continuity = k)); cat(k, format(f$estimate, digits = 17), format(f$statistic, digits = 17), format(f$p.value, digits = 17), "\n") }
r <- cor(rank(X), rank(Y)); n <- 12; q <- (n^3 - n) * (1 - r) / 6; den <- (n * (n^2 - 1)) / 6
cat("r", format(r, digits = 17), "S", format(q, digits = 17), "\n")
for (cc in c(0, 1)) { rr <- 1 - (q + cc) / den; cat("S +", cc, "p", 2 * pt(abs(rr / sqrt((1 - rr^2) / (n - 2))), n - 2, lower.tail = FALSE), "\n") }
rr <- 1 - (q - 1) / den; cat("S - 1 p", 2 * pt(abs(rr / sqrt((1 - rr^2) / (n - 2))), n - 2, lower.tail = FALSE), "\n")
